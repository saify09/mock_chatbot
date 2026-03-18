/**
 * POST /api/ocr
 * Mock OCR extraction from ID / insurance card images.
 * Body: { docType: 'id' | 'insurance', fileName }
 * Production: AWS Textract or Google Vision API.
 */

const OCR_RESULTS = {
  id: {
    docType:     'Government ID',
    firstName:   'Maria',
    lastName:    'Santos',
    dob:         '1988-06-14',
    gender:      'F',
    idNumber:    'CA-DL-B8847221',
    issueDate:   '2022-04-10',
    expiryDate:  '2029-06-14',
    address:     '412 Maple Street, San Jose, CA 95101',
    state:       'California',
    confidence:  0.98,
    extractedFields: ['firstName','lastName','dob','gender','idNumber','address','expiryDate']
  },
  insurance: {
    docType:     'Insurance Card',
    payerName:   'UnitedHealthcare',
    planName:    'Choice Plus PPO',
    memberId:    'UHC-88472291',
    groupNumber: 'GRP-443821',
    rxBin:       '610591',
    rxPcn:       'MEDGR1',
    copayPrimary:    '$25',
    copaySpecialist: '$40',
    frontExtracted:  true,
    backExtracted:   true,
    confidence:  0.96,
    extractedFields: ['payerName','planName','memberId','groupNumber','rxBin','rxPcn','copay']
  }
};

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { docType = 'id', fileName = 'upload.jpg' } = req.body || {};

  if (!OCR_RESULTS[docType]) {
    return res.status(400).json({ error: `Unknown docType '${docType}'. Use: id | insurance` });
  }

  // Simulate processing delay signal (actual delay handled client-side)
  const result = {
    ok: true,
    docType,
    fileName,
    processedAt: new Date().toISOString(),
    engine:      'AWS Textract (mock)',
    ...OCR_RESULTS[docType],
    hipaaNote:   'Raw image not stored. Extracted fields encrypted AES-256 and linked to patient record.'
  };

  return res.status(200).json(result);
};
