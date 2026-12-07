import { useRef, useState } from 'react';
import { Film, Link2, Trash2, Upload, Video, X } from 'lucide-react';
import { api, getVideoStreamUrl } from '../services/api.js';

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXT_REGEX = /\.(mp4|m4v|mov|webm|ogg|ogv|mkv|3gp|avi|mpeg|mpg)$/i;

function formatBytes(bytes) {
  if (!bytes) return '0 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export default function AdminVideos({ videos, onRefresh }) {
  const [uploadMode, setUploadMode] = useState('file'); // 'file' | 'link'
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [deletingId, setDeletingId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  function acceptSelectedFile(file) {
    setFeedback({ type: '', text: '' });
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const looksLikeVideo =
      (file.type && file.type.startsWith('video/')) || ALLOWED_EXT_REGEX.test(file.name);
    if (!looksLikeVideo) {
      setFeedback({
        type: 'error',
        text: 'Please choose a valid video file (MP4, MOV, WebM, MKV, or 3GP).',
      });
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setFeedback({
        type: 'error',
        text: `File size is ${formatBytes(file.size)}. Maximum direct upload size is 50 MB — for larger videos, switch to "YouTube / Google Drive Link".`,
      });
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      const nameWithoutExt = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(nameWithoutExt);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    acceptSelectedFile(file);
    e.target.value = '';
  }

  async function handleFileUpload(e) {
    e.preventDefault();
    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a video title.' });
      return;
    }
    if (!selectedFile) {
      setFeedback({ type: 'error', text: 'Please choose a video file to upload.' });
      return;
    }

    setFeedback({ type: '', text: '' });
    setUploading(true);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await api.uploadVideoFile({
        file: selectedFile,
        title: title.trim(),
        caption: caption.trim(),
        onProgress: setProgress,
        signal: controller.signal,
      });

      setTitle('');
      setCaption('');
      setSelectedFile(null);
      setFeedback({
        type: 'success',
        text: 'Video uploaded successfully! Visitors can now watch it on the website.',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Video upload failed.' });
    } finally {
      abortRef.current = null;
      setUploading(false);
      setProgress(0);
    }
  }

  async function handleAddLink(e) {
    e.preventDefault();
    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a video title.' });
      return;
    }
    if (!videoUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a valid video URL.' });
      return;
    }
    setFeedback({ type: '', text: '' });
    setUploading(true);

    try {
      await api.addVideoLink({
        title: title.trim(),
        caption: caption.trim(),
        url: videoUrl.trim(),
      });

      setTitle('');
      setCaption('');
      setVideoUrl('');
      setFeedback({
        type: 'success',
        text: 'Video link added. Visitors can now watch it on the website.',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not add video link.' });
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    setFeedback({ type: '', text: '' });
    setDeletingId(id);
    try {
      await api.deleteVideo(id);
      setFeedback({ type: 'success', text: 'Video deleted.' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete video.' });
    } finally {
      setDeletingId('');
    }
  }

  const readyVideos = (videos || []).filter((v) => v.status === 'ready');

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="panel-card">
        <div className="admin-videos-head">
          <div>
            <h3 style={{ margin: 0, color: 'var(--navy)' }}>Upload Academy Training Videos</h3>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Videos uploaded here appear right below the FAQs section on the public website.
            </p>
          </div>

          <div className="video-mode-switch" role="group" aria-label="Video upload method">
            <button
              type="button"
              className={`btn btn-sm ${uploadMode === 'file' ? 'btn-olive' : 'btn-outline'}`}
              onClick={() => {
                setUploadMode('file');
                setFeedback({ type: '', text: '' });
              }}
              disabled={uploading}
            >
              <Upload size={15} aria-hidden="true" />
              <span>Upload File</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${uploadMode === 'link' ? 'btn-olive' : 'btn-outline'}`}
              onClick={() => {
                setUploadMode('link');
                setFeedback({ type: '', text: '' });
              }}
              disabled={uploading}
            >
              <Link2 size={15} aria-hidden="true" />
              <span>YouTube / Google Drive Link</span>
            </button>
          </div>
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

        <form
          onSubmit={uploadMode === 'file' ? handleFileUpload : handleAddLink}
          style={{ marginBlockStart: '1.1rem' }}
          noValidate
        >
          <div className="admin-detail-grid" style={{ marginBlockStart: 0 }}>
            <div className="form-group">
              <label htmlFor="video-title" className="form-label">
                Video Title <span className="required-mark">*</span>
              </label>
              <input
                id="video-title"
                type="text"
                className="form-control"
                placeholder="e.g. Morning 1600m Running Practice"
                maxLength={140}
                required
                disabled={uploading}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="video-caption" className="form-label">
                Short Caption (Optional)
              </label>
              <input
                id="video-caption"
                type="text"
                className="form-control"
                placeholder="e.g. Police & Army batch ground training highlight"
                maxLength={300}
                disabled={uploading}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>
          </div>

          {uploadMode === 'file' ? (
            <div className="form-group">
              <span className="form-label">
                Select Video File (MP4, MOV, WebM, MKV — max 50 MB) <span className="required-mark">*</span>
              </span>
              <input
                ref={fileInputRef}
                id="video-file-input"
                type="file"
                accept="video/*,.mp4,.mov,.webm,.m4v,.mkv,.3gp"
                className="visually-hidden"
                disabled={uploading}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="upload-dropzone"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!uploading) {
                    acceptSelectedFile(e.dataTransfer.files?.[0]);
                  }
                }}
              >
                <Film size={24} color="var(--navy)" aria-hidden="true" />
                <div style={{ textAlign: 'start' }}>
                  <strong>
                    {selectedFile ? selectedFile.name : 'Tap or drag a video from phone or PC'}
                  </strong>
                  <span>
                    {selectedFile
                      ? `${formatBytes(selectedFile.size)} · Ready to upload`
                      : 'Supports MP4, MOV, WebM, MKV, 3GP up to 50 MB'}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="video-url-input" className="form-label">
                YouTube, Google Drive, Vimeo, or Direct Video URL <span className="required-mark">*</span>
              </label>
              <input
                id="video-url-input"
                type="url"
                className="form-control"
                placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/.../view"
                required
                disabled={uploading}
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
              />
            </div>
          )}

          {uploading && uploadMode === 'file' && (
            <div className="upload-progress-wrap" role="status" aria-live="polite">
              <div className="upload-progress-label">
                <span>Uploading video...</span>
                <strong>{progress}%</strong>
              </div>
              <div className="upload-progress-track">
                <div className="upload-progress-fill" style={{ inlineSize: `${progress}%` }} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploadMode === 'file' ? (
                <Upload size={17} aria-hidden="true" />
              ) : (
                <Link2 size={17} aria-hidden="true" />
              )}
              <span>
                {uploading
                  ? uploadMode === 'file'
                    ? `Uploading (${progress}%)...`
                    : 'Saving...'
                  : uploadMode === 'file'
                    ? 'Upload Video'
                    : 'Add Video Link'}
              </span>
            </button>

            {uploading && uploadMode === 'file' && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => abortRef.current?.abort()}
              >
                <X size={16} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBlockEnd: '1rem' }}>
          <Video size={20} color="var(--navy)" aria-hidden="true" />
          <h3 style={{ margin: 0, color: 'var(--navy)' }}>
            Published Academy Videos ({readyVideos.length})
          </h3>
        </div>

        {readyVideos.length === 0 ? (
          <div className="video-empty-box">
            No videos uploaded yet. Upload a video above and it will appear automatically on the website.
          </div>
        ) : (
          <div className="admin-videos-grid">
            {readyVideos.map((video) => (
              <article key={video.id} className="video-item-card">
                <div className="video-player-frame">
                  {video.embedUrl ? (
                    <iframe
                      src={video.embedUrl}
                      title={video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  ) : (
                    <video
                      controls
                      preload="metadata"
                      playsInline
                      src={
                        video.sourceType === 'upload'
                          ? getVideoStreamUrl(video.id)
                          : video.url
                      }
                    />
                  )}
                </div>

                <div className="video-meta">
                  <div className="video-meta-top">
                    <h4>{video.title}</h4>
                    <span className="status-badge status-New">
                      {video.sourceType === 'upload'
                        ? formatBytes(video.fileSize)
                        : video.sourceType === 'youtube'
                          ? 'YouTube'
                          : video.embedUrl
                            ? 'Embedded Video'
                            : 'Video Link'}
                    </span>
                  </div>
                  {video.caption && <p>{video.caption}</p>}

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={deletingId === video.id}
                    onClick={() => handleDelete(video.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{deletingId === video.id ? 'Deleting...' : 'Delete Video'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
