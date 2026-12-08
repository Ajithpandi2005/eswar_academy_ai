import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

export default function EnquiryFormSection({
  language,
  t,
  preselectedCourse,
  embeddedInPage = false,
}) {
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [course, setCourse] = useState(preselectedCourse || 'Police');
  const [age, setAge] = useState('');
  const [areaOrTown, setAreaOrTown] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState(language);
  const [message, setMessage] = useState('');
  const [humanHandoffRequested, setHumanHandoffRequested] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const formRef = useRef(null);

  useEffect(() => {
    if (preselectedCourse) {
      setCourse(preselectedCourse);
    }
  }, [preselectedCourse]);

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (formRef.current && !formRef.current.checkValidity()) {
      const firstInvalid = formRef.current.querySelector(':invalid');
      firstInvalid?.focus();
      formRef.current.reportValidity();
      return;
    }

    setSubmitting(true);
    try {
      await api.submitEnquiry({
        studentName: studentName.trim(),
        phone: phone.trim(),
        course,
        age: age ? Number(age) : null,
        areaOrTown: areaOrTown.trim(),
        preferredLanguage,
        message: message.trim(),
        humanHandoffRequested,
        consentGiven,
      });

      setFeedback({ type: 'success', text: t.formSuccess });
      setStudentName('');
      setPhone('');
      setAge('');
      setAreaOrTown('');
      setMessage('');
      setHumanHandoffRequested(false);
      setConsentGiven(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const formContent = (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      method="POST"
      action="/api/enquiries/public"
      className="form-card form-card-highlighted reveal-card"
      aria-labelledby="enquiry-form-heading"
      noValidate
    >
      <div className="form-highlight-header">
        <h3 id="enquiry-form-heading">{t.enquiryCardTitle}</h3>
        <span className="badge-3d badge-3d-gold">{t.enquiryCardBadge}</span>
      </div>

      <div className="form-card-body">

          {feedback.text && (
            <div
              role="status"
              aria-live="polite"
              className={`alert ${
                feedback.type === 'success' ? 'alert-success' : 'alert-error'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="enq-name" className="form-label">
              {t.formName} <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="enq-name"
              name="studentName"
              type="text"
              className="form-control"
              autoComplete="name"
              enterKeyHint="next"
              required
              minLength={2}
              maxLength={120}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="enq-phone" className="form-label">
              {t.formPhone} <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="enq-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              enterKeyHint="next"
              aria-describedby="enq-phone-hint"
              className="form-control"
              required
              minLength={8}
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <span id="enq-phone-hint" className="form-hint">
              {t.formPhoneHint}
            </span>
          </div>

          <div className="form-group">
            <fieldset className="radio-group">
              <legend>
                {t.formCourse} <span className="required-mark" aria-hidden="true">*</span>
              </legend>
              {['Police', 'Army', 'SSC'].map((opt) => (
                <label key={opt} className="choice-pill" htmlFor={`course-${opt}`}>
                  <input
                    id={`course-${opt}`}
                    type="radio"
                    name="course"
                    value={opt}
                    checked={course === opt}
                    onChange={(e) => setCourse(e.target.value)}
                  />
                  <span>{t.courseLabels[opt]}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="form-group">
            <label htmlFor="enq-area" className="form-label">
              {t.formArea}
            </label>
            <input
              id="enq-area"
              name="areaOrTown"
              type="text"
              autoComplete="address-level2"
              enterKeyHint="next"
              maxLength={120}
              className="form-control"
              value={areaOrTown}
              onChange={(e) => setAreaOrTown(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="enq-age" className="form-label">
              {t.formAge}
            </label>
            <input
              id="enq-age"
              name="age"
              type="text"
              inputMode="numeric"
              pattern="\d{2}"
              aria-describedby="enq-age-hint"
              className="form-control"
              value={age}
              onChange={(e) => setAge(e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
            />
            <span id="enq-age-hint" className="form-hint">
              {t.formAgeHint}
            </span>
          </div>

          <div className="form-group">
            <fieldset className="radio-group">
              <legend>{t.formLanguage}</legend>
              {['English', 'Tamil'].map((langOpt) => (
                <label key={langOpt} className="choice-pill" htmlFor={`lang-${langOpt}`}>
                  <input
                    id={`lang-${langOpt}`}
                    type="radio"
                    name="preferredLanguage"
                    value={langOpt}
                    checked={preferredLanguage === langOpt}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                  />
                  <span>{langOpt === 'Tamil' ? 'தமிழ் (Tamil)' : 'English'}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="form-group">
            <label htmlFor="enq-message" className="form-label">
              {t.formMessage}
            </label>
            <textarea
              id="enq-message"
              name="message"
              maxLength={1000}
              className="form-control"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="checkbox-row">
            <input
              id="enq-handoff"
              type="checkbox"
              name="humanHandoffRequested"
              checked={humanHandoffRequested}
              onChange={(e) => setHumanHandoffRequested(e.target.checked)}
            />
            <label htmlFor="enq-handoff">{t.formHandoff}</label>
          </div>

          <div className="checkbox-row">
            <input
              id="enq-consent"
              type="checkbox"
              name="consentGiven"
              required
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
            />
            <label htmlFor="enq-consent">
              {t.formConsent} <span className="required-mark" aria-hidden="true">*</span>
            </label>
          </div>

          <button type="submit" className="btn btn-crimson" disabled={submitting}>
            {submitting ? t.formSubmitting : t.formSubmit}
          </button>
      </div>
    </form>
  );

  if (embeddedInPage) {
    return formContent;
  }

  return (
    <section id="enquiry" className="section enquiry-section-highlight">
      <div className="container">
        <div className="section-head reveal-block">
          <h2>{t.enquiryHeading}</h2>
          <p>{t.enquirySubheading}</p>
        </div>
        {formContent}
      </div>
    </section>
  );
}
