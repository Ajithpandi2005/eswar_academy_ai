import { useEffect, useState } from 'react';
import { Activity, Award, BookOpen, ClipboardList, MessageSquare, ShieldCheck, Users } from 'lucide-react';

function AnimatedCount({ target, suffix = '' }) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || target <= 0) {
      setValue(target);
      return undefined;
    }

    let frameId = 0;
    const duration = 900;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.max(1, Math.round(target * eased)));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [target]);

  return (
    <>
      {value}
      {suffix}
    </>
  );
}

export default function Hero({ settings, language = 'English', t, onOpenChat, onOpenEnquiry }) {
  const isTamil = language === 'Tamil';
  const yearsActive = Math.max(1, new Date().getFullYear() - 2016);
  const optionalVideoUrl = settings?.heroVideoUrl?.trim();
  const isDirectVideo =
    Boolean(optionalVideoUrl) && /\.(mp4|webm|ogg)(\?.*)?$/i.test(optionalVideoUrl);

  return (
    <section id="top" className="hero hero-cinematic">
      <div className="hero-media-layer" aria-hidden="true">
        {isDirectVideo ? (
          <video
            className="hero-bg-video"
            autoPlay
            muted
            loop
            playsInline
            poster="/academy-banner.jpg"
            width="1600"
            height="900"
          >
            <source src={optionalVideoUrl} type="video/mp4" />
          </video>
        ) : (
          <img
            src="/academy-banner.jpg"
            alt=""
            width="1600"
            height="900"
            fetchpriority="high"
            className="hero-bg-photo"
          />
        )}
        <div className="hero-scrim" />
      </div>

      <div className="container hero-stage">
        <div className="hero-content">
          <div className="hero-meta-row">
            <span className="section-eyebrow section-eyebrow-light">
              {settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'} ·{' '}
              {isTamil ? '2016 முதல்' : 'SINCE 2016'}
            </span>
            <span
              className={`hero-ai-pill ${settings?.chatbotEnabled ? 'is-online' : 'is-paused'}`}
            >
              <span className="hero-ai-dot" aria-hidden="true" />
              <span>
                {t.chatbotTitle}: {settings?.chatbotEnabled ? 'Online' : 'Paused'}
              </span>
            </span>
          </div>

          <h1 className="hero-title">{t.heroTitle}</h1>
          <p className="hero-dual-support">{t.heroSupportLine}</p>
          <p className="hero-subtitle">{t.heroSubtitle}</p>

          <div className="hero-track-chips" aria-label={t.bodyMindHeading}>
            <span className="hero-track-chip">
              <Activity size={14} aria-hidden="true" />
              <span>{t.chipPhysicalTraining}</span>
            </span>
            <span className="hero-track-chip">
              <BookOpen size={14} aria-hidden="true" />
              <span>{t.chipAcademicCoaching}</span>
            </span>
          </div>

          <div className="hero-actions">
            <a
              href="#/enquiry"
              className="btn btn-primary hero-cta-btn"
              onClick={(e) => {
                if (onOpenEnquiry) {
                  e.preventDefault();
                  onOpenEnquiry();
                }
              }}
            >
              <ClipboardList size={18} aria-hidden="true" />
              <span>{t.heroSecondaryCta}</span>
            </a>

            <button
              type="button"
              className="btn btn-secondary hero-cta-btn"
              onClick={() => onOpenChat()}
            >
              <MessageSquare size={18} aria-hidden="true" />
              <span>{t.heroPrimaryCta}</span>
            </button>
          </div>

          <div className="hero-trust-stats" role="list" aria-label={isTamil ? 'அகாடமி விவரங்கள்' : 'Academy Highlights'}>
            <div className="hero-stat-item" role="listitem">
              <div className="hero-stat-value">
                <AnimatedCount target={yearsActive} suffix="+" />
              </div>
              <div className="hero-stat-label">
                {isTamil ? 'ஆண்டுகள் அனுபவம் (2016 முதல்)' : 'Years of Training (Since 2016)'}
              </div>
            </div>

            <div className="hero-stat-item" role="listitem">
              <div className="hero-stat-value">
                <AnimatedCount target={3} />
              </div>
              <div className="hero-stat-label">
                {isTamil ? 'முதன்மைப் பயிற்சிப் பிரிவுகள்' : 'Programmes · Police · Army · SSC'}
              </div>
            </div>

            <div className="hero-stat-item is-placeholder" role="listitem">
              <div className="hero-stat-value">
                <Users size={18} aria-hidden="true" />
                <span>{isTamil ? '[எண்ணிக்கை சேர்க்க]' : '[Placeholder]'}</span>
              </div>
              <div className="hero-stat-label">
                {isTamil ? 'பயிற்சி பெற்ற மாணவர்கள் (நிரப்ப வேண்டும்)' : 'Students Trained (To be updated)'}
              </div>
            </div>

            <div className="hero-stat-item is-placeholder" role="listitem">
              <div className="hero-stat-value">
                <Award size={18} aria-hidden="true" />
                <span>{isTamil ? '[தேர்ச்சி எண்ணிக்கை]' : '[Placeholder]'}</span>
              </div>
              <div className="hero-stat-label">
                {isTamil ? 'தேர்வான வீரர்கள் (நிரப்ப வேண்டும்)' : 'Verified Selections (To be updated)'}
              </div>
            </div>
          </div>

          <p className="hero-transparency-note">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{t.trustNote}</span>
          </p>
        </div>

        <div className="hero-emblem-showcase">
          <div className="hero-emblem-ring">
            <img
              src="/eswar-logo.png"
              alt="ESWAR ARMY AND POLICE ACADEMY Official Crest"
              width="460"
              height="460"
              fetchpriority="high"
              className="hero-emblem-img"
            />
          </div>
        </div>
      </div>
      <div className="tricolour-hairline" aria-hidden="true" />
    </section>
  );
}
