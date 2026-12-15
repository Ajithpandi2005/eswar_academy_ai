import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

const TEN_DIGIT_PHONE_RE = /^[0-9]{10}$/;

function createRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `enq_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `enq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function normalizePastedPhone(rawText) {
  let digits = String(rawText || '').replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length >= 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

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
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const formRef = useRef(null);
  const submitLockRef = useRef(false);
  const requestIdRef = useRef(createRequestId());
  const formStartedAtRef = useRef(Date.now());

  const phoneErrorText = phoneTouched
    ? !phone
      ? t.formPhoneRequired || t.formPhoneInvalid
      : !TEN_DIGIT_PHONE_RE.test(phone)
        ? t.formPhoneInvalid
        : ''
    : '';

  useEffect(() => {
    if (preselectedCourse) {
      setCourse(preselectedCourse);
    }
  }, [preselectedCourse]);

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  function handlePhoneChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
  }

  function handlePhonePaste(e) {
    const clipboardText = e.clipboardData?.getData('text') || '';
    if (!clipboardText) return;
    e.preventDefault();
    const normalized = normalizePastedPhone(clipboardText);
    setPhone(normalized);
    setPhoneTouched(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || submitLockRef.current) return;

    setFeedback({ type: '', text: '' });
    setPhoneTouched(true);

    const normalizedPhone = phone.replace(/\D/g, '');
    if (!TEN_DIGIT_PHONE_RE.test(normalizedPhone)) {
      const phoneEl = formRef.current?.querySelector('#enq-phone');
      phoneEl?.focus();
      setFeedback({
        type: 'error',
        text: !normalizedPhone ? t.formPhoneRequired || t.formPhoneInvalid : t.formPhoneInvalid,
      });
      return;
    }

    if (formRef.current && !formRef.current.checkValidity()) {
      const firstInvalid = formRef.current.querySelector(':invalid');
      firstInvalid?.focus();
      formRef.current.reportValidity();
      return;
    }

    const messageUrls = message.trim().match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi) || [];
    if (messageUrls.length > 2) {
      formRef.current?.querySelector('#enq-message')?.focus();
      setFeedback({
        type: 'error',
        text: t.formTooManyLinks,
      });
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await api.submitEnquiry({
        studentName: studentName.trim(),
        phone: normalizedPhone,
        course,
        age: age ? Number(age) : null,
        areaOrTown: areaOrTown.trim(),
        preferredLanguage,
        message: message.trim(),
        humanHandoffRequested,
        consentGiven,
        clientRequestId: requestIdRef.current,
        website,
        formStartedAt: formStartedAtRef.current,
      });

      if (!res?.enquiry?._id) {
        throw new Error(t.formSaveErrorFallback);
      }

      setFeedback({ type: 'success', text: t.formSuccess });
      requestIdRef.current = createRequestId();
      setPhoneTouched(false);
      setWebsite('');
      setStudentName('');
      setPhone('');
      setAge('');
      setAreaOrTown('');
      setMessage('');
      setHumanHandoffRequested(false);
      setConsentGiven(false);
    } catch (err) {
      let errorText = err?.message || t.formSaveErrorFallback;
      if (err?.status === 429 || err?.code === 'RATE_LIMITED') {
        errorText = t.formRateLimited || errorText;
      } else if (err?.code === 'TOO_MANY_LINKS') {
        errorText = t.formTooManyLinks || errorText;
      }
      setFeedback({
        type: 'error',
        text: errorText,
      });
    } finally {
      submitLockRef.current = false;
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

          <div className="hp-field-wrap" aria-hidden="true">
            <label htmlFor="enq-website">Website</label>
            <input
              id="enq-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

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
              maxLength={80}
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
              inputMode="numeric"
              autoComplete="tel"
              enterKeyHint="next"
              aria-invalid={Boolean(phoneErrorText)}
              aria-describedby={
                phoneErrorText ? 'enq-phone-hint enq-phone-error' : 'enq-phone-hint'
              }
              className={`form-control${phoneErrorText ? ' form-control-invalid' : ''}`}
              required
              minLength={10}
              maxLength={10}
              pattern="[0-9]{10}"
              value={phone}
              onChange={handlePhoneChange}
              onPaste={handlePhonePaste}
              onBlur={() => setPhoneTouched(true)}
            />
            {phoneErrorText && (
              <p id="enq-phone-error" className="field-error-text" role="alert">
                {phoneErrorText}
              </p>
            )}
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
              maxLength={80}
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
