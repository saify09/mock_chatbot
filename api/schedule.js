/**
 * POST /api/schedule
 * Bidirectional EHR mock:
 *   - Reads provider availability (filtered by provider rules)
 *   - Writes appointment back to EHR (mock response)
 * Body: { providerId, slot, visitType, patientId, patientName, isNew }
 */

const AUDIT_LOG = [];

function generateApptId() {
  const d = new Date();
  return `APT-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${Math.floor(Math.random()*9000+1000)}`;
}

function generateConfirmationEmail(patient, slot, provider, apptId, visitType) {
  return {
    to: patient.email || 'patient@email.com',
    subject: `Appointment Confirmed — ${apptId}`,
    body: `Dear ${patient.name},\n\nYour appointment has been confirmed.\n\nDetails:\n  • Appointment ID: ${apptId}\n  • Provider: ${provider}\n  • Date/Time: ${slot}\n  • Visit Type: ${visitType}\n\nReminders will be sent 48 hours (email) and 24 hours (SMS) before your visit.\n\nPlease complete your pre-visit health form before the appointment.\n\nSunrise Family Medical\n24/7 Patient Line: (555) 200-4400`
  };
}

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    providerId = 'patel',
    slot       = 'Thu 11:30 AM',
    visitType  = 'followup',
    patientId  = 'MBR-8847-22',
    patientName= 'Maria Santos',
    patientEmail='m.santos@email.com',
    patientPhone='+15558472291',
    isNew      = false
  } = req.body || {};

  const apptId  = generateApptId();
  const mrn     = `MRN-${Math.floor(Math.random()*9000000+1000000)}`;
  const ts      = new Date().toISOString();
  const duration = isNew ? 60 : 30;

  // Mock EHR write confirmation
  const ehrWrite = {
    system:           'Epic FHIR R4',
    status:           'CONFIRMED',
    appointmentId:    apptId,
    patientMRN:       mrn,
    slot,
    providerId,
    visitType,
    duration:         `${duration} minutes`,
    writtenAt:        ts,
    slotStatus:       'UNAVAILABLE — blocked for other patients',
    calendarUpdated:  true
  };

  // Reminder schedule
  const reminders = [
    { channel: 'email', timing: '48 hours before', to: patientEmail, status: 'QUEUED' },
    { channel: 'sms',   timing: '24 hours before', to: patientPhone, status: 'QUEUED', provider: 'Twilio' }
  ];

  // Pre-visit form
  const preVisitForm = {
    formId:   `FRM-${apptId}`,
    sentTo:   patientEmail,
    sentAt:   ts,
    deadline: slot,
    status:   'SENT',
    reminderSchedule: reminders
  };

  // Audit log
  AUDIT_LOG.push({ action: 'APPOINTMENT_BOOKED', apptId, patientId, ts });

  const confirmationEmail = generateConfirmationEmail(
    { name: patientName, email: patientEmail },
    slot, providerId, apptId, visitType
  );

  return res.status(201).json({
    ok: true,
    appointment: {
      id:           apptId,
      slot,
      providerId,
      visitType,
      duration:     `${duration} min`,
      patientId,
      patientName,
      status:       'CONFIRMED'
    },
    ehrWrite,
    reminders,
    preVisitForm,
    confirmationEmail,
    message: `Appointment ${apptId} confirmed and written to EHR. Reminders scheduled.`
  });
};
