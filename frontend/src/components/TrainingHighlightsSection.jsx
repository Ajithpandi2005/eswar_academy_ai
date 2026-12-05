import {
  Activity,
  Award,
  Compass,
  Dumbbell,
  Flame,
  Footprints,
  Shield,
  Target,
  TrendingUp,
} from 'lucide-react';

const PILLAR_ICONS = [Activity, Shield, Target, Award, Compass, TrendingUp];
const TRACK_ICONS = [Footprints, Dumbbell, Flame];

export default function TrainingHighlightsSection({ t }) {
  const pillars = t.pillars || [];
  const tracks = t.conditioningTracks || [];

  return (
    <section id="pillars" className="section pillars-section">
      <div className="container">
        <div className="section-head">
          <h2>{t.pillarsHeading}</h2>
          <p>{t.pillarsSubheading}</p>
        </div>

        <div className="pillars-grid">
          {pillars.map((item, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
            return (
              <article key={item.title} className="pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="conditioning-strip" aria-label="Physical Conditioning Tracks">
          {tracks.map((track, idx) => {
            const Icon = TRACK_ICONS[idx % TRACK_ICONS.length];
            return (
              <div key={track.title} className="conditioning-pill">
                <span className="conditioning-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div>
                  <strong>{track.title}</strong>
                  <span>{track.tag}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
