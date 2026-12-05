import { cleanString } from '../utils/sanitize.js';

export const VIDEOS_COLLECTION = 'academy_videos';
export const VIDEO_CHUNKS_COLLECTION = 'academy_video_chunks';
export const CHUNK_SIZE_BYTES = 512 * 1024; // 512 KB binary (~682 KB base64 per Firestore doc)
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB max direct video upload

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-m4v',
]);

export function extractYouTubeEmbedUrl(rawUrl = '') {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const id = parsed.searchParams.get('v');
        return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
      }
      if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2];
        return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function normalizeExternalVideoUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const youtubeEmbed = extractYouTubeEmbedUrl(trimmed);
  if (youtubeEmbed) {
    return {
      sourceType: 'youtube',
      url: trimmed,
      embedUrl: youtubeEmbed,
    };
  }

  return {
    sourceType: 'url',
    url: trimmed,
    embedUrl: '',
  };
}

export function buildVideoDocument(data) {
  const now = new Date().toISOString();
  return {
    title: cleanString(data.title, 140),
    caption: cleanString(data.caption || '', 300),
    sourceType: data.sourceType || 'upload', // 'upload' | 'youtube' | 'url'
    mimeType: cleanString(data.mimeType || 'video/mp4', 80),
    fileName: cleanString(data.fileName || '', 160),
    fileSize: Number(data.fileSize) || 0,
    totalChunks: Number(data.totalChunks) || 0,
    url: cleanString(data.url || '', 600),
    embedUrl: cleanString(data.embedUrl || '', 600),
    status: data.status || 'ready', // 'uploading' | 'ready'
    createdAt: data.createdAt || now,
    updatedAt: now,
  };
}
