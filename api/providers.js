/**
 * GET /api/providers
 * Returns provider scheduling rules — chatbot reads these when showing availability.
 * In production: read from DB. Here: in-memory mock.
 */

const PROVIDERS = {
  patel: {
    id: 'patel',
    name: 'Dr. Anita Patel, MD',
    specialty: 'Primary Care · Internal Medicine',
    npi: '1234567890',
    durations: { new: 60, followup: 30, telehealth: 30 },
    buffers:   { afterTelehealth: 15, afterInPerson: 5, afterProcedure: 30 },
    telehealth: { available: true, days: ['Wednesday','Thursday'], timeOfDay: 'afternoon' },
    enforceNewPatient60: true,
    autoSendPreVisitForm: true,
    requireConsentBeforeBooking: true,
    reminders: { emailHours: 48, smsHours: 24 },
    blockedSlots: [
      { day: 'Friday',    time: 'All day',         reason: 'Procedure Day' },
      { day: 'Monday',    time: '12:00 – 2:00 PM', reason: 'Admin / Charts' },
      { day: 'Wednesday', time: '8:00 – 9:00 AM',  reason: 'Staff Meeting'  }
    ],
    availableSlots: [
      { label: 'Tue 9:00 AM',  type: 'inperson',   available: true  },
      { label: 'Tue 2:30 PM',  type: 'inperson',   available: true  },
      { label: 'Wed 10:00 AM', type: 'telehealth',  available: true  },
      { label: 'Wed 4:00 PM',  type: 'inperson',   available: true  },
      { label: 'Thu 11:30 AM', type: 'inperson',   available: true  },
      { label: 'Thu 3:00 PM',  type: 'telehealth',  available: true  },
      { label: 'Fri — All Day',type: 'blocked',     available: false }
    ]
  },
  rivera: {
    id: 'rivera',
    name: 'Dr. James Rivera, DO',
    specialty: 'Family Medicine',
    npi: '2345678901',
    durations: { new: 45, followup: 20, telehealth: 30 },
    buffers:   { afterTelehealth: 10, afterInPerson: 5, afterProcedure: 20 },
    telehealth: { available: true, days: ['Monday','Wednesday'], timeOfDay: 'morning' },
    enforceNewPatient60: false,
    autoSendPreVisitForm: true,
    requireConsentBeforeBooking: true,
    reminders: { emailHours: 48, smsHours: 24 },
    blockedSlots: [
      { day: 'Tuesday', time: '1:00 – 3:00 PM', reason: 'Hospital Rounds' }
    ],
    availableSlots: [
      { label: 'Mon 8:00 AM',  type: 'telehealth', available: true },
      { label: 'Mon 2:00 PM',  type: 'inperson',  available: true },
      { label: 'Wed 9:00 AM',  type: 'telehealth', available: true },
      { label: 'Thu 10:00 AM', type: 'inperson',  available: true }
    ]
  },
  kim: {
    id: 'kim',
    name: 'Dr. Sara Kim, MD',
    specialty: 'Pediatrics',
    npi: '3456789012',
    durations: { new: 60, followup: 30, telehealth: 30 },
    buffers:   { afterTelehealth: 20, afterInPerson: 5, afterProcedure: 30 },
    telehealth: { available: false, days: [], timeOfDay: '' },
    enforceNewPatient60: true,
    autoSendPreVisitForm: true,
    requireConsentBeforeBooking: true,
    reminders: { emailHours: 48, smsHours: 24 },
    blockedSlots: [
      { day: 'Tuesday', time: '8:00 – 11:00 AM', reason: 'Vaccine Clinic' }
    ],
    availableSlots: [
      { label: 'Mon 10:00 AM', type: 'inperson', available: true },
      { label: 'Wed 1:00 PM',  type: 'inperson', available: true },
      { label: 'Thu 9:00 AM',  type: 'inperson', available: true }
    ]
  }
};

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { id } = req.query;
  if (id) {
    const provider = PROVIDERS[id];
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    return res.json({ ok: true, provider });
  }
  return res.json({ ok: true, providers: Object.values(PROVIDERS) });
};
