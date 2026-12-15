import { Activity, ShieldCheck, Medal, BookOpenCheck, MessageSquare, ArrowRight } from 'lucide-react';

const COURSE_META = [
  {
    key: 'Police',
    icon: ShieldCheck,
    image: '/course-police-3d.jpg',
    shortTag: 'TNUSRB / State Police',
    enFocus: 'Combined physical conditioning and written examination coaching for Police aspirants.',
    taFocus: 'காவல்துறைத் தேர்வர்களுக்கு உடற்தகுதிப் பயிற்சி மற்றும் எழுத்துத் தேர்வு வழிகாட்டுதல்.',
  },
  {
    key: 'Army',
    icon: Medal,
    image: '/course-army-3d.jpg',
    shortTag: 'Indian Army / Agniveer',
    enFocus: 'Combined physical conditioning and written examination coaching for Army aspirants.',
    taFocus: 'இந்திய ராணுவத் தேர்வர்களுக்கு உடற்தகுதிப் பயிற்சி மற்றும் எழுத்துத் தேர்வு வழிகாட்டுதல்.',
  },
  {
    key: 'SSC',
    icon: BookOpenCheck,
    image: '/course-ssc-3d.jpg',
    shortTag: 'SSC GD / CHSL / CGL',
    enFocus: 'Combined physical conditioning and written examination coaching for SSC aspirants.',
    taFocus: 'SSC தேர்வர்களுக்கு உடற்தகுதிப் பயிற்சி மற்றும் எழுத்துத் தேர்வு வழிகாட்டுதல்.',
  },
];

export default function CoursesSection({
  language = 'English',
  t,
  onAskCourse,
  onSelectCourseForForm,
}) {
  const isTamil = language === 'Tamil';

  return (
    <section id="courses" className="section courses-section">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>{isTamil ? 'பயிற்சித் திட்டங்கள்' : 'Core Training Tracks'}</span>
          </span>
          <h2>{t.coursesHeading}</h2>
          <p>{t.coursesSubheading}</p>
        </div>

        <div className="courses-grid">
          {COURSE_META.map(({ key, icon: Icon, image, shortTag, enFocus, taFocus }) => (
            <article key={key} className="course-card reveal-card">
              <div className="course-media-wrap">
                <img
                  src={image}
                  alt={`${t.courseLabels[key]} Training Programme`}
                  width="640"
                  height="360"
                  loading="lazy"
                  className="course-media-img"
                />
                <span className="course-media-chip">
                  <Icon size={14} aria-hidden="true" />
                  <span>{shortTag}</span>
                </span>
              </div>

              <div className="course-card-header">
                <div>
                  <h3>{t.courseLabels[key]}</h3>
                  <p className="course-tagline">{t.courseTaglines[key]}</p>
                </div>
                <span className="course-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
              </div>

              <div className="course-dual-tags" aria-label={t.bodyMindHeading}>
                <span className="course-dual-tag">
                  <Activity size={13} aria-hidden="true" />
                  <span>{t.chipPhysicalTraining}</span>
                </span>
                <span className="course-dual-tag">
                  <BookOpenCheck size={13} aria-hidden="true" />
                  <span>{t.chipWrittenExam}</span>
                </span>
              </div>

              <p className="course-focus-copy">{isTamil ? taFocus : enFocus}</p>

              <div className="course-actions">
                <a
                  href="#enquiry"
                  className="btn btn-primary btn-sm"
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectCourseForForm(key);
                  }}
                >
                  <span>{t.registerForCourse}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </a>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onAskCourse(key)}
                >
                  <MessageSquare size={15} aria-hidden="true" />
                  <span>{t.askBotForCourse}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
