/* ==========================================================================
   paisakredited. — Shared Multi-Page Flow State & Helpers
   Stores applicant progress across dedicated HTML pages using sessionStorage
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'pk_loan_flow_v1';

  const INR = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  const EXT = global.PAISA_KREDITED_CONFIG || {};
  const PAISA_KREDITED_CONFIG = {
    companyName: EXT.companyName || 'Paisa Kredited',
    brandName: EXT.brandName || 'paisakredited.',
    agentPlanFee: EXT.AGENT_PLAN_FEE || 999,
    whatsappChannelUrl: EXT.WHATSAPP_CHANNEL_URL || 'https://whatsapp.com/channel/0029VaExamplePaisaKredited',
    razorpayKeyPlaceholder: EXT.RAZORPAY_KEY_ID || 'rzp_test_XXXXXXXXXXXXXX'
  };

  function getState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveState(patch) {
    const merged = Object.assign({}, getState(), patch, { updatedAt: Date.now() });
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (e) {
      // Ignore storage quota errors
    }
    return merged;
  }

  function formatINR(num) {
    return INR.format(Math.round(Number(num) || 0));
  }

  function calcEMI(principal, annualRate, months) {
    const p = Number(principal) || 0;
    const n = Number(months) || 12;
    const r = (Number(annualRate) || 18) / 12 / 100;
    if (p <= 0 || n <= 0) return 0;
    const pow = Math.pow(1 + r, n);
    return Math.round((p * r * pow) / (pow - 1));
  }

  function generateOrderId() {
    const rnd = Math.floor(100000 + Math.random() * 899999);
    return `PK-2026-${rnd}`;
  }

  function maskPhone(phone) {
    const p = String(phone || '').replace(/\D/g, '');
    if (p.length !== 10) return phone || '+91 XXXXXXXXXX';
    return `+91 ${p.slice(0, 2)}••••${p.slice(-4)}`;
  }

  function maskPAN(pan) {
    const v = String(pan || '').toUpperCase();
    if (v.length !== 10) return v || '—';
    return `${v.slice(0, 3)}••••${v.slice(-2)}`;
  }

  // Live India Post Pincode API with clean offline fallback
  async function lookupPincode(pin) {
    const clean = String(pin || '').replace(/\D/g, '');
    if (clean.length !== 6) return { ok: false, message: 'Enter a valid 6-digit pincode.' };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      const entry = Array.isArray(data) ? data[0] : null;
      if (entry && entry.Status === 'Success' && entry.PostOffice && entry.PostOffice.length > 0) {
        const po = entry.PostOffice[0];
        return {
          ok: true,
          city: po.District || po.Block || po.Name,
          state: po.State,
          area: po.Name
        };
      }
      return { ok: false, message: 'Pincode not found. You can enter City & State manually.' };
    } catch (e) {
      return { ok: false, message: 'Auto-lookup unavailable right now. Please enter City & State manually.' };
    }
  }

  // Generate dynamic personalized bank offers based on applicant details
  function getPersonalizedOffers(state) {
    const requested = Math.max(10000, Math.min(1000000, Number(state.loanAmount) || 200000));
    const income = Number(state.monthlyIncome) || 40000;
    const isSalaried = (state.employment || 'Salaried').toLowerCase().includes('salaried');

    // Fair income-based multiplier (illustrative matching only)
    const maxCapFactor = isSalaried ? 16 : 14;
    const incomeEligible = Math.min(1000000, Math.max(50000, Math.round((income * maxCapFactor) / 10000) * 10000));
    const baseEligible = Math.min(incomeEligible, requested);

    const catalog = [
      {
        id: 'hdfc',
        name: 'HDFC Bank',
        short: 'HD',
        color: '#004C8F',
        type: isSalaried ? 'Salaried Personal Loan' : 'Business / Self-Employed Loan',
        rate: isSalaried ? 11.99 : 13.50,
        tenure: requested >= 500000 ? 36 : 24,
        fee: '1.50% + GST',
        limitBoost: 1.0,
        tag: 'Best Match'
      },
      {
        id: 'icici',
        name: 'ICICI Bank',
        short: 'IC',
        color: '#B02A30',
        type: isSalaried ? 'Express Personal Loan' : 'Professional Credit Line',
        rate: isSalaried ? 12.49 : 13.99,
        tenure: requested >= 400000 ? 36 : 24,
        fee: '1.75% + GST',
        limitBoost: 0.95,
        tag: ''
      },
      {
        id: 'axis',
        name: 'Axis Bank',
        short: 'AX',
        color: '#97144D',
        type: isSalaried ? 'Digital Salaried Loan' : 'Self-Employed Term Loan',
        rate: isSalaried ? 12.99 : 14.49,
        tenure: requested >= 300000 ? 36 : 24,
        fee: '2.00% + GST',
        limitBoost: 1.0,
        tag: ''
      },
      {
        id: 'kotak',
        name: 'Kotak Mahindra Bank',
        short: 'KM',
        color: '#ED1C24',
        type: isSalaried ? 'Personal Finance Plan' : 'Flexible Cashflow Loan',
        rate: isSalaried ? 13.25 : 14.75,
        tenure: requested >= 300000 ? 30 : 18,
        fee: '2.00% + GST',
        limitBoost: 0.9,
        tag: ''
      },
      {
        id: 'idfc',
        name: 'IDFC FIRST Bank',
        short: 'ID',
        color: '#9C1D26',
        type: isSalaried ? 'Smart Personal Loan' : 'Self-Employed Plus',
        rate: isSalaried ? 13.99 : 15.25,
        tenure: 24,
        fee: '2.00% + GST',
        limitBoost: 0.9,
        tag: ''
      },
      {
        id: 'bajaj',
        name: 'Bajaj Finserv',
        short: 'BF',
        color: '#0072BC',
        type: isSalaried ? 'Flexi Personal Loan' : 'Business Flexi Loan',
        rate: isSalaried ? 14.50 : 15.99,
        tenure: requested >= 500000 ? 36 : 24,
        fee: '2.25% + GST',
        limitBoost: 1.0,
        tag: ''
      }
    ];

    return catalog.map((bank) => {
      const eligibleAmt = Math.max(10000, Math.round((baseEligible * bank.limitBoost) / 5000) * 5000);
      const emi = calcEMI(eligibleAmt, bank.rate, bank.tenure);
      return Object.assign({}, bank, {
        eligibleAmount: eligibleAmt,
        emi
      });
    });
  }

  global.PKFlow = {
    config: PAISA_KREDITED_CONFIG,
    getState,
    saveState,
    formatINR,
    calcEMI,
    generateOrderId,
    maskPhone,
    maskPAN,
    lookupPincode,
    getPersonalizedOffers
  };
})(window);
