import { clampNumber, roundSen } from './payroll.js';

export const INVESTMENT_TYPES = [
  {
    id: 'asb',
    label: 'ASB / ASNB',
    shortLabel: 'ASB',
    defaultRisk: 'low',
    defaultReturnPct: 5.25,
    defaultPlatform: 'myASNB',
    color: '#10b981',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Amanah Saham Bumiputera & fixed-price ASNB funds',
  },
  {
    id: 'asbf',
    label: 'ASB Financing (ASB-F)',
    shortLabel: 'ASB-F',
    defaultRisk: 'medium',
    defaultReturnPct: 5.25,
    defaultFinancingRatePct: 4.35,
    defaultPlatform: 'Maybank / CIMB / RHB',
    color: '#0d9488',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Leveraged ASB certificate with monthly bank installment',
  },
  {
    id: 'tabung_haji',
    label: 'Tabung Haji / FD / MMF',
    shortLabel: 'TH / MMF',
    defaultRisk: 'low',
    defaultReturnPct: 3.5,
    defaultPlatform: 'Tabung Haji / TnG GO+',
    color: '#0284c7',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Tabung Haji, Fixed Deposit, Versa, KDI Save, TnG GO+',
  },
  {
    id: 'gold',
    label: 'Gold (Physical / GAP)',
    shortLabel: 'Gold',
    defaultRisk: 'medium',
    defaultReturnPct: 8.0,
    defaultPlatform: 'Public Gold / MIGA-i',
    color: '#f59e0b',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    description: '999.9 physical gold, Public Gold GAP, Maybank MIGA-i',
  },
  {
    id: 'unit_trust',
    label: 'Unit Trust / Robo / EPF',
    shortLabel: 'Unit Trust',
    defaultRisk: 'medium',
    defaultReturnPct: 7.0,
    defaultPlatform: 'Wahed / StashAway / KWSP',
    color: '#6366f1',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Shariah robo-advisors, unit trusts, voluntary EPF top-ups',
  },
  {
    id: 'stocks',
    label: 'Stocks & ETFs',
    shortLabel: 'Stocks/ETF',
    defaultRisk: 'high',
    defaultReturnPct: 10.0,
    defaultPlatform: 'Moomoo / Rakuten / Webull',
    color: '#8b5cf6',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
    description: 'Bursa Malaysia dividend stocks, US stocks & S&P 500 ETFs',
  },
  {
    id: 'trading',
    label: 'Trading / Crypto',
    shortLabel: 'Trading',
    defaultRisk: 'high',
    defaultReturnPct: 15.0,
    defaultPlatform: 'Luno / Trading Broker',
    color: '#e11d48',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Active swing trading, forex, Bitcoin/crypto & high-risk plays',
  },
  {
    id: 'custom',
    label: 'Custom Investment',
    shortLabel: 'Custom',
    defaultRisk: 'medium',
    defaultReturnPct: 6.0,
    defaultPlatform: 'Other',
    color: '#64748b',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Any other asset, cooperative (Bank Rakyat), or private fund',
  },
];

export const INVESTMENT_TYPE_MAP = Object.fromEntries(
  INVESTMENT_TYPES.map((t) => [t.id, t])
);

export const RISK_LEVELS = [
  {
    id: 'low',
    label: 'Low Risk',
    color: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barClass: 'bg-emerald-500',
  },
  {
    id: 'medium',
    label: 'Medium Risk',
    color: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
  },
  {
    id: 'high',
    label: 'High Risk',
    color: '#e11d48',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    barClass: 'bg-rose-500',
  },
];

export const RISK_LEVEL_MAP = Object.fromEntries(
  RISK_LEVELS.map((r) => [r.id, r])
);

