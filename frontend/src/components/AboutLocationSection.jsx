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
  Copy,
  Check,
  Video,
} from 'lucide-react';
import { getVideoStreamUrl } from '../services/api.js';
import EnquiryFormSection from './EnquiryFormSection.jsx';

export default function AboutLocationSection({
  settings,
  videos = [],
  language = 'English',
  t,
  selectedCourse,
}) {
  const [copied, setCopied] = useState(false);

  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';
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
    },
    {
      icon: Navigation,
      label: t.labelLandmark,
      value: settings?.landmark,
      fallback: t.toBeConfirmed,
    },
    {
      icon: Clock,
      label: t.labelHours,
      value: settings?.openingHours,
      fallback: t.toBeConfirmed,
    },
    {
      icon: Phone,
      label: t.labelWhatsApp,
      value: settings?.whatsappNumber,
      fallback: t.whatsappPending,
    },
    {
      icon: UserCheck,
      label: t.labelSupport,
      value: settings?.humanSupportContact,
      fallback: t.toBeConfirmed,
    },
    {
      icon: FileText,
      label: t.labelAdmission,
      value: settings?.admissionProcess,
      fallback: t.toBeConfirmed,
    },
  ];

  return (
    <section id="location" className="section section-alt">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <MapPin size={13} aria-hidden="true" />
            <span>{t.enquiryPageBadge || t.cardLocationTitle}</span>
          </span>
          <h2>{t.locationHeading}</h2>
          <p>{t.locationSubheading}</p>
        </div>

        {/* Clean Two-Column Storytelling Finale: Left Location/Contact, Right Embedded Enquiry Form */}
        <div className="location-enquiry-grid">
          <div className="panel-card academy-details-panel reveal-card reveal-left">
            <div className="academy-location-header">
              <div className="spotlight-identity">
                <img
                  src="/eswar-logo.png"
                  alt="Eswar Army Academy Crest"
                  width="52"
                  height="52"
                  loading="lazy"
                  className="academy-logo"
                  style={{ inlineSize: '52px', blockSize: '52px' }}
                />
                <div>
                  <span className="section-eyebrow" style={{ marginBlockEnd: '0.25rem' }}>
                    {t.cardLocationTitle}
                  </span>
                  <h3 style={{ margin: 0, color: 'var(--color-primary)' }}>
                    {settings?.academyName || 'ESWAR ARMY AND POLICE ACADEMY'}
                  </h3>
                </div>
              </div>

              {chips.length > 0 && (
                <div className="spotlight-chips-inline">
                  {chips.map((chip) => (
                    <span key={chip} className="location-chip-tag">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>{chip}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="map-pin-highlight">
              <div className="map-pin-header">
                <div className="map-pin-meta">
                  <span className="detail-icon-badge" aria-hidden="true">
                    <MapPin size={17} />
                  </span>
                  <div style={{ minInlineSize: 0 }}>
                    <strong style={{ display: 'block', color: 'var(--color-primary)' }}>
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

                <div className="map-pin-actions">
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
                    className="btn btn-primary btn-sm"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>{t.openGoogleMaps}</span>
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
                      <span className="detail-icon-badge" aria-hidden="true">
                        <Icon size={16} />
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

          <div id="enquiry" className="home-enquiry-col reveal-card reveal-right">
            <EnquiryFormSection
              language={language}
              t={t}
              preselectedCourse={selectedCourse}
              embeddedInPage
            />
          </div>
        </div>

        {/* Admin-managed Academy Training Videos */}
        <div className="facilities-videos-block reveal-block">
          <div className="facilities-videos-head">
            <span className="section-eyebrow">
              <Video size={13} aria-hidden="true" />
              <span>{language === 'Tamil' ? 'காணொளித் தொகுப்பு' : 'Academy Media'}</span>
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
