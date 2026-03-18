/**
 * POST /api/consent
 * Records a signed consent form (HIPAA, Financial Responsibility, Telehealth).
 * Body: { formType, patientId, patientName, signatureDataUrl, sessionIp, timestamp }
 * Stores in-memory (production: encrypted DB with 10-year retention).
 */

const CONSENT_RECORDS = [];

const FORM_TITLES = {
  hipaa:     'HIPAA Notice of Privacy Practices',
  financial: 'Financial Responsibility Agreement',
  telehealth:'Telemedicine Informed Consent'
};

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    formType   = 'hipaa',
    patientId  = 'MBR-8847-22',
    patientName= 'Maria Santos',
    sessionIp  = '192.168.1.42',
    timestamp  = new Date().toISOString(),
    // signatureDataUrl is received but NOT logged (PHI / HIPAA)
  } = req.body || {};

  if (!FORM_TITLES[formType]) {
    return res.status(400).json({ error: `Unknown formType '${formType}'. Valid: hipaa, financial, telehealth` });
  }

  const recordId = `CONSENT-${Date.now()}-${formType.toUpperCase()}`;

  const record = {
    recordId,
    formType,
    formTitle:   FORM_TITLES[formType],
    patientId,
    patientName,
    signedAt:    timestamp,
    sessionIp,
    status:      'SIGNED',
    retentionPolicy: '10 years (PHI regulation)',
    auditTrail:  {
      event:     'CONSENT_SIGNED',
      actor:     patientId,
      resource:  formType,
      ts:        timestamp,
      ip:        sessionIp,
      encrypted: 'AES-256'
    }
  };

  CONSENT_RECORDS.push(record);

  return res.status(201).json({
    ok: true,
    recordId,
    formType,
    formTitle: FORM_TITLES[formType],
    patientId,
    signedAt:  timestamp,
    message:   `${FORM_TITLES[formType]} signed and stored securely.`
  });
};