export const INVESTMENT_QUICK_TEMPLATES = [
  {
    label: 'ASB (5.25%)',
    preset: {
      name: 'ASB Utama',
      type: 'asb',
      riskLevel: 'low',
      platform: 'myASNB',
      expectedReturnPct: 5.25,
      monthlyContribution: 300,
      certificateAmount: 0,
      financingRatePct: 0,
    },
  },
  {
    label: 'ASB-F RM50k',
    preset: {
      name: 'ASB Financing 50k',
      type: 'asbf',
      riskLevel: 'medium',
      platform: 'Maybank',
      expectedReturnPct: 5.25,
      monthlyContribution: 270,
      certificateAmount: 50000,
      financingRatePct: 4.35,
    },
  },
  {
    label: 'Gold GAP',
    preset: {
      name: 'Public Gold GAP (999.9)',
      type: 'gold',
      riskLevel: 'medium',
      platform: 'Public Gold',
      expectedReturnPct: 8.0,
      monthlyContribution: 150,
      certificateAmount: 0,
      financingRatePct: 0,
    },
  },
  {
    label: 'Bursa / US ETF',
    preset: {
      name: 'S&P 500 / Bursa Dividend',
      type: 'stocks',
      riskLevel: 'high',
      platform: 'Moomoo',
      expectedReturnPct: 10.0,
      monthlyContribution: 200,
      certificateAmount: 0,
      financingRatePct: 0,
    },
  },
  {
    label: 'Trading / Crypto',
    preset: {
      name: 'Active Trade / Luno BTC',
      type: 'trading',
      riskLevel: 'high',
      platform: 'Luno',
      expectedReturnPct: 15.0,
      monthlyContribution: 100,
      certificateAmount: 0,
      financingRatePct: 0,
    },
  },
];

/**
 * Computes per-holding performance metrics (P/L, ROI%, annual expected return,
 * and ASB-F dividend vs installment metrics when applicable).
 */
export function evaluateHolding(holding) {
  const invested = Math.max(0, Number(holding.investedAmount) || 0);
  const current = Math.max(0, Number(holding.currentValue) || 0);
  const monthly = Math.max(0, Number(holding.monthlyContribution) || 0);
  const returnPct = clampNumber(holding.expectedReturnPct ?? 5, -50, 200);
  const certAmount = Math.max(0, Number(holding.certificateAmount) || 0);
  const financingRatePct = clampNumber(holding.financingRatePct ?? 0, 0, 25);

  const profitLoss = roundSen(current - invested);
  const roiPct = invested > 0 ? roundSen((profitLoss / invested) * 100) : 0;

  // For ASB-F, annual ASB dividend is declared on the full financing certificate + accumulated dividend value
  const isAsbf = holding.type === 'asbf' && certAmount > 0;
  const dividendBase = isAsbf ? certAmount + current : current;
  const expectedAnnualDividend = roundSen(dividendBase * (returnPct / 100));
  const annualInstallment = roundSen(monthly * 12);
  const asbfNetCashflow = isAsbf
    ? roundSen(expectedAnnualDividend - annualInstallment)
    : null;

  return {
    invested,
    current,
    monthly,
    returnPct,
    certAmount,
    financingRatePct,
    profitLoss,
    roiPct,
    isAsbf,
    expectedAnnualDividend,
    annualInstallment,
    asbfNetCashflow,
  };
}

/**
 * Aggregates full investment portfolio KPIs, asset allocation, and risk exposure.
 */
