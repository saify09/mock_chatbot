/**
 * POST /api/handoff
 * Escalates patient to a live staff member.
 * Body: { patientId, reason, urgency, conversationLog }
 * Production: integrates with Zendesk / Intercom / internal care queue.
 */

const CARE_COORDINATORS = [
  { id: 'CC001', name: 'Jessica M., RN', role: 'Care Coordinator', status: 'AVAILABLE', extension: '2201' },
  { id: 'CC002', name: 'David K., MA',   role: 'Medical Assistant',  status: 'AVAILABLE', extension: '2202' },
  { id: 'CC003', name: 'Sandra R., RN',  role: 'Triage Nurse',       status: 'BUSY',      extension: '2203' }
];

const HANDOFF_QUEUE = [];

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    patientId       = 'MBR-8847-22',
    patientName     = 'Maria Santos',
    reason          = 'Complex inquiry',
    urgency         = 'NORMAL',        // NORMAL | URGENT | EMERGENCY
    conversationLog = []
  } = req.body || {};

  const referenceId = `HO-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9000+1000))}`;
  const ts          = new Date().toISOString();

  // Assign first available coordinator
  const assigned = CARE_COORDINATORS.find(c => c.status === 'AVAILABLE')
                || CARE_COORDINATORS[0];

  const estimatedWait = urgency === 'EMERGENCY' ? '< 1 minute' : urgency === 'URGENT' ? '~2 minutes' : '~3 minutes';

  const record = {
    referenceId,
    patientId,
    patientName,
    reason,
    urgency,
    assignedTo:       assigned,
    estimatedWait,
    status:           'CONNECTING',
    createdAt:        ts,
    conversationLines: conversationLog.length,
    hipaaNote:        'Full conversation history transferred. Session remains HIPAA-encrypted.'
  };

  HANDOFF_QUEUE.push(record);

  return res.status(201).json({
    ok: true,
    referenceId,
    assignedTo:    assigned,
    estimatedWait,
    urgency,
    status:        'CONNECTING',
    message:       `Handoff initiated. ${assigned.name} will join the chat shortly.`,
    emergencyNote: urgency === 'EMERGENCY' ? 'If life-threatening, please call 911 immediately.' : null
  });
};
