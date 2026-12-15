import { ShieldCheck, Medal, BookOpenCheck, MessageSquare, ArrowRight } from 'lucide-react';

const COURSE_META = [
  {
    key: 'Police',
    icon: ShieldCheck,
    image: '/course-police-3d.jpg',
    shortTag: 'TNUSRB / State Police',
    enFocus: 'Physical events (1500m, rope climb, long jump) & TNUSRB written coaching.',
    taFocus: 'உடற்தகுதி நிகழ்வுகள் (1500 மீ, கயிறு ஏறுதல்) மற்றும் TNUSRB எழுத்துத் தேர்வு பயிற்சி.',
  },
  {
    key: 'Army',
    icon: Medal,
    image: '/course-army-3d.jpg',
    shortTag: 'Indian Army / Agniveer',
    enFocus: '1600m rally sprint pacing, pull-up mastery, and Agniveer CEE written readiness.',
    taFocus: '1600 மீ ஓட்டம், புல்-அப்ஸ் மற்றும் Agniveer CEE எழுத்துத் தேர்வுக்கான சிறப்புப் பயிற்சி.',
  },
  {
    key: 'SSC',
    icon: BookOpenCheck,
    image: '/course-ssc-3d.jpg',
    shortTag: 'SSC GD / CHSL / CGL',
    enFocus: 'Structured CBT mock practice, reasoning, aptitude & CAPF PET physical conditioning.',
    taFocus: 'SSC CBT தேர்வுப் பயிற்சி, கணிதம், காரணவியல் மற்றும் CAPF உடற்தகுதிப் பயிற்சி.',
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