export function calculatePortfolioSummary(investments = []) {
  let totalInvested = 0;
  let totalCurrentValue = 0;
  let totalMonthlyCommitment = 0;
  let totalExpectedAnnualReturn = 0;
  let totalAsbfCertificateExposure = 0;

  const typeTotals = {};
  const riskTotals = { low: 0, medium: 0, high: 0 };

  for (const item of investments) {
    const m = evaluateHolding(item);
    totalInvested += m.invested;
    totalCurrentValue += m.current;
    totalMonthlyCommitment += m.monthly;
    totalExpectedAnnualReturn += m.expectedAnnualDividend;
    if (m.isAsbf) {
      totalAsbfCertificateExposure += m.certAmount;
    }

    const typeKey = INVESTMENT_TYPE_MAP[item.type] ? item.type : 'custom';
    typeTotals[typeKey] = (typeTotals[typeKey] || 0) + m.current;

    const riskKey = RISK_LEVEL_MAP[item.riskLevel]
      ? item.riskLevel
      : INVESTMENT_TYPE_MAP[typeKey]?.defaultRisk || 'medium';
    riskTotals[riskKey] = (riskTotals[riskKey] || 0) + m.current;
  }

  totalInvested = roundSen(totalInvested);
  totalCurrentValue = roundSen(totalCurrentValue);
  totalMonthlyCommitment = roundSen(totalMonthlyCommitment);
  totalExpectedAnnualReturn = roundSen(totalExpectedAnnualReturn);
  totalAsbfCertificateExposure = roundSen(totalAsbfCertificateExposure);

  const totalProfitLoss = roundSen(totalCurrentValue - totalInvested);
  const totalRoiPct =
    totalInvested > 0 ? roundSen((totalProfitLoss / totalInvested) * 100) : 0;

  const yieldDenominator = totalCurrentValue + totalAsbfCertificateExposure;
  const weightedAvgYieldPct =
    yieldDenominator > 0
      ? roundSen((totalExpectedAnnualReturn / yieldDenominator) * 100)
      : 0;

  const byType = Object.entries(typeTotals)
    .filter(([, value]) => value > 0)
    .map(([typeId, value]) => {
      const meta = INVESTMENT_TYPE_MAP[typeId] || INVESTMENT_TYPE_MAP.custom;
      return {
        id: typeId,
        name: meta.shortLabel,
        fullName: meta.label,
        value: roundSen(value),
        color: meta.color,
        pct: totalCurrentValue > 0 ? (value / totalCurrentValue) * 100 : 0,
      };
    })
    .sort((a, b) => b.value - a.value);

  const byRisk = RISK_LEVELS.map((r) => {
    const val = roundSen(riskTotals[r.id] || 0);
    return {
      ...r,
      value: val,
      pct: totalCurrentValue > 0 ? (val / totalCurrentValue) * 100 : 0,
    };
  });

  return {
    count: investments.length,
    totalInvested,
    totalCurrentValue,
    totalProfitLoss,
    totalRoiPct,
    totalMonthlyCommitment,
    totalExpectedAnnualReturn,
    totalAsbfCertificateExposure,
    weightedAvgYieldPct,
    byType,
    byRisk,
  };
}

/**
 * Projects multi-asset portfolio compounding over 1 to 10 years,
 * honoring each holding's individual expected return % and monthly DCA/installment.
 */
export function calculatePortfolioProjection(investments = [], years = 5) {
  const safeYears = clampNumber(Math.round(Number(years) || 5), 1, 10);

  // Track each holding's live simulated balance
  const states = investments.map((item) => {
    const m = evaluateHolding(item);
    return {
      isAsbf: m.isAsbf,
      certAmount: m.certAmount,
      balance: m.current,
      contributed: m.invested,
      monthly: m.monthly,
      monthlyRate: Math.max(-0.5, m.returnPct / 100) / 12,
      annualRate: Math.max(-0.5, m.returnPct / 100),
      financingRate: m.financingRatePct / 100,
    };
  });

  const initialValue = roundSen(states.reduce((s, h) => s + h.balance, 0));
  const initialContributed = roundSen(
    states.reduce((s, h) => s + h.contributed, 0)
  );

  const yearlyPoints = [
    {
      year: 0,
      label: 'Now',
      projectedValue: initialValue,
      totalContributed: initialContributed,
      projectedGain: roundSen(initialValue - initialContributed),
    },
  ];

  for (let y = 1; y <= safeYears; y++) {
    for (let m = 1; m <= 12; m++) {
      for (const h of states) {
        if (h.isAsbf) {
          // ASB-F: Monthly installment builds modest surrender principal (~30% of installment early on)
          // and annual ASB dividend is declared on (certificate + accumulated dividend balance) at year-end.
          const monthlyInterest = (h.certAmount * h.financingRate) / 12;
          const principalPaid = Math.max(0, h.monthly - monthlyInterest);
          h.contributed += h.monthly;
          h.balance += principalPaid;
          if (m === 12) {
            const annualDiv = (h.certAmount + h.balance) * h.annualRate;
            h.balance += annualDiv;
          }
        } else {
          h.balance = h.balance * (1 + h.monthlyRate) + h.monthly;
          h.contributed += h.monthly;
        }
      }
    }

    const totalVal = roundSen(states.reduce((s, h) => s + h.balance, 0));
    const totalContrib = roundSen(states.reduce((s, h) => s + h.contributed, 0));

    yearlyPoints.push({
      year: y,
      label: `Yr ${y}`,
      projectedValue: totalVal,
      totalContributed: totalContrib,
      projectedGain: roundSen(totalVal - totalContrib),
    });
  }

  const finalPoint = yearlyPoints[yearlyPoints.length - 1];
  return {
    years: safeYears,
    initialValue,
    endingValue: finalPoint.projectedValue,
    endingContributed: finalPoint.totalContributed,
    endingGain: finalPoint.projectedGain,
    yearlyPoints,
  };
}
