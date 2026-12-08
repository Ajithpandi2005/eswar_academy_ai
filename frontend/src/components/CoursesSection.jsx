import { ShieldCheck, Medal, BookOpenCheck, MessageSquare } from 'lucide-react';

const COURSE_META = [
  {
    key: 'Police',
    icon: ShieldCheck,
    image: '/course-police-3d.jpg',
    badgeClass: 'course-badge-police',
    shortTag: 'TNUSRB / State Police',
  },
  {
    key: 'Army',
    icon: Medal,
    image: '/course-army-3d.jpg',
    badgeClass: 'course-badge-army',
    shortTag: 'Indian Army / Agniveer',
  },
  {
    key: 'SSC',
    icon: BookOpenCheck,
    image: '/course-ssc-3d.jpg',
    badgeClass: 'course-badge-ssc',
    shortTag: 'SSC GD / CHSL / CGL',
  },
];

export default function CoursesSection({
  settings,
  language,
  t,
  onAskCourse,
  onSelectCourseForForm,
}) {
  return (
    <section id="courses" className="section courses-section">
      <div className="container">
        <div className="section-head reveal-block">
          <h2>{t.coursesHeading}</h2>
          <p>{t.coursesSubheading}</p>
        </div>

        <div className="courses-grid">
          {COURSE_META.map(({ key, icon: Icon, image, badgeClass, shortTag }) => {
            const info = settings?.courses?.[key] || {};
            const overview =
              language === 'Tamil'
                ? info.descriptionTa || info.descriptionEn
                : info.descriptionEn || info.descriptionTa;
            const eligibility =
              language === 'Tamil'
                ? info.eligibilityTa || info.eligibilityEn
                : info.eligibilityEn || info.eligibilityTa;

            return (
              <article
                key={key}
                className={`course-card course-card-3d course-track-${key.toLowerCase()} reveal-card`}
              >
                <div className="course-media-wrap">
                  <img
                    src={image}
                    alt={`${t.courseLabels[key]} 3D Illustration`}
                    width="640"
                    height="360"
                    loading="lazy"
                    className="course-media-img"
                  />
                  <span className={`course-media-chip ${badgeClass}`}>
                    <Icon size={15} aria-hidden="true" />
                    <span>{shortTag}</span>
                  </span>
                </div>

                <div className="course-card-header">
                  <div>
                    <h3>{t.courseLabels[key]}</h3>
                    <p className="course-tagline">{t.courseTaglines[key]}</p>
                  </div>
                  <span className={`course-icon course-icon-3d ${badgeClass}`} aria-hidden="true">
                    <Icon size={24} />
                  </span>
                </div>

                <ul className="course-details-list">
                  <li className="course-detail-row">
                    <span className="course-detail-label">{t.fieldOverview}</span>
                    <span
                      className={`course-detail-value ${overview ? '' : 'unconfirmed-pill'}`}
                    >
                      {overview || t.toBeConfirmed}
                    </span>
                  </li>

                  <li className="course-detail-row">
                    <span className="course-detail-label">{t.fieldEligibility}</span>
                    <span
                      className={`course-detail-value ${eligibility ? '' : 'unconfirmed-pill'}`}
                    >
                      {eligibility || t.toBeConfirmed}
                    </span>
                  </li>

                  <li className="course-detail-row">
                    <span className="course-detail-label">{t.fieldFees}</span>
                    <span
                      className={`course-detail-value ${info.fees ? '' : 'unconfirmed-pill'}`}
                    >
                      {info.fees || t.toBeConfirmed}
                    </span>
                  </li>

                  <li className="course-detail-row">
                    <span className="course-detail-label">{t.fieldTimings}</span>
                    <span
                      className={`course-detail-value ${info.batchTimings ? '' : 'unconfirmed-pill'}`}
                    >
                      {info.batchTimings || t.toBeConfirmed}
                    </span>
                  </li>
                </ul>

                <div className="course-actions">
                  <button
                    type="button"
                    className="btn btn-olive btn-sm"
                    onClick={() => onAskCourse(key)}
                  >
                    <MessageSquare size={15} aria-hidden="true" />
                    <span>{t.askBotForCourse}</span>
                  </button>

                  <a
                    href="#/enquiry"
                    className="btn btn-outline btn-sm"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectCourseForForm(key);
                    }}
                  >
                    {t.registerForCourse}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
