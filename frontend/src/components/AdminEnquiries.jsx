import { useEffect, useState } from 'react';
import { Search, Trash2, Save, UserCheck, MessageCircle } from 'lucide-react';
import { api } from '../services/api.js';

const STATUSES = ['New', 'Contacted', 'Follow-up', 'Admitted', 'Closed'];

export default function AdminEnquiries({
  enquiries,
  filters,
  onChangeFilters,
  onRefresh,
  newEnquiryIds = null,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setConversation(null);
      setEditDraft(null);
      return;
    }

    let active = true;
    api
      .getAdminEnquiryDetail(selectedId)
      .then((data) => {
        if (!active) return;
        setDetail(data.enquiry);
        setConversation(data.conversation);
        setEditDraft({
          studentName: data.enquiry.studentName || '',
          phone: data.enquiry.phone || '',
          course: data.enquiry.course || 'General',
          areaOrTown: data.enquiry.areaOrTown || '',
          preferredLanguage: data.enquiry.preferredLanguage || 'English',
          status: data.enquiry.status || 'New',
          notes: data.enquiry.notes || '',
          humanHandoffRequested: Boolean(data.enquiry.humanHandoffRequested),
        });
      })
      .catch((err) => {
        if (active) setFeedback(err.message);
      });

    return () => {
      active = false;
    };
  }, [selectedId]);

  async function handleSaveDetail(e) {
    e.preventDefault();
    if (!selectedId || !editDraft) return;
    setSaving(true);
    setFeedback('');
    try {
      const res = await api.updateAdminEnquiry(selectedId, editDraft);
      setDetail(res.enquiry);
      setFeedback('Enquiry updated successfully.');
      onRefresh();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this enquiry record permanently?')) return;
    try {
      await api.deleteAdminEnquiry(id);
      if (selectedId === id) setSelectedId(null);
      setFeedback('Enquiry deleted.');
      onRefresh();
    } catch (err) {
      setFeedback(err.message);
    }
  }

  return (
    <div>
      <search>
        <form
          className="filter-bar"
          onSubmit={(e) => {
            e.preventDefault();
            onRefresh();
          }}
        >
          <div className="filter-field">
            <label htmlFor="flt-search" className="form-label">
              Search Enquiries
            </label>
            <input
              id="flt-search"
              name="search"
              type="search"
              className="form-control"
              placeholder="Name, phone, town, notes..."
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
            />
          </div>

          <div className="filter-field" style={{ flex: '0 1 170px' }}>
            <label htmlFor="flt-course" className="form-label">
              Course
            </label>
            <select
              id="flt-course"
              name="course"
              className="form-control"
              value={filters.course}
              onChange={(e) => onChangeFilters({ ...filters, course: e.target.value })}
            >
              <option value="All">All Courses</option>
              <option value="Police">Police</option>
              <option value="Army">Army</option>
              <option value="SSC">SSC</option>
              <option value="General">General</option>
            </select>
          </div>

          <div className="filter-field" style={{ flex: '0 1 170px' }}>
            <label htmlFor="flt-status" className="form-label">
              Status
            </label>
            <select
              id="flt-status"
              name="status"
              className="form-control"
              value={filters.status}
              onChange={(e) => onChangeFilters({ ...filters, status: e.target.value })}
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minBlockSize: '48px' }}>
            <input
              id="flt-handoff"
              type="checkbox"
              checked={filters.handoff}
              onChange={(e) => onChangeFilters({ ...filters, handoff: e.target.checked })}
            />
            <label htmlFor="flt-handoff" style={{ fontWeight: 600 }}>
              Human Handoff Only
            </label>
          </div>

          <button type="submit" className="btn btn-olive btn-sm">
            <Search size={15} aria-hidden="true" />
            <span>Apply</span>
          </button>
        </form>
      </search>

      {feedback && (
        <div role="status" aria-live="polite" className="alert alert-info">
          {feedback}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="enquiry-table-caption"
        className="table-wrapper"
      >
        <table className="data-table">
          <caption id="enquiry-table-caption" className="visually-hidden">
            Student enquiries list
          </caption>
          <thead>
            <tr>
              <th>Student</th>
              <th>Phone</th>
              <th>Course</th>
              <th>Area / Language</th>
              <th>Status</th>
              <th>Source / Handoff</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {enquiries.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No enquiries match the selected filters.
                </td>
              </tr>
            ) : (
              enquiries.map((item) => {
                const isNewArrival = Boolean(newEnquiryIds?.has?.(item._id));
                return (
                  <tr
                    key={item._id}
                    className={isNewArrival ? 'enquiry-row-new' : undefined}
                  >
                    <th scope="row">
                      <span>{item.studentName}</span>
                      {isNewArrival && (
                        <span className="enquiry-new-badge">New</span>
                      )}
                    </th>
                    <td data-label="Phone">{item.phone}</td>
                  <td data-label="Course">{item.course}</td>
                  <td data-label="Area / Language">
                    {item.areaOrTown || '—'} · {item.preferredLanguage}
                  </td>
                  <td data-label="Status">
                    <span className={`status-badge status-${item.status}`}>{item.status}</span>
                  </td>
                  <td data-label="Source / Handoff">
                    <span>{item.source}</span>
                    {item.humanHandoffRequested && (
                      <span className="handoff-badge" style={{ marginInlineStart: '0.4rem' }}>
                        <UserCheck size={12} aria-hidden="true" />
                        Handoff
                      </span>
                    )}
                  </td>
                  <td data-label="Actions">
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedId(item._id)}
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Delete enquiry for ${item.studentName}`}
                        onClick={() => handleDelete(item._id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {detail && editDraft && (
        <div className="admin-detail-grid">
          <form className="panel-card" onSubmit={handleSaveDetail}>
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
              Enquiry Details &amp; Follow-up
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Created: {new Date(detail.createdAt).toLocaleString()} · Consent:{' '}
              {detail.consentGiven ? 'Confirmed' : 'Pending'}
            </p>

            <div className="form-group">
              <label htmlFor="det-status" className="form-label">
                Follow-up Status
              </label>
              <select
                id="det-status"
                className="form-control"
                value={editDraft.status}
                onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value })}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="det-name" className="form-label">
                Student Name (Editable for correction)
              </label>
              <input
                id="det-name"
                type="text"
                className="form-control"
                value={editDraft.studentName}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, studentName: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="det-phone" className="form-label">
                Phone / WhatsApp
              </label>
              <input
                id="det-phone"
                type="tel"
                className="form-control"
                value={editDraft.phone}
                onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="det-course" className="form-label">
                Course
              </label>
              <select
                id="det-course"
                className="form-control"
                value={editDraft.course}
                onChange={(e) => setEditDraft({ ...editDraft, course: e.target.value })}
              >
                <option value="Police">Police</option>
                <option value="Army">Army</option>
                <option value="SSC">SSC</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="det-area" className="form-label">
                Area / Town
              </label>
              <input
                id="det-area"
                type="text"
                className="form-control"
                value={editDraft.areaOrTown}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, areaOrTown: e.target.value })
                }
              />
            </div>

            <div className="checkbox-row">
              <input
                id="det-handoff"
                type="checkbox"
                checked={editDraft.humanHandoffRequested}
                onChange={(e) =>
                  setEditDraft({
                    ...editDraft,
                    humanHandoffRequested: e.target.checked,
                  })
                }
              />
              <label htmlFor="det-handoff">Human-support handoff pending</label>
            </div>

            <div className="form-group">
              <label htmlFor="det-notes" className="form-label">
                Staff Follow-up Notes
              </label>
              <textarea
                id="det-notes"
                className="form-control"
                value={editDraft.notes}
                onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-olive" disabled={saving}>
                <Save size={16} aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelectedId(null)}
              >
                Close
              </button>
            </div>
          </form>

          <div className="panel-card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)', display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <MessageCircle size={19} aria-hidden="true" />
              <span>Enquiry Message &amp; Chat Transcript</span>
            </h3>

            <p style={{ background: 'var(--bg)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
              <strong>Initial Enquiry Message:</strong>{' '}
              {detail.message || 'No additional message provided.'}
            </p>

            {conversation?.messages?.length ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  maxBlockSize: '380px',
                  overflowY: 'auto',
                  padding: '0.75rem',
                  background: '#efeae2',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {conversation.messages.map((m, idx) => (
                  <div
                    key={`${m.timestamp || idx}-${idx}`}
                    className={`chat-msg ${
                      m.role === 'user' ? 'chat-msg-user' : 'chat-msg-assistant'
                    }`}
                  >
                    <small style={{ display: 'block', opacity: 0.7, fontSize: '0.72rem' }}>
                      {m.role === 'user' ? 'Student' : 'AI Assistant'}
                    </small>
                    {m.text}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>
                Submitted directly via website enquiry form (no chatbot transcript).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
