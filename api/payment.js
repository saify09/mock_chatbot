/**
 * POST /api/payment
 * Mock PCI-DSS compliant payment processor.
 * Body: { amount, cardLast4, patientId, description }
 * Note: Real implementation integrates Stripe/Braintree.
 *       Card numbers never logged (HIPAA + PCI compliance).
 */

const RECEIPTS = [];

function generateConfId() {
  return `PAY-${new Date().getFullYear()}-${String(Math.floor(Math.random()*99999)).padStart(5,'0')}`;
}

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    amount      = 85.00,
    cardLast4   = '****',
    patientId   = 'MBR-8847-22',
    patientEmail= 'm.santos@email.com',
    description = 'Co-pay — Office Visit'
  } = req.body || {};

  // Simulate occasional card decline (last4 = '0000')
  if (cardLast4 === '0000') {
    return res.status(402).json({ ok: false, error: 'Card declined', code: 'card_declined' });
  }

  const confirmationId = generateConfId();
  const ts = new Date().toISOString();

  const receipt = {
    confirmationId,
    amount: parseFloat(amount).toFixed(2),
    currency: 'USD',
    patientId,
    description,
    processedAt: ts,
    status: 'SUCCEEDED',
    // PCI: never log full card number
    cardMasked: `****-****-****-${cardLast4}`,
    receiptEmail: {
      to:      patientEmail,
      subject: `Payment Receipt — ${confirmationId}`,
      body:    `Payment of $${parseFloat(amount).toFixed(2)} processed.\nConfirmation: ${confirmationId}\nDescription: ${description}\nDate: ${ts}\n\nThank you.\nSunrise Family Medical Billing`
    },
    compliance: { pciLevel: 'PCI-DSS Level 1', cardDataStored: false, encryptedInTransit: 'TLS 1.3' }
  };

  RECEIPTS.push({ confirmationId, patientId, amount, ts });

  return res.status(201).json({ ok: true, receipt });
};
