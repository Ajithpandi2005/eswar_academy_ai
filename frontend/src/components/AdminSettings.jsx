import { useEffect, useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';

export default function AdminSettings({ settings, onSaved }) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  if (!form) return null;

  function updateCourseField(courseKey, field, value) {
    setForm((prev) => ({
      ...prev,
      courses: {
        ...prev.courses,
        [courseKey]: {
          ...(prev.courses?.[courseKey] || {}),
          [field]: value,
        },
      },
    }));
  }

  function updateFaq(idx, field, value) {
    setForm((prev) => {
      const nextFaqs = [...(prev.faqs || [])];
      nextFaqs[idx] = { ...nextFaqs[idx], [field]: value };
      return { ...prev, faqs: nextFaqs };
    });
  }

  function addFaq() {
    setForm((prev) => ({
      ...prev,
      faqs: [
        ...(prev.faqs || []),
        {
          id: `faq-${Date.now()}`,
          questionEn: '',
          questionTa: '',
          answerEn: '',
          answerTa: '',
        },
      ],
    }));
  }

  function removeFaq(idx) {
    setForm((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).filter((_, i) => i !== idx),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const res = await api.updateSettings(form);
      onSaved(res.settings);
      setStatusMsg({
        type: 'success',
        text: 'Academy information saved. Both the public website and AI Chatbot now use these updates.',
      });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {statusMsg.text && (
        <div
          role="status"
          aria-live="polite"
          className={`alert ${
            statusMsg.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="panel-card" style={{ marginBlockEnd: '1.5rem' }}>
        <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
          Academy Information &amp; Chatbot Control
        </h3>

        <div className="checkbox-row">
          <input
            id="set-chatbot"
            type="checkbox"
            checked={Boolean(form.chatbotEnabled)}
            onChange={(e) => setForm({ ...form, chatbotEnabled: e.target.checked })}
          />
          <label htmlFor="set-chatbot" style={{ fontWeight: 700 }}>
            Enable AI Enquiry Chatbot (uncheck to pause automated responses)
          </label>
        </div>

        <div className="admin-detail-grid">
          <div className="form-group">
            <label htmlFor="set-name" className="form-label">
              Academy Name
            </label>
            <input
              id="set-name"
              type="text"
              className="form-control"
              value={form.academyName || ''}
              onChange={(e) => setForm({ ...form, academyName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-maps" className="form-label">
              Google Maps URL
            </label>
            <input
              id="set-maps"
              type="url"
              className="form-control"
              value={form.googleMapsUrl || ''}
              onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-address" className="form-label">
              Exact Postal Address
            </label>
            <textarea
              id="set-address"
              className="form-control"
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-landmark" className="form-label">
              Landmark &amp; Directions
            </label>
            <input
              id="set-landmark"
              type="text"
              className="form-control"
              value={form.landmark || ''}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-hours" className="form-label">
              Academy Opening Hours
            </label>
            <input
              id="set-hours"
              type="text"
              className="form-control"
              placeholder="e.g., Mon–Sat: 6:00 AM – 7:00 PM"
              value={form.openingHours || ''}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-wa" className="form-label">
              Dedicated Academy WhatsApp Number
            </label>
            <input
              id="set-wa"
              type="tel"
              className="form-control"
              placeholder="To be added once number is active"
              value={form.whatsappNumber || ''}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-staff" className="form-label">
              Human-Support Contact / Staff Person
            </label>
            <input
              id="set-staff"
              type="text"
              className="form-control"
              value={form.humanSupportContact || ''}
              onChange={(e) =>
                setForm({ ...form, humanSupportContact: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-admission" className="form-label">
              Admission Process &amp; Required Documents
            </label>
            <textarea
              id="set-admission"
              className="form-control"
              value={form.admissionProcess || ''}
              onChange={(e) =>
                setForm({ ...form, admissionProcess: e.target.value })
              }
            />
          </div>
        </div>
      </div>

      <div className="panel-card" style={{ marginBlockEnd: '1.5rem' }}>
        <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
          Coach Instant Notification Settings
        </h3>
        <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Private settings used by the server to notify Coach Eswaran immediately whenever any enquiry arrives (never shown on public pages).
        </p>

        <div className="checkbox-row">
          <input
            id="set-coach-notify"
            type="checkbox"
            checked={form.coachNotificationEnabled !== false}
            onChange={(e) =>
              setForm({ ...form, coachNotificationEnabled: e.target.checked })
            }
          />
          <label htmlFor="set-coach-notify" style={{ fontWeight: 700 }}>
            Send instant notification to Coach on every new enquiry
          </label>
        </div>

        <div className="admin-detail-grid">
          <div className="form-group">
            <label htmlFor="set-coach-phone" className="form-label">
              Coach WhatsApp Alert Number (Optional, with country code)
            </label>
            <input
              id="set-coach-phone"
              type="tel"
              className="form-control"
              placeholder="e.g., 919876543210 (requires Meta WhatsApp API)"
              value={form.coachNotificationPhone || ''}
              onChange={(e) =>
                setForm({ ...form, coachNotificationPhone: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label htmlFor="set-coach-ntfy" className="form-label">
              Free Phone Push Topic (`ntfy.sh` App Topic Name)
            </label>
            <input
              id="set-coach-ntfy"
              type="text"
              className="form-control"
              placeholder="e.g., eswar-coach-alerts-2026"
              value={form.coachNtfyTopic || ''}
              onChange={(e) =>
                setForm({ ...form, coachNtfyTopic: e.target.value })
              }
            />
            <span className="form-hint">
              Install free &quot;ntfy&quot; app on Coach&apos;s phone and subscribe to this exact secret topic name.
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="set-coach-webhook" className="form-label">
              Custom Notification Webhook URL (Optional — Zapier / n8n / Slack / Apps Script)
            </label>
            <input
              id="set-coach-webhook"
              type="url"
              className="form-control"
              placeholder="https://..."
              value={form.coachWebhookUrl || ''}
              onChange={(e) =>
                setForm({ ...form, coachWebhookUrl: e.target.value })
              }
            />
          </div>
        </div>
      </div>

      {['Police', 'Army', 'SSC'].map((courseKey) => {
        const c = form.courses?.[courseKey] || {};
        return (
          <div
            key={courseKey}
            className="panel-card"
            style={{ marginBlockEnd: '1.5rem' }}
          >
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
              {courseKey} Training Details
            </h3>
            <div className="admin-detail-grid">
              <div className="form-group">
                <label htmlFor={`c-${courseKey}-desc-en`} className="form-label">
                  Description (English)
                </label>
                <textarea
                  id={`c-${courseKey}-desc-en`}
                  className="form-control"
                  value={c.descriptionEn || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'descriptionEn', e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={`c-${courseKey}-desc-ta`} className="form-label">
                  Description (Tamil / தமிழ்)
                </label>
                <textarea
                  id={`c-${courseKey}-desc-ta`}
                  className="form-control"
                  value={c.descriptionTa || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'descriptionTa', e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={`c-${courseKey}-elig-en`} className="form-label">
                  Eligibility (English)
                </label>
                <input
                  id={`c-${courseKey}-elig-en`}
                  type="text"
                  className="form-control"
                  value={c.eligibilityEn || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'eligibilityEn', e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={`c-${courseKey}-elig-ta`} className="form-label">
                  Eligibility (Tamil / தமிழ்)
                </label>
                <input
                  id={`c-${courseKey}-elig-ta`}
                  type="text"
                  className="form-control"
                  value={c.eligibilityTa || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'eligibilityTa', e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={`c-${courseKey}-fees`} className="form-label">
                  Training Fees
                </label>
                <input
                  id={`c-${courseKey}-fees`}
                  type="text"
                  className="form-control"
                  value={c.fees || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'fees', e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={`c-${courseKey}-timings`} className="form-label">
                  Batch Days &amp; Timings
                </label>
                <input
                  id={`c-${courseKey}-timings`}
                  type="text"
                  className="form-control"
                  value={c.batchTimings || ''}
                  onChange={(e) =>
                    updateCourseField(courseKey, 'batchTimings', e.target.value)
                  }
                />
              </div>
            </div>
          </div>
        );
      })}

      <div className="panel-card" style={{ marginBlockEnd: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBlockEnd: '1rem',
          }}
        >
          <h3 style={{ margin: 0, color: 'var(--navy)' }}>Editable FAQs</h3>
          <button type="button" className="btn btn-outline btn-sm" onClick={addFaq}>
            <Plus size={15} aria-hidden="true" />
            <span>Add FAQ</span>
          </button>
        </div>

        {(form.faqs || []).map((faq, idx) => (
          <div
            key={faq.id || idx}
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '1rem',
              marginBlockEnd: '1rem',
              background: 'var(--bg)',
            }}
          >
            <div className="admin-detail-grid" style={{ marginTop: 0 }}>
              <div className="form-group">
                <label htmlFor={`faq-qe-${idx}`} className="form-label">
                  Question (English)
                </label>
                <input
                  id={`faq-qe-${idx}`}
                  type="text"
                  className="form-control"
                  value={faq.questionEn || ''}
                  onChange={(e) => updateFaq(idx, 'questionEn', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor={`faq-qt-${idx}`} className="form-label">
                  Question (Tamil)
                </label>
                <input
                  id={`faq-qt-${idx}`}
                  type="text"
                  className="form-control"
                  value={faq.questionTa || ''}
                  onChange={(e) => updateFaq(idx, 'questionTa', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor={`faq-ae-${idx}`} className="form-label">
                  Answer (English)
                </label>
                <textarea
                  id={`faq-ae-${idx}`}
                  className="form-control"
                  value={faq.answerEn || ''}
                  onChange={(e) => updateFaq(idx, 'answerEn', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor={`faq-at-${idx}`} className="form-label">
                  Answer (Tamil)
                </label>
                <textarea
                  id={`faq-at-${idx}`}
                  className="form-control"
                  value={faq.answerTa || ''}
                  onChange={(e) => updateFaq(idx, 'answerTa', e.target.value)}
                />
              </div>
            </div>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => removeFaq(idx)}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Remove FAQ</span>
            </button>
          </div>
        ))}
      </div>

      <button type="submit" className="btn btn-olive" disabled={saving}>
        <Save size={17} aria-hidden="true" />
        <span>{saving ? 'Saving Settings...' : 'Save Academy Settings'}</span>
      </button>
    </form>
  );
}
