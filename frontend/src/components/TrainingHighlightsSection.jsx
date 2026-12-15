import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Compass,
  Dumbbell,
  Flame,
  Footprints,
  Shield,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';

const PILLAR_ICONS = [Activity, Shield, Target, Award, Compass, TrendingUp];
const TRACK_ICONS = [Footprints, Dumbbell, Flame];

export default function TrainingHighlightsSection({ t, onOpenEnquiry }) {
  const pillars = t.pillars || [];
  const tracks = t.conditioningTracks || [];

  const [selectedItem, setSelectedItem] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedItem) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedItem]);

  // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  function openDetail(item, Icon, accentClass) {
    setSelectedItem({ ...item, Icon, accentClass });
  }

  function closeModal() {
    setSelectedItem(null);
  }

  const SelectedIcon = selectedItem?.Icon || Activity;

  return (
    <section id="pillars" className="section pillars-section">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <Award size={13} aria-hidden="true" />
            <span>Why Choose Eswar Academy</span>
          </span>
          <h2>{t.pillarsHeading}</h2>
          <p>{t.pillarsSubheading}</p>
        </div>

        <div className="pillars-grid">
          {pillars.map((item, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
            return (
              <button
                key={item.title}
                type="button"
                className="pillar-card pillar-card-btn reveal-card"
                onClick={() => openDetail(item, Icon, `pillar-accent-${idx + 1}`)}
              >
                <span className="pillar-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <div className="pillar-card-content">
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                  <span className="pillar-tap-hint">
                    <span>{t.pillarViewDetails || 'View details'}</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="conditioning-strip" aria-label="Physical Conditioning Tracks">
          {tracks.map((track, idx) => {
            const Icon = TRACK_ICONS[idx % TRACK_ICONS.length];
            return (
              <button
                key={track.title}
                type="button"
                className="conditioning-pill conditioning-pill-btn reveal-card"
                onClick={() => openDetail(track, Icon, 'pillar-accent-gold')}
              >
                <span className="conditioning-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div className="conditioning-text">
                  <strong>{track.title}</strong>
                  <span>{track.tag}</span>
                </div>
                <ChevronRight
                  size={17}
                  className="conditioning-chevron"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Native top-layer modal overlay with Academy Logo & related topic image */}
      <dialog
        ref={dialogRef}
        className="pillar-modal"
        closedby="any"
        aria-labelledby="pillar-modal-title"
        onClose={closeModal}
      >
        {selectedItem && (
          <div className="pillar-modal-shell">
            <header className="pillar-modal-topbar">
              <div className="pillar-modal-brand">
                <img
                  src="/eswar-logo.png"
                  alt="ESWAR ARMY AND POLICE ACADEMY Logo"
                  width="44"
                  height="44"
                  className="academy-logo pillar-modal-logo"
                />
                <div>
                  <strong>ESWAR ARMY AND POLICE ACADEMY</strong>
                  <span>{t.brandSubtitle}</span>
                </div>
              </div>

              <button
                type="button"
                className="pillar-modal-close-btn"
                aria-label={t.pillarModalClose || 'Close'}
                autoFocus
                onClick={closeModal}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            {selectedItem.image && (
              <div className="pillar-modal-media">
                <img
                  src={selectedItem.image}
                  alt={selectedItem.title}
                  width="640"
                  height="380"
                  className="pillar-modal-img"
                  style={
                    selectedItem.imagePosition
                      ? { objectPosition: selectedItem.imagePosition }
                      : undefined
                  }
                />
                {selectedItem.badge && (
                  <span className="pillar-modal-badge">{selectedItem.badge}</span>
                )}
              </div>
            )}

            <div className="pillar-modal-body">
              <div className="pillar-modal-heading-row">
                <span
                  className={`pillar-modal-icon ${selectedItem.accentClass || ''}`}
                  aria-hidden="true"
                >
                  <SelectedIcon size={22} />
                </span>
                <div>
                  <h1 id="pillar-modal-title">{selectedItem.title}</h1>
                  <p className="pillar-modal-sub">{selectedItem.tag || selectedItem.desc}</p>
                </div>
              </div>

              {selectedItem.longDesc && (
                <p className="pillar-modal-desc">{selectedItem.longDesc}</p>
              )}

              {Array.isArray(selectedItem.highlights) && selectedItem.highlights.length > 0 && (
                <div className="pillar-modal-highlights">
                  <strong>{t.pillarModalHighlights || 'Key Training Focus'}</strong>
                  <ul>
                    {selectedItem.highlights.map((point) => (
                      <li key={point}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pillar-modal-actions">
                <a
                  href="#enquiry"
                  className="btn btn-primary"
                  onClick={(e) => {
                    closeModal();
                    if (onOpenEnquiry) {
                      e.preventDefault();
                      onOpenEnquiry();
                    }
                  }}
                >
                  <ClipboardList size={17} aria-hidden="true" />
                  <span>{t.pillarModalEnquire || 'Enquire About This Training'}</span>
                </a>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeModal}
                >
                  {t.pillarModalClose || 'Close'}
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
