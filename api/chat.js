/**
 * POST /api/chat
 * Main chatbot intent router. Receives user message, returns structured bot response.
 * Body: { message, sessionId, patientId, context }
 * All responses are JSON — the frontend renders them as rich chat cards.
 */

const INTENTS = [
  { keys: ['schedule','appointment','book','visit','see doctor','dr.','doctor'],      intent: 'SCHEDULE'    },
  { keys: ['new patient','first time','never been','first visit'],                    intent: 'NEW_PATIENT'  },
  { keys: ['telehealth','video','virtual','remote visit'],                             intent: 'TELEHEALTH'   },
  { keys: ['follow up','followup','follow-up','returning'],                            intent: 'FOLLOWUP'     },
  { keys: ['insurance','coverage','eligibility','benefits','deductible','copay'],     intent: 'INSURANCE'    },
  { keys: ['cost','estimate','how much','price','fee','charge'],                      intent: 'COST_EST'     },
  { keys: ['pay','bill','balance','outstanding','owe','payment'],                     intent: 'PAYMENT'      },
  { keys: ['sign','consent','hipaa','privacy','financial form','telemedicine form'],  intent: 'CONSENT'      },
  { keys: ['upload','scan','ocr','id card','insurance card','photo','picture'],       intent: 'OCR'          },
  { keys: ['form','pre-visit','health form','intake form','questionnaire'],           intent: 'PRE_VISIT'    },
  { keys: ['remind','reminder','notification','sms','text message','email reminder'], intent: 'REMINDERS'    },
  { keys: ['cancel','reschedule','change appointment','move appointment'],            intent: 'CANCEL'       },
  { keys: ['pa status','prior auth','authorization','pa number'],                     intent: 'PA_STATUS'    },
  { keys: ['staff','human','agent','live person','speak to','talk to','handoff'],     intent: 'HANDOFF'      },
  { keys: ['provider rules','buffer','blocked slot','admin settings'],                intent: 'PROV_RULES'   },
  { keys: ['baa','compliance','mfa','hipaa complian','security'],                     intent: 'COMPLIANCE'   },
  { keys: ['chest pain','can\'t breathe','emergency','severe','worsening','worse','unconscious','bleeding'], intent: 'EMERGENCY' },
  { keys: ['hello','hi','hey','good morning','good afternoon','start'],               intent: 'GREETING'     },
];

function detectIntent(msg) {
  const t = msg.toLowerCase();
  for (const { keys, intent } of INTENTS) {
    if (keys.some(k => t.includes(k))) return intent;
  }
  return 'DEFAULT';
}

