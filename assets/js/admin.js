/* ════════════════════════════════════════════════════════════
   SERVIXA · Administration
   Settings, Business Profile, administrator profile, account
   settings and business locations. Demonstration data only —
   nothing here is stored outside the page session.
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const C = window.SXCore;
  const { State, esc, $, $$, I, toast, confirmDialog, NUM, PKR } = C;
  const views = C.views;
  const SX = window.SX;

  const BIZ_TYPES = ['Independent boutique', 'Multi-brand clothing store', 'Fashion outlet', 'Garment manufacturer & wholesaler', 'Lifestyle & footwear retailer', 'Mall-based fashion chain'];
  const COUNTRIES = ['Pakistan', 'United Arab Emirates', 'Saudi Arabia', 'United Kingdom', 'United States', 'Other'];
  const RX = {
    username: /^[a-z0-9_.]{3,20}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    phone: /^(\+92|0)[0-9\s-]{9,15}$/,
    web: /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i,
  };
  const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

  const head = (title, sub, actions) => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div><div class="page-actions">${actions || ''}</div></div>`;
  const emptyState = (t, d) => `<div class="empty"><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div>`;
  const acct = () => C.currentAccount();
  const options = (list, selected) => list.map((x) => `<option ${x === selected ? 'selected' : ''}>${esc(x)}</option>`).join('');

  /* ── Image handling: validated, resized, aspect ratio kept ── */
  function readImage(file, o) {
    return new Promise((resolve, reject) => {
      if (!o.types.includes(file.type)) return reject(new Error('Choose a file in one of these formats: ' + o.label + '.'));
      if (file.size > o.maxBytes) return reject(new Error('This file is larger than ' + Math.round(o.maxBytes / 1048576) + ' MB. Choose a smaller file.'));
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('The file could not be read.'));
      fr.onload = () => {
        const data = String(fr.result);
        if (file.type === 'image/svg+xml') {
          try {
            if (!/<svg[\s>]/i.test(atob(data.split(',')[1] || ''))) return reject(new Error('This SVG file is not valid.'));
          } catch (e) { return reject(new Error('This SVG file is not valid.')); }
          return resolve({ url: data });
        }
        const img = new Image();
        img.onerror = () => reject(new Error('This image could not be decoded. Try another file.'));
        img.onload = () => {
          const k = Math.min(1, o.maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * k));
          const h = Math.max(1, Math.round(img.naturalHeight * k));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve({ url: cv.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92) });
        };
        img.src = data;
      };
      fr.readAsDataURL(file);
    });
  }

  /* Upload / preview / replace / remove. Changes apply immediately. */
  function imagePicker(host, o) {
    const draw = () => {
      const v = o.get();
      host.innerHTML = `
        <div class="img-picker">
          <div class="img-preview ${o.shape}">${v ? `<img src="${v}" alt="${esc(o.alt)}">` : o.fallback}</div>
          <div class="img-actions">
            <div class="tiny muted">${esc(o.hint)}</div>
            <div class="img-btns">
              <label class="btn btn-sm btn-ghost img-upload">${v ? 'Replace' : 'Upload'}<input type="file" accept="${o.types.join(',')}"></label>
              ${v ? '<button type="button" class="btn btn-sm btn-ghost" data-rm>Remove</button>' : ''}
            </div>
            <div class="field-error" data-err></div>
          </div>
        </div>`;
      $('input[type="file"]', host).addEventListener('change', async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          const r = await readImage(f, o);
          o.set(r.url);
          toast(o.saved, 'success');
        } catch (ex) {
          $('[data-err]', host).textContent = ex.message;
          e.target.value = '';
        }
      });
      const rm = $('[data-rm]', host);
      if (rm) rm.addEventListener('click', () => { o.set(null); toast(o.removed); });
    };
    draw();
  }

  const logoPicker = (host) => imagePicker(host, {
    get: () => (State.settings.logo && State.settings.logo.url) || null,
    set: (url) => { State.settings.logo = url ? { url } : null; C.renderRoute(); },
    types: LOGO_TYPES, label: 'PNG, SVG, JPEG or WebP', maxBytes: 1048576, maxSide: 1200,
    shape: 'logo', alt: 'Business logo', fallback: C.logoMark(72),
    hint: 'PNG, SVG, JPEG or WebP up to 1 MB. Transparent PNG or SVG works best. The logo keeps its original proportions.',
    saved: 'Business logo updated.', removed: 'Business logo removed. The Servixa mark is shown again.',
  });

  const photoPicker = (host) => imagePicker(host, {
    get: () => acct().photo || null,
    set: (url) => { acct().photo = url || null; C.renderRoute(); },
    types: PHOTO_TYPES, label: 'PNG, JPEG or WebP', maxBytes: 2 * 1048576, maxSide: 800,
    shape: 'circle', alt: 'Profile photo', fallback: `<span class="avatar-fallback">${esc(C.initials(State.session.name))}</span>`,
    hint: 'PNG, JPEG or WebP up to 2 MB. A square photo works best; it is shown as a circle.',
    saved: 'Profile photo updated.', removed: 'Profile photo removed.',
  });

  /* ══════════════════════════════════════════════════════
     SETTINGS — tax, invoices, sample data, legal
     ══════════════════════════════════════════════════════ */
  views['/app/settings'] = function (view) {
    const s = State.settings;
    view.innerHTML = head('Settings', 'Tax, invoices, sample data and legal documents.') + `
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div class="card card-pad setting-section">
            <h3>Tax &amp; invoices</h3>
            <div class="form-grid">
              <div class="field"><label for="st-cur">Currency</label><select class="input" id="st-cur">${options(['PKR', 'USD', 'EUR', 'GBP', 'AED'], s.currency)}</select></div>
              <div class="field"><label for="st-taxlabel">Tax label</label><input class="input" id="st-taxlabel" value="${esc(s.taxLabel)}"></div>
              <div class="field"><label for="st-tax">Tax rate (%)</label><input class="input" id="st-tax" type="number" min="0" max="40" value="${s.taxRate}"></div>
              <div class="field"><label for="st-prefix">Invoice prefix</label><input class="input" id="st-prefix" value="${esc(s.invoicePrefix)}"></div>
              <div class="field"><label for="st-next">Next invoice number</label><input class="input" id="st-next" type="number" min="1" value="${s.invoiceNext}"></div>
              <div class="field full"><label for="st-footer">Receipt footer</label><input class="input" id="st-footer" value="${esc(s.receiptFooter)}"></div>
            </div>
            <div class="savebar"><button class="btn" id="st-save">Save tax &amp; invoice settings</button></div>
          </div>

          <div class="card card-pad setting-section">
            <h3>Business profile</h3>
            <p class="small muted" style="margin-bottom:var(--s4)">Business name, logo, contact details, tax registration and locations.</p>
            <a class="btn btn-ghost" href="#/app/business-profile">Open Business Profile</a>
          </div>

          <div class="card card-pad setting-section">
            <h3>Legal</h3>
            <div style="display:flex;gap:var(--s3);flex-wrap:wrap">
              <a class="btn btn-ghost" href="#/privacy">Privacy Policy</a>
              <a class="btn btn-ghost" href="#/terms">Terms &amp; Conditions</a>
            </div>
            <div class="tiny muted" style="margin-top:var(--s3)">Effective date: 6 July 2022.</div>
          </div>
        </div>

        <div class="stack">
          <div class="card card-pad setting-section">
            <h3>Sample data</h3>
            <div style="display:flex;gap:var(--s3);flex-wrap:wrap;margin-bottom:var(--s5)">
              <button class="btn" id="dm-load">${I.download} Load Demo Data</button>
              <button class="btn btn-ghost" id="dm-import">${I.upload} Import / Export</button>
            </div>
            <div class="danger-zone">
              <h4>Danger zone</h4>
              <p>These actions cannot be undone. Each one asks for confirmation first.</p>
              <div style="display:flex;gap:var(--s3);flex-wrap:wrap">
                <button class="btn btn-sm btn-danger" id="dm-remove">Remove Demo Data</button>
                <button class="btn btn-sm btn-danger" id="dm-clear">Clear All Data</button>
                <button class="btn btn-sm btn-danger" id="dm-reset">Reset All Data</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    $('#st-save').onclick = () => {
      const rate = parseFloat($('#st-tax').value);
      const next = parseInt($('#st-next').value, 10);
      if (isNaN(rate) || rate < 0 || rate > 40) return toast('Tax rate must be between 0 and 40.', 'error');
      if (!next || next < 1) return toast('Next invoice number must be 1 or more.', 'error');
      Object.assign(s, {
        currency: $('#st-cur').value, taxLabel: $('#st-taxlabel').value.trim() || 'Tax', taxRate: rate,
        invoicePrefix: $('#st-prefix').value.trim() || 'INV-', invoiceNext: next, receiptFooter: $('#st-footer').value.trim(),
      });
      toast('Tax and invoice settings saved.', 'success');
    };

    $('#dm-load').onclick = () => {
      if (!State.flags.demoLoaded) { SX.loadDemoData({ branches: true }); toast('Sample dataset loaded.', 'success'); }
      else if (SX.loadSampleLocations()) toast('Sample locations added.', 'success');
      else { toast('The sample dataset is already loaded.', 'error'); return; }
      C.renderRoute();
    };
    $('#dm-remove').onclick = () => confirmDialog('Remove demo data', 'Remove all sample records? Records you created or imported are kept.', () => {
      SX.clearDemoData(); toast('Demo data removed.', 'success'); C.renderRoute();
    }, true);
    $('#dm-clear').onclick = () => confirmDialog('Clear all data', 'Delete <strong>every</strong> record — products, sales, customers, suppliers, locations and transactions?', () => {
      ['products', 'sales', 'purchases', 'customers', 'suppliers', 'expenses', 'employees', 'branches', 'notifications', 'journal', 'campaigns'].forEach((k) => { State[k] = []; });
      State.pos = { cart: [], held: [] }; State.flags.demoLoaded = false;
      toast('All data cleared.', 'success'); C.renderRoute();
    }, true);
    $('#dm-reset').onclick = () => confirmDialog('Reset all data', 'Restore the sample dataset and reset tax and invoice settings to their defaults?', () => {
      ['products', 'sales', 'purchases', 'customers', 'suppliers', 'expenses', 'employees', 'branches', 'notifications', 'journal', 'campaigns'].forEach((k) => { State[k] = []; });
      State.pos = { cart: [], held: [] }; State.flags.demoLoaded = false;
      Object.assign(s, { currency: 'PKR', taxRate: 18, taxLabel: 'GST', invoicePrefix: 'INV-', invoiceNext: 1042, receiptFooter: 'Thank you for shopping with us.' });
      SX.loadDemoData({ branches: false });
      toast('Workspace reset to the sample dataset.', 'success'); C.renderRoute();
    }, true);
    $('#dm-import').onclick = () => C.importExport();
  };

  /* ══════════════════════════════════════════════════════
     BUSINESS PROFILE — logo, identity, contact, tax registration
     ══════════════════════════════════════════════════════ */
  views['/app/business-profile'] = function (view) {
    const s = State.settings, b = s.business || {};
    view.innerHTML = head('Business Profile', 'Your business identity, logo and tax registration. These details appear on invoices.') + `
      <div class="grid-2" style="align-items:start">
        <div class="card card-pad setting-section">
          <h3>Business logo</h3>
          <div id="logo-host"></div>
        </div>
        <div class="stack">
          <div class="card card-pad setting-section">
            <h3>Business details</h3>
            <div class="form-grid">
              <div class="field"><label for="bp-name">Business name</label><input class="input" id="bp-name" value="${esc(s.businessName || State.session.business || '')}"><div class="field-error" id="bp-name-err"></div></div>
              <div class="field"><label for="bp-type">Business type</label><select class="input" id="bp-type">${options(BIZ_TYPES, b.type)}</select></div>
              <div class="field full"><label for="bp-tag">Tagline</label><input class="input" id="bp-tag" value="${esc(s.tagline || '')}" placeholder="Optional"></div>
              <div class="field full"><label for="bp-desc">Business description</label><textarea class="textarea" id="bp-desc" rows="3" placeholder="A short description of what you sell and who you serve">${esc(b.description || '')}</textarea></div>
            </div>
          </div>
          <div class="card card-pad setting-section">
            <h3>Contact details</h3>
            <div class="form-grid">
              <div class="field"><label for="bp-contact">Contact person</label><input class="input" id="bp-contact" value="${esc(b.contact || '')}"></div>
              <div class="field"><label for="bp-phone">Business phone</label><input class="input" id="bp-phone" value="${esc(b.phone || '')}" placeholder="+92 42 0000 0000"><div class="field-error" id="bp-phone-err"></div></div>
              <div class="field"><label for="bp-email">Business email</label><input class="input" id="bp-email" type="email" value="${esc(b.email || '')}"><div class="field-error" id="bp-email-err"></div></div>
              <div class="field"><label for="bp-web">Website</label><input class="input" id="bp-web" value="${esc(b.website || '')}" placeholder="www.example.pk"><div class="field-error" id="bp-web-err"></div></div>
              <div class="field full"><label for="bp-addr">Business address</label><input class="input" id="bp-addr" value="${esc(b.address || '')}"></div>
              <div class="field"><label for="bp-city">City</label><input class="input" id="bp-city" value="${esc(b.city || '')}"></div>
              <div class="field"><label for="bp-country">Country</label><select class="input" id="bp-country">${options(COUNTRIES, b.country || 'Pakistan')}</select></div>
            </div>
          </div>
          <div class="card card-pad setting-section">
            <h3>Tax registration</h3>
            <div class="form-grid">
              <div class="field"><label for="bp-ntn">NTN</label><input class="input" id="bp-ntn" value="${esc(b.ntn || '')}" placeholder="National Tax Number"></div>
              <div class="field"><label for="bp-strn">Sales tax registration (STRN)</label><input class="input" id="bp-strn" value="${esc(b.strn || '')}"></div>
            </div>
          </div>
          <div class="card card-pad setting-section">
            <h3>Business locations</h3>
            <p class="small muted" style="margin-bottom:var(--s4)">${State.branches.length ? `${State.branches.length} location(s) configured.` : 'No locations added yet. Add one only when you need separate stock and sales reporting.'}</p>
            <a class="btn btn-ghost" href="#/app/branches">Manage locations</a>
          </div>
          <div class="savebar"><button class="btn" id="bp-save">Save business profile</button></div>
        </div>
      </div>`;

    logoPicker($('#logo-host'));

    $('#bp-save').onclick = () => {
      const err = (id, msg) => { const el = $('#' + id + '-err'); if (el) el.textContent = msg || ''; return !msg; };
      const name = $('#bp-name').value.trim();
      const phone = $('#bp-phone').value.trim(), email = $('#bp-email').value.trim(), web = $('#bp-web').value.trim();
      let ok = true;
      ok = err('bp-name', name.length < 2 ? 'Enter your business name.' : '') && ok;
      ok = err('bp-phone', phone && !RX.phone.test(phone) ? 'Use a Pakistani number, for example +92 42 0000 0000.' : '') && ok;
      ok = err('bp-email', email && !RX.email.test(email) ? 'Enter a valid email address.' : '') && ok;
      ok = err('bp-web', web && !RX.web.test(web) ? 'Enter a valid web address.' : '') && ok;
      if (!ok) return toast('Please correct the highlighted fields.', 'error');
      s.businessName = name;
      s.tagline = $('#bp-tag').value.trim();
      s.business = {
        type: $('#bp-type').value, description: $('#bp-desc').value.trim(), contact: $('#bp-contact').value.trim(),
        phone, email, website: web, address: $('#bp-addr').value.trim(), city: $('#bp-city').value.trim(),
        country: $('#bp-country').value, ntn: $('#bp-ntn').value.trim(), strn: $('#bp-strn').value.trim(),
      };
      State.session.business = name;
      acct().business = name;
      toast('Business profile saved.', 'success');
      C.renderRoute();
    };
  };

  /* ══════════════════════════════════════════════════════
     MY PROFILE — administrator's personal details and photo
     ══════════════════════════════════════════════════════ */
  views['/app/profile'] = function (view) {
    const a = acct(), p = a.profile || {};
    view.innerHTML = head('My Profile', 'Your personal details and profile photo. Business details are managed in Business Profile.') + `
      <div class="grid-2" style="align-items:start">
        <div class="card card-pad setting-section">
          <h3>Profile photo</h3>
          <div id="photo-host"></div>
        </div>
        <div class="stack">
          <div class="card card-pad setting-section">
            <h3>Personal details</h3>
            <div class="form-grid">
              <div class="field"><label for="pf-name">Full name</label><input class="input" id="pf-name" value="${esc(State.session.name)}"></div>
              <div class="field"><label for="pf-desig">Designation</label><input class="input" id="pf-desig" value="${esc(p.designation || '')}" placeholder="e.g. Store Owner"></div>
              <div class="field"><label for="pf-phone">Phone number</label><input class="input" id="pf-phone" value="${esc(p.phone || '')}" placeholder="+92 300 0000000"></div>
              <div class="field"><label for="pf-dob">Date of birth</label><input class="input" id="pf-dob" type="date" value="${esc(p.dob || '')}"></div>
            </div>
          </div>
          <div class="card card-pad setting-section">
            <h3>Personal information</h3>
            <div class="form-grid">
              <div class="field"><label for="pf-city">City</label><input class="input" id="pf-city" value="${esc(p.city || '')}"></div>
              <div class="field"><label for="pf-country">Country</label><select class="input" id="pf-country">${options(COUNTRIES, p.country || 'Pakistan')}</select></div>
              <div class="field full"><label for="pf-addr">Residential address</label><input class="input" id="pf-addr" value="${esc(p.address || '')}"></div>
            </div>
          </div>
          <div class="savebar"><button class="btn" id="pf-save">Save profile</button></div>
        </div>
      </div>`;

    photoPicker($('#photo-host'));

    $('#pf-save').onclick = () => {
      const name = $('#pf-name').value.trim();
      const phone = $('#pf-phone').value.trim();
      if (name.replace(/\s+/g, '').length < 3) return toast('Enter your full name.', 'error');
      if (phone && !RX.phone.test(phone)) return toast('Use a Pakistani number, for example +92 300 0000000.', 'error');
      a.name = name;
      State.session.name = name;
      a.profile = {
        ...(a.profile || {}), designation: $('#pf-desig').value.trim(), phone, dob: $('#pf-dob').value,
        city: $('#pf-city').value.trim(), country: $('#pf-country').value, address: $('#pf-addr').value.trim(),
      };
      toast('Profile saved.', 'success');
      C.renderRoute();
    };
  };

  /* ══════════════════════════════════════════════════════
     ACCOUNT SETTINGS — sign-in details and password
     ══════════════════════════════════════════════════════ */
  views['/app/account'] = function (view) {
    const a = acct();
    view.innerHTML = head('Account Settings', 'Sign-in details and password for your administrator account.') + `
      <div class="grid-2" style="align-items:start">
        <div class="card card-pad setting-section">
          <h3>Sign-in details</h3>
          <div class="form-grid">
            <div class="field full"><label for="ac-user">Username</label><input class="input" id="ac-user" value="${esc(a.username)}" autocomplete="username"><div class="field-error" id="ac-user-err"></div></div>
            <div class="field full"><label for="ac-email">Email address</label><input class="input" id="ac-email" type="email" value="${esc(a.email)}" autocomplete="email"><div class="field-error" id="ac-email-err"></div></div>
          </div>
          <div class="savebar"><button class="btn" id="ac-save">Save sign-in details</button></div>
        </div>
        <div class="card card-pad setting-section">
          <h3>Change password</h3>
          <div class="field"><label for="ac-cur">Current password</label><div class="input-wrap"><input class="input" id="ac-cur" type="password" autocomplete="current-password"><button type="button" class="eye-btn" data-eye="ac-cur" aria-label="Show password">${I.eye}</button></div><div class="field-error" id="ac-cur-err"></div></div>
          <div class="field"><label for="ac-new">New password</label><div class="input-wrap"><input class="input" id="ac-new" type="password" autocomplete="new-password"><button type="button" class="eye-btn" data-eye="ac-new" aria-label="Show password">${I.eye}</button></div><div class="field-error" id="ac-new-err"></div></div>
          <div class="field"><label for="ac-new2">Confirm new password</label><div class="input-wrap"><input class="input" id="ac-new2" type="password" autocomplete="new-password"><button type="button" class="eye-btn" data-eye="ac-new2" aria-label="Show password">${I.eye}</button></div><div class="field-error" id="ac-new2-err"></div></div>
          <div class="savebar"><button class="btn" id="ac-pass">Update password</button></div>
        </div>
      </div>`;

    ['ac-cur', 'ac-new', 'ac-new2'].forEach((id) => C.bindEye(id));
    const setErr = (id, msg) => { $('#' + id + '-err').textContent = msg || ''; return !msg; };

    $('#ac-save').onclick = () => {
      const u = $('#ac-user').value.trim().toLowerCase(), e = $('#ac-email').value.trim().toLowerCase();
      let ok = setErr('ac-user', !RX.username.test(u) ? 'Use 3–20 letters, numbers, dots or underscores.' : (State.accounts.some((x) => x !== a && x.username === u) ? 'That username is already taken.' : ''));
      ok = setErr('ac-email', !RX.email.test(e) ? 'Enter a valid email address.' : (State.accounts.some((x) => x !== a && x.email === e) ? 'That email address is already in use.' : '')) && ok;
      if (!ok) return;
      a.username = u; a.email = e; State.session.username = u;
      toast('Sign-in details saved.', 'success');
    };

    $('#ac-pass').onclick = () => {
      const cur = $('#ac-cur').value, nw = $('#ac-new').value, nw2 = $('#ac-new2').value;
      let ok = setErr('ac-cur', cur !== a.password ? 'The current password is not correct.' : '');
      ok = setErr('ac-new', nw.length < 8 || !/[A-Za-z]/.test(nw) || !/\d/.test(nw) ? 'Use at least 8 characters with letters and numbers.' : (nw === cur ? 'Choose a password different from the current one.' : '')) && ok;
      ok = setErr('ac-new2', nw2 !== nw ? 'Passwords do not match.' : '') && ok;
      if (!ok) return;
      a.password = nw;
      ['ac-cur', 'ac-new', 'ac-new2'].forEach((id) => { $('#' + id).value = ''; });
      toast('Password updated.', 'success');
    };
  };

  /* ══════════════════════════════════════════════════════
     BRANCHES / LOCATIONS — empty until the user adds one
     ══════════════════════════════════════════════════════ */
  views['/app/branches'] = function (view) {
    let adding = false;
    const render = () => {
      const stats = State.branches.map((b) => {
        const sales = State.sales.filter((s) => s.branch === b.id);
        return {
          b,
          revenue: sales.reduce((a, s) => a + s.total, 0),
          orders: sales.length,
          stock: State.products.reduce((a, p) => a + (p.branchStock[b.id] || 0) * p.cost, 0),
          expenses: State.expenses.filter((e) => e.branch === b.id).reduce((a, e) => a + e.amount, 0),
          staff: State.employees.filter((e) => e.branch === b.id).length,
        };
      });
      const maxRev = Math.max(1, ...stats.map((s) => s.revenue));

      const form = `
        <div class="card card-pad" style="margin-bottom:var(--s6)">
          <h3 style="margin-bottom:var(--s4)">New location</h3>
          <div class="form-grid">
            <div class="field"><label for="loc-name">Location name</label><input class="input" id="loc-name" placeholder="e.g. Lahore — Liberty Market"><div class="field-error" id="loc-name-err"></div></div>
            <div class="field"><label for="loc-city">City</label><input class="input" id="loc-city"><div class="field-error" id="loc-city-err"></div></div>
            <div class="field"><label for="loc-manager">Manager</label><input class="input" id="loc-manager"></div>
            <div class="field"><label for="loc-phone">Phone</label><input class="input" id="loc-phone" placeholder="+92 42 0000 0000"><div class="field-error" id="loc-phone-err"></div></div>
            <div class="field full"><label for="loc-addr">Address</label><input class="input" id="loc-addr"></div>
          </div>
          <div class="savebar" style="margin-top:0">
            <button class="btn btn-ghost" id="loc-cancel">Cancel</button>
            <button class="btn" id="loc-save">Save location</button>
          </div>
        </div>`;

      const cards = stats.length ? `
        <div class="grid-3" style="margin-bottom:var(--s6)">${stats.map((s) => `
          <div class="card card-pad">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--s3)">
              <div><div class="strong">${esc(s.b.name)}</div><div class="tiny muted">${esc(s.b.phone || '—')}</div></div>
              <span class="badge badge-dark">${esc(s.b.city || '—')}</span>
            </div>
            <div class="tiny muted" style="margin-bottom:var(--s4)">Manager: ${esc(s.b.manager || '—')}</div>
            <div style="margin-bottom:var(--s4)"><div style="display:flex;justify-content:space-between;font-size:var(--fs-tiny);margin-bottom:5px"><span class="muted">Revenue</span><strong class="tabular">${PKR(s.revenue)}</strong></div><div class="bar"><span style="width:${Math.round(s.revenue / maxRev * 100)}%"></span></div></div>
            <div class="stat-line"><span class="muted">Orders</span><span class="v">${s.orders}</span></div>
            <div class="stat-line"><span class="muted">Stock value</span><span class="v">${PKR(s.stock)}</span></div>
            <div class="stat-line"><span class="muted">Expenses</span><span class="v">${PKR(s.expenses)}</span></div>
            <div class="stat-line"><span class="muted">Staff</span><span class="v">${s.staff}</span></div>
            <div style="text-align:right;margin-top:var(--s3)"><button class="link-btn danger" data-loc-rm="${esc(s.b.id)}">Remove location</button></div>
          </div>`).join('')}
        </div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Revenue share by location</div>
          <div id="br-bars"></div>
        </div>` : emptyState('No locations yet', 'Add a store, outlet or warehouse when you need separate stock and sales reporting.');

      view.innerHTML = head('Branches',
        State.branches.length ? `${State.branches.length} location(s) · sales, stock and staffing by location.` : 'Locations are added manually. Nothing is created until you add one.',
        `<button class="btn ${adding ? 'btn-ghost' : ''}" id="loc-toggle" aria-expanded="${adding}">${adding ? 'Close' : 'Add location'}</button>`)
        + (adding ? form : '') + cards;

      $('#loc-toggle').onclick = () => { adding = !adding; render(); if (adding) $('#loc-name').focus(); };
      if (adding) {
        $('#loc-cancel').onclick = () => { adding = false; render(); };
        $('#loc-save').onclick = () => {
          const name = $('#loc-name').value.trim(), city = $('#loc-city').value.trim(), phone = $('#loc-phone').value.trim();
          const setErr = (id, msg) => { $('#' + id + '-err').textContent = msg || ''; return !msg; };
          let ok = setErr('loc-name', name.length < 3 ? 'Enter a location name (at least 3 characters).' : '');
          ok = setErr('loc-city', city.length < 2 ? 'Enter the city.' : '') && ok;
          ok = setErr('loc-phone', phone && !RX.phone.test(phone) ? 'Use a Pakistani number, for example +92 42 0000 0000.' : '') && ok;
          if (!ok) return;
          State.branches.push({
            id: 'L' + Date.now().toString(36), name, city, manager: $('#loc-manager').value.trim() || '—',
            phone: phone || '—', address: $('#loc-addr').value.trim(), source: 'user',
          });
          adding = false;
          toast('Location added.', 'success');
          C.renderRoute();
        };
      }
      $$('[data-loc-rm]', view).forEach((btn) => btn.onclick = () => {
        const loc = State.branches.find((x) => x.id === btn.dataset.locRm);
        if (!loc) return;
        confirmDialog('Remove location', `Remove <strong>${esc(loc.name)}</strong>? Stock and sales already recorded against it are kept in the reports.`, () => {
          State.branches = State.branches.filter((x) => x.id !== loc.id);
          toast('Location removed.', 'success'); C.renderRoute();
        }, true);
      });
      if (stats.length && $('#br-bars')) SXCharts_hbars($('#br-bars'), stats.map((s) => ({ label: s.b.name, value: s.revenue, display: PKR(s.revenue) })));
    };
    const SXCharts_hbars = (el, items) => window.SXCharts.hbars(el, items);
    render();
  };
})();
