import { useState } from 'react';
import {
  MapPin,
  Clock,
  Phone,
  FileText,
  ExternalLink,
  Navigation,
  UserCheck,
  CheckCircle2,
  Sparkles,
  Copy,
  Check,
  Video,
} from 'lucide-react';
import { getVideoStreamUrl } from '../services/api.js';

export default function AboutLocationSection({ settings, videos = [], language, t }) {
  const [copied, setCopied] = useState(false);

  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';
  const faqs = Array.isArray(settings?.faqs) ? settings.faqs : [];
  const chips = t.academySpotlightChips || [];

  const mapQuery = [settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY', settings?.address]
    .filter(Boolean)
    .join(', ');
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

  async function handleCopyMapLink() {
    try {
      await navigator.clipboard.writeText(googleMapsUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; ignore gracefully
    }
  }

  const detailItems = [
    {
      icon: MapPin,
      label: t.labelAddress,
      value: settings?.address,
      fallback: t.toBeConfirmed,
      accent: 'detail-accent-gold',
    },
    {
      icon: Navigation,
      label: t.labelLandmark,
      value: settings?.landmark,
      fallback: t.toBeConfirmed,
      accent: 'detail-accent-navy',
    },
    {
      icon: Clock,
      label: t.labelHours,
      value: settings?.openingHours,
      fallback: t.toBeConfirmed,
      accent: 'detail-accent-olive',
    },
    {
      icon: Phone,
      label: t.labelWhatsApp,
      value: settings?.whatsappNumber,
      fallback: t.whatsappPending,
      accent: 'detail-accent-teal',
    },
    {
      icon: UserCheck,
      label: t.labelSupport,
      value: settings?.humanSupportContact,
      fallback: t.toBeConfirmed,
      accent: 'detail-accent-crimson',
    },
    {
      icon: FileText,
      label: t.labelAdmission,
      value: settings?.admissionProcess,
      fallback: t.toBeConfirmed,
      accent: 'detail-accent-navy',
    },
  ];

  return (
    <section id="location" className="section section-alt">
      <div className="container">
        <div className="section-head reveal-block">
          <h2>{t.locationHeading}</h2>
          <p>{t.locationSubheading}</p>
        </div>

        {/* Highlighted Academy Identity Spotlight */}
        <div className="academy-spotlight-bar reveal-block">
          <div className="spotlight-identity">
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy Crest"
              width="60"
              height="60"
              loading="lazy"
              className="academy-logo"
              style={{ inlineSize: '60px', blockSize: '60px' }}
            />
            <div>
              <div className="spotlight-kicker">
                <Sparkles size={14} aria-hidden="true" />
                <span>{t.cardLocationTitle}</span>
              </div>
              <h3>{settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}</h3>
            </div>
          </div>

          <div className="spotlight-chips">
            {chips.map((chip) => (
              <span key={chip} className="spotlight-chip badge-3d badge-3d-navy">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{chip}</span>
              </span>
            ))}
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <ExternalLink size={17} aria-hidden="true" />
            <span>{t.openGoogleMaps}</span>
          </a>
        </div>

        <div className="info-grid">
          <div className="panel-card academy-details-panel reveal-card reveal-left">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>{t.cardLocationTitle}</h3>

            {/* Verified Google Maps Pin Highlight */}
            <div className="map-pin-highlight">
              <div className="map-pin-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span className="detail-icon-badge detail-accent-crimson" aria-hidden="true">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', color: 'var(--navy)' }}>
                      {t.labelMapLink}
                    </strong>
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="map-pin-url"
                    >
                      {googleMapsUrl}
                    </a>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleCopyMapLink}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? t.copiedMapLink : t.copyMapLink}</span>
                  </button>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-olive btn-sm"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>Maps</span>
                  </a>
                </div>
              </div>

              <div className="map-embed-wrap">
                <iframe
                  title={t.mapPreviewTitle}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>

            <div className="academy-details-grid">
              {detailItems.map((item) => {
                const Icon = item.icon;
                const isConfirmed = Boolean(item.value);
                return (
                  <div
                    key={item.label}
                    className={`detail-highlight-card ${isConfirmed ? 'detail-confirmed' : ''}`}
                  >
                    <div className="detail-card-top">
                      <span className={`detail-icon-badge ${item.accent}`} aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <span
                        className={`detail-status-tag ${
                          isConfirmed ? 'tag-confirmed' : 'tag-pending'
                        }`}
                      >
                        {isConfirmed ? t.statusConfirmed : t.statusPending}
                      </span>
                    </div>
                    <strong>{item.label}</strong>
                    <span className={isConfirmed ? 'detail-val' : 'unconfirmed-pill'}>
                      {item.value || item.fallback}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="info-right-stack">
            <div className="panel-card reveal-card reveal-right">
              <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>{t.faqHeading}</h3>
              <div className="faq-list">
                {faqs.length === 0 ? (
                  <p className="unconfirmed-pill">{t.toBeConfirmed}</p>
                ) : (
                  faqs.map((faq) => {
                    const q =
                      language === 'Tamil' && faq.questionTa
                        ? faq.questionTa
                        : faq.questionEn;
                    const a =
                      language === 'Tamil' && faq.answerTa ? faq.answerTa : faq.answerEn;
                    return (
                      <details key={faq.id} className="faq-item">
                        <summary>{q}</summary>
                        <p>{a}</p>
                      </details>
                    );
                  })
                )}
              </div>
            </div>

            {/* Academy Videos Gallery — fills right column under FAQs */}
            <div className="panel-card academy-videos-panel reveal-card reveal-right">
              <div className="videos-panel-head">
                <span className="detail-icon-badge detail-accent-crimson" aria-hidden="true">
                  <Video size={18} />
                </span>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--navy)' }}>{t.videosHeading}</h3>
                </div>
              </div>

              {videos.length === 0 ? (
                <div className="video-empty-box">{t.videosEmptyNote}</div>
              ) : (
                <div className="video-gallery-list">
                  {videos.map((video) => (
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
                        <h4>{video.title}</h4>
                        {video.caption && <p>{video.caption}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
