export const SETTINGS_COLLECTION = 'settings';
export const SETTINGS_DOC_ID = 'default';

export const DEFAULT_SETTINGS = {
  key: 'default',
  academyName: 'ESWAR ARMY AND POLICE ACADEMY',
  googleMapsUrl: 'https://maps.app.goo.gl/K5pD86WKWCwFrZ2i6',
  address: '',
  landmark: '',
  openingHours: '',
  whatsappNumber: '',
  humanSupportContact: '',
  admissionProcess: '',
  chatbotEnabled: true,
  courses: {
    Police: {
      descriptionEn: '',
      descriptionTa: '',
      eligibilityEn: '',
      eligibilityTa: '',
      fees: '',
      batchTimings: '',
    },
    Army: {
      descriptionEn: '',
      descriptionTa: '',
      eligibilityEn: '',
      eligibilityTa: '',
      fees: '',
      batchTimings: '',
    },
    SSC: {
      descriptionEn: '',
      descriptionTa: '',
      eligibilityEn: '',
      eligibilityTa: '',
      fees: '',
      batchTimings: '',
    },
  },
  faqs: [
    {
      id: 'faq-languages',
      questionEn: 'Which languages are supported for enquiries?',
      questionTa: 'விசாரணைக்கு எந்த மொழிகள் ஆதரிக்கப்படுகின்றன?',
      answerEn:
        'Our academy assistant and staff support both Tamil and English for all Police, Army, and SSC training enquiries.',
      answerTa:
        'போலீஸ், ராணுவம் மற்றும் SSC பயிற்சி தொடர்பான அனைத்து விசாரணைகளுக்கும் தமிழ் மற்றும் ஆங்கிலம் ஆகிய இரு மொழிகளும் ஆதரிக்கப்படுகின்றன.',
    },
    {
      id: 'faq-fees-timings',
      questionEn: 'How can I confirm course fees and batch timings?',
      questionTa: 'பயிற்சி கட்டணம் மற்றும் வகுப்பு நேரங்களை எவ்வாறு உறுதிப்படுத்துவது?',
      answerEn:
        'Submit your enquiry or request a staff callback. Confirmed fee structures and batch timings updated by our admin team are shared directly.',
      answerTa:
        'உங்கள் விசாரணையைப் பதிவு செய்யவும் அல்லது பணியாளர் அழைப்பைக் கோரவும். நிர்வாகக் குழு உறுதிப்படுத்திய கட்டணம் மற்றும் நேர விவரங்கள் பகிரப்படும்.',
    },
  ],
};
