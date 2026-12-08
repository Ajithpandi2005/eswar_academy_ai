import { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Percent,
  Pin,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

const CATEGORY_CONFIG = {
  discount: {
    icon: Percent,
    pillClass: 'ann-badge-discount',
    cardClass: 'ann-card-discount',
  },
  vacancy: {
    icon: ShieldAlert,
    pillClass: 'ann-badge-vacancy',
    cardClass: 'ann-card-vacancy',
  },
  notice: {
    icon: Megaphone,
    pillClass: 'ann-badge-notice',
    cardClass: 'ann-card-notice',
  },
};

export default function AnnouncementsSection({
  announcements = [],
  t,
  onSelectCourseForForm,
  onAskAnnouncement,
}) {
  const [filter, setFilter] = useState('all');

  const visible = announcements.filter(
    (item) => filter === 'all' || item.category === filter
  );

  const counts = {
    all: announcements.length,
    discount: announcements.filter((a) => a.category === 'discount').length,
    vacancy: announcements.filter((a) => a.category === 'vacancy').length,
    notice: announcements.filter((a) => a.category === 'notice').length,
  };

  return (
    <section id="announcements" className="section announcements-section">
      <div className="container">
        <div className="announcements-header-row reveal-block">
          <div className="section-head" style={{ marginBlockEnd: 0 }}>
            <div className="badge-3d badge-3d-crimson" style={{ marginBlockEnd: '0.65rem' }}>
              <Sparkles size={14} aria-hidden="true" />
              <span>{t.announcementsBadge}</span>
            </div>
            <h2>{t.announcementsHeading}</h2>
            <p>{t.announcementsSubheading}</p>
          </div>

          <div className="ann-filter-pills" role="tablist" aria-label={t.announcementsHeading}>
            {[
              { id: 'all', label: `${t.annTabAll} (${counts.all})` },
              { id: 'discount', label: `${t.annTabDiscount} (${counts.discount})` },
              { id: 'vacancy', label: `${t.annTabVacancy} (${counts.vacancy})` },
              { id: 'notice', label: `${t.annTabNotice} (${counts.notice})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`ann-filter-btn ${filter === tab.id ? 'is-active' : ''}`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="panel-card" style={{ marginBlockStart: '1.25rem' }}>
            <div className="video-empty-box">{t.announcementsEmpty}</div>
          </div>
        ) : (
          <div className="announcements-grid">
            {visible.map((item) => {
              const cfg = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.notice;
              const Icon = cfg.icon;
              const categoryLabel =
                item.category === 'discount'
                  ? t.annCatDiscount
                  : item.category === 'vacancy'
                    ? t.annCatVacancy
                    : t.annCatNotice;

              const mappedCourse =
                item.course === 'Police' || item.course === 'Army' || item.course === 'SSC'
                  ? item.course
                  : null;

              return (
                <article key={item.id} className={`announcement-card reveal-card ${cfg.cardClass}`}>
                  {item.imageUrl && (
                    <div className="announcement-image-wrap">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="announcement-card-img"
                      />
                    </div>
                  )}

                  <div className="announcement-card-top">
                    <span className={`ann-type-pill ${cfg.pillClass}`}>
                      <Icon size={14} aria-hidden="true" />
                      <span>{categoryLabel}</span>
                    </span>

                    {item.pinned && (
                      <span className="ann-pin-tag">
                        <Pin size={12} aria-hidden="true" />
                        <span>{t.annPinned}</span>
                      </span>
                    )}
                  </div>

                  {item.badgeText && (
                    <div className="ann-highlight-banner">{item.badgeText}</div>
                  )}

                  <h3>{item.title}</h3>

                  {item.details && <p className="ann-details-text">{item.details}</p>}

                  <div className="ann-meta-chips">
                    {item.course && item.course !== 'All' && (
                      <span className="ann-meta-chip">{item.course}</span>
                    )}
                    {item.validUntil && (
                      <span className="ann-meta-chip ann-meta-date">
                        <Calendar size={13} aria-hidden="true" />
                        <span>
                          {item.category === 'vacancy' ? t.annLastDate : t.annValidTill}:{' '}
                          {item.validUntil}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="ann-card-actions">
                    <a
                      href="#/enquiry"
                      className="btn btn-olive btn-sm"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectCourseForForm?.(mappedCourse || 'Police');
                      }}
                    >
                      <span>
                        {item.category === 'discount'
                          ? t.annClaimOffer
                          : item.category === 'vacancy'
                            ? t.annApplyHelp
                            : t.registerForCourse}
                      </span>
                    </a>

                    {item.linkUrl ? (
                      <a
                        href={item.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        <span>{t.annOfficialLink}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onAskAnnouncement?.(item.title)}
                      >
                        <MessageSquare size={14} aria-hidden="true" />
                        <span>{t.annAskAi}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
