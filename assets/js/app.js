/* ════════════════════════════════════════════════════════════
   SERVIXA · Core: utilities, icons, auth, navigation, router
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const { State, PKR, PKR2, NUM, fmtDate, fmtDateTime, timeAgo } = window.SX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── Icons (inline SVG, stroke-based, 18px grid) ─────── */
  const I = {
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    bell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
    chev: '<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22"/><path d="M14.12 14.12a3 3 0 11-4.24-4.24"/></svg>',
    box: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
    cart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="21" r="1.6"/><circle cx="19" cy="21" r="1.6"/><path d="M2 3h3l2.6 12.4a2 2 0 002 1.6h8.7a2 2 0 002-1.6L22 7H6"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
    truck: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    wallet: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 12V7H5a2 2 0 010-4h14v4"/><path d="M3 5v14a2 2 0 002 2h16v-5"/><path d="M18 12a2 2 0 000 4h4v-4h-4z"/></svg>',
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>',
    brief: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>',
    branch: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 22V4a2 2 0 012-2h8a2 2 0 012 2v18zM2 22h20M10 6h4M10 10h4M10 14h4"/></svg>',
    tag: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.83z"/><circle cx="7" cy="7" r="1.4"/></svg>',
    chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 3v18h18"/><path d="M7 15l4-6 4 3 5-8"/></svg>',
    gear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    grid: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
    doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>',
    info: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6L9 17l-5-5"/></svg>',
    alert: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    arrowUp: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 15l-6-6-6 6"/></svg>',
    arrowDown: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg>',
    shirt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10a2 2 0 002 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z"/></svg>',
    logout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  };

  /* Servixa mark: two quarter-circles meeting at a point. The business logo
     (uploaded in Business Profile) replaces it inside the app shell and invoices. */
  function logoMark(size, brand) {
    const logo = brand && State.settings.logo && State.settings.logo.url;
    if (logo) return `<span class="logo-custom" style="height:${size}px;max-width:${size * 3}px"><img src="${logo}" alt="${esc(State.settings.businessName || 'Business')} logo"></span>`;
    return `<svg class="logo-mark" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" fill="currentColor"><path d="M24 24H6A18 18 0 0 1 24 6Z"/><path d="M24 24H42A18 18 0 0 1 24 42Z"/></svg>`;
  }

  /* ── Toast ───────────────────────────────────────────── */
  function toast(msg, type) {
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.innerHTML = (type === 'success' ? I.check : type === 'error' ? I.alert : I.info) + '<span>' + esc(msg) + '</span>';
    $('#toast-root').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 240); }, 3400);
  }

  /* ── Modal ───────────────────────────────────────────── */
  function openModal(opts) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop">
      <div class="modal ${opts.wide ? 'wide' : ''} ${opts.narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-label="${esc(opts.title || '')}">
        <div class="modal-head"><h3>${esc(opts.title || '')}</h3><button class="modal-x" data-close aria-label="Close">${I.x}</button></div>
        <div class="modal-body"></div>
        ${opts.foot ? '<div class="modal-foot"></div>' : ''}
      </div></div>`;
    const body = $('.modal-body', root);
    if (typeof opts.body === 'function') opts.body(body); else body.innerHTML = opts.body || '';
    if (opts.foot) $('.modal-foot', root).innerHTML = opts.foot;
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    $('.modal-backdrop', root).addEventListener('mousedown', (e) => { if (e.target.classList.contains('modal-backdrop')) close(); });
    $('[data-close]', root).addEventListener('click', close);
    return { body, close, root };
  }

  function confirmDialog(title, msg, onYes, danger) {
    const m = openModal({
      title, narrow: true,
      body: `<p style="color:var(--grey-70);font-size:var(--fs-small);margin:0">${msg}</p>`,
      foot: `<button class="btn btn-ghost" data-no>Cancel</button><button class="btn ${danger ? '' : 'btn-light'}" data-yes style="${danger ? 'background:var(--negative);border-color:var(--negative)' : ''}">${danger ? 'Yes, continue' : 'Confirm'}</button>`,
    });
    m.root.querySelector('[data-no]').onclick = m.close;
    m.root.querySelector('[data-yes]').onclick = () => { m.close(); onYes(); };
  }

  /* ── CSV helpers ─────────────────────────────────────── */
  function toCSV(rows) {
    return rows.map((r) => r.map((c) => {
      c = c == null ? '' : String(c);
      return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
    }).join(',')).join('\n');
  }
  function parseCSV(text) {
    const rows = []; let row = [], cur = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ── Router ──────────────────────────────────────────── */
  const routes = {};
  function route(name, fn) { routes[name] = fn; }
  function navigate(hash) { window.location.hash = hash; }

  function currentRoute() {
    const h = window.location.hash.replace(/^#/, '');
    return h || '/login';
  }

  function renderRoute() {
    const r = currentRoute();
    if (r.startsWith('/app') || r === '/pos') {
      if (!State.session) { navigate('/login'); return; }
      renderApp(r);
    } else if (routes[r]) {
      routes[r]();
    } else if (r.startsWith('/privacy') || r.startsWith('/terms')) {
      renderLegal(r);
    } else {
      navigate('/login');
    }
  }

  /* ══════════════════════════════════════════════════════
     AUTH SCREENS
     ══════════════════════════════════════════════════════ */
  route('/login', renderLogin);
  route('/signup', renderSignup);

  function authShell(side, artImg, caption) {
    $('#app-shell').classList.add('hidden');
    const root = $('#auth-root');
    root.classList.remove('hidden');
    root.innerHTML = `<div class="auth">
      <div class="auth-art">
        <img src="${artImg}" alt="Premium fashion boutique interior">
        <div class="auth-art-brand">${logoMark(34)}<span>Servixa</span></div>
        <div class="auth-art-caption"><strong>${caption.t}</strong>${caption.d}</div>
      </div>
      <div class="auth-form-side">
        <div class="auth-form-inner">${side}</div>
      </div></div>`;
    window.scrollTo(0, 0);
  }

  function renderLogin() {
    authShell(`
      <div class="auth-logo">${logoMark(30)}<span class="h3 strong">Servixa</span></div>
      <h1>Welcome back.</h1>
      <p class="auth-lede">Sign in to your retail workspace — sales, stock, people and finance for your fashion business, in one place.</p>
      <div id="login-msg"></div>
      <form id="login-form" novalidate>
        <div class="field"><label for="li-id">Email or Username</label>
          <input class="input" id="li-id" autocomplete="username" placeholder="demo@servixa.pk or demo"></div>
        <div class="field"><label for="li-pass">Password</label>
          <div class="input-wrap"><input class="input" id="li-pass" type="password" autocomplete="current-password" placeholder="Enter your password">
          <button type="button" class="eye-btn" data-eye="li-pass" aria-label="Show password">${I.eye}</button></div>
          <div class="field-error" id="li-pass-err"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--s5)">
          <label class="check-row"><input type="checkbox" id="li-remember"> Remember me</label>
          <button type="button" class="link-btn" id="li-forgot">Forgot password?</button>
        </div>
        <button class="btn btn-block" id="li-submit" type="submit">Sign In</button>
      </form>
      <p class="auth-alt">New here? <button data-go="/signup">Create an account</button></p>
      <p class="auth-foot">Sign-in details: username <span class="kbd">demo</span>, password <span class="kbd">Servixa123</span></p>
    `, 'assets/img/auth-login.jpg', { t: 'Retail, refined.', d: 'Servixa brings boutique-grade control to every rail, rack and register.' });

    $('#li-forgot').onclick = () => toast('Password recovery is not available for this account.', 'error');
    bindEye('li-pass');
    $('[data-go="/signup"]').onclick = () => navigate('/signup');
    $('#login-form').onsubmit = (e) => {
      e.preventDefault();
      const id = $('#li-id').value.trim(), pass = $('#li-pass').value;
      const msg = $('#login-msg');
      if (!id || !pass) { msg.innerHTML = `<div class="auth-error">${I.alert}<span>Please enter your email or username and password.</span></div>`; return; }
      const acc = State.accounts.find((a) => a.username === id.toLowerCase() || a.email === id.toLowerCase());
      if (!acc || acc.password !== pass) { msg.innerHTML = `<div class="auth-error">${I.alert}<span>The username or password is not correct.</span></div>`; return; }
      State.session = { name: acc.name, business: acc.business, username: acc.username };
      if (!State.flags.demoLoaded && !State.flags.onboarded) { State.flags.onboarded = false; }
      if (!State.flags.demoLoaded) window.SX.loadDemoData({ branches: false });
      toast('Welcome back, ' + acc.name.split(' ')[0] + '.', 'success');
      navigate('/app');
      maybeOnboard();
    };
  }

  function renderSignup() {
    authShell(`
      <div class="auth-logo">${logoMark(30)}<span class="h3 strong">Servixa</span></div>
      <h1>Create your workspace.</h1>
      <p class="auth-lede">Set up your workspace for a fashion or lifestyle retail business.</p>
      <div id="su-msg"></div>
      <form id="su-form" novalidate>
        <div class="form-grid">
          <div class="field"><label for="su-name">Your Name</label><input class="input" id="su-name" placeholder="e.g. Ayesha Khan"><div class="field-error" data-err="name"></div></div>
          <div class="field"><label for="su-biz">Business Name</label><input class="input" id="su-biz" placeholder="e.g. Ayesha's Boutique"><div class="field-error" data-err="business"></div></div>
          <div class="field full"><label for="su-user">Username</label><input class="input" id="su-user" placeholder="letters, numbers, dots, underscores"><div class="field-error" data-err="username"></div></div>
          <div class="field"><label for="su-pass">Password</label>
            <div class="input-wrap"><input class="input" id="su-pass" type="password" placeholder="Minimum 8 characters">
            <button type="button" class="eye-btn" data-eye="su-pass" aria-label="Show password">${I.eye}</button></div>
            <div class="field-error" data-err="password"></div></div>
          <div class="field"><label for="su-pass2">Confirm Password</label>
            <div class="input-wrap"><input class="input" id="su-pass2" type="password" placeholder="Repeat your password">
            <button type="button" class="eye-btn" data-eye="su-pass2" aria-label="Show password">${I.eye}</button></div>
            <div class="field-error" data-err="confirm"></div></div>
        </div>
        <button class="btn btn-block" id="su-submit" type="submit" style="margin-top:var(--s2)">Create Account</button>
      </form>
      <p class="auth-alt">Already have an account? <button data-go="/login">Sign in</button></p>
    `, 'assets/img/auth-signup.jpg', { t: 'Your boutique, upgraded.', d: 'From first rail to final sale — run it with Servixa.' });

    bindEye('su-pass'); bindEye('su-pass2');
    $('[data-go="/login"]').onclick = () => navigate('/login');
    $('#su-form').onsubmit = (e) => {
      e.preventDefault();
      const v = {
        name: $('#su-name').value.trim(), business: $('#su-biz').value.trim(),
        username: $('#su-user').value.trim(), pass: $('#su-pass').value, pass2: $('#su-pass2').value,
      };
      const errs = {};
      if (v.name.length < 3) errs.name = 'Please enter your full name.';
      if (v.business.length < 2) errs.business = 'Please enter your business name.';
      if (!/^[a-zA-Z0-9._]{3,20}$/.test(v.username)) errs.username = '3–20 characters: letters, numbers, dots or underscores.';
      else if (State.accounts.some((a) => a.username === v.username.toLowerCase())) errs.username = 'That username is already taken.';
      if (v.pass.length < 8) errs.password = 'Password must be at least 8 characters.';
      if (v.pass2 !== v.pass) errs.confirm = 'Passwords do not match.';
      $$('.field-error', $('#su-form')).forEach((el) => { el.textContent = ''; });
      $$('#su-form .input').forEach((el) => el.classList.remove('err'));
      const msg = $('#su-msg'); msg.innerHTML = '';
      const keys = Object.keys(errs);
      if (keys.length) {
        keys.forEach((k) => {
          const el = $(`[data-err="${k}"]`); if (el) el.textContent = errs[k];
          const map = { name: '#su-name', business: '#su-biz', username: '#su-user', password: '#su-pass', confirm: '#su-pass2' };
          const inp = $(map[k]); if (inp) inp.classList.add('err');
        });
        msg.innerHTML = `<div class="auth-error">${I.alert}<span>Please correct the highlighted fields.</span></div>`;
        return;
      }
      const btn = $('#su-submit');
      btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Creating your account…';
      setTimeout(() => {
        State.accounts.push({ name: v.name, business: v.business, username: v.username.toLowerCase(), email: v.username.toLowerCase() + '@demo.servixa.pk', password: v.pass });
        State.session = { name: v.name, business: v.business, username: v.username.toLowerCase() };
        msg.innerHTML = `<div class="auth-success">${I.check}<span>Account created — welcome to Servixa, ${esc(v.name.split(' ')[0])}.</span></div>`;
        btn.innerHTML = 'Account Created';
        if (!State.flags.demoLoaded) window.SX.loadDemoData({ branches: false });
        State.settings.businessName = v.business;
        setTimeout(() => { navigate('/app'); maybeOnboard(); }, 700);
      }, 1100);
    };
  }

  function bindEye(inputId) {
    const btn = $(`[data-eye="${inputId}"]`);
    if (!btn) return;
    btn.onclick = () => {
      const inp = $('#' + inputId);
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? I.eyeOff : I.eye;
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      inp.focus();
    };
  }

  /* ══════════════════════════════════════════════════════
     NAVIGATION — three implementable concepts
     ══════════════════════════════════════════════════════ */
  const NAV = [
    { group: 'Overview', items: [{ r: '/app', t: 'Dashboard', i: I.grid }] },
    { group: 'Sell', items: [
      { r: '/app/pos', t: 'Point of Sale', i: I.cart },
      { r: '/app/customers', t: 'Customers', i: I.users },
      { r: '/app/marketing', t: 'Marketing', i: I.tag },
    ] },
    { group: 'Merchandise', items: [
      { r: '/app/products', t: 'Products', i: I.shirt },
      { r: '/app/fashion', t: 'Fashion Studio', i: I.tag },
      { r: '/app/inventory', t: 'Inventory', i: I.box },
      { r: '/app/purchases', t: 'Purchases', i: I.truck },
    ] },
    { group: 'Organisation', items: [
      { r: '/app/employees', t: 'Employees', i: I.brief },
      { r: '/app/branches', t: 'Branches', i: I.branch },
      { r: '/app/suppliers', t: 'Suppliers', i: I.truck },
    ] },
    { group: 'Money', items: [
      { r: '/app/finance', t: 'Finance', i: I.wallet },
      { r: '/app/accounting', t: 'Accounting', i: I.book },
    ] },
    { group: 'Insights', items: [{ r: '/app/reports', t: 'Reports', i: I.chart }] },
    { group: 'System', items: [{ r: '/app/settings', t: 'Settings', i: I.gear }] },
  ];
  const NAV_FLAT = NAV.flatMap((g) => g.items);
  const EXTRA_TITLES = { '/app/profile': 'My Profile', '/app/business-profile': 'Business Profile', '/app/account': 'Account Settings', '/app/settings': 'Settings' };
  const pageTitle = (r) => { const it = NAV_FLAT.find((x) => x.r === r); return it ? it.t : (EXTRA_TITLES[r] || 'Dashboard'); };

  function renderApp(r) {
    $('#auth-root').classList.add('hidden');
    $('#app-shell').classList.remove('hidden');
    shellC(r);
    const view = $('#view');
    const render = views[r] || views['/app'];
    view.innerHTML = '';
    render(view);
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    updateNotifCount();
  }

  /* Shared top-right cluster: search, notifications, branch (when locations exist), account */
  function currentAccount() { return State.accounts.find((x) => x.username === State.session.username) || {}; }
  function avatarHTML() {
    const photo = currentAccount().photo;
    return photo ? `<img src="${photo}" alt="">` : esc(initials(State.session.name));
  }
  function topRight(r) {
    const unread = State.notifications.filter((n) => !n.read).length;
    return `
    <div class="top-right">
      <div class="search-wrap" style="width:250px">${I.search}
        <input class="input" id="global-search" aria-label="Search products and customers" placeholder="Search products, SKU, customer…" style="height:38px;background:var(--paper)">
        <div id="search-results" class="notif-panel" style="width:340px"></div>
      </div>
      <div class="notif-wrap">
        <button class="icon-btn" id="bell" aria-label="Notifications">${I.bell}${unread ? `<span class="count" id="notif-count">${unread}</span>` : ''}</button>
        ${notifPanel()}
      </div>
      ${State.branches.length ? `<select class="input branch-select" id="branch-select" aria-label="Current branch" title="Current branch">${State.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select>` : ''}
      <div class="notif-wrap">
        <button class="avatar" id="account-btn" aria-label="Account menu" aria-haspopup="true" aria-expanded="false">${avatarHTML()}</button>
        <div class="account-drop" id="account-drop" role="menu">
          <div class="who"><div class="avatar">${avatarHTML()}</div>
            <div><div class="strong small">${esc(State.session.name)}</div><div class="tiny muted">${esc(State.session.business)}</div></div></div>
          <a href="#/app/profile" role="menuitem">${I.users} My Profile</a>
          <a href="#/app/business-profile" role="menuitem">${I.brief} Business Profile</a>
          <a href="#/app/account" role="menuitem">${I.gear} Account Settings</a>
          <button id="logout-btn" role="menuitem">${I.logout} Sign out</button>
        </div>
      </div>
    </div>`;
  }

  function initials(n) { return n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase(); }

  /* ── Navigation: hybrid compact rail with top controls (approved concept) ── */
  function shellC(r) {
    $('#nav-root').innerHTML = `<div class="shell-c">
      <aside class="hy-rail" id="hy-rail" aria-label="Primary">
        <a class="rail-brand" href="#/app" aria-label="Dashboard">${logoMark(32, true)}</a>
        <div class="rail-label">Menu</div>
        <nav class="hy-scroll" aria-label="Modules">
          ${NAV_FLAT.map((it) => `<a class="hy-link ${r === it.r ? 'active' : ''}" href="#${it.r}" title="${esc(it.t)}">${it.i}<span class="hy-text">${esc(it.t)}</span></a>`).join('')}
        </nav>
        <div class="hy-bottom">
          <a class="hy-link ${r === '/app/settings' ? 'active' : ''}" href="#/app/settings" title="Settings">${I.gear}<span class="hy-text">Settings</span></a>
        </div>
      </aside>
      <div class="hy-main">
        <header class="hy-topbar">
          <span class="hy-page-title">${esc(pageTitle(r))}</span>
          ${topRight(r)}
        </header>
        <main id="view" class="view" tabindex="-1"></main>
      </div>
    </div>`;
    bindTopInteractions();
    const rail = $('#hy-rail');
    let pinT;
    rail.addEventListener('mouseleave', () => { pinT = setTimeout(() => rail.classList.remove('pinned'), 500); });
    rail.addEventListener('mouseenter', () => clearTimeout(pinT));
  }

  /* ── Top interactions: dropdowns, search, bell, account ─ */
  function bindTopInteractions() {
    // nav dropdowns
    $$('.topnav-item').forEach((item) => {
      const open = () => { closeAllDrops(); item.classList.add('open'); };
      item.addEventListener('mouseenter', open);
      item.addEventListener('mouseleave', () => setTimeout(() => { if (!item.matches(':hover')) item.classList.remove('open'); }, 120));
      $('.topnav-link', item).addEventListener('click', (e) => { e.preventDefault(); item.classList.toggle('open'); });
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.topnav-item') && !e.target.closest('.notif-wrap') && !e.target.closest('#account-drop')) closeAllDrops(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllDrops(); });

    // account
    const accBtn = $('#account-btn'), accDrop = $('#account-drop');
    if (accBtn && accDrop) {
      accBtn.addEventListener('click', (e) => { e.stopPropagation(); accDrop.classList.toggle('open'); });
      document.addEventListener('click', (e) => { if (!e.target.closest('.notif-wrap')) accDrop.classList.remove('open'); });
      $('#logout-btn').addEventListener('click', () => { State.session = null; navigate('/login'); toast('You have been signed out.'); });
    }

    // global search
    const gs = $('#global-search'), sr = $('#search-results');
    if (gs) {
      gs.addEventListener('input', () => {
        const q = gs.value.trim().toLowerCase();
        if (!q) { sr.classList.remove('open'); sr.innerHTML = ''; return; }
        const hits = [];
        State.products.filter((p) => (p.name + ' ' + p.sku + ' ' + p.brand).toLowerCase().includes(q)).slice(0, 5).forEach((p) => hits.push({ t: p.name, s: p.sku + ' · ' + PKR(p.retail), href: '#/app/products', img: p.image }));
        State.customers.filter((c) => (c.name + ' ' + c.phone).toLowerCase().includes(q)).slice(0, 4).forEach((c) => hits.push({ t: c.name, s: c.phone + ' · ' + c.tier, href: '#/app/customers' }));
        if (!hits.length) { sr.innerHTML = `<div class="notif-empty">No matches in this session's data.</div>`; }
        else sr.innerHTML = hits.map((h) => `<a class="notif-item" style="padding:10px var(--s5)" href="${h.href}"><div class="grow"><div class="n-title">${esc(h.t)}</div><div class="n-desc">${esc(h.s)}</div></div>${h.img ? `<img class="thumb" src="${h.img}" alt="">` : ''}</a>`).join('');
        sr.classList.add('open');
      });
      document.addEventListener('click', (e) => { if (!e.target.closest('.search-wrap')) { sr.classList.remove('open'); } });
    }

    bindNotifPanel();
  }
  function closeAllDrops() { $$('.topnav-item.open').forEach((i) => i.classList.remove('open')); const p = $('#notif-panel'); if (p) p.classList.remove('open'); const a = $('#account-drop'); if (a) a.classList.remove('open'); }

  /* ── Notification panel ──────────────────────────────── */
  const NOTIF_TYPES = ['All', 'Stock', 'Sales', 'Purchase', 'Payment', 'System'];
  let notifTab = 'All';
  function notifPanel() {
    return `<div class="notif-panel" id="notif-panel" role="dialog" aria-label="Notifications">
      <div class="notif-head"><h4>Notifications</h4><span class="badge" id="np-unread">0 unread</span></div>
      <div class="notif-tabs">${NOTIF_TYPES.map((t) => `<button data-tab="${t}" class="${t === notifTab ? 'active' : ''}">${t}</button>`).join('')}</div>
      <div class="notif-list" id="notif-list"></div>
    </div>`;
  }

  function bindNotifPanel() {
    const bell = $('#bell'), panel = $('#notif-panel');
    if (!bell || !panel) return;
    let leaveT;
    bell.addEventListener('click', (e) => { e.stopPropagation(); renderNotifList(); panel.classList.toggle('open'); });
    panel.addEventListener('mouseenter', () => clearTimeout(leaveT));
    panel.addEventListener('mouseleave', () => { leaveT = setTimeout(() => panel.classList.remove('open'), 600); });
    panel.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      if (tab) { notifTab = tab.dataset.tab; renderNotifList(); return; }
      const item = e.target.closest('.notif-item');
      if (item) markRead(item.dataset.id);
    });
    const list = $('#notif-list');
    list.addEventListener('scroll', () => {
      markVisibleRead();
      if (list.scrollTop + list.clientHeight >= list.scrollHeight - 8) maybeAutoClose();
    });
  }

  function renderNotifList() {
    const list = $('#notif-list');
    if (!list) return;
    const items = State.notifications.filter((n) => notifTab === 'All' || n.type === notifTab);
    list.innerHTML = items.length ? items.map((n) => `
      <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
        <div class="notif-ico">${n.type === 'Stock' ? I.box : n.type === 'Sales' ? I.cart : n.type === 'Purchase' ? I.truck : n.type === 'Payment' ? I.wallet : I.info}</div>
        <div class="grow"><div class="n-title">${esc(n.title)}</div><div class="n-desc">${esc(n.desc)}</div><div class="n-time">${esc(timeAgo(n.time))}</div></div>
      </div>`).join('') : `<div class="notif-empty">No ${notifTab === 'All' ? '' : notifTab.toLowerCase() + ' '}notifications.</div>`;
    $$('.notif-tabs button', list.parentElement).forEach((b) => b.classList.toggle('active', b.dataset.tab === notifTab));
    updateNotifCount();
    requestAnimationFrame(markVisibleRead);
  }

  function markVisibleRead() {
    const list = $('#notif-list');
    if (!list || !list.closest('#notif-panel').classList.contains('open')) return;
    const rect = list.getBoundingClientRect();
    $$('.notif-item.unread', list).forEach((item) => {
      const r = item.getBoundingClientRect();
      if (r.top >= rect.top && r.bottom <= rect.bottom + 4) markRead(item.dataset.id, true);
    });
  }
  function markRead(id, silent) {
    const n = State.notifications.find((x) => x.id === id);
    if (!n || n.read) return;
    n.read = true;
    const el = $(`.notif-item[data-id="${id}"]`);
    if (el) el.classList.remove('unread');
    updateNotifCount();
    if (!silent) maybeAutoClose();
  }
  function maybeAutoClose() {
    const panel = $('#notif-panel');
    if (!panel || !panel.classList.contains('open')) return;
    const unread = State.notifications.filter((n) => !n.read).length;
    const list = $('#notif-list');
    const atEnd = list && list.scrollTop + list.clientHeight >= list.scrollHeight - 12;
    if (unread === 0 && atEnd) setTimeout(() => { if (State.notifications.every((n) => n.read) && list.scrollTop + list.clientHeight >= list.scrollHeight - 12) panel.classList.remove('open'); }, 900);
  }
  function updateNotifCount() {
    const unread = State.notifications.filter((n) => !n.read).length;
    const c = $('#notif-count'); if (c) c.remove();
    const bell = $('#bell');
    if (bell && unread) { const s = document.createElement('span'); s.className = 'count'; s.id = 'notif-count'; s.textContent = unread; bell.appendChild(s); }
    const np = $('#np-unread'); if (np) np.textContent = unread + ' unread';
  }

  /* ══════════════════════════════════════════════════════
     ONBOARDING
     ══════════════════════════════════════════════════════ */
  const ONBOARD_STEPS = [
    { t: 'Welcome to Servixa', d: 'A fashion & lifestyle retail ERP built for boutiques, garment stores and multi-branch retailers. This quick tour takes about a minute.', art: 'assets/img/hero-boutique.jpg' },
    { t: 'Your business profile', d: 'Add your business name, logo, contact details and tax registration from Business Profile. These details appear on your invoices.', art: 'assets/img/auth-signup.jpg' },
    { t: 'Add your products', d: 'Products holds everything — apparel, unstitched fabric, footwear and accessories — with SKU, barcode, size, colour, cost and three price tiers.', art: 'assets/img/p-linen-shirt.jpg' },
    { t: 'Configure inventory', d: 'Track stock across branches, set reorder levels, adjust counts and transfer units between stores from the Inventory module.', art: 'assets/img/p-fabric.jpg' },
    { t: 'Sell at the Point of Sale', d: 'Search or scan, build the cart, apply discounts, split payments and issue invoices in seconds. Held orders keep the queue moving.', art: 'assets/img/auth-login.jpg' },
    { t: 'Manage purchases', d: 'Raise purchase orders, receive goods against suppliers, and keep supplier balances and payments under control.', art: 'assets/img/p-handbag.jpg' },
    { t: 'Explore reports', d: 'Revenue, profit, inventory and branch performance — every report supports date ranges and exports to CSV or JSON.', art: 'assets/img/p-dress.jpg' },
    { t: 'You are ready', d: 'Your workspace is set up. Load the sample dataset from Settings at any time, or start adding your own products.', art: 'assets/img/hero-boutique.jpg' },
  ];
  function maybeOnboard() {
    if (State.flags.onboarded) return;
    showOnboard();
  }
  function showOnboard() {
    let step = 0;
    const root = $('#onboard-root');
    const render = () => {
      const s = ONBOARD_STEPS[step];
      root.innerHTML = `<div class="onboard-backdrop"><div class="onboard" role="dialog" aria-label="Startup guide">
        <div class="onboard-art"><img src="${s.art}" alt=""></div>
        <div class="onboard-body">
          <div class="eyebrow" style="margin-bottom:var(--s2)">Step ${step + 1} of ${ONBOARD_STEPS.length}</div>
          <h2>${esc(s.t)}</h2>
          <p>${esc(s.d)}</p>
          <div class="onboard-steps">${ONBOARD_STEPS.map((x, i) => `<div class="onboard-step" style="${i === step ? 'border-color:var(--ink)' : ''}"><span class="n" style="${i > step ? 'background:var(--grey-25);color:var(--ink)' : ''}">${i + 1}</span><div><div class="t">${esc(x.t)}</div><div class="d">${i === step ? 'Current step' : i < step ? 'Completed' : 'Up next'}</div></div></div>`).join('')}</div>
        </div>
        <div class="onboard-foot">
          <button class="link-btn" id="ob-skip">Skip tour</button>
          <div class="onboard-progress">${ONBOARD_STEPS.map((x, i) => `<span class="${i <= step ? 'done' : ''}"></span>`).join('')}</div>
          <button class="btn btn-ghost" id="ob-prev" ${step === 0 ? 'disabled' : ''}>Previous</button>
          <button class="btn" id="ob-next">${step === ONBOARD_STEPS.length - 1 ? 'Get Started' : 'Next'}</button>
        </div>
      </div></div>`;
      $('#ob-skip').onclick = close;
      $('#ob-prev').onclick = () => { if (step > 0) { step--; render(); } };
      $('#ob-next').onclick = () => { if (step < ONBOARD_STEPS.length - 1) { step++; render(); } else close(); };
    };
    const close = () => { root.innerHTML = ''; State.flags.onboarded = true; };
    render();
  }

  /* ══════════════════════════════════════════════════════
     DASHBOARD
     ══════════════════════════════════════════════════════ */
  const views = {};
  views['/app'] = function (view) {
    const sales = State.sales;
    const totalSales = sales.reduce((a, s) => a + s.total, 0);
    const cogs = sales.reduce((a, s) => a + s.items.reduce((x, it) => { const p = State.products.find((pp) => pp.id === it.id); return x + (p ? p.cost * it.qty : 0); }, 0), 0);
    const grossProfit = totalSales - cogs - sales.reduce((a, s) => a + s.discount, 0);
    const aov = sales.length ? totalSales / sales.length : 0;
    const outstanding = State.sales.filter((s) => s.payment === 'Store Credit').reduce((a, s) => a + s.total, 0);
    const stockValue = State.products.reduce((a, p) => a + p.cost * p.stock, 0);
    const lowStock = State.products.filter((p) => p.stock <= p.reorder).length;
    const outStock = State.products.filter((p) => p.stock === 0).length;

    // daily revenue series (last 14 days)
    const days = [];
    for (let d = 13; d >= 0; d--) {
      const day = new Date(); day.setDate(day.getDate() - d);
      const key = day.toDateString();
      days.push({
        label: day.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        total: sales.filter((s) => new Date(s.date).toDateString() === key).reduce((a, s) => a + s.total, 0),
      });
    }
    const byCat = {};
    sales.forEach((s) => s.items.forEach((it) => {
      const p = State.products.find((pp) => pp.id === it.id);
      const c = p ? p.category : 'Other';
      byCat[c] = (byCat[c] || 0) + it.price * it.qty;
    }));
    const catRows = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => ({ label: k, value: v, display: PKR(v) }));
    const paySlice = {};
    sales.forEach((s) => { paySlice[s.payment] = (paySlice[s.payment] || 0) + s.total; });
    const paySlices = Object.entries(paySlice).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v], i) => ({ label: k, value: v, color: ['#101010', '#3B3B3B', '#7A7A7A', '#9C9C9C', '#C9C6C0'][i] }));
    const topProd = {};
    sales.forEach((s) => s.items.forEach((it) => { topProd[it.name] = (topProd[it.name] || 0) + it.qty; }));
    const topRows = Object.entries(topProd).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const recent = [...sales].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

    const kpi = (label, value, trend, trendTxt, spark, href) => `
      <a class="kpi" href="#${href || '/app/reports'}">
        <div class="k-label"><span>${label}</span></div>
        <div class="k-value">${value}</div>
        <div class="k-foot"><span class="trend ${trend}">${trend === 'up' ? I.arrowUp : trend === 'down' ? I.arrowDown : '—'} ${trendTxt}</span><span class="tiny muted">vs last period</span></div>
        ${spark ? `<span class="k-spark">${window.SXCharts.sparkline(spark, 84, 24, trend === 'down' ? '#8E2A24' : '#1E5E3A')}</span>` : ''}
      </a>`;

    view.innerHTML = `
      <section class="hero">
        <img src="assets/img/hero-boutique.jpg" alt="Premium fashion boutique">
        <div class="hero-body">
          <div class="eyebrow">${esc(State.settings.businessName || 'Fashion Retail')} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${esc((State.session.name || '').split(' ')[0])}.</h1>
          <p>Here is today's position${State.branches.length ? ` across ${State.branches.length} branches` : ''} — sales, stock and outstanding payments at a glance.</p>
          <div class="hero-meta">
            <div><span>Branches</span><strong>${State.branches.length}</strong></div>
            <div><span>Products</span><strong>${NUM(State.products.length)}</strong></div>
            <div><span>Stock value</span><strong>${PKR(stockValue)}</strong></div>
          </div>
        </div>
      </section>

      <div class="kpi-grid">
        ${kpi('Total Sales', PKR(totalSales), 'up', '6.4%', days.map((d) => d.total))}
        ${kpi('Net Revenue', PKR(totalSales - sales.reduce((a, s) => a + s.tax, 0)), 'up', '4.1%', days.map((d) => d.total * 0.85))}
        ${kpi('Gross Profit', PKR(grossProfit), 'up', '8.2%', days.map((d) => d.total * 0.42), '/app/finance')}
        ${kpi('Total Orders', NUM(sales.length), 'down', '1.8%', days.map((d) => d.total / 3000))}
        ${kpi('Total Products', NUM(State.products.length), 'flat', '—', null, '/app/products')}
        ${kpi('Total Customers', NUM(State.customers.length), 'up', '3.0%', null, '/app/customers')}
        ${kpi('Avg Order Value', PKR(aov), 'up', '2.4%', days.map((d) => d.total / 3), '/app/reports')}
        ${kpi('Outstanding Payments', PKR(outstanding), 'down', '12.0%', null, '/app/finance')}
      </div>

      <div class="toolbar" style="margin-bottom:var(--s4)">
        <h2 class="h2">Revenue overview</h2>
        <div class="spacer"></div>
        <div class="seg" id="rev-seg">
          <button data-r="7">7D</button><button data-r="14" class="active">14D</button><button data-r="30">30D</button><button data-r="12M">1Y</button>
        </div>
      </div>
      <div class="grid-2">
        <div class="card card-pad"><div id="rev-chart"></div></div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s3)">Payment methods</div>
          <div style="display:flex;justify-content:center;padding:var(--s4) 0"><div id="pay-donut"></div></div>
          <div class="legend" style="justify-content:center">${paySlices.map((p) => `<span><span class="sw" style="background:${p.color}"></span>${esc(p.label)}</span>`).join('')}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Sales by category</div>
          <div id="cat-bars"></div>
        </div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Inventory position</div>
          <div style="display:flex;justify-content:center;padding:var(--s4) 0"><div id="inv-donut"></div></div>
          <div class="legend" style="justify-content:center">
            <span><span class="sw" style="background:#101010"></span>In stock</span>
            <span><span class="sw" style="background:#9C9C9C"></span>Low stock (${lowStock})</span>
            <span><span class="sw" style="background:#C9C6C0"></span>Out of stock (${outStock})</span>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h3>Recent transactions</h3><a class="link-btn" href="#/app/reports">View all</a></div>
          <div class="rowlist">${recent.length ? recent.map((s) => `
            <div class="rowlist-item">
              <div class="thumb-ph">${I.cart}</div>
              <div class="grow"><div class="t">${esc(s.invoice)} · ${esc(s.customer)}</div><div class="s">${esc(s.items.length)} item(s) · ${esc((State.branches.find((b) => b.id === s.branch) || {}).name || '—')} · ${esc(fmtDateTime(s.date))}</div></div>
              <div style="text-align:right"><div class="strong small tabular">${PKR(s.total)}</div><span class="badge ${s.payment === 'Store Credit' ? 'badge-red' : 'badge-green'}">${esc(s.payment)}</span></div>
            </div>`).join('') : '<div class="empty"><div class="t">No transactions yet</div><div class="d">Sales recorded at the Point of Sale or imported data will appear here.</div></div>'}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Top-selling products</h3><a class="link-btn" href="#/app/products">Products</a></div>
          <div class="rowlist">${topRows.length ? topRows.map(([name, q]) => {
            const p = State.products.find((pp) => pp.name === name);
            return `<div class="rowlist-item">${p && p.image ? `<img class="thumb" src="${p.image}" alt="">` : '<div class="thumb-ph">' + I.shirt + '</div>'}
              <div class="grow"><div class="t">${esc(name)}</div><div class="s">${esc(p ? p.sku : '')}</div></div>
              <div class="strong small tabular">${q} sold</div></div>`;
          }).join('') : '<div class="empty"><div class="t">No sales data</div><div class="d">Load the demo dataset or record a sale to populate this list.</div></div>'}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h3>Outstanding supplier payments</h3><a class="link-btn" href="#/app/suppliers">Suppliers</a></div>
          <div class="rowlist">${State.suppliers.slice(0, 5).map((s) => `
            <div class="rowlist-item"><div class="thumb-ph">${I.truck}</div>
              <div class="grow"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.category)}</div></div>
              <div class="strong small tabular">${PKR(s.balance)}</div></div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Stock alerts</h3><a class="link-btn" href="#/app/inventory">Inventory</a></div>
          <div class="rowlist">${State.products.filter((p) => p.stock <= p.reorder).slice(0, 5).map((p) => `
            <div class="rowlist-item">${p.image ? `<img class="thumb" src="${p.image}" alt="">` : '<div class="thumb-ph">' + I.shirt + '</div>'}
              <div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${esc(p.sku)}</div></div>
              <span class="badge ${p.stock === 0 ? 'badge-red' : 'badge-red'}">${p.stock === 0 ? 'Out of stock' : p.stock + ' left'}</span></div>`).join('') || '<div class="empty"><div class="t">All stocked</div><div class="d">No products are below their reorder level.</div></div>'}
          </div>
        </div>
      </div>`;

    window.SXCharts.lineChart($('#rev-chart'), [{ data: days.map((d) => d.total), labels: days.map((d) => d.label), area: true }], { height: 260, xLabels: days.map((d) => d.label) });
    window.SXCharts.donut($('#pay-donut'), paySlices, { size: 170, centerLabel: PKR(totalSales), centerCaption: 'TOTAL' });
    window.SXCharts.donut($('#inv-donut'), [
      { value: State.products.length - lowStock - outStock, color: '#101010' },
      { value: lowStock, color: '#9C9C9C' },
      { value: outStock, color: '#C9C6C0' },
    ], { size: 170, centerLabel: NUM(State.products.length), centerCaption: 'PRODUCTS' });
    window.SXCharts.hbars($('#cat-bars'), catRows);

    $('#rev-seg').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#rev-seg button').forEach((x) => x.classList.remove('active')); b.classList.add('active');
      const n = b.dataset.r === '12M' ? 120 : +b.dataset.r;
      const ds = [];
      for (let d = n - 1; d >= 0; d--) {
        const day = new Date(); day.setDate(day.getDate() - d);
        const key = day.toDateString();
        ds.push({ label: day.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), total: sales.filter((s) => new Date(s.date).toDateString() === key).reduce((a, s) => a + s.total, 0) });
      }
      window.SXCharts.lineChart($('#rev-chart'), [{ data: ds.map((x) => x.total), labels: ds.map((x) => x.label), area: true }], { height: 260, xLabels: ds.map((x) => x.label) });
    });
  };

  /* expose for modules */
  window.SXCore = {
    $, $$, esc, I, logoMark, currentAccount, avatarHTML, toast, openModal, confirmDialog, toCSV, parseCSV, download,
    route, navigate, renderRoute, views, NAV, NAV_FLAT, pageTitle, topRight, initials,
    showOnboard, bindEye, authShell, fmtDate, fmtDateTime, timeAgo, PKR, PKR2, NUM, State,
  };

  window.addEventListener('hashchange', renderRoute);
})();
