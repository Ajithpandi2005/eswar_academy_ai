import { store } from '../config/store.js';
import { dispatchCoachNotification } from '../services/notifications/coachNotificationService.js';
import {
  cleanPhone,
  cleanString,
  isValidCourse,
  isValidLanguage,
  isValidStatus,
} from '../utils/sanitize.js';

export async function submitPublicEnquiry(req, res) {
  try {
    const body = req.body || {};
    const studentName = cleanString(body.studentName, 120);
    const phone = cleanPhone(body.phone);
    const course = isValidCourse(body.course) ? body.course : 'General';
    const preferredLanguage = isValidLanguage(body.preferredLanguage)
      ? body.preferredLanguage
      : 'English';
    const areaOrTown = cleanString(body.areaOrTown, 120);
    const message = cleanString(body.message, 1000);
    const consentGiven = Boolean(body.consentGiven);
    const humanHandoffRequested = Boolean(body.humanHandoffRequested);

    let age = null;
    if (body.age !== undefined && body.age !== null && body.age !== '') {
      const parsedAge = Number(body.age);
      if (Number.isInteger(parsedAge) && parsedAge >= 14 && parsedAge <= 60) {
        age = parsedAge;
      } else {
        return res.status(400).json({ error: 'Age must be between 14 and 60 if provided.' });
      }
    }

    if (!studentName || studentName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!phone || phone.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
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
    });

    void dispatchCoachNotification(enquiry).catch((err) => {
      console.error('[CoachNotify] Dispatch error:', err);
    });

    return res.status(201).json({
      message: 'Enquiry submitted successfully.',
      enquiry: {
        _id: enquiry._id,
        studentName: enquiry.studentName,
        course: enquiry.course,
        status: enquiry.status,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (err) {
    console.error('[Enquiry] Create failed:', err);
    return res.status(500).json({ error: 'Unable to save enquiry right now.' });
  }
}

export async function getAdminEnquiries(req, res) {
  try {
    const { course = 'All', status = 'All', search = '', handoff = 'false' } = req.query;
    const list = await store.listEnquiries({
      course,
      status,
      search: cleanString(search, 100),
      handoffOnly: handoff === 'true',
    });

    const all = await store.listEnquiries({});
    const summary = {
      total: all.length,
      newCount: all.filter((e) => e.status === 'New').length,
      followedUpCount: all.filter((e) => ['Contacted', 'Follow-up', 'Admitted'].includes(e.status))
        .length,
      admittedCount: all.filter((e) => e.status === 'Admitted').length,
      handoffCount: all.filter((e) => Boolean(e.humanHandoffRequested) && e.status !== 'Closed')
        .length,
      byCourse: {
        Police: all.filter((e) => e.course === 'Police').length,
        Army: all.filter((e) => e.course === 'Army').length,
        SSC: all.filter((e) => e.course === 'SSC').length,
        General: all.filter((e) => e.course === 'General').length,
      },
    };

    return res.json({ enquiries: list, summary });
  } catch (err) {
    console.error('[Enquiry] List failed:', err);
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
