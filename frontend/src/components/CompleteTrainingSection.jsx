import { Activity, BookOpenCheck, ClipboardList, MessageSquare, Shield } from 'lucide-react';

export default function CompleteTrainingSection({
  t,
  onOpenEnquiry,
  onOpenChat,
}) {
  return (
    <section id="complete-training" className="section dual-training-section">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <Shield size={13} aria-hidden="true" />
            <span>{t.bodyMindEyebrow}</span>
          </span>
          <h2>{t.bodyMindHeading}</h2>
          <p>{t.bodyMindSubheading}</p>
        </div>

        <div className="dual-training-grid">
          <article className="dual-training-card reveal-card">
            <div className="dual-card-top">
              <span className="dual-card-icon" aria-hidden="true">
                <Activity size={22} />
              </span>
              <span className="dual-card-kicker">{t.chipPhysicalTraining}</span>
            </div>
            <h3>{t.bodyMindPhysicalTitle}</h3>
            <p className="dual-card-desc">{t.bodyMindPhysicalDesc}</p>
            <div className="dual-card-placeholder">
              <span className="placeholder-pill">Placeholder</span>
              <span>{t.bodyMindPhysicalPlaceholder}</span>
            </div>
          </article>

          <article className="dual-training-card reveal-card">
            <div className="dual-card-top">
              <span className="dual-card-icon" aria-hidden="true">
                <BookOpenCheck size={22} />
              </span>
              <span className="dual-card-kicker">{t.chipAcademicCoaching}</span>
            </div>
            <h3>{t.bodyMindAcademicTitle}</h3>
            <p className="dual-card-desc">{t.bodyMindAcademicDesc}</p>
            <div className="dual-card-placeholder">
              <span className="placeholder-pill">Placeholder</span>
              <span>{t.bodyMindAcademicPlaceholder}</span>
            </div>
          </article>
        </div>

        <div className="dual-connector-bar reveal-block">
          <span className="dual-connector-line" aria-hidden="true" />
          <p className="dual-connector-text">{t.bodyMindConnector}</p>
          <span className="dual-connector-line" aria-hidden="true" />
        </div>

        <div className="dual-training-actions reveal-block">
          <a
            href="#enquiry"
            className="btn btn-primary"
            onClick={(e) => {
              if (onOpenEnquiry) {
                e.preventDefault();
                onOpenEnquiry();
              }
            }}
          >
            <ClipboardList size={17} aria-hidden="true" />
            <span>{t.navEnquiry}</span>
          </a>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onOpenChat?.()}
          >
            <MessageSquare size={17} aria-hidden="true" />
            <span>{t.heroPrimaryCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
