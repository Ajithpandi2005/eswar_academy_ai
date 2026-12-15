import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout.jsx';
import EnquiryFormSection from '../components/EnquiryFormSection.jsx';
import WhatsAppChatWidget from '../components/WhatsAppChatWidget.jsx';

export default function EnquiryPage({
  settings,
  language,
  onToggleLanguage,
  t,
  selectedFormCourse,
  onOpenAdmin,
  onBackToSite,
  onNavigateSection,
  onOpenEnquiry,
  onOpenAboutCoach,
}) {
  const [chatOpen, setChatOpen] = useState(false);

  const googleMapsUrl =
    settings?.googleMapsUrl || 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6';

  return (
    <PublicLayout
      settings={settings}
      language={language}
      onToggleLanguage={onToggleLanguage}
      t={t}
      currentView="enquiry"
      onOpenAdmin={onOpenAdmin}
      onOpenEnquiry={onOpenEnquiry}
      onOpenAboutCoach={onOpenAboutCoach}
      onNavigateSection={onNavigateSection}
    >
      <section className="enquiry-page-hero">
        <div className="container enquiry-page-hero-inner">
          <button
            type="button"
            className="btn btn-secondary btn-sm enquiry-back-btn"
            onClick={onBackToSite}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t.enquiryBackHome}</span>
          </button>

          <div className="enquiry-hero-title-row">
            <img
              src="/eswar-logo.png"
              alt="Eswar Army Academy Logo"
              width="68"
              height="68"
              className="academy-logo academy-logo-hero"
            />
            <div>
              <div className="badge-3d badge-3d-gold" style={{ marginBlockEnd: '0.55rem' }}>
                <Sparkles size={14} aria-hidden="true" />
                <span>{t.enquiryPageBadge}</span>
              </div>
              <h1>{t.enquiryHeading}</h1>
              <p className="enquiry-page-subtitle">{t.enquirySubheading}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="enquiry" className="section enquiry-section-highlight enquiry-page-main">
        <div className="container enquiry-page-grid">
          <div className="enquiry-page-form-col">
            <EnquiryFormSection
              language={language}
              t={t}
              preselectedCourse={selectedFormCourse}
              embeddedInPage
            />
          </div>

          <aside className="enquiry-page-side-col" aria-label={t.enquirySideTitle}>
            <div className="enquiry-side-card">
              <div className="enquiry-side-card-head">
                <ShieldCheck size={20} aria-hidden="true" />
                <h2>{t.enquirySideTitle}</h2>
              </div>

              <p className="enquiry-dual-note">{t.aboutPhysicalAcademicLine}</p>

              <ul className="enquiry-side-list">
                {(t.enquirySidePoints || []).map((point) => (
                  <li key={point}>
                    <CheckCircle2 size={17} aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="enquiry-side-card enquiry-side-contact-card">
              <h3>{t.enquiryDirectContactTitle}</h3>

              {settings?.address && (
                <p className="enquiry-side-meta">
                  <strong>{t.labelAddress}:</strong> {settings.address}
                </p>
              )}

              {settings?.openingHours && (
                <p className="enquiry-side-meta">
                  <strong>{t.labelHours}:</strong> {settings.openingHours}
                </p>
              )}

              {settings?.humanSupportContact && (
                <p className="enquiry-side-meta">
                  <Phone size={15} aria-hidden="true" />{' '}
                  <strong>{settings.humanSupportContact}</strong>
                </p>
              )}

              <div className="enquiry-side-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setChatOpen(true)}
                >
                  <MessageSquare size={15} aria-hidden="true" />
                  <span>{t.heroPrimaryCta}</span>
                </button>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <MapPin size={15} aria-hidden="true" />
                  <span>{t.heroMapCta}</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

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
