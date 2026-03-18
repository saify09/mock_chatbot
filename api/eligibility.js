/**
 * POST /api/eligibility
 * Mock real-time eligibility (RTE) for UHC, Aetna, BCBS, Cigna, Medicare, Medicaid.
 * Returns: coverage, deductible, copay, OOP, cost estimate.
 * Body: { payer, memberId, visitType }
 */

const PAYER_DATA = {
  UHC: {
    name: 'UnitedHealthcare', plan: 'Choice Plus PPO', payerId: 'UHC-87726',
    groupNumber: 'GRP-443821', coverageStatus: 'ACTIVE', coverageType: 'PPO',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 1500, deductibleMet: true, deductibleRemaining: 0,
    outOfPocketMax: 7000, outOfPocketRemaining: 2140,
    copaySpecialist: 40, copayPrimary: 25, coinsurance: 0.20,
    requiresPCPReferral: false, priorAuthRequired: 'Specialist procedures',
    rxBin: '610591', rxGroup: 'MEDGR1',
    costEstimate: { followup: 40, newPatient: 40, telehealth: 40, note: 'Deductible fully met — only co-pay applies' }
  },
  Aetna: {
    name: 'Aetna', plan: 'Choice POS II', payerId: 'AETNA-44821',
    groupNumber: 'GRP-228811', coverageStatus: 'ACTIVE', coverageType: 'POS',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 2000, deductibleMet: false, deductibleRemaining: 1200,
    outOfPocketMax: 8150, outOfPocketRemaining: 4100,
    copaySpecialist: 50, copayPrimary: 30, coinsurance: 0.20,
    requiresPCPReferral: false, priorAuthRequired: 'Specialist & imaging',
    rxBin: '003858', rxGroup: 'AETNARX',
    costEstimate: { followup: 50, newPatient: 50, telehealth: 50, note: 'Deductible not met — co-pay applies; services may apply to deductible' }
  },
  BCBS: {
    name: 'Blue Cross Blue Shield', plan: 'PPO Network', payerId: 'BCBS-99201',
    groupNumber: 'GRP-774433', coverageStatus: 'ACTIVE', coverageType: 'PPO',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 1000, deductibleMet: true, deductibleRemaining: 0,
    outOfPocketMax: 6000, outOfPocketRemaining: 3800,
    copaySpecialist: 35, copayPrimary: 20, coinsurance: 0.15,
    requiresPCPReferral: true, priorAuthRequired: 'Specialist visits',
    rxBin: '004336', rxGroup: 'BCBSRX',
    costEstimate: { followup: 35, newPatient: 35, telehealth: 35, note: 'Deductible met — PCP referral required for specialist visits' }
  },
  Cigna: {
    name: 'Cigna', plan: 'Open Access Plus', payerId: 'CIGNA-18844',
    groupNumber: 'GRP-991122', coverageStatus: 'ACTIVE', coverageType: 'PPO',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 1500, deductibleMet: false, deductibleRemaining: 800,
    outOfPocketMax: 7900, outOfPocketRemaining: 5200,
    copaySpecialist: 45, copayPrimary: 25, coinsurance: 0.20,
    requiresPCPReferral: false, priorAuthRequired: 'High-cost imaging',
    rxBin: '610014', rxGroup: 'CIGNRX',
    costEstimate: { followup: 45, newPatient: 45, telehealth: 45, note: 'Deductible not fully met — co-pay applies; remaining deductible may apply' }
  },
  Medicare: {
    name: 'Medicare', plan: 'Part B / Advantage HMO', payerId: 'MCARE-CMS',
    groupNumber: 'N/A', coverageStatus: 'ACTIVE', coverageType: 'HMO',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 240, deductibleMet: true, deductibleRemaining: 0,
    outOfPocketMax: 2000, outOfPocketRemaining: 1200,
    copaySpecialist: 0, copayPrimary: 0, coinsurance: 0.20,
    requiresPCPReferral: true, priorAuthRequired: 'Specialist & imaging',
    rxBin: 'N/A', rxGroup: 'Medicare Part D',
    costEstimate: { followup: 0, newPatient: 0, telehealth: 0, note: 'Medicare Advantage — $0 co-pay for most primary care visits' }
  },
  Medicaid: {
    name: 'Medicaid', plan: 'State Managed Care', payerId: 'MCAID-STATE',
    groupNumber: 'N/A', coverageStatus: 'ACTIVE', coverageType: 'HMO',
    effectiveDate: '2026-01-01', terminationDate: null,
    deductibleIndividual: 0, deductibleMet: true, deductibleRemaining: 0,
    outOfPocketMax: 0, outOfPocketRemaining: 0,
    copaySpecialist: 3, copayPrimary: 0, coinsurance: 0,
    requiresPCPReferral: true, priorAuthRequired: 'Most specialty services',
    rxBin: 'STATE', rxGroup: 'Medicaid RX',
    costEstimate: { followup: 3, newPatient: 0, telehealth: 0, note: 'Medicaid — very low or $0 cost for covered services' }
  }
};

module.exports = function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { payer = 'UHC', memberId = 'MBR-8847-22', visitType = 'followup' } = req.body || {};

  const data = PAYER_DATA[payer];
  if (!data) return res.status(404).json({ error: `Payer '${payer}' not found`, availablePayers: Object.keys(PAYER_DATA) });

  const vt = visitType === 'new' ? 'newPatient' : visitType === 'telehealth' ? 'telehealth' : 'followup';
  const est = data.costEstimate[vt];

  return res.json({
    ok: true,
    memberId,
    payer,
    verifiedAt: new Date().toISOString(),
    source: 'REALTIME_API_MOCK',
    ...data,
    upfrontEstimate: {
      visitType,
      copay: est,
      deductiblePortion: data.deductibleMet ? 0 : Math.min(data.deductibleRemaining, 150),
      coinsuranceAmount: data.deductibleMet ? 0 : Math.round(150 * data.coinsurance),
      estimatedTotal: est,
      note: data.costEstimate.note
    }
  });
};
