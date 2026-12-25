/* ==========================================================================
   paisakredited. — Interactive Application Logic
   Compliant Personal Loan Platform (Up to ₹10,00,000 • Salaried & Self-Employed)
   ========================================================================== */

(function () {
  'use strict';

  // State
  let selectedLoanAmount = 200000;
  let selectedEmployment = 'Salaried Loan';
  let currentCaptchaAnswer = '';
  let otpCountdownTimer = null;
  let otpSecondsLeft = 30;

  const INR = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  // --------------------------------------------------------------------------
  // 1. Sticky Header, Scroll State & Mobile Drawer
  // --------------------------------------------------------------------------
  const header = document.getElementById('siteHeader');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 12) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    document.body.classList.toggle('past-hero', window.scrollY > 560);
  }, { passive: true });

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.scrollToApply = function (amount) {
    if (amount) {
      selectedLoanAmount = amount;
      syncCalculatorAmount(amount);
    }
    const card = document.getElementById('apply-card');
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        const phoneInput = document.getElementById('phoneInput');
        if (phoneInput) phoneInput.focus({ preventScroll: true });
      }, 550);
    }
  };

  // --------------------------------------------------------------------------
  // 2. Smooth Vertical Rotating Hero Headline (Salaried <-> Self-Employed)
  //    Swoosh underline snugly tracks the active word width; "Indians" stays static
  // --------------------------------------------------------------------------
  const audienceWrap = document.querySelector('.rotating-audience-wrap');
  const audienceItems = document.querySelectorAll('.audience-item');
  let audienceIdx = 0;

  function syncAudienceWidth(el) {
    if (!audienceWrap || !el) return;
    audienceWrap.style.width = `${Math.ceil(el.getBoundingClientRect().width) + 2}px`;
  }

  if (audienceItems.length > 1) {
    const applyInitialWidth = () => syncAudienceWidth(audienceItems[audienceIdx]);
    applyInitialWidth();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(applyInitialWidth);
    }
    window.addEventListener('resize', applyInitialWidth);

    setInterval(() => {
      const current = audienceItems[audienceIdx];
      const nextIdx = (audienceIdx + 1) % audienceItems.length;
      const next = audienceItems[nextIdx];

      syncAudienceWidth(next);

      current.classList.remove('is-active');
      current.classList.add('is-exit');

      next.classList.remove('is-exit');
      void next.offsetWidth;
      next.classList.add('is-active');

      setTimeout(() => {
        current.classList.remove('is-exit');
      }, 650);

      audienceIdx = nextIdx;
    }, 3000);
  }

  // --------------------------------------------------------------------------
  // 3. Employment Type Toggle (Salaried vs Self-Employed)
  // --------------------------------------------------------------------------
  const employmentTabs = document.querySelectorAll('.employment-tab');
  const panHelperText = document.getElementById('panHelperText');

  employmentTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      employmentTabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      selectedEmployment = tab.dataset.employment || 'Salaried Loan';
      if (panHelperText) {
        panHelperText.textContent = selectedEmployment.toLowerCase().includes('self')
          ? 'Individual / Business PAN'
          : 'For Credit Assessment';
      }
    });
  });

  // --------------------------------------------------------------------------
  // 4. Custom Canvas Security Check (Math Challenge)
  // --------------------------------------------------------------------------
  const captchaCanvas = document.getElementById('captchaCanvas');
  const captchaRefreshBtn = document.getElementById('captchaRefreshBtn');

  function generateCaptcha() {
    if (!captchaCanvas) return;
    const ctx = captchaCanvas.getContext('2d');
    const a = Math.floor(Math.random() * 9) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    currentCaptchaAnswer = String(a + b);

    const w = captchaCanvas.width;
    const h = captchaCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 193, 7, 0.45)' : 'rgba(10, 10, 12, 0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }

    ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#0A0A0C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((Math.random() - 0.5) * 0.08);
    ctx.fillText(`${a} + ${b} = ?`, 0, 1);
    ctx.restore();

    const captchaInput = document.getElementById('captchaInput');
    if (captchaInput) captchaInput.value = '';
  }

  generateCaptcha();
  if (captchaRefreshBtn) {
    captchaRefreshBtn.addEventListener('click', generateCaptcha);
  }

  // Input Sanitization
  const phoneInput = document.getElementById('phoneInput');
  const panInput = document.getElementById('panInput');
  const captchaInputEl = document.getElementById('captchaInput');

  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
      clearFieldError('phoneError');
    });
  }

  if (panInput) {
    panInput.addEventListener('input', () => {
      panInput.value = panInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      clearFieldError('panError');
    });
  }

  if (captchaInputEl) {
    captchaInputEl.addEventListener('input', () => clearFieldError('captchaError'));
  }

  function showFieldError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
  }

  function clearFieldError(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('visible');
  }

  // --------------------------------------------------------------------------
  // 5. Upgraded 3-Step 6-Digit OTP Verification Experience
  // --------------------------------------------------------------------------
  const heroForm = document.getElementById('eligibilityForm');
  const otpModal = document.getElementById('otpModal');
  const otpStepView = document.getElementById('otpStepView');
  const approvalStepView = document.getElementById('approvalStepView');
  const otpSummary = document.getElementById('otpSummary');
  const otpMaskedPhone = document.getElementById('otpMaskedPhone');
  const otpError = document.getElementById('otpError');
  const otpToast = document.getElementById('otpToast');
  const otpInputsWrap = document.querySelector('.otp-inputs-6');
  const otpInputs = document.querySelectorAll('.otp-inputs-6 input');
  const verifyOtpBtn = document.getElementById('verifyOtpBtn');
  const otpEditBtn = document.getElementById('otpEditBtn');
  const otpResendBtn = document.getElementById('otpResendBtn');
  const otpTimerWrap = document.getElementById('otpTimerWrap');
  const otpTimerEl = document.getElementById('otpTimer');

  const stepNode2 = document.getElementById('stepNode2');
  const stepNode3 = document.getElementById('stepNode3');
  const stepLine2 = document.getElementById('stepLine2');

  function setStepperStage(stage) {
    if (!stepNode2 || !stepNode3 || !stepLine2) return;
    if (stage === 2) {
      stepNode2.className = 'stepper-node active';
      stepNode2.querySelector('.stepper-dot').textContent = '2';
      stepLine2.className = 'stepper-line';
      stepNode3.className = 'stepper-node';
    } else if (stage === 3) {
      stepNode2.className = 'stepper-node done';
      stepNode2.querySelector('.stepper-dot').innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      stepLine2.className = 'stepper-line active';
      stepNode3.className = 'stepper-node active';
    }
  }

  function startOtpCountdown() {
    clearInterval(otpCountdownTimer);
    otpSecondsLeft = 30;
    if (otpResendBtn) otpResendBtn.disabled = true;
    if (otpTimerWrap) otpTimerWrap.style.visibility = 'visible';
    if (otpTimerEl) otpTimerEl.textContent = '00:30';

    otpCountdownTimer = setInterval(() => {
      otpSecondsLeft -= 1;
      if (otpSecondsLeft <= 0) {
        clearInterval(otpCountdownTimer);
        if (otpResendBtn) otpResendBtn.disabled = false;
        if (otpTimerWrap) otpTimerWrap.style.visibility = 'hidden';
      } else if (otpTimerEl) {
        otpTimerEl.textContent = `00:${String(otpSecondsLeft).padStart(2, '0')}`;
      }
    }, 1000);
  }

  function showOtpToast(msg) {
    if (!otpToast) return;
    otpToast.textContent = msg;
    otpToast.classList.add('visible');
    setTimeout(() => otpToast.classList.remove('visible'), 3500);
  }

  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const phone = phoneInput ? phoneInput.value.trim() : '';
      const pan = panInput ? panInput.value.trim() : '';
      const captchaVal = captchaInputEl ? captchaInputEl.value.trim() : '';
      const consent = document.getElementById('consentCheck');

      if (!/^[6-9]\d{9}$/.test(phone)) {
        showFieldError('phoneError', 'Enter a valid 10-digit Indian mobile number.');
        valid = false;
      }

      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
        showFieldError('panError', 'Enter a valid 10-character PAN (e.g., ABCDE1234F).');
        valid = false;
      }

      if (captchaVal !== currentCaptchaAnswer) {
        showFieldError('captchaError', 'Incorrect answer. Please solve the math check.');
        valid = false;
      }

      if (consent && !consent.checked) {
        showFieldError('consentError', 'Please check the box to give explicit consent before continuing.');
        valid = false;
      } else {
        clearFieldError('consentError');
      }

      if (!valid) return;

      // Save Step 1 data and redirect straight to dedicated clean OTP page!
      if (window.KredzaFlow) {
        window.KredzaFlow.saveState({
          employment: selectedEmployment,
          mobile: phone,
          pan: pan,
          loanAmount: selectedLoanAmount,
          otpVerified: false,
          source: 'hero'
        });
      }
      window.location.href = 'otp.html';
      return;
    });
  }

  // Edit mobile link
  if (otpEditBtn) {
    otpEditBtn.addEventListener('click', () => {
      clearInterval(otpCountdownTimer);
      closeModal(otpModal);
      setTimeout(() => phoneInput && phoneInput.focus(), 180);
    });
  }

  // Resend OTP
  if (otpResendBtn) {
    otpResendBtn.addEventListener('click', () => {
      otpInputs.forEach(inp => {
        inp.value = '';
        inp.classList.remove('filled');
      });
      if (otpError) otpError.classList.remove('visible');
      if (otpInputsWrap) otpInputsWrap.classList.remove('has-error');
      startOtpCountdown();
      showOtpToast('A new 6-digit demo OTP has been generated.');
      otpInputs[0] && otpInputs[0].focus();
    });
  }

  // 6-digit OTP keyboard + full paste navigation
  otpInputs.forEach((input, idx) => {
    input.addEventListener('input', () => {
      const digit = input.value.replace(/\D/g, '').slice(0, 1);
      input.value = digit;
      input.classList.toggle('filled', Boolean(digit));
      if (otpInputsWrap) otpInputsWrap.classList.remove('has-error');
      if (otpError) otpError.classList.remove('visible');
      if (digit && idx < otpInputs.length - 1) {
        otpInputs[idx + 1].focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) {
        otpInputs[idx - 1].focus();
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        otpInputs[idx - 1].focus();
      } else if (e.key === 'ArrowRight' && idx < otpInputs.length - 1) {
        otpInputs[idx + 1].focus();
      } else if (e.key === 'Enter' && verifyOtpBtn) {
        verifyOtpBtn.click();
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData)
        .getData('text')
        .replace(/\D/g, '')
        .slice(0, otpInputs.length);
      if (!pasted) return;
      pasted.split('').forEach((ch, i) => {
        if (otpInputs[i]) {
          otpInputs[i].value = ch;
          otpInputs[i].classList.add('filled');
        }
      });
      const focusIdx = Math.min(pasted.length, otpInputs.length - 1);
      otpInputs[focusIdx].focus();
    });
  });

  if (verifyOtpBtn) {
    verifyOtpBtn.addEventListener('click', () => {
      const code = Array.from(otpInputs).map(i => i.value).join('');
      if (code.length < 6) {
        if (otpError) {
          otpError.textContent = 'Please enter all 6 digits (demo preview accepts any 6 digits).';
          otpError.classList.add('visible');
        }
        if (otpInputsWrap) otpInputsWrap.classList.add('has-error');
        const firstEmpty = Array.from(otpInputs).find(i => !i.value);
        if (firstEmpty) firstEmpty.focus();
        return;
      }

      // Smooth bank-grade verifying spinner transition
      verifyOtpBtn.classList.add('is-loading');
      verifyOtpBtn.disabled = true;
      verifyOtpBtn.querySelector('.btn-label').textContent = 'Verifying securely...';

      setTimeout(() => {
        clearInterval(otpCountdownTimer);
        const refNum = Math.floor(100000 + Math.random() * 899999);
        const refIdEl = document.getElementById('refIdText');
        const approvedAmtEl = document.getElementById('approvedAmt');
        const approvedEmpEl = document.getElementById('approvedEmployment');

        if (refIdEl) refIdEl.textContent = `PK-2026-${refNum}`;
        if (approvedAmtEl) approvedAmtEl.textContent = INR.format(selectedLoanAmount);
        if (approvedEmpEl) approvedEmpEl.textContent = selectedEmployment;

        setStepperStage(3);
        if (otpStepView) otpStepView.style.display = 'none';
        if (approvalStepView) approvalStepView.style.display = 'block';
        generateCaptcha();
      }, 950);
    });
  }

  // --------------------------------------------------------------------------
  // 6. Loan Tier Cards + Interactive Reducing-Balance EMI Calculator (Up to ₹10L)
  // --------------------------------------------------------------------------
  const tierCards = document.querySelectorAll('.tier-card');
  const amtSlider = document.getElementById('amtSlider');
  const monthsSlider = document.getElementById('monthsSlider');
  const rateSlider = document.getElementById('rateSlider');

  const amtValueEl = document.getElementById('amtValue');
  const monthsValueEl = document.getElementById('monthsValue');
  const rateValueEl = document.getElementById('rateValue');

  const calcEmiEl = document.getElementById('calcEmi');
  const calcPrincipalEl = document.getElementById('calcPrincipal');
  const calcInterestEl = document.getElementById('calcInterest');
  const calcFeesEl = document.getElementById('calcFees');
  const calcDisbursalEl = document.getElementById('calcDisbursal');
  const calcTotalEl = document.getElementById('calcTotal');

  const donutInterest = document.getElementById('donutInterest');
  const donutFees = document.getElementById('donutFees');
  const donutPrincipal = document.getElementById('donutPrincipal');

  function syncCalculatorAmount(amount) {
    if (!amtSlider) return;
    amtSlider.value = amount;
    updateCalculator();
    highlightMatchingTier(amount);
  }

  function highlightMatchingTier(amount) {
    tierCards.forEach(card => {
      const cardAmt = Number(card.dataset.amount);
      card.classList.toggle('active', cardAmt === Number(amount));
    });
  }

  function styleRangeTrack(slider) {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const val = Number(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.background = `linear-gradient(90deg, #FFC107 0%, #FFC107 ${pct}%, #ECEAE3 ${pct}%, #ECEAE3 100%)`;
  }

  function updateCalculator() {
    if (!amtSlider || !monthsSlider || !rateSlider) return;

    const principal = Number(amtSlider.value);
    const months = Number(monthsSlider.value);
    const annualRate = Number(rateSlider.value);
    selectedLoanAmount = principal;

    styleRangeTrack(amtSlider);
    styleRangeTrack(monthsSlider);
    styleRangeTrack(rateSlider);

    // Exact Reducing Balance EMI formula
    const monthlyRate = annualRate / 12 / 100;
    const pow = Math.pow(1 + monthlyRate, months);
    const monthlyEmi = Math.round((principal * monthlyRate * pow) / (pow - 1));
    const totalRepayment = monthlyEmi * months;
    const interest = Math.max(0, totalRepayment - principal);

    const procFee = Math.round(principal * 0.02); // 2% processing fee
    const gst = Math.round(procFee * 0.18);       // 18% GST
    const totalFees = procFee + gst;
    const netDisbursal = principal - totalFees;

    if (amtValueEl) amtValueEl.textContent = INR.format(principal);
    if (monthsValueEl) monthsValueEl.textContent = `${months} Months`;
    if (rateValueEl) rateValueEl.textContent = `${annualRate}% p.a.`;

    if (calcEmiEl) calcEmiEl.textContent = INR.format(monthlyEmi);
    if (calcPrincipalEl) calcPrincipalEl.textContent = INR.format(principal);
    if (calcInterestEl) calcInterestEl.textContent = INR.format(interest);
    if (calcFeesEl) calcFeesEl.textContent = INR.format(totalFees);
    if (calcDisbursalEl) calcDisbursalEl.textContent = INR.format(netDisbursal);
    if (calcTotalEl) calcTotalEl.textContent = INR.format(totalRepayment);

    const C = 2 * Math.PI * 52;
    const grandTotal = principal + interest + totalFees;
    const pLen = (principal / grandTotal) * C;
    const iLen = (interest / grandTotal) * C;
    const fLen = (totalFees / grandTotal) * C;

    if (donutPrincipal) {
      donutPrincipal.style.strokeDasharray = `${pLen} ${C}`;
      donutPrincipal.style.strokeDashoffset = '0';
    }
    if (donutInterest) {
      donutInterest.style.strokeDasharray = `${iLen} ${C}`;
      donutInterest.style.strokeDashoffset = `${-pLen}`;
    }
    if (donutFees) {
      donutFees.style.strokeDasharray = `${fLen} ${C}`;
      donutFees.style.strokeDashoffset = `${-(pLen + iLen)}`;
    }

    highlightMatchingTier(principal);
  }

  [amtSlider, monthsSlider, rateSlider].forEach(slider => {
    if (slider) slider.addEventListener('input', updateCalculator);
  });

  tierCards.forEach(card => {
    card.addEventListener('click', () => {
      const amount = Number(card.dataset.amount);
      syncCalculatorAmount(amount);
      const calcSec = document.getElementById('emi-calculator');
      if (calcSec) {
        calcSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  updateCalculator();

  // --------------------------------------------------------------------------
  // 7. FAQ Single-Open Accordion
  // --------------------------------------------------------------------------
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      faqItems.forEach(other => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.faq-trigger');
        const otherPanel = other.querySelector('.faq-panel');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        if (otherPanel) otherPanel.style.maxHeight = '0px';
      });

      if (!isOpen) {
        item.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  if (faqItems[0]) {
    const firstPanel = faqItems[0].querySelector('.faq-panel');
    const firstBtn = faqItems[0].querySelector('.faq-trigger');
    faqItems[0].classList.add('open');
    if (firstBtn) firstBtn.setAttribute('aria-expanded', 'true');
    if (firstPanel) firstPanel.style.maxHeight = firstPanel.scrollHeight + 'px';
  }

  // --------------------------------------------------------------------------
  // 8. Modals Utility (Login, Pay Now, Complete PG/Meta/RBI Policy Modals)
  // --------------------------------------------------------------------------
  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.classList.add('modal-open');
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    clearInterval(otpCountdownTimer);
    if (!document.querySelector('.modal-backdrop.open')) {
      document.body.classList.remove('modal-open');
    }
  }

  window.closeAllModals = function () {
    clearInterval(otpCountdownTimer);
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    document.body.classList.remove('modal-open');
  };

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(btn.closest('.modal-backdrop'));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') window.closeAllModals();
  });

  // Auth / Repay Modal with Demo OTP (123456) -> Customer Panel (dashboard.html)
  const DEMO_LOGIN_OTP = '123456';
  const authModal = document.getElementById('authModal');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const authActionBtn = document.getElementById('authActionBtn');
  const authNotice = document.getElementById('authNotice');
  const authTabs = document.querySelectorAll('.auth-tab');
  const authForm = document.getElementById('authForm');
  const authOtpStep = document.getElementById('authOtpStep');
  const authPhoneInput = document.getElementById('authPhone');
  const authMaskedPhone = document.getElementById('authMaskedPhone');
  const authOtpInputs = document.querySelectorAll('.auth-otp-inputs input');
  const authOtpError = document.getElementById('authOtpError');
  const authVerifyOtpBtn = document.getElementById('authVerifyOtpBtn');
  const authEditPhoneBtn = document.getElementById('authEditPhoneBtn');
  const authAutoFillOtpBtn = document.getElementById('authAutoFillOtpBtn');
  let activeAuthMode = 'login';
  let loginMobile = '';

  function setAuthTab(mode) {
    activeAuthMode = mode;
    authTabs.forEach(t => t.classList.toggle('active', t.dataset.authMode === mode));
    if (authForm) authForm.style.display = 'block';
    if (authOtpStep) authOtpStep.style.display = 'none';
    if (authOtpError) authOtpError.classList.remove('visible');

    if (mode === 'repay') {
      if (authTitle) authTitle.textContent = 'Repay Your Loan Securely';
      if (authSubtitle) authSubtitle.textContent = 'Use only our official website repayment portal.';
      if (authActionBtn) authActionBtn.textContent = 'Fetch Active Loan →';
    } else {
      if (authTitle) authTitle.textContent = 'Customer Login';
      if (authSubtitle) authSubtitle.textContent = 'Sign in with Demo OTP (123456) to track your loan & upload documents.';
      if (authActionBtn) authActionBtn.textContent = 'Send Demo OTP →';
    }
    if (authNotice) authNotice.style.display = 'none';
  }

  authTabs.forEach(tab => {
    tab.addEventListener('click', () => setAuthTab(tab.dataset.authMode));
  });

  if (authPhoneInput) {
    authPhoneInput.addEventListener('input', () => {
      authPhoneInput.value = authPhoneInput.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  document.querySelectorAll('[data-open-auth]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      setAuthTab(trigger.dataset.openAuth || 'login');
      openModal(authModal);
    });
  });

  if (authForm) {
    authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = authPhoneInput ? authPhoneInput.value.replace(/\D/g, '') : '';
      if (!/^[6-9]\d{9}$/.test(val)) {
        if (authNotice) {
          authNotice.textContent = 'Please enter a valid 10-digit Indian mobile number.';
          authNotice.style.display = 'block';
        }
        return;
      }

      if (activeAuthMode === 'repay') {
        if (authNotice) {
          authNotice.textContent = `Demo Preview: Active loan lookup prepared for +91 ${val}. Connect your live repayment gateway before go-live.`;
          authNotice.style.display = 'block';
        }
        return;
      }

      // Login mode -> show 6-digit Demo OTP step (123456)
      loginMobile = val;
      if (authNotice) authNotice.style.display = 'none';
      if (authMaskedPhone) authMaskedPhone.textContent = `+91 ${val.slice(0, 2)}••••${val.slice(-4)}`;
      authForm.style.display = 'none';
      if (authOtpStep) authOtpStep.style.display = 'block';
      authOtpInputs.forEach(i => { i.value = ''; i.classList.remove('filled'); });
      if (authOtpError) authOtpError.classList.remove('visible');
      setTimeout(() => authOtpInputs[0] && authOtpInputs[0].focus(), 100);
    });
  }

  if (authEditPhoneBtn) {
    authEditPhoneBtn.addEventListener('click', () => {
      if (authOtpStep) authOtpStep.style.display = 'none';
      if (authForm) authForm.style.display = 'block';
      setTimeout(() => authPhoneInput && authPhoneInput.focus(), 80);
    });
  }

  if (authAutoFillOtpBtn) {
    authAutoFillOtpBtn.addEventListener('click', () => {
      DEMO_LOGIN_OTP.split('').forEach((ch, i) => {
        if (authOtpInputs[i]) {
          authOtpInputs[i].value = ch;
          authOtpInputs[i].classList.add('filled');
        }
      });
      if (authOtpError) authOtpError.classList.remove('visible');
    });
  }

  authOtpInputs.forEach((input, idx) => {
    input.addEventListener('input', () => {
      const digit = input.value.replace(/\D/g, '').slice(0, 1);
      input.value = digit;
      input.classList.toggle('filled', Boolean(digit));
      if (authOtpError) authOtpError.classList.remove('visible');
      if (digit && idx < authOtpInputs.length - 1) authOtpInputs[idx + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) authOtpInputs[idx - 1].focus();
      if (e.key === 'Enter' && authVerifyOtpBtn) authVerifyOtpBtn.click();
    });
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
      pasted.split('').forEach((ch, i) => {
        if (authOtpInputs[i]) {
          authOtpInputs[i].value = ch;
          authOtpInputs[i].classList.add('filled');
        }
      });
      if (authOtpInputs[Math.min(pasted.length, 5)]) authOtpInputs[Math.min(pasted.length, 5)].focus();
    });
  });

  if (authVerifyOtpBtn) {
    authVerifyOtpBtn.addEventListener('click', () => {
      const entered = Array.from(authOtpInputs).map(i => i.value).join('');
      if (entered !== DEMO_LOGIN_OTP) {
        if (authOtpError) {
          authOtpError.textContent = `Invalid OTP. Please enter Demo OTP: ${DEMO_LOGIN_OTP}`;
          authOtpError.classList.add('visible');
        }
        return;
      }

      authVerifyOtpBtn.classList.add('is-loading');
      authVerifyOtpBtn.disabled = true;
      authVerifyOtpBtn.querySelector('.btn-label').textContent = 'Opening Customer Panel...';

      // Save customer session synced in localStorage (shared between browser & installed app!)
      try {
        const existingFlow = window.KredzaFlow ? window.KredzaFlow.getState() : {};
        const mobileToUse = loginMobile || existingFlow.mobile || '9876543210';
        const existingPortalRaw = localStorage.getItem('kredza_customer_portal_v1');
        const existingPortal = existingPortalRaw ? JSON.parse(existingPortalRaw) : {};
        const appId = existingPortal.applicationId || existingFlow.orderId || `KRD-2026-${Math.floor(100000 + Math.random() * 899999)}`;

        const mergedPortal = Object.assign({}, existingPortal, {
          loggedIn: true,
          loggedInAt: new Date().toISOString(),
          applicationId: appId,
          mobile: mobileToUse,
          fullName: existingFlow.fullName || existingPortal.fullName || 'KREDZA Customer',
          email: existingFlow.email || existingPortal.email || 'customer@example.com',
          pan: existingFlow.pan || existingPortal.pan || 'ABCDE1234F',
          employment: existingFlow.employment || existingPortal.employment || 'Salaried Loan',
          loanAmount: existingFlow.loanAmount || existingPortal.loanAmount || 350000,
          monthlyIncome: existingFlow.monthlyIncome || existingPortal.monthlyIncome || 55000,
          loanPurpose: existingFlow.loanPurpose || existingPortal.loanPurpose || 'Personal Requirement',
          city: existingFlow.city || existingPortal.city || 'Ahmedabad',
          state: existingFlow.state || existingPortal.state || 'Gujarat',
          selectedBank: existingFlow.selectedBank || existingPortal.selectedBank || { name: 'HDFC Bank', rate: 11.99, tenure: 24, emi: 16474 },
          documents: existingPortal.documents || {},
          activityLog: existingPortal.activityLog || [
            { title: 'Application Created', time: new Date().toLocaleString('en-IN'), note: `Ref ${appId}` },
            { title: 'Mobile Verified via OTP', time: new Date().toLocaleString('en-IN'), note: `+91 ${mobileToUse.slice(0, 2)}••••${mobileToUse.slice(-4)}` }
          ]
        });

        localStorage.setItem('kredza_customer_portal_v1', JSON.stringify(mergedPortal));
      } catch (err) {
        // Ignore storage errors
      }

      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 600);
    });
  }

  // Register PWA Service Worker for browser-connected app experience
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Comprehensive Policy Modals (Required for Payment Gateway & Meta Compliance)
  const infoModal = document.getElementById('infoModal');
  const infoTitle = document.getElementById('infoTitle');
  const infoBody = document.getElementById('infoBody');

  const infoContent = {
    privacy: {
      title: 'Privacy Policy (DPDP Act Aligned)',
      html: `
        <p><strong>paisakredited.</strong> values your privacy and safeguards personal data submitted during loan inquiries in accordance with applicable Indian data protection laws.</p>
        <h4>Data We Collect</h4>
        <ul>
          <li>Contact &amp; identity details: mobile number, PAN, Aadhaar e-KYC confirmation (explicit consent basis).</li>
          <li>Employment &amp; income proofs: salaried slips or self-employed ITR/GST/bank statements.</li>
        </ul>
        <h4>How Data Is Used</h4>
        <p>Information is encrypted (256-bit SSL) and shared solely with RBI-registered NBFC/Bank partners and authorised credit bureaus for eligibility assessment, underwriting, KYC compliance, and servicing.</p>
        <p><em>Note: Replace this summary with your legal counsel-approved Privacy Policy URL before onboarding payment gateways or Meta ads.</em></p>
      `
    },
    terms: {
      title: 'Terms & Conditions',
      html: `
        <p><strong>paisakredited.</strong> operates as a digital Lending Service Provider (LSP) facilitating personal loan applications up to ₹10,00,000 for salaried and self-employed Indian residents.</p>
        <h4>No Guaranteed Approval</h4>
        <p>Submission of an inquiry does not guarantee loan sanction. Final approval, limit, tenure (3 to 36 months), APR (11.99%–35% p.a.), and fees are determined solely by the RBI-registered NBFC/Bank partner after credit assessment.</p>
        <h4>Repayment &amp; Compliance</h4>
        <p>Borrowers must repay EMIs solely through the official repayment portal or authorised NACH/e-Mandate. Never pay advance fees to personal UPI IDs.</p>
      `
    },
    refund: {
      title: 'Cancellation & Refund Policy',
      html: `
        <p>For transparency required by payment gateways and RBI digital lending guidelines:</p>
        <h4>Cooling-Off / Look-Up Period</h4>
        <p>Borrowers are provided a cooling-off period (as specified in the lender's Key Fact Statement, typically 1–3 days from disbursal) during which they may exit the loan by repaying the principal and proportionate APR without any prepayment penalty.</p>
        <h4>Duplicate / Failed Repayment Transactions</h4>
        <p>If an EMI payment is debited twice or fails during processing, eligible refunds are reversed automatically to the original payment source within <strong>5 to 7 business days</strong> upon verification with our payment gateway partner.</p>
        <p>For refund queries, email <strong>support@paisakredited.com</strong> with your transaction reference ID.</p>
      `
    },
    kfs: {
      title: 'Key Fact Statement (KFS) & Fees',
      html: `
        <p>Every sanctioned loan comes with a standardised <strong>Key Fact Statement (KFS)</strong> issued by the RBI-registered lender prior to e-signing:</p>
        <ul>
          <li><strong>Loan Range:</strong> ₹10,000 to ₹10,00,000</li>
          <li><strong>Tenure:</strong> Minimum 3 Months (90 Days) to Maximum 36 Months (1,080 Days)</li>
          <li><strong>APR Range:</strong> 11.99% to 35% per annum (reducing balance)</li>
          <li><strong>Processing Fee:</strong> Typically up to 2%–3% + 18% GST (deducted once at disbursal)</li>
          <li><strong>Foreclosure / Late Charges:</strong> Disclosed explicitly inside each partner lender's KFS</li>
        </ul>
      `
    },
    fair: {
      title: 'Fair Practices Code',
      html: `
        <p>We strictly uphold transparent digital lending practices:</p>
        <ul>
          <li>Zero hidden charges or surprise deductions after signing.</li>
          <li>No abusive or unauthorised recovery practices; respectful borrower communication only.</li>
          <li>Full disclosure of RBI-registered NBFC/Bank partner details prior to loan agreement execution.</li>
        </ul>
      `
    },
    grievance: {
      title: 'Grievance Redressal Officer',
      html: `
        <p>For concerns related to loan applications, repayments, refunds, or data privacy, please contact our Grievance Redressal Officer:</p>
        <ul>
          <li><strong>Officer Name:</strong> [Name of Nodal Grievance Officer]</li>
          <li><strong>Email:</strong> grievance@paisakredited.com</li>
          <li><strong>Phone:</strong> +91-[XXXXXXXXXX] (Mon–Sat, 9:30 AM – 6:30 PM IST)</li>
          <li><strong>Address:</strong> [Registered Office Address, City, State, PIN]</li>
          <li><strong>Resolution SLA:</strong> Initial acknowledgement within 48 hours; resolution within 30 days as per RBI norms.</li>
        </ul>
      `
    },
    support: {
      title: 'Customer Support',
      html: `
        <p>Need help with eligibility, KYC verification, or EMI repayments?</p>
        <ul>
          <li><strong>Email:</strong> support@paisakredited.com</li>
          <li><strong>Helpline:</strong> +91-[XXXXXXXXXX]</li>
          <li><strong>Hours:</strong> Monday to Saturday, 9:30 AM – 6:30 PM IST</li>
        </ul>
        <p><strong>Safety Reminder:</strong> We never ask for OTPs, passwords, or advance deposits to personal UPI IDs for loan approval.</p>
      `
    }
  };

  document.querySelectorAll('[data-info]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const entry = infoContent[link.dataset.info];
      if (!entry) return;
      if (infoTitle) infoTitle.textContent = entry.title;
      if (infoBody) infoBody.innerHTML = entry.html;
      openModal(infoModal);
    });
  });

  // --------------------------------------------------------------------------
  // 9. Bottom Fraud Ticker & Floating Quick-Assist Widget
  // --------------------------------------------------------------------------
  const ticker = document.getElementById('fraudTicker');
  const tickerClose = document.getElementById('tickerClose');
  if (tickerClose && ticker) {
    tickerClose.addEventListener('click', () => {
      ticker.classList.add('hidden');
      document.body.classList.add('no-ticker');
    });
  }

  const assistBtn = document.getElementById('assistBtn');
  const assistPanel = document.getElementById('assistPanel');
  const assistPanelClose = document.getElementById('assistPanelClose');
  const assistBubble = document.getElementById('assistBubble');
  const assistBubbleClose = document.getElementById('assistBubbleClose');
  const assistBubbleText = document.getElementById('assistBubbleText');

  const bubblePrompts = [
    'Explore loans up to ₹10,00,000',
    'Salaried & self-employed welcome',
    'Estimate reducing-balance EMI',
    'Repay securely online'
  ];
  let promptIdx = 0;
  setInterval(() => {
    if (assistBubble && !assistBubble.classList.contains('hidden') && assistBubbleText) {
      promptIdx = (promptIdx + 1) % bubblePrompts.length;
      assistBubbleText.textContent = bubblePrompts[promptIdx];
    }
  }, 4800);

  if (assistBubbleClose && assistBubble) {
    assistBubbleClose.addEventListener('click', (e) => {
      e.stopPropagation();
      assistBubble.classList.add('hidden');
    });
  }

  if (assistBtn && assistPanel) {
    assistBtn.addEventListener('click', () => {
      const opening = !assistPanel.classList.contains('open');
      assistPanel.classList.toggle('open');
      if (opening && assistBubble) assistBubble.classList.add('hidden');
    });
  }

  if (assistPanelClose && assistPanel) {
    assistPanelClose.addEventListener('click', () => {
      assistPanel.classList.remove('open');
    });
  }

  // --------------------------------------------------------------------------
  // 10. Scroll Reveal Observer
  // --------------------------------------------------------------------------
  const reveals = document.querySelectorAll('.reveal');
  function revealAllInRange() {
    reveals.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 120) {
        el.classList.add('visible');
      }
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '100px 0px 100px 0px' });

    reveals.forEach(el => observer.observe(el));
    window.addEventListener('hashchange', () => setTimeout(revealAllInRange, 80));
    window.addEventListener('scroll', revealAllInRange, { passive: true });
    revealAllInRange();
  } else {
    reveals.forEach(el => el.classList.add('visible'));
  }
})();
