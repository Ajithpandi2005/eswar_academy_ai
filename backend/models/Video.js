import { cleanString } from '../utils/sanitize.js';

export const VIDEOS_COLLECTION = 'academy_videos';
export const VIDEO_CHUNKS_COLLECTION = 'academy_video_chunks';
export const CHUNK_SIZE_BYTES = 640 * 1024; // 640 KB binary (~874 KB base64 per Firestore doc)
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB max direct video upload

const EXTENSION_TO_MIME = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  ogg: 'video/ogg',
  ogv: 'video/ogg',
  mkv: 'video/x-matroska',
  '3gp': 'video/3gpp',
  avi: 'video/x-msvideo',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
};

export function resolveVideoMimeType(rawMime = '', fileName = '') {
  const cleanMime = String(rawMime || '').split(';')[0].trim().toLowerCase();
  if (cleanMime.startsWith('video/')) {
    return cleanMime;
  }

  const ext = String(fileName || '').split('.').pop().trim().toLowerCase();
  if (ext && EXTENSION_TO_MIME[ext]) {
    return EXTENSION_TO_MIME[ext];
  }

  return '';
}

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

export function extractGoogleDriveEmbedUrl(rawUrl = '') {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'drive.google.com') return null;

    const pathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const id = pathMatch?.[1] || parsed.searchParams.get('id');
    return id ? `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview` : null;
  } catch {
    return null;
  }
}

export function extractVimeoEmbedUrl(rawUrl = '') {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;

    const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
    const id = match?.[1];
    return id ? `https://player.vimeo.com/video/${encodeURIComponent(id)}` : null;
  } catch {
    return null;
  }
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

  const gdriveEmbed = extractGoogleDriveEmbedUrl(trimmed);
  if (gdriveEmbed) {
    return {
      sourceType: 'embed',
      url: trimmed,
      embedUrl: gdriveEmbed,
    };
  }

  const vimeoEmbed = extractVimeoEmbedUrl(trimmed);
  if (vimeoEmbed) {
    return {
      sourceType: 'embed',
      url: trimmed,
      embedUrl: vimeoEmbed,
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
