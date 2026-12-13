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
  coachNotificationEnabled: true,
  coachNotificationPhone: '',
  coachNtfyTopic: '',
  coachWebhookUrl: '',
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
    {
      id: 'faq-training-mode',
      questionEn: 'Do you provide both ground physical training and written exam coaching?',
      questionTa: 'மைதான உடற்தகுதி மற்றும் எழுத்துத் தேர்வு ஆகிய இரண்டுக்கும் பயிற்சி அளிக்கப்படுகிறதா?',
      answerEn:
        'Yes! ESWAR ARMY AND POLICE ACADEMY trains aspirants in both physical conditioning (1600m run, pull-ups, drills) and written exam preparation for Police, Indian Army, and SSC.',
      answerTa:
        'ஆம்! போலீஸ், இந்திய ராணுவம் மற்றும் SSC தேர்வுகளுக்கான மைதான உடற்தகுதி (1600 மீ ஓட்டம், புல்-அப்ஸ்) மற்றும் எழுத்துத் தேர்வு ஆகிய இரண்டுக்கும் பயிற்சி வழங்கப்படுகிறது.',
    },
    {
      id: 'faq-campus-visit',
      questionEn: 'Can parents and students visit the academy ground in person before joining?',
      questionTa: 'சேர்வதற்கு முன் மாணவர்கள் மற்றும் பெற்றோர்கள் நேரில் வந்து அகாடமியைப் பார்க்கலாமா?',
      answerEn:
        'Yes, students and parents are welcome to visit our campus using the verified Google Maps pin or book a callback through the Enquiry Form.',
      answerTa:
        'ஆம், மாணவர்கள் மற்றும் பெற்றோர்கள் Google Maps முகவரி மூலம் நேரில் வரலாம் அல்லது விசாரணைப் படிவம் மூலம் அழைப்பைக் கோரலாம்.',
    },
  ],
};
