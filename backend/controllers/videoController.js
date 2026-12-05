import { store } from '../config/store.js';
import { cleanString } from '../utils/sanitize.js';
import {
  ALLOWED_VIDEO_MIME_TYPES,
  CHUNK_SIZE_BYTES,
  MAX_UPLOAD_BYTES,
  normalizeExternalVideoUrl,
} from '../models/Video.js';

const MAX_STREAM_WINDOW_BYTES = 3 * CHUNK_SIZE_BYTES; // 1.5 MB per HTTP 206 window

export async function getPublicVideos(_req, res) {
  try {
    const videos = await store.listVideos({ includePending: false });
    return res.json({ videos });
  } catch (err) {
    console.error('[Videos] Public list failed:', err);
    return res.status(500).json({ error: 'Unable to load academy videos.' });
  }
}

export async function getAdminVideos(_req, res) {
  try {
    const videos = await store.listVideos({ includePending: true });
    return res.json({ videos });
  } catch (err) {
    console.error('[Videos] Admin list failed:', err);
    return res.status(500).json({ error: 'Unable to load admin videos.' });
  }
}

export async function addExternalVideo(req, res) {
  try {
    const { title = '', caption = '', url = '' } = req.body || {};
    const cleanTitle = cleanString(title, 140);
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Please enter a video title.' });
    }

    const normalized = normalizeExternalVideoUrl(url);
    if (!normalized) {
      return res.status(400).json({
        error: 'Please enter a valid YouTube link or direct http/https video URL.',
      });
    }

    const video = await store.createVideo({
      title: cleanTitle,
      caption: cleanString(caption, 300),
      sourceType: normalized.sourceType,
      url: normalized.url,
      embedUrl: normalized.embedUrl,
      status: 'ready',
    });

    return res.status(201).json({ video });
  } catch (err) {
    console.error('[Videos] Add external video failed:', err);
    return res.status(500).json({ error: 'Unable to save video link.' });
  }
}

export async function initVideoUpload(req, res) {
  try {
    const {
      title = '',
      caption = '',
      fileName = '',
      mimeType = '',
      fileSize = 0,
      totalChunks = 0,
    } = req.body || {};

    const cleanTitle = cleanString(title, 140);
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Please enter a video title.' });
    }

    const cleanMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_VIDEO_MIME_TYPES.has(cleanMime)) {
      return res.status(400).json({
        error: 'Unsupported video format. Please upload MP4, WebM, MOV, or OGG video.',
      });
    }

    const numericSize = Number(fileSize);
    if (!Number.isFinite(numericSize) || numericSize <= 0) {
      return res.status(400).json({ error: 'Selected video file is empty.' });
    }
    if (numericSize > MAX_UPLOAD_BYTES) {
      return res.status(400).json({
        error: 'Video file exceeds 25 MB direct upload limit. For larger files, use the Video URL / YouTube tab.',
      });
    }

    const expectedChunks = Math.ceil(numericSize / CHUNK_SIZE_BYTES);
    if (Number(totalChunks) !== expectedChunks) {
      return res.status(400).json({ error: 'Invalid chunk count for file size.' });
    }

    const video = await store.createVideo({
      title: cleanTitle,
      caption: cleanString(caption, 300),
      sourceType: 'upload',
      mimeType: cleanMime,
      fileName: cleanString(fileName, 160),
      fileSize: numericSize,
      totalChunks: expectedChunks,
      status: 'uploading',
    });

    return res.status(201).json({
      video,
      chunkSize: CHUNK_SIZE_BYTES,
    });
  } catch (err) {
    console.error('[Videos] Init upload failed:', err);
    return res.status(500).json({ error: 'Unable to start video upload.' });
  }
}

