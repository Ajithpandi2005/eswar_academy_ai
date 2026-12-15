import { Award, Quote } from 'lucide-react';

const RESULT_PLACEHOLDERS = [
  {
    track: 'Police · TNUSRB',
    enValue: '[Placeholder: Police Selections Count]',
    taValue: '[நிரப்ப வேண்டும்: காவல்துறை தேர்வு எண்ணிக்கை]',
    enLabel: 'State Police Constable & SI Batch Records',
    taLabel: 'தமிழ்நாடு காவல்துறை தேர்வான வீரர்கள் விவரம்',
  },
  {
    track: 'Indian Army · Agniveer',
    enValue: '[Placeholder: Army Selections Count]',
    taValue: '[நிரப்ப வேண்டும்: இந்திய ராணுவத் தேர்வு எண்ணிக்கை]',
    enLabel: 'Army Rally Physical & Written Qualifiers',
    taLabel: 'இந்திய ராணுவப் பேரணி மற்றும் தேர்வு வெற்றியாளர்கள்',
  },
  {
    track: 'SSC · CAPF / GD',
    enValue: '[Placeholder: SSC Selections Count]',
    taValue: '[நிரப்ப வேண்டும்: SSC தேர்வு எண்ணிக்கை]',
    enLabel: 'Central Armed Police & SSC Qualifiers',
    taLabel: 'SSC GD / மத்தியப் படைத் தேர்வு வெற்றியாளர்கள்',
  },
];

const TESTIMONIAL_PLACEHOLDERS = [
  {
    id: 't1',
    enQuote:
      '[Placeholder: Add verified student feedback describing morning 1600m ground improvement and coach guidance.]',
    taQuote:
      '[நிரப்ப வேண்டும்: மாணவரின் உண்மையான பயிற்சி அனுபவம் மற்றும் 1600 மீ ஓட்ட முன்னேற்றக் கருத்தை இங்கே சேர்க்கவும்.]',
    enAuthor: '[Placeholder: Cadet Name · Police / Army Batch]',
    taAuthor: '[நிரப்ப வேண்டும்: மாணவர் பெயர் · பிரிவு]',
  },
  {
    id: 't2',
    enQuote:
      '[Placeholder: Add verified candidate review covering written exam preparation alongside daily physical drills.]',
    taQuote:
      '[நிரப்ப வேண்டும்: எழுத்துத் தேர்வு மற்றும் உடற்தகுதிப் பயிற்சி பற்றிய தேர்வான மாணவரின் கருத்தைச் சேர்க்கவும்.]',
    enAuthor: '[Placeholder: Cadet Name · SSC / Defence Batch]',
    taAuthor: '[நிரப்ப வேண்டும்: மாணவர் பெயர் · பிரிவு]',
  },
  {
    id: 't3',
    enQuote:
      '[Placeholder: Add verified parent or alumni testimonial regarding academy discipline and hostel/ground routine.]',
    taQuote:
      '[நிரப்ப வேண்டும்: அகாடமி ஒழுக்கம் மற்றும் பயிற்சி முறை குறித்த பெற்றோர் அல்லது முன்னாள் மாணவர் கருத்தைச் சேர்க்கவும்.]',
    enAuthor: '[Placeholder: Parent / Alumni Name]',
    taAuthor: '[நிரப்ப வேண்டும்: பெற்றோர் / முன்னாள் மாணவர் பெயர்]',
  },
];

export default function ResultsSection({ language = 'English' }) {
  const isTamil = language === 'Tamil';

  return (
    <section id="results" className="section results-section">
      <div className="container">
        <div className="section-head reveal-block">
          <span className="section-eyebrow">
            <Award size={13} aria-hidden="true" />
            <span>{isTamil ? 'வெற்றிப் பதிவுகள் (தற்காலிக மாதிரி)' : 'Selection Records & Voices'}</span>
          </span>
          <h2>
            {isTamil
              ? 'தேர்ச்சிப் பதிவுகள் & மாணவர் கருத்துகள்'
              : 'Selection Highlights & Student Voices'}
          </h2>
          <p>
            {isTamil
              ? 'உண்மையான மாணவர் தேர்ச்சி எண்ணிக்கை மற்றும் கருத்துகளை அகாடமி உறுதிப்படுத்தியவுடன் இங்கே புதுப்பிக்கலாம்.'
              : 'Verified academy selection counts and student testimonials are marked below for direct update from official academy records.'}
          </p>
        </div>

        <div className="results-records-grid">
          {RESULT_PLACEHOLDERS.map((item) => (
            <article key={item.track} className="result-record-card is-placeholder reveal-card">
              <div className="result-record-top">
                <span className="result-track-tag">{item.track}</span>
                <span className="placeholder-pill">
                  {isTamil ? 'மாதிரிப் பகுதி' : 'Placeholder'}
                </span>
              </div>
              <strong className="result-record-value">
                {isTamil ? item.taValue : item.enValue}
              </strong>
              <p className="result-record-label">
                {isTamil ? item.taLabel : item.enLabel}
              </p>
            </article>
          ))}
        </div>

        <div className="testimonials-grid">
          {TESTIMONIAL_PLACEHOLDERS.map((item) => (
            <article key={item.id} className="testimonial-card is-placeholder reveal-card">
              <div className="testimonial-card-head">
                <Quote size={18} className="testimonial-quote-icon" aria-hidden="true" />
                <span className="placeholder-pill">
                  {isTamil ? 'மாதிரிப் பகுதி' : 'Placeholder'}
                </span>
              </div>
              <blockquote className="testimonial-quote-text">
                {isTamil ? item.taQuote : item.enQuote}
              </blockquote>
              <p className="testimonial-author">
                {isTamil ? item.taAuthor : item.enAuthor}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
