import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Maximize2,
  MessageSquare,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout.jsx';
import WhatsAppChatWidget from '../components/WhatsAppChatWidget.jsx';

export default function AboutCoachPage({
  settings,
  language,
  onToggleLanguage,
  t,
  onOpenAdmin,
  onBackToSite,
  onNavigateSection,
  onOpenEnquiry,
  onOpenAboutCoach,
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const dialogRef = useRef(null);

  const galleryItems = t.aboutCoachGalleryItems || [];
  const highlights = t.aboutCoachHighlights || [];
  const activePhoto =
    lightboxIdx !== null && galleryItems[lightboxIdx] ? galleryItems[lightboxIdx] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxIdx !== null && !dialog.open) {
      dialog.showModal();
    } else if (lightboxIdx === null && dialog.open) {
      dialog.close();
    }
  }, [lightboxIdx]);

  function handleDialogClose() {
    setLightboxIdx(null);
  }

  function showPrevPhoto() {
    if (galleryItems.length === 0) return;
    setLightboxIdx((prev) => (prev === 0 ? galleryItems.length - 1 : prev - 1));
  }

  function showNextPhoto() {
    if (galleryItems.length === 0) return;
    setLightboxIdx((prev) => (prev + 1) % galleryItems.length);
  }

  return (
    <PublicLayout
      settings={settings}
      language={language}
      onToggleLanguage={onToggleLanguage}
      t={t}
      currentView="about-coach"
      onOpenAdmin={onOpenAdmin}
      onOpenEnquiry={onOpenEnquiry}
      onOpenAboutCoach={onOpenAboutCoach}
      onNavigateSection={onNavigateSection}
    >
      <div className="about-coach-stage">
        {/* Layered 2D Tactical Graphic Design Backdrop */}
        <div className="coach-graphic-backdrop" aria-hidden="true">
          <div className="coach-graphic-grid" />
          <div className="coach-graphic-orb coach-graphic-orb-gold" />
          <div className="coach-graphic-orb coach-graphic-orb-emerald" />
          <div className="coach-graphic-ring coach-graphic-ring-outer" />
          <div className="coach-graphic-ring coach-graphic-ring-inner" />
          <img
            src="/eswar-logo.png"
            alt=""
            className="coach-graphic-crest-watermark"
          />
        </div>

        <div className="container about-coach-content">
          <div className="coach-page-topbar">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onBackToSite}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{t.enquiryBackHome}</span>
            </button>

            <div className="badge-3d badge-3d-gold">
              <Sparkles size={14} aria-hidden="true" />
              <span>{t.aboutCoachPageBadge}</span>
            </div>
          </div>

          {/* Split Hero: Left Standing Portrait As-Is + Right Clear Coach Details */}
          <section className="coach-profile-split" aria-labelledby="about-coach-heading">
            <figure className="coach-left-portrait-card">
              <div className="coach-portrait-3d-frame">
                <img
                  src="/coach/coach-profile-full.jpg"
                  alt={t.footerCoachName}
                  width="647"
                  height="993"
                  className="coach-full-portrait-img"
                />
                <div className="coach-portrait-overlay-tag">
                  <Shield size={15} aria-hidden="true" />
                  <span>{t.footerCoachRole}</span>
                </div>
              </div>
            </figure>

            <div className="coach-right-details-card">
              <div className="coach-details-badge-row">
                <span className="badge-3d badge-3d-crimson">
                  <Award size={14} aria-hidden="true" />
                  <span>ESWAR ARMY AND POLICE ACADEMY · 2016</span>
                </span>
              </div>

              <h1 id="about-coach-heading">{t.aboutCoachTitle}</h1>
              <p className="coach-details-subtitle">{t.aboutCoachSubtitle}</p>
              <p className="coach-dual-note">{t.aboutPhysicalAcademicLine}</p>

              <div className="coach-story-box">
                <p>{t.aboutCoachStoryP1}</p>
                <p>{t.aboutCoachStoryP2}</p>
              </div>

              <div className="coach-highlights-grid">
                {highlights.map((item) => (
                  <div key={item.label} className="coach-highlight-tile">
                    <span className="coach-highlight-label">{item.label}</span>
                    <strong className="coach-highlight-val">{item.value}</strong>
                  </div>
                ))}
              </div>

              <blockquote className="coach-motto-quote">{t.aboutCoachMotto}</blockquote>

              <div className="coach-profile-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenEnquiry?.('Army')}
                >
                  <ClipboardList size={18} aria-hidden="true" />
                  <span>{t.heroSecondaryCta}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setChatOpen(true)}
                >
                  <MessageSquare size={18} aria-hidden="true" />
                  <span>{t.heroPrimaryCta}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Indian Army Service & Training 4K Gallery */}
          <section className="coach-gallery-section" aria-labelledby="army-gallery-heading">
            <div className="coach-gallery-head">
              <div>
                <div className="badge-3d badge-3d-gold" style={{ marginBlockEnd: '0.65rem' }}>
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{t.aboutCoachGalleryBadge}</span>
                </div>
                <h2 id="army-gallery-heading">{t.aboutCoachGalleryHeading}</h2>
                <p>{t.aboutCoachGallerySubheading}</p>
              </div>
            </div>

            <div className="coach-army-gallery-grid">
              {galleryItems.map((photo, index) => (
                <button
                  key={photo.src}
                  type="button"
                  className="coach-gallery-card"
                  onClick={() => setLightboxIdx(index)}
                >
                  <div className="coach-gallery-media">
                    <img
                      src={photo.src}
                      alt={photo.title}
                      loading="lazy"
                      className="coach-gallery-img"
                    />
                    <span className="coach-gallery-tag">{photo.tag}</span>
                    <span className="coach-gallery-zoom-pill" aria-hidden="true">
                      <Maximize2 size={14} />
                      <span>4K</span>
                    </span>
                  </div>

                  <div className="coach-gallery-meta">
                    <h3>{photo.title}</h3>
                    <p>{photo.caption}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Interactive 4K Gallery Lightbox Dialog */}
      <dialog
        ref={dialogRef}
        className="coach-lightbox-dialog"
        closedby="any"
        aria-labelledby="coach-lightbox-title"
        onClose={handleDialogClose}
      >
        {activePhoto && (
          <div className="coach-lightbox-surface">
            <header className="coach-lightbox-header">
              <div>
                <span className="coach-lightbox-counter">
                  {lightboxIdx + 1} / {galleryItems.length} · {activePhoto.tag}
                </span>
                <h2 id="coach-lightbox-title">{activePhoto.title}</h2>
              </div>
              <button
                type="button"
                className="pillar-modal-close-btn"
                aria-label={t.pillarModalClose || 'Close'}
                autoFocus
                onClick={handleDialogClose}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            <div className="coach-lightbox-image-stage">
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                className="coach-lightbox-full-img"
              />
            </div>

            <footer className="coach-lightbox-footer">
              <p>{activePhoto.caption}</p>
              <div className="coach-lightbox-nav">
                <button type="button" className="btn btn-secondary btn-sm" onClick={showPrevPhoto}>
                  <ChevronLeft size={16} aria-hidden="true" />
                  <span>{t.aboutCoachGalleryPrev}</span>
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={showNextPhoto}>
                  <span>{t.aboutCoachGalleryNext}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </footer>
          </div>
        )}
      </dialog>

      <WhatsAppChatWidget
        isOpen={chatOpen}
        onToggle={() => setChatOpen((prev) => !prev)}
        initialPrompt=""
        onConsumeInitialPrompt={() => {}}
        language={language}
        settings={settings}
        t={t}
      />
    </PublicLayout>
  );
}
