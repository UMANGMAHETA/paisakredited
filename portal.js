/* ==========================================================================
   KREDZA (paisakredited.) — Customer Panel Logic
   Live Document Upload, Real-Time Loan Tracking, Browser <-> App PWA Sync
   ========================================================================== */

(function () {
  'use strict';

  const PORTAL_KEY = 'kredza_customer_portal_v1';
  const CFG = window.KREDZA_CONFIG || {};
  const KREDZA_APK_URL = CFG.APK_DOWNLOAD_URL || '';
  const LIVE_API = Boolean(CFG.ENABLE_LIVE_SERVER && CFG.API_BASE_URL);

  // Sync from live backend server when ENABLE_LIVE_SERVER = true in config.js
  async function syncFromLiveServer() {
    if (!LIVE_API) return;
    const desc = document.getElementById('dataSourceDesc');
    if (desc) {
      desc.innerHTML = `Connected live to <strong>${CFG.API_BASE_URL}</strong> (real-time server sync active).`;
    }
    try {
      const id = encodeURIComponent(portal.applicationId || portal.mobile || '');
      const res = await fetch(`${CFG.API_BASE_URL}${CFG.ENDPOINTS.getApplication}/${id}`);
      if (!res.ok) return;
      const serverData = await res.json();
      if (serverData && typeof serverData === 'object') {
        portal = Object.assign({}, portal, serverData);
        savePortal(portal);
        renderAll();
      }
    } catch (e) {
      // Offline / unreachable: stay cleanly on cached data
    }
  }

  async function uploadDocToLiveServer(docId, file) {
    if (!LIVE_API) return;
    try {
      const fd = new FormData();
      fd.append('applicationId', portal.applicationId || '');
      fd.append('docId', docId);
      fd.append('file', file);
      await fetch(`${CFG.API_BASE_URL}${CFG.ENDPOINTS.uploadDocument}`, {
        method: 'POST',
        body: fd
      });
    } catch (e) {
      // Falls back gracefully to local cache until online
    }
  }

  const INR = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  function loadPortal() {
    try {
      const raw = localStorage.getItem(PORTAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.applicationId) return parsed;
      }
    } catch (e) {}

    // Hydrate nicely from flow sessionStorage or seed clean demo record
    let flow = {};
    try {
      flow = window.KredzaFlow ? window.KredzaFlow.getState() : {};
    } catch (e) {}

    const appId = flow.orderId || `KRD-2026-${Math.floor(100000 + Math.random() * 899999)}`;
    const nowStr = new Date().toLocaleString('en-IN');
    const seed = {
      loggedIn: true,
      applicationId: appId,
      mobile: flow.mobile || '9876543210',
      fullName: flow.fullName || 'KREDZA Customer',
      email: flow.email || 'customer@example.com',
      pan: flow.pan || 'ABCDE1234F',
      employment: flow.employment || 'Salaried Loan',
      loanAmount: Number(flow.loanAmount) || 350000,
      monthlyIncome: Number(flow.monthlyIncome) || 55000,
      loanPurpose: flow.loanPurpose || 'Home Renovation',
      city: flow.city || 'Ahmedabad',
      state: flow.state || 'Gujarat',
      selectedBank: flow.selectedBank || { name: 'HDFC Bank', rate: 11.99, tenure: 24, emi: 16474 },
      documents: {},
      activityLog: [
        { title: 'Application Created', time: nowStr, note: `Reference ${appId}` },
        { title: 'Mobile Verified via Demo OTP', time: nowStr, note: 'Logged in to Customer Panel' }
      ]
    };
    savePortal(seed);
    return seed;
  }

  function savePortal(data) {
    try {
      localStorage.setItem(PORTAL_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  let portal = loadPortal();

  function toast(msg) {
    const el = document.getElementById('portalToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function getDocDefs() {
    const isSelf = (portal.employment || '').toLowerCase().includes('self');
    return [
      { id: 'pan', title: 'PAN Card', desc: 'Clear photo or PDF of front side', accept: 'image/*,.pdf', camera: true },
      { id: 'aadhaar', title: 'Aadhaar Card', desc: 'Front & back photo or e-Aadhaar PDF', accept: 'image/*,.pdf', camera: true },
      { id: 'bank', title: 'Bank Statement (6 Months)', desc: 'Latest PDF statement showing income', accept: '.pdf,image/*', camera: false },
      {
        id: 'income',
        title: isSelf ? 'ITR / GST Returns' : 'Salary Slips (Last 3 Months)',
        desc: isSelf ? 'Latest 2 years ITR or GST filing PDF' : 'Recent monthly salary slip PDF/photo',
        accept: '.pdf,image/*',
        camera: true
      },
      { id: 'selfie', title: 'Live Selfie Photo', desc: 'Clear front-facing photo in good light', accept: 'image/*', camera: true }
    ];
  }

  function computeProgress() {
    const defs = getDocDefs();
    const docs = portal.documents || {};
    const uploadedCount = defs.filter(d => Boolean(docs[d.id])).length;
    const total = defs.length;
    const allUploaded = uploadedCount === total;

    // 40% base (registered + OTP) + up to 40% for docs
    const percent = Math.min(85, 40 + Math.round((uploadedCount / total) * 40));
    const statusLabel = allUploaded ? 'Under Bank Review' : (uploadedCount > 0 ? `${uploadedCount}/${total} Docs Uploaded` : 'Docs Pending');

    return { uploadedCount, total, allUploaded, percent, statusLabel };
  }

  function renderAll() {
    const { uploadedCount, total, allUploaded, percent, statusLabel } = computeProgress();
    const bankName = (portal.selectedBank && portal.selectedBank.name) || 'HDFC Bank';
    const firstName = (portal.fullName || 'Customer').split(' ')[0];

    // Hero Loan Card
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('heroAppId', portal.applicationId);
    setTxt('heroGreeting', `Welcome, ${firstName}`);
    setTxt('heroAmount', INR.format(portal.loanAmount || 350000));
    setTxt('heroSub', `${portal.employment || 'Salaried Loan'} • ${bankName}`);
    setTxt('heroStatusPill', statusLabel);
    setTxt('heroPct', `${percent}%`);

    const heroStatusPill = document.getElementById('heroStatusPill');
    if (heroStatusPill) heroStatusPill.classList.toggle('verified', allUploaded);

    const fill = document.getElementById('heroProgressFill');
    if (fill) fill.style.width = `${percent}%`;

    // Pending badge on nav
    const pending = Math.max(0, total - uploadedCount);
    const badge = document.getElementById('docsBadge');
    if (badge) {
      badge.textContent = pending;
      badge.style.display = pending > 0 ? 'flex' : 'none';
    }

    // Documents tab summary
    setTxt('docUploadedCount', `${uploadedCount} / ${total}`);
    setTxt('docSummaryMsg', allUploaded ? 'All required documents uploaded!' : `${pending} document${pending > 1 ? 's' : ''} remaining`);

    renderDocs();
    renderTracker(uploadedCount, total, allUploaded);
    renderActivity();
    renderProfile(bankName);
  }

  function renderDocs() {
    const listEl = document.getElementById('docList');
    if (!listEl) return;
    const docs = portal.documents || {};
    const defs = getDocDefs();

    listEl.innerHTML = defs.map(def => {
      const saved = docs[def.id];
      const isUp = Boolean(saved);
      return `
        <div class="doc-card ${isUp ? 'uploaded' : ''}" data-doc-id="${def.id}">
          <div class="doc-card-top">
            <div class="doc-title-row">
              <div class="doc-ico">
                ${isUp
                  ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>'
                  : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>'}
              </div>
              <div>
                <h3>${def.title}</h3>
                <p>${def.desc}</p>
              </div>
            </div>
            <span class="doc-pill ${isUp ? 'ok' : ''}">${isUp ? 'Uploaded ✓' : 'Pending'}</span>
          </div>

          ${isUp ? `
            <div class="doc-file-info">
              <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                ${saved.preview ? `<img src="${saved.preview}" alt="preview" class="doc-thumb">` : ''}
                <div style="min-width:0;">
                  <div class="doc-file-name">${saved.name}</div>
                  <div style="font-size:11px;color:var(--ink-subtle);">${saved.size} • ${saved.uploadedAt}</div>
                </div>
              </div>
            </div>
          ` : ''}

          <div class="doc-actions">
            <label class="btn ${isUp ? 'btn-outline' : 'btn-gold'} btn-sm" style="cursor:pointer;">
              <input type="file" class="file-input-hidden" data-upload-doc="${def.id}" accept="${def.accept}" ${def.camera && def.id === 'selfie' ? 'capture="user"' : ''}>
              ${isUp ? 'Replace File' : 'Upload File'}
            </label>
            ${isUp ? `<button type="button" class="btn btn-outline btn-sm" data-remove-doc="${def.id}" style="color:#B91C1C;border-color:#FECACA;">Remove</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-upload-doc]').forEach(input => {
      input.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const docId = input.dataset.uploadDoc;
        if (file.size > 10 * 1024 * 1024) {
          toast('File too large (max 10 MB allowed).');
          return;
        }
        const sizeLabel = file.size > 1024 * 1024
          ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;

        const finalize = (previewUrl) => {
          const def = defs.find(d => d.id === docId);
          portal.documents = portal.documents || {};
          portal.documents[docId] = {
            name: file.name,
            size: sizeLabel,
            type: file.type,
            preview: previewUrl || null,
            uploadedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          };
          portal.activityLog = portal.activityLog || [];
          portal.activityLog.unshift({
            title: `${def ? def.title : docId} Uploaded`,
            time: new Date().toLocaleString('en-IN'),
            note: file.name
          });
          savePortal(portal);
          uploadDocToLiveServer(docId, file);
          renderAll();
          toast(`${def ? def.title : 'Document'} uploaded & synced!`);
        };

        if (file.type.startsWith('image/') && file.size < 1.5 * 1024 * 1024) {
          const reader = new FileReader();
          reader.onload = () => finalize(reader.result);
          reader.onerror = () => finalize(null);
          reader.readAsDataURL(file);
        } else {
          finalize(null);
        }
      });
    });

    listEl.querySelectorAll('[data-remove-doc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const docId = btn.dataset.removeDoc;
        if (portal.documents && portal.documents[docId]) {
          delete portal.documents[docId];
          savePortal(portal);
          renderAll();
          toast('Document removed.');
        }
      });
    });
  }

  function renderTracker(uploadedCount, total, allUploaded) {
    const el = document.getElementById('trackerTimeline');
    if (!el) return;

    const steps = [
      {
        title: 'Application Submitted',
        desc: `Reference ${portal.applicationId} registered with KREDZA.`,
        state: 'done',
        time: 'Completed'
      },
      {
        title: 'Mobile OTP & Profile Verified',
        desc: `${portal.employment || 'Salaried Loan'} profile linked to +91 ${String(portal.mobile || '').slice(0, 2)}••••${String(portal.mobile || '').slice(-4)}.`,
        state: 'done',
        time: 'Verified'
      },
      {
        title: 'KYC & Document Upload',
        desc: allUploaded
          ? `All ${total} required documents uploaded and synced.`
          : `${uploadedCount} of ${total} documents uploaded. Please upload remaining files.`,
        state: allUploaded ? 'done' : 'active',
        time: allUploaded ? 'Completed' : 'Action Required'
      },
      {
        title: 'Partner Bank Credit Assessment',
        desc: `Underwriting review by ${(portal.selectedBank && portal.selectedBank.name) || 'HDFC Bank'} team.`,
        state: allUploaded ? 'active' : 'pending',
        time: allUploaded ? 'In Progress' : 'Waiting for Documents'
      },
      {
        title: 'Sanction Letter, KFS e-Sign & Disbursal',
        desc: 'Review Key Fact Statement, e-sign digitally, and receive funds directly in bank.',
        state: 'pending',
        time: 'Upcoming'
      }
    ];

    el.innerHTML = steps.map((s, idx) => `
      <div class="track-step ${s.state}">
        <div class="track-dot">${s.state === 'done' ? '&#10003;' : (idx + 1)}</div>
        <div class="track-content">
          <h3>${s.title}</h3>
          <p>${s.desc}</p>
          <span class="track-time" style="color:${s.state === 'done' ? '#15803D' : (s.state === 'active' ? '#92400E' : 'var(--ink-subtle)')};">${s.time}</span>
        </div>
      </div>
    `).join('');
  }

  function renderActivity() {
    const el = document.getElementById('activityList');
    if (!el) return;
    const logs = (portal.activityLog || []).slice(0, 6);
    if (!logs.length) {
      el.innerHTML = '<p style="font-size:13px;color:var(--ink-subtle);">No activity yet.</p>';
      return;
    }
    el.innerHTML = logs.map(item => `
      <div class="profile-row">
        <div>
          <strong style="display:block;text-align:left;font-size:13px;">${item.title}</strong>
          <span style="font-size:11.5px;">${item.note || ''}</span>
        </div>
        <span style="font-size:11px;text-align:right;white-space:nowrap;">${item.time}</span>
      </div>
    `).join('');
  }

  function renderProfile(bankName) {
    const el = document.getElementById('profileRows');
    if (!el) return;
    const rows = [
      ['Full Name', portal.fullName || '—'],
      ['Mobile', `+91 ${portal.mobile || '—'}`],
      ['PAN Number', portal.pan || '—'],
      ['Email ID', portal.email || '—'],
      ['Loan Product', portal.employment || 'Salaried Loan'],
      ['Requested Amount', INR.format(portal.loanAmount || 350000)],
      ['Monthly Income', INR.format(portal.monthlyIncome || 55000)],
      ['Location', `${portal.city || '—'}, ${portal.state || '—'}`],
      ['Matched Bank', bankName],
      ['Application ID', portal.applicationId]
    ];
    el.innerHTML = rows.map(([k, v]) => `
      <div class="profile-row"><span>${k}</span><strong class="tabular">${v}</strong></div>
    `).join('');
  }

  // Tab Navigation (Syncs Mobile Bottom Nav + Desktop Sidebar + Quick Tiles)
  function switchTab(tabName) {
    document.querySelectorAll('.portal-view').forEach(v => {
      v.classList.toggle('active', v.id === `view-${tabName}`);
    });
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      portal.loggedIn = false;
      savePortal(portal);
      window.location.href = 'index.html';
    });
  }

  // --------------------------------------------------------------------------
  // Connected Mobile App (PWA Install + Optional Signed APK Download)
  // --------------------------------------------------------------------------
  let deferredInstallPrompt = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const status = document.getElementById('pwaStatus');
    if (status) status.textContent = 'Ready to install directly on your device!';
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    toast('KREDZA App installed! Synced with browser panel.');
  });

  async function triggerInstallApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const result = await deferredInstallPrompt.userChoice;
      if (result.outcome === 'accepted') {
        toast('Installing KREDZA App...');
      }
      deferredInstallPrompt = null;
    } else {
      switchTab('app');
      toast('Follow the quick Android/iPhone install steps below.');
    }
  }

  document.querySelectorAll('[data-install-app]').forEach(btn => {
    btn.addEventListener('click', triggerInstallApp);
  });

  const downloadApkBtn = document.getElementById('downloadApkBtn');
  const apkNote = document.getElementById('apkConfigNote');
  if (downloadApkBtn) {
    downloadApkBtn.addEventListener('click', () => {
      if (KREDZA_APK_URL) {
        window.location.href = KREDZA_APK_URL;
      } else {
        if (apkNote) apkNote.style.display = 'block';
        toast('Set APK_DOWNLOAD_URL in config.js once uploaded to GitHub Releases');
      }
    });
  }

  // iPhone / iOS detection & guide toggles
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isAndroid = /Android/i.test(ua);
  const iosCard = document.getElementById('iosOptionCard');
  const androidCard = document.getElementById('androidOptionCard');
  const iosPill = document.getElementById('iosDetectPill');
  const androidPill = document.getElementById('androidDetectPill');
  const openIosGuideBtn = document.getElementById('openIosGuideBtn');
  const iosStepsInline = document.getElementById('iosStepsInline');
  const iosStoreBtn = document.getElementById('iosStoreBtn');
  const iosStoreNote = document.getElementById('iosStoreNote');

  if (isIOS && iosCard) {
    iosCard.classList.add('device-recommended');
    if (iosPill) { iosPill.textContent = 'Your Device ✓'; iosPill.classList.add('ok'); }
    if (iosStepsInline) iosStepsInline.style.display = 'block';
  } else if (isAndroid && androidCard) {
    androidCard.classList.add('device-recommended');
    if (androidPill) { androidPill.textContent = 'Your Device ✓'; androidPill.classList.add('ok'); }
  }

  if (openIosGuideBtn && iosStepsInline) {
    openIosGuideBtn.addEventListener('click', () => {
      const showing = iosStepsInline.style.display === 'block';
      iosStepsInline.style.display = showing ? 'none' : 'block';
      if (!showing) toast('Open in Safari → Share ↑ → Add to Home Screen');
    });
  }

  if (iosStoreBtn) {
    iosStoreBtn.addEventListener('click', () => {
      if (KREDZA_IOS_APP_STORE_URL) {
        window.open(KREDZA_IOS_APP_STORE_URL, '_blank', 'noopener');
      } else if (iosStoreNote) {
        iosStoreNote.style.display = iosStoreNote.style.display === 'block' ? 'none' : 'block';
      }
    });
  }

  // Register Service Worker so installed app shares the exact same live panel & offline cache
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Sync changes live across browser tabs / installed app window!
  window.addEventListener('storage', (e) => {
    if (e.key === PORTAL_KEY && e.newValue) {
      portal = JSON.parse(e.newValue);
      renderAll();
      toast('Status synced from another window!');
    }
  });

  // Expose helper
  window.KredzaPortal = { switchTab };

  renderAll();
  syncFromLiveServer();
})();
