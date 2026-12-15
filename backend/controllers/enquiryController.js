import { store } from '../config/store.js';
import { dispatchCoachNotification } from '../services/notifications/coachNotificationService.js';
import {
  cleanRequestId,
  cleanString,
  isValidCourse,
  isValidLanguage,
  isValidStatus,
  isValidTenDigitPhone,
} from '../utils/sanitize.js';

function buildSummary(all) {
  return {
    total: all.length,
    newCount: all.filter((e) => e.status === 'New').length,
    followedUpCount: all.filter((e) =>
      ['Contacted', 'Follow-up', 'Admitted'].includes(e.status)
    ).length,
    admittedCount: all.filter((e) => e.status === 'Admitted').length,
    handoffCount: all.filter(
      (e) => Boolean(e.humanHandoffRequested) && e.status !== 'Closed'
    ).length,
    byCourse: {
      Police: all.filter((e) => e.course === 'Police').length,
      Army: all.filter((e) => e.course === 'Army').length,
      SSC: all.filter((e) => e.course === 'SSC').length,
      General: all.filter((e) => e.course === 'General').length,
    },
  };
}

export async function submitPublicEnquiry(req, res) {
  try {
    if (process.env.VERCEL && !store.firestore) {
      return res.status(503).json({
        error: 'Enquiry database is currently unavailable. Please try again shortly.',
      });
    }

    const body = req.body || {};
    const studentName = cleanString(body.studentName, 120);
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const course = isValidCourse(body.course) ? body.course : 'General';
    const preferredLanguage = isValidLanguage(body.preferredLanguage)
      ? body.preferredLanguage
      : 'English';
    const areaOrTown = cleanString(body.areaOrTown, 120);
    const message = cleanString(body.message, 1000);
    const consentGiven = Boolean(body.consentGiven);
    const humanHandoffRequested = Boolean(body.humanHandoffRequested);
    const clientRequestId = cleanRequestId(body.clientRequestId);

    let age = null;
    if (body.age !== undefined && body.age !== null && body.age !== '') {
      const parsedAge = Number(body.age);
      if (Number.isInteger(parsedAge) && parsedAge >= 14 && parsedAge <= 60) {
        age = parsedAge;
      } else {
        return res
          .status(400)
          .json({ error: 'Age must be between 14 and 60 if provided.' });
      }
    }

    if (!studentName || studentName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!isValidTenDigitPhone(phone)) {
      return res.status(400).json({
        error: 'Enter a valid 10-digit mobile number (digits 0-9 only).',
      });
    }
    if (!consentGiven) {
      return res
        .status(400)
        .json({ error: 'Consent is required before storing your contact details.' });
    }

    const enquiry = await store.createEnquiry({
      studentName,
      phone,
      course,
      age,
      areaOrTown,
      preferredLanguage,
      message,
      consentGiven: true,
      status: 'New',
      source: 'Website Form',
      humanHandoffRequested,
      ...(clientRequestId ? { clientRequestId } : {}),
    });

    if (!enquiry._deduplicated) {
      try {
        await dispatchCoachNotification(enquiry);
      } catch (notifyErr) {
        console.error('[CoachNotify] Dispatch error:', {
          enquiryId: enquiry._id,
          message: notifyErr?.message,
          code: notifyErr?.code,
          stack: notifyErr?.stack,
        });
      }
    }

    const statusCode = enquiry._deduplicated ? 200 : 201;
    return res.status(statusCode).json({
      message: 'Enquiry submitted successfully.',
      deduplicated: Boolean(enquiry._deduplicated),
      enquiry: {
        _id: enquiry._id,
        studentName: enquiry.studentName,
        phone: enquiry.phone,
        course: enquiry.course,
        status: enquiry.status,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (err) {
    console.error('[Enquiry] Create failed:', {
      message: err?.message,
      code: err?.code,
      stack: err?.stack,
    });
    const isUnavailable =
      (process.env.VERCEL && !store.firestore) ||
      /unavailable|not configured/i.test(err?.message || '');
    return res.status(isUnavailable ? 503 : 500).json({
      error: isUnavailable
        ? 'Enquiry database is currently unavailable. Please try again shortly.'
        : 'Unable to save enquiry right now.',
    });
  }
}

export async function getAdminEnquiries(req, res) {
  try {
    if (process.env.VERCEL && !store.firestore) {
      return res.status(503).json({
        error: 'Enquiry database is currently unavailable.',
      });
    }

    const {
      course = 'All',
      status = 'All',
      search = '',
      handoff = 'false',
      since = '',
      limit = '200',
    } = req.query;

    const cleanSearch = cleanString(search, 100);
    const handoffOnly = handoff === 'true';
    const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const sinceIso =
      since && !Number.isNaN(Date.parse(String(since)))
        ? new Date(String(since)).toISOString()
        : null;

    const queryStartedAt = new Date().toISOString();
    const hasFilter =
      course !== 'All' ||
      status !== 'All' ||
      Boolean(cleanSearch) ||
      handoffOnly;

    if (sinceIso) {
      const touched = await store.listEnquiries({
        since: sinceIso,
        limit: safeLimit,
      });

      if (touched.length === 0) {
        return res.json({
          enquiries: [],
          summary: null,
          serverTime: queryStartedAt,
          incremental: true,
        });
      }

      const list = hasFilter
        ? await store.listEnquiries({
            course,
            status,
            search: cleanSearch,
            handoffOnly,
            since: sinceIso,
            limit: safeLimit,
          })
        : touched;

      const all = await store.listEnquiries({ limit: 500 });
      return res.json({
        enquiries: list,
        summary: buildSummary(all),
        serverTime: queryStartedAt,
        incremental: true,
      });
    }

    const list = await store.listEnquiries({
      course,
      status,
      search: cleanSearch,
      handoffOnly,
      limit: safeLimit,
    });

    const all = hasFilter
      ? await store.listEnquiries({ limit: 500 })
      : list;

    return res.json({
      enquiries: list,
      summary: buildSummary(all),
      serverTime: queryStartedAt,
      incremental: false,
    });
  } catch (err) {
    console.error('[Enquiry] List failed:', {
      message: err?.message,
      code: err?.code,
      stack: err?.stack,
    });
    return res.status(500).json({ error: 'Failed to load enquiries.' });
  }
}

export async function getAdminEnquiryDetail(req, res) {
  try {
    const enquiry = await store.getEnquiryById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    let conversation = null;
    if (enquiry.conversationId) {
      conversation = await store.getConversation(enquiry.conversationId);
    }
    return res.json({ enquiry, conversation });
  } catch (err) {
    console.error('[Enquiry] Detail failed:', err);
    return res.status(500).json({ error: 'Failed to load enquiry details.' });
  }
}

export async function updateAdminEnquiry(req, res) {
  try {
    const body = req.body || {};
    const updates = {};

    if (body.status !== undefined) {
      if (!isValidStatus(body.status)) {
        return res.status(400).json({ error: 'Invalid status value.' });
      }
      updates.status = body.status;
    }
    if (body.notes !== undefined) updates.notes = cleanString(body.notes, 2000);
    if (body.studentName !== undefined) updates.studentName = cleanString(body.studentName, 120);
    if (body.phone !== undefined) updates.phone = cleanPhone(body.phone);
    if (body.areaOrTown !== undefined) updates.areaOrTown = cleanString(body.areaOrTown, 120);
    if (body.course !== undefined && isValidCourse(body.course)) updates.course = body.course;
    if (body.preferredLanguage !== undefined && isValidLanguage(body.preferredLanguage)) {
      updates.preferredLanguage = body.preferredLanguage;
    }
    if (body.humanHandoffRequested !== undefined) {
      updates.humanHandoffRequested = Boolean(body.humanHandoffRequested);
    }

    const updated = await store.updateEnquiry(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    return res.json({ enquiry: updated });
  } catch (err) {
    console.error('[Enquiry] Update failed:', err);
    return res.status(500).json({ error: 'Failed to update enquiry.' });
  }
}

export async function deleteAdminEnquiry(req, res) {
  try {
    const deleted = await store.deleteEnquiry(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    return res.json({ deleted: true });
  } catch (err) {
    console.error('[Enquiry] Delete failed:', err);
    return res.status(500).json({ error: 'Failed to delete enquiry.' });
  }
}