export async function uploadVideoChunk(req, res) {
  try {
    const { id } = req.params;
    const { index, dataBase64 } = req.body || {};

    const video = await store.getVideoById(id);
    if (!video || video.sourceType !== 'upload') {
      return res.status(404).json({ error: 'Video upload session not found.' });
    }

    const chunkIdx = Number(index);
    if (!Number.isInteger(chunkIdx) || chunkIdx < 0 || chunkIdx >= video.totalChunks) {
      return res.status(400).json({ error: 'Invalid video chunk index.' });
    }

    if (typeof dataBase64 !== 'string' || !dataBase64) {
      return res.status(400).json({ error: 'Missing video chunk data.' });
    }

    const buf = Buffer.from(dataBase64, 'base64');
    if (buf.length === 0 || buf.length > CHUNK_SIZE_BYTES + 64) {
      return res.status(400).json({ error: 'Invalid video chunk size.' });
    }

    await store.saveVideoChunk(id, chunkIdx, dataBase64);
    return res.json({ ok: true, index: chunkIdx });
  } catch (err) {
    console.error('[Videos] Upload chunk failed:', err);
    return res.status(500).json({ error: 'Unable to upload video chunk.' });
  }
}

export async function completeVideoUpload(req, res) {
  try {
    const { id } = req.params;
    const video = await store.getVideoById(id);
    if (!video || video.sourceType !== 'upload') {
      return res.status(404).json({ error: 'Video upload session not found.' });
    }

    const updated = await store.completeVideoUpload(id);
    return res.json({ video: updated });
  } catch (err) {
    console.error('[Videos] Complete upload failed:', err);
    return res.status(500).json({ error: 'Unable to finalize video upload.' });
  }
}

export async function deleteAdminVideo(req, res) {
  try {
    const { id } = req.params;
    const deleted = await store.deleteVideo(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Video not found.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('[Videos] Delete failed:', err);
    return res.status(500).json({ error: 'Unable to delete video.' });
  }
}

export async function streamUploadedVideo(req, res) {
  try {
    const { id } = req.params;
    const video = await store.getVideoById(id);

    if (!video || video.sourceType !== 'upload' || video.status !== 'ready') {
      return res.status(404).json({ error: 'Video not found.' });
    }

    const fileSize = Number(video.fileSize) || 0;
    const totalChunks = Number(video.totalChunks) || 0;
    const contentType = video.mimeType || 'video/mp4';

    if (!fileSize || !totalChunks) {
      return res.status(404).json({ error: 'Video data unavailable.' });
    }

    if (req.method === 'HEAD') {
      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      });
      return res.end();
    }

    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).end();
      }

      const start = match[1] ? Number(match[1]) : 0;
      const requestedEnd = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
      const end = Math.min(requestedEnd, start + MAX_STREAM_WINDOW_BYTES - 1, fileSize - 1);

      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= fileSize) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).end();
      }

      const firstChunk = Math.floor(start / CHUNK_SIZE_BYTES);
      const lastChunk = Math.floor(end / CHUNK_SIZE_BYTES);
      const indices = [];
      for (let i = firstChunk; i <= lastChunk; i += 1) {
        indices.push(i);
      }

      const buffers = await Promise.all(
        indices.map((idx) => store.getVideoChunkBuffer(id, idx))
      );

      if (buffers.some((b) => !b)) {
        return res.status(404).json({ error: 'Video chunk missing.' });
      }

      const combined = Buffer.concat(buffers);
      const offsetInFirst = start - firstChunk * CHUNK_SIZE_BYTES;
      const slice = combined.subarray(offsetInFirst, offsetInFirst + (end - start + 1));

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': slice.length,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      });
      return res.end(slice);
    }

    // No Range header: stream chunk-by-chunk (capped safely if small, chunked otherwise)
    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    });

    for (let i = 0; i < totalChunks; i += 1) {
      const buf = await store.getVideoChunkBuffer(id, i);
      if (!buf) {
        return res.end();
      }
      res.write(buf);
    }
    return res.end();
  } catch (err) {
    console.error('[Videos] Stream failed:', err);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Unable to stream video.' });
    }
    return res.end();
  }
}
