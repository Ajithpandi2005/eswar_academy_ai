import { Camera, Video } from 'lucide-react';
import { getVideoStreamUrl } from '../services/api.js';

const FACILITY_ITEMS = [
  {
    src: '/pillars/track-running.jpg',
    enTitle: '1600m & Track Running Conditioning',
    taTitle: '1600 மீ & மைதான ஓட்டப் பயிற்சி',
    enCaption: 'Timed track runs, pacing drills, and rally endurance sessions.',
    taCaption: 'நேரக் கணக்கீட்டு ஓட்டப் பயிற்சி மற்றும் திறன் மேம்பாட்டு ஓட்டம்.',
  },
  {
    src: '/pillars/track-strength.jpg',
    enTitle: 'Pull-Up Bars & Upper-Body Strength',
    taTitle: 'புல்-அப்ஸ் & உடல் வலிமைப் பயிற்சி',
    enCaption: 'Structured beam balance, pull-ups, push-ups, and core stations.',
    taCaption: 'புல்-அப்ஸ், பீம் சமநிலை மற்றும் மைய உடல் வலிமைப் பயிற்சிகள்.',
  },
  {
    src: '/pillars/pillar-fitness.jpg',
    enTitle: 'Morning Ground Agility & Fitness',
    taTitle: 'காலை மைதான உடற்தகுதிப் பயிற்சி',
    enCaption: 'Group warm-ups, mobility circuits, and stamina testing.',
    taCaption: 'குழு உடற்பயிற்சி, சுறுசுறுப்பு மற்றும் சகிப்புத்தன்மைப் பயிற்சிகள்.',
  },
  {
    src: '/pillars/pillar-discipline.jpg',
    enTitle: 'Parade-Ground Discipline & Bearing',
    taTitle: 'ராணுவ ஒழுக்கம் & அணிவகுப்பு பயிற்சி',
    enCaption: 'Uniform-service posture, command response, and regimented schedule.',
    taCaption: 'சீருடைப் பணி ஒழுக்கம், நேரந்தவறாமை மற்றும் குழு ஒருங்கிணைப்பு.',
  },
  {
    src: '/location-campus-bg.jpg',
    enTitle: 'Open Outdoor Training Campus',
    taTitle: 'திறந்தவெளி மைதானப் பயிற்சி வளாகம்',
    enCaption: 'Dedicated ground environment at Sekkapatti, Batlagundu.',
    taCaption: 'செக்கபட்டி, வத்தலகுண்டு பகுதியில் அமைந்துள்ள பயிற்சி மைதானம்.',
  },
  {
    src: '/coach/coach-army-4.jpg',
    enTitle: 'Coach-Led Group Endurance Runs',
    taTitle: 'பயிற்சியாளர் தலைமையிலான குழு ஓட்டம்',
    enCaption: 'Direct on-ground supervision by Coach Eswaran from day one.',
    taCaption: 'பயிற்சியாளர் ஈஸ்வரன் நேரடி மேற்பார்வையில் நடைபெறும் பயிற்சி.',
  },
];

export default function FacilitiesGallerySection({ language = 'English', videos = [], t }) {
  const isTamil = language === 'Tamil';

  return (
    <section id="facilities" className="section facilities-section">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <Camera size={13} aria-hidden="true" />
            <span>{isTamil ? 'மைதானம் & பயிற்சிச் சூழல்' : 'Training Environment'}</span>
          </span>
          <h2>{isTamil ? 'பயிற்சி வசதிகள் & மைதானப் படங்கள்' : 'Training Facilities & Campus Gallery'}</h2>
          <p>
            {isTamil
              ? 'உடற்தகுதி, ஓட்டம், வலிமை மற்றும் எழுத்துத் தேர்வுக்கான மைதானப் பயிற்சிக் காட்சிகள்.'
              : 'Dedicated outdoor running tracks, pull-up rigs, and disciplined ground facilities in Batlagundu.'}
          </p>
        </div>

        <div className="facilities-grid">
          {FACILITY_ITEMS.map((item) => (
            <figure key={item.src} className="facility-card reveal-card">
              <div className="facility-media-wrap">
                <img
                  src={item.src}
                  alt={isTamil ? item.taTitle : item.enTitle}
                  width="640"
                  height="420"
                  loading="lazy"
                  className="facility-media-img"
                />
              </div>
              <figcaption className="facility-caption">
                <h3>{isTamil ? item.taTitle : item.enTitle}</h3>
                <p>{isTamil ? item.taCaption : item.enCaption}</p>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Academy Training Videos managed by Admin */}
        <div className="facilities-videos-block reveal-block">
          <div className="facilities-videos-head">
            <span className="section-eyebrow">
              <Video size={13} aria-hidden="true" />
              <span>{isTamil ? 'காணொளித் தொகுப்பு' : 'Academy Media'}</span>
            </span>
            <h3>{t.videosHeading}</h3>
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
      </div>
    </section>
  );
}
