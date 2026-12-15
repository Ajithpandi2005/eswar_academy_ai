import { Video } from 'lucide-react';
import { getVideoStreamUrl } from '../services/api.js';

export default function AcademyVideosSection({
  videos = [],
  language = 'English',
  t,
}) {
  return (
    <section id="videos" className="section section-alt">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <Video size={13} aria-hidden="true" />
            <span>{language === 'Tamil' ? 'காணொளித் தொகுப்பு' : 'Academy Media'}</span>
          </span>
          <h2>{t.videosHeading}</h2>
        </div>

        {videos.length === 0 ? (
          <div className="panel-card">
            <div className="video-empty-box">{t.videosEmptyNote}</div>
          </div>
        ) : (
          <div className="facilities-videos-grid">
            {videos.map((video) => (
              <article key={video.id} className="video-item-card reveal-card">
                <div className="video-player-frame">
                  {video.embedUrl ? (
                    <iframe
                      src={video.embedUrl}
                      title={video.title}
                      width="640"
                      height="360"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  ) : (
                    <video
                      controls
                      preload="metadata"
                      playsInline
                      width="640"
                      height="360"
                      src={
                        video.sourceType === 'upload'
                          ? getVideoStreamUrl(video.id)
                          : video.url
                      }
                    />
                  )}
                </div>
                <div className="video-meta">
                  <h4>{video.title}</h4>
                  {video.caption && <p>{video.caption}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
