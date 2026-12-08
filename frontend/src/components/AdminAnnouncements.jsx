import { useRef, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Megaphone,
  Pencil,
  Percent,
  Pin,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

const EMPTY_FORM = {
  category: 'discount',
  course: 'All',
  title: '',
  badgeText: '',
  details: '',
  validUntil: '',
  linkUrl: '',
  imageUrl: '',
  pinned: false,
  isActive: true,
};

const MAX_IMAGE_DATA_LENGTH = 680 * 1024;

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        for (const quality of [0.84, 0.72, 0.58, 0.45]) {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= MAX_IMAGE_DATA_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('Image is still too large after compression. Please pick a smaller photo.'));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

const CATEGORY_META = {
  discount: {
    label: 'Course Fee Discount',
    icon: Percent,
    badgeClass: 'ann-badge-discount',
  },
  vacancy: {
    label: 'Defence Vacancy',
    icon: ShieldAlert,
    badgeClass: 'ann-badge-vacancy',
  },
  notice: {
    label: 'Daily Notice',
    icon: Megaphone,
    badgeClass: 'ann-badge-notice',
  },
};

export default function AdminAnnouncements({ announcements = [], onRefresh }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [saving, setSaving] = useState(false);
  const [processingImg, setProcessingImg] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const imageInputRef = useRef(null);

  async function handleImagePicked(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (JPG, PNG, WebP).' });
      return;
    }

    setFeedback({ type: '', text: '' });
    setProcessingImg(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, imageUrl: compressed }));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Image upload failed.' });
    } finally {
      setProcessingImg(false);
    }
  }

  function startEdit(item) {
    setFeedback({ type: '', text: '' });
    setConfirmDeleteId('');
    setEditingId(item.id);
    setForm({
      category: item.category || 'notice',
      course: item.course || 'All',
      title: item.title || '',
      badgeText: item.badgeText || '',
      details: item.details || '',
      validUntil: item.validUntil || '',
      linkUrl: item.linkUrl || '',
      imageUrl: item.imageUrl || '',
      pinned: Boolean(item.pinned),
      isActive: item.isActive !== false,
    });
  }

  function resetForm() {
    setEditingId('');
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a headline / title.' });
      return;
    }

    setFeedback({ type: '', text: '' });
    setSaving(true);
    try {
      if (editingId) {
        await api.updateAnnouncement(editingId, form);
        setFeedback({ type: 'success', text: 'Announcement updated successfully.' });
      } else {
        await api.createAnnouncement(form);
        setFeedback({
          type: 'success',
          text: 'Published! Visitors can now see this on the Daily Announcements section.',
        });
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not save announcement.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item, field) {
    setBusyId(item.id);
    setFeedback({ type: '', text: '' });
    try {
      await api.updateAnnouncement(item.id, { [field]: !item[field] });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Update failed.' });
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setFeedback({ type: '', text: '' });
    try {
      await api.deleteAnnouncement(id);
      if (editingId === id) resetForm();
      setFeedback({ type: 'success', text: 'Announcement deleted.' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Delete failed.' });
    } finally {
      setBusyId('');
    }
  }

  const filtered = announcements.filter(
    (item) => filterCat === 'all' || item.category === filterCat
  );

  const badgePlaceholder =
    form.category === 'discount'
      ? 'e.g. 20% OFF / ₹2,000 Fee Discount'
      : form.category === 'vacancy'
        ? 'e.g. 25,487 Posts · Army / SSC GD'
        : 'e.g. New Morning Batch / Free Trial';

  const titlePlaceholder =
    form.category === 'discount'
      ? 'e.g. Early Bird Police & Army Batch Fee Offer'
      : form.category === 'vacancy'
        ? 'e.g. Indian Army Agniveer / SSC GD 2026 Recruitment'
        : 'e.g. Sunday Free Physical Fitness Assessment Camp';

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="panel-card">
        <div className="admin-videos-head">
          <div>
            <h3 style={{ margin: 0, color: 'var(--navy)' }}>
              {editingId
                ? 'Edit Daily Announcement'
                : 'Add Daily Announcement / Fee Discount / Defence Vacancy'}
            </h3>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Publish fee discounts, live Army/Police/SSC vacancy notifications, and daily batch updates.
            </p>
          </div>
          {editingId && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
              <X size={15} aria-hidden="true" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {feedback.text && (
          <div
            role="status"
            aria-live="polite"
            className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ marginBlockStart: '1rem' }}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginBlockStart: '1.1rem' }} noValidate>
          <div className="form-group">
            <span className="form-label">
              Category <span className="required-mark">*</span>
            </span>
            <div className="video-mode-switch" role="group" aria-label="Announcement category">
              {Object.entries(CATEGORY_META).map(([key, meta]) => {
                const Icon = meta.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`btn btn-sm ${
                      form.category === key ? 'btn-olive' : 'btn-outline'
                    }`}
                    onClick={() => setForm((prev) => ({ ...prev, category: key }))}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="admin-detail-grid" style={{ marginBlockStart: 0 }}>
            <div className="form-group">
              <label htmlFor="ann-title" className="form-label">
                Headline / Title <span className="required-mark">*</span>
              </label>
              <input
                id="ann-title"
                type="text"
                className="form-control"
                maxLength={180}
                placeholder={titlePlaceholder}
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="ann-badge" className="form-label">
                Highlight Tag (Discount / Vacancy Count)
              </label>
              <input
                id="ann-badge"
                type="text"
                className="form-control"
                maxLength={80}
                placeholder={badgePlaceholder}
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="ann-course" className="form-label">
                Related Programme / Force
              </label>
              <select
                id="ann-course"
                className="form-control"
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
              >
                <option value="All">All Programmes</option>
                <option value="Police">Police (TNUSRB / SI / PC)</option>
                <option value="Army">Indian Army / Agniveer</option>
                <option value="SSC">SSC GD / CHSL / CGL</option>
                <option value="Defence">All Defence / Paramilitary</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="ann-valid" className="form-label">
                {form.category === 'vacancy' ? 'Last Date to Apply' : 'Offer Valid Till / Date'}
              </label>
              <input
                id="ann-valid"
                type="text"
                className="form-control"
                maxLength={80}
                placeholder="e.g. 31 Dec 2026 or Limited Seats"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="ann-details" className="form-label">
              Full Details (Fee Discount / Eligibility / Age / Physical / Batch Notes)
            </label>
            <textarea
              id="ann-details"
              className="form-control"
              maxLength={1200}
              placeholder="Write complete fee discount terms, vacancy qualification, age limit, or coaching schedule..."
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="ann-link" className="form-label">
              Official Notification / Apply Link (Optional)
            </label>
            <input
              id="ann-link"
              type="url"
              className="form-control"
              placeholder="https://..."
              value={form.linkUrl}
              onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
            />
          </div>

          <div className="form-group">
            <span className="form-label">
              Announcement Poster / Vacancy Image (Optional)
            </span>
            <input
              ref={imageInputRef}
              id="ann-image-input"
              type="file"
              accept="image/*"
              className="visually-hidden"
              disabled={saving || processingImg}
              onChange={(e) => {
                handleImagePicked(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="upload-dropzone"
              disabled={saving || processingImg}
              onClick={() => imageInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!saving && !processingImg) {
                  handleImagePicked(e.dataTransfer.files?.[0]);
                }
              }}
            >
              <ImagePlus size={22} color="var(--navy)" aria-hidden="true" />
              <div>
                <strong>
                  {processingImg
                    ? 'Optimizing image...'
                    : form.imageUrl
                      ? 'Tap to replace announcement image'
                      : 'Tap or drag a poster/flyer image from phone or PC'}
                </strong>
                <span>Supports JPG, PNG, WebP (auto-compressed for fast loading)</span>
              </div>
            </button>

            <input
              id="ann-image-url"
              type="url"
              className="form-control"
              style={{ marginBlockStart: '0.55rem' }}
              placeholder="Or paste an image URL (https://...)"
              value={form.imageUrl.startsWith('data:image/') ? '' : form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />

            {form.imageUrl && (
              <div className="ann-img-preview-box">
                <img src={form.imageUrl} alt="Announcement poster preview" />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Remove Image</span>
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginBlockEnd: '1rem' }}>
            <label className="checkbox-row" style={{ marginBlockEnd: 0, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              />
              <span style={{ fontWeight: 700 }}>Pin to Top</span>
            </label>

            <label className="checkbox-row" style={{ marginBlockEnd: 0, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              <span style={{ fontWeight: 700 }}>Show on Public Website</span>
            </label>
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={17} aria-hidden="true" />
            <span>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Changes'
                  : 'Publish Announcement'}
            </span>
          </button>
        </form>
      </div>

      <div className="panel-card">
        <div className="admin-videos-head" style={{ marginBlockEnd: '1rem' }}>
          <h3 style={{ margin: 0, color: 'var(--navy)' }}>
            Published Updates ({announcements.length})
          </h3>
          <div className="video-mode-switch">
            {[
              { id: 'all', label: 'All' },
              { id: 'discount', label: 'Fee Discounts' },
              { id: 'vacancy', label: 'Defence Vacancies' },
              { id: 'notice', label: 'Daily Notices' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm ${filterCat === tab.id ? 'btn-olive' : 'btn-outline'}`}
                onClick={() => setFilterCat(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="video-empty-box">
            No announcements in this category yet. Use the form above to add fee discounts or defence vacancies.
          </div>
        ) : (
          <div className="announcements-admin-list">
            {filtered.map((item) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.notice;
              const Icon = meta.icon;
              return (
                <article key={item.id} className="announcement-admin-card">
                  <div className="announcement-card-top">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                      <span className={`ann-type-pill ${meta.badgeClass}`}>
                        <Icon size={13} aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                      {item.badgeText && (
                        <span className="status-badge status-Contacted">{item.badgeText}</span>
                      )}
                      {item.course && item.course !== 'All' && (
                        <span className="status-badge status-New">{item.course}</span>
                      )}
                      {item.pinned && (
                        <span className="status-badge status-Follow-up">
                          <Pin size={12} aria-hidden="true" />
                          <span>Pinned</span>
                        </span>
                      )}
                      {!item.isActive && (
                        <span className="status-badge status-Closed">Hidden</span>
                      )}
                    </div>

                    {item.validUntil && (
                      <span className="ann-date-chip">
                        <Calendar size={13} aria-hidden="true" />
                        <span>{item.validUntil}</span>
                      </span>
                    )}
                  </div>

                  <h4 style={{ margin: '0.35rem 0 0.25rem', color: 'var(--navy)' }}>
                    {item.title}
                  </h4>
                  {item.imageUrl && (
                    <div className="announcement-image-wrap announcement-image-admin">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="announcement-card-img"
                      />
                    </div>
                  )}
                  {item.details && (
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
                      {item.details}
                    </p>
                  )}

                  {item.linkUrl && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="map-pin-url"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBlockStart: '0.35rem' }}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>{item.linkUrl}</span>
                    </a>
                  )}

                  <div className="ann-admin-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busyId === item.id}
                      onClick={() => handleToggle(item, 'pinned')}
                    >
                      <Pin size={14} aria-hidden="true" />
                      <span>{item.pinned ? 'Unpin' : 'Pin'}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busyId === item.id}
                      onClick={() => handleToggle(item, 'isActive')}
                    >
                      {item.isActive ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                      <span>{item.isActive ? 'Hide' : 'Show'}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyId === item.id}
                          onClick={() => {
                            setConfirmDeleteId('');
                            handleDelete(item.id);
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>{busyId === item.id ? 'Deleting...' : 'Confirm Delete'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={busyId === item.id}
                          onClick={() => setConfirmDeleteId('')}
                        >
                          <X size={14} aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === item.id}
                        onClick={() => setConfirmDeleteId(item.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