const RESPONSES = {
  GREETING: {
    text: 'Good morning! I\'m MedAssist, your 24/7 virtual health assistant for Sunrise Family Medical. I can help you schedule visits, verify insurance, pay bills, sign consent forms, upload documents, and more. How can I help you today?',
    quickReplies: ['Schedule a Visit','Check Insurance','Pay My Bill','Sign Consent Forms','Upload ID / Card','PA Status']
  },
  SCHEDULE: {
    text: 'I\'ll pull up available appointments. First — is this a **new patient visit** or a **follow-up**? And do you prefer **in-person** or **telehealth**? This sets the right duration and triggers the correct intake workflow.',
    quickReplies: ['🆕 New Patient · In-person (60 min)','🔁 Follow-up · In-person (30 min)','💻 Telehealth · Follow-up (30 min)'],
    action: 'SHOW_VISIT_TYPE_SELECTOR'
  },
  NEW_PATIENT: {
    text: 'For a new 60-min patient visit, I\'ll trigger the full intake workflow: all 3 consent forms (HIPAA, Financial, Telehealth), ID + insurance card OCR, pre-visit health form emailed with 48hr email + 24hr SMS reminders, and a real-time eligibility check. Fetching available slots now…',
    action: 'SHOW_NEW_PATIENT_SLOTS'
  },
  FOLLOWUP: {
    text: 'Showing Dr. Patel\'s available 30-min follow-up slots. Provider buffer rules and blocked slots are already applied.',
    action: 'SHOW_FOLLOWUP_SLOTS'
  },
  TELEHEALTH: {
    text: 'Dr. Patel offers telehealth on **Wednesdays and Thursday afternoons** (set in Provider Rules). A secure HIPAA-compliant video link will be sent 30 minutes before via email and SMS. Telehealth Consent form must be signed first.',
    action: 'SHOW_TELEHEALTH_SLOTS'
  },
  INSURANCE: {
    text: 'I\'ll run a real-time eligibility check. Select your payer:',
    action: 'SHOW_PAYER_SELECTOR',
    payers: ['UHC','Aetna','BCBS','Cigna','Medicare','Medicaid']
  },
  COST_EST: {
    text: 'I can generate a transparent upfront cost estimate based on your specific plan benefits. Select your payer and I\'ll calculate your out-of-pocket cost for the next visit.',
    action: 'SHOW_PAYER_SELECTOR'
  },
  PAYMENT: {
    text: 'I found an outstanding balance on your account. You can pay securely right here — PCI-DSS Level 1 compliant, card data is never stored.',
    action: 'SHOW_PAYMENT_FORM',
    balance: { amount: 85.00, description: 'Co-pay · Feb 28, 2026 · Dr. Patel · Office Visit', dueDate: 'Mar 28, 2026' }
  },
  CONSENT: {
    text: 'You have 3 required consent forms. Each has a full document to read and a drawable signature pad. Opening them now…',
    action: 'OPEN_CONSENT_MODAL',
    forms: ['HIPAA Privacy Notice','Financial Responsibility Agreement','Telehealth Informed Consent']
  },
  OCR: {
    text: 'Our OCR system will extract all fields automatically. Tap each zone to upload — extracted data is encrypted AES-256 and never stores the raw image.',
    action: 'SHOW_OCR_UPLOAD'
  },
  PRE_VISIT: {
    text: 'Your pre-visit health form has been emailed to you. It takes about 5 minutes and covers current symptoms, medications, and medical history.',
    action: 'SHOW_PRE_VISIT_FORM',
    reminders: [
      { channel: 'email', timing: '48 hrs before', status: 'QUEUED' },
      { channel: 'sms',   timing: '24 hrs before', status: 'QUEUED', provider: 'Twilio' }
    ]
  },
  REMINDERS: {
    text: 'Your reminders are all queued:',
    action: 'SHOW_REMINDER_SCHEDULE',
    schedule: [
      { type: 'Confirmation email', timing: 'Sent immediately', status: 'SENT' },
      { type: 'Pre-visit form email', timing: 'Sent immediately', status: 'SENT' },
      { type: '48-hr reminder (email)', timing: 'Wed Mar 19 · 11:30 AM', status: 'QUEUED' },
      { type: '24-hr reminder (SMS)', timing: 'Thu Mar 19 · 11:30 PM', status: 'QUEUED', provider: 'Twilio' }
    ]
  },
  CANCEL: {
    text: 'I can help you reschedule. Note: cancellations within **24 hours** of your appointment may incur a $25 no-show fee per the financial agreement. Would you like to see updated availability for Dr. Patel, or choose a different provider?',
    quickReplies: ['Reschedule with Dr. Patel','Choose Different Provider','Cancel Appointment']
  },
  PA_STATUS: {
    text: 'Your most recent prior authorization:',
    action: 'SHOW_PA_STATUS',
    pa: { id: 'PA-2026-047821', status: 'APPROVED', authNumber: 'UHC20260310', validFrom: 'Mar 15, 2026', validTo: 'Jun 15, 2026', service: 'MRI Lumbar Spine', authorizedUnits: 1, payer: 'UnitedHealthcare' }
  },
  HANDOFF: {
    text: 'Connecting you to a live staff member now. Your full conversation history will be transferred securely.',
    action: 'INITIATE_HANDOFF',
    urgency: 'NORMAL'
  },
  EMERGENCY: {
    text: '⚠️ This sounds like it may need immediate attention. I\'m escalating you to a live care coordinator right now.',
    action: 'INITIATE_HANDOFF',
    urgency: 'EMERGENCY',
    emergencyNote: 'If this is a life-threatening emergency, please call **911** immediately. For urgent care: (555) 200-4400.'
  },
  PROV_RULES: {
    text: 'Opening Provider Rules — where you configure buffer times, blocked slots, visit durations, reminder schedules, and channel settings per provider.',
    action: 'NAVIGATE_TO',
    target: 'provider-rules'
  },
  COMPLIANCE: {
    text: 'Opening the BAA & Compliance panel — signed Business Associate Agreement, HIPAA technical safeguards, MFA/TOTP configuration, and consent audit.',
    action: 'NAVIGATE_TO',
    target: 'baa'
  },
  DEFAULT: {
    text: 'I\'m here 24/7! I can help with scheduling (new patient or follow-up, in-person or telehealth), consent form e-signatures, real-time insurance verification, upfront cost estimates, bill payment, OCR card upload, PA status, and staff handoff. What would you like to do?',
    quickReplies: ['Schedule a Visit','Check Insurance & Cost','Pay My Bill','Sign Consent Forms','Upload ID / Card','PA Status','Transfer to Staff']
  }
};

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { message = '', sessionId = 'default', patientId = 'MBR-8847-22' } = req.body || {};
  if (!message.trim()) return res.status(400).json({ error: 'message is required' });

  const intent   = detectIntent(message);
  const response = RESPONSES[intent] || RESPONSES.DEFAULT;
  const ts       = new Date().toISOString();

  return res.json({
    ok: true,
    sessionId,
    patientId,
    intent,
    ts,
    response: {
      text:         response.text,
      action:       response.action       || null,
      quickReplies: response.quickReplies || [],
      data:         response.balance || response.pa || response.schedule || response.payers || response.forms || response.reminders || response.schedule || null,
      payers:       response.payers       || null,
      urgency:      response.urgency      || null,
      emergencyNote:response.emergencyNote|| null,
      target:       response.target       || null
    }
  });
};
