/* ════════════════════════════════════════════════════════════
   SERVIXA · Module views, import/export, legal, availability
   ════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const C = window.SXCore;
  const { State, PKR, PKR2, NUM } = C;
  const { $, $$, esc, I, toast, openModal, confirmDialog, toCSV, parseCSV, download } = C;
  const views = C.views;

  const money = (n) => PKR(n);
  const prod = (id) => State.products.find((p) => p.id === id);
  const branch = (id) => State.branches.find((b) => b.id === id);
  /* Keeps the size×colour matrix and total stock in step. Adds go to the first
     cell; removals drain cells in order so the matrix never goes negative. */
  function applyStockDelta(p, delta) {
    const cells = [];
    p.sizes.forEach((sz) => p.colours.forEach((c) => { if (!p.matrix[sz]) p.matrix[sz] = {}; cells.push([sz, c]); }));
    if (!cells.length) { p.stock = Math.max(0, p.stock + delta); return; }
    if (delta > 0) { const [sz, c] = cells[0]; p.matrix[sz][c] = (p.matrix[sz][c] || 0) + delta; }
    else {
      let left = -delta;
      for (const [sz, c] of cells) { const take = Math.min(left, p.matrix[sz][c] || 0); p.matrix[sz][c] -= take; left -= take; if (!left) break; }
    }
    let total = 0; cells.forEach(([sz, c]) => total += p.matrix[sz][c] || 0);
    p.stock = total;
    p.status = p.stock === 0 ? 'Out of Stock' : p.stock <= p.reorder ? 'Low Stock' : 'Active';
  }

  function pageHead(title, sub, actions) {
    return `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="page-actions">${actions || ''}</div></div>`;
  }
  function emptyState(t, d) { return `<div class="empty"><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div>`; }
  function thumb(p) { return p && p.image ? `<img class="thumb" src="${p.image}" alt="">` : `<div class="thumb-ph">${I.shirt}</div>`; }
  function stockBadge(p) {
    if (p.stock === 0) return '<span class="badge badge-red">Out of stock</span>';
    if (p.stock <= p.reorder) return `<span class="badge badge-red">${p.stock} left</span>`;
    return '<span class="badge badge-green">In stock</span>';
  }

  /* ══════════════════════════════════════════════════════
     PRODUCTS
     ══════════════════════════════════════════════════════ */
  views['/app/products'] = function (view) {
    let q = '', cat = 'All';
    const cats = ['All', ...new Set(State.products.map((p) => p.category))];
    const render = () => {
      const rows = State.products.filter((p) =>
        (cat === 'All' || p.category === cat) &&
        (q === '' || (p.name + ' ' + p.sku + ' ' + p.brand).toLowerCase().includes(q)));
      view.innerHTML = pageHead('Products', `${State.products.length} products across ${cats.length - 1} categories. Prices shown in ${State.settings.currency}.`, `
        <a class="btn btn-ghost" href="#/app/fashion">Fashion Studio</a>
        <button class="btn" id="add-prod">${I.shirt} Add Product</button>`) + `
        <div class="card">
          <div class="card-head">
            <div class="toolbar" style="margin:0">
              <div class="search-wrap">${I.search}<input class="input" id="p-q" placeholder="Search name, SKU or brand" value="${esc(q)}"></div>
              <select class="input" id="p-cat" style="width:170px">${cats.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            </div>
          </div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th>Product</th><th>SKU / Barcode</th><th>Brand</th><th>Category</th><th class="num">Cost</th><th class="num">Retail</th><th class="num">Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>${rows.length ? rows.map((p) => `<tr>
              <td><div style="display:flex;gap:var(--s3);align-items:center">${thumb(p)}<div><div class="strong small">${esc(p.name)}</div><div class="tiny muted">${esc(p.season)} · ${esc(p.fabric)}</div></div></div></td>
              <td class="small">${esc(p.sku)}<div class="tiny muted">${esc(p.barcode)}</div></td>
              <td class="small">${esc(p.brand)}</td><td class="small">${esc(p.category)}</td>
              <td class="num small">${money(p.cost)}</td><td class="num small strong">${money(p.retail)}</td>
              <td class="num small">${NUM(p.stock)}</td><td>${stockBadge(p)}</td>
              <td><div class="row-actions"><button class="link-btn" data-edit="${p.id}">Edit</button><button class="link-btn danger" data-del="${p.id}">Delete</button></div></td>
            </tr>`).join('') : `<tr><td colspan="9">${emptyState('No products found', 'Adjust your search or add a new product.')}</td></tr>`}</tbody>
          </table></div>
        </div>`;
      $('#p-q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); render(); $('#p-q').focus(); });
      $('#p-cat').addEventListener('change', (e) => { cat = e.target.value; render(); });
      $('#add-prod').addEventListener('click', () => productForm(null));
      $$('[data-edit]', view).forEach((b) => b.onclick = () => productForm(prod(b.dataset.edit)));
      $$('[data-del]', view).forEach((b) => b.onclick = () => confirmDialog('Delete product', `Remove <strong>${esc(prod(b.dataset.del).name)}</strong> from the catalogue? This cannot be undone in this session.`, () => {
        State.products = State.products.filter((p) => p.id !== b.dataset.del);
        toast('Product deleted.', 'success'); render();
      }, true));
    };
    function productForm(p) {
      const isNew = !p;
      const imgs = ['p-linen-shirt', 'p-kameez', 'p-handbag', 'p-trousers', 'p-sneakers', 'p-fabric', 'p-watch', 'p-dress'].map((x) => 'assets/img/' + x + '.jpg');
      const m = openModal({
        title: isNew ? 'Add product' : 'Edit product', wide: true,
        body: `<div class="form-grid">
          <div class="field full"><label>Product name</label><input class="input" id="pf-name" value="${esc(p ? p.name : '')}"></div>
          <div class="field"><label>Brand</label><input class="input" id="pf-brand" value="${esc(p ? p.brand : '')}"></div>
          <div class="field"><label>Category</label><select class="input" id="pf-cat">${['Men', 'Women', 'Kids', 'Unstitched', 'Footwear', 'Accessories', 'Outerwear'].map((c) => `<option ${p && p.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Subcategory</label><input class="input" id="pf-sub" value="${esc(p ? p.subcategory : '')}"></div>
          <div class="field"><label>Fabric / material</label><input class="input" id="pf-fabric" value="${esc(p ? p.fabric : '')}"></div>
          <div class="field"><label>Season / collection</label><select class="input" id="pf-season">${['Summer Lawn', 'Winter', 'Festive', 'Pret', 'All Season'].map((c) => `<option ${p && p.season === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Cost price (${State.settings.currency})</label><input class="input" id="pf-cost" type="number" min="0" value="${p ? p.cost : ''}"></div>
          <div class="field"><label>Retail price</label><input class="input" id="pf-retail" type="number" min="0" value="${p ? p.retail : ''}"></div>
          <div class="field"><label>Wholesale price</label><input class="input" id="pf-wholesale" type="number" min="0" value="${p ? p.wholesale : ''}"></div>
          <div class="field"><label>SKU</label><input class="input" id="pf-sku" value="${esc(p ? p.sku : 'SX-' + (2000 + State.products.length))}"></div>
          <div class="field"><label>Barcode</label><input class="input" id="pf-barcode" value="${esc(p ? p.barcode : '490' + Math.floor(100000 + Math.random() * 899999))}"></div>
          <div class="field"><label>Reorder level</label><input class="input" id="pf-reorder" type="number" min="0" value="${p ? p.reorder : 6}"></div>
          <div class="field full"><label>Sizes <span class="muted">(comma separated)</span></label><input class="input" id="pf-sizes" value="${esc(p ? p.sizes.join(', ') : 'S, M, L, XL')}"></div>
          <div class="field full"><label>Colours <span class="muted">(comma separated)</span></label><input class="input" id="pf-colours" value="${esc(p ? p.colours.join(', ') : 'Black, White')}"></div>
          <div class="field full"><label>Product image</label><div style="display:flex;gap:var(--s2);flex-wrap:wrap" id="pf-imgs">
            ${imgs.map((src) => `<button type="button" class="pf-img ${p && p.image === src ? 'sel' : ''}" data-src="${src}" style="border:2px solid ${p && p.image === src ? 'var(--ink)' : 'var(--line)'};border-radius:var(--r-sm);padding:0;overflow:hidden"><img src="${src}" style="width:52px;height:60px;object-fit:cover" alt=""></button>`).join('')}
          </div></div>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>${isNew ? 'Add Product' : 'Save Changes'}</button>`,
      });
      let img = p ? p.image : imgs[0];
      $$('.pf-img', m.body).forEach((b) => b.onclick = () => { img = b.dataset.src; $$('.pf-img', m.body).forEach((x) => x.style.borderColor = 'var(--line)'); b.style.borderColor = 'var(--ink)'; });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const name = $('#pf-name', m.body).value.trim();
        const cost = parseFloat($('#pf-cost', m.body).value) || 0;
        const retail = parseFloat($('#pf-retail', m.body).value) || 0;
        if (!name || retail <= 0) { toast('Product name and a valid retail price are required.', 'error'); return; }
        const sizes = $('#pf-sizes', m.body).value.split(',').map((s) => s.trim()).filter(Boolean);
        const colours = $('#pf-colours', m.body).value.split(',').map((s) => s.trim()).filter(Boolean);
        const data = {
          name, cost, retail,
          brand: $('#pf-brand', m.body).value.trim() || 'Generic',
          category: $('#pf-cat', m.body).value, subcategory: $('#pf-sub', m.body).value.trim() || 'General',
          fabric: $('#pf-fabric', m.body).value.trim() || 'Mixed',
          season: $('#pf-season', m.body).value,
          wholesale: parseFloat($('#pf-wholesale', m.body).value) || Math.round(retail * 0.75),
          sku: $('#pf-sku', m.body).value.trim(), barcode: $('#pf-barcode', m.body).value.trim(),
          reorder: parseInt($('#pf-reorder', m.body).value) || 5,
          sizes: sizes.length ? sizes : ['One Size'], colours: colours.length ? colours : ['Assorted'],
          image: img,
        };
        if (isNew) {
          const matrix = {};
          data.sizes.forEach((s) => { matrix[s] = {}; data.colours.forEach((c) => matrix[s][c] = 0); });
          State.products.push({ id: 'P' + Date.now().toString(36), ...data, stock: 0, matrix, status: 'Out of Stock', branchStock: {}, source: 'user' });
          toast('Product added to the catalogue.', 'success');
        } else {
          const old = p.sizes.length * p.colours.length;
          const matrix = {};
          data.sizes.forEach((s) => { matrix[s] = {}; data.colours.forEach((c) => { matrix[s][c] = (p.matrix[s] && p.matrix[s][c]) || 0; }); });
          let stock = 0; Object.values(matrix).forEach((row) => Object.values(row).forEach((v) => stock += v));
          Object.assign(p, data, { matrix, stock, status: stock === 0 ? 'Out of Stock' : stock <= p.reorder ? 'Low Stock' : 'Active' });
          toast('Product updated.', 'success');
        }
        m.close(); render();
      };
    }
    render();
  };

  /* ══════════════════════════════════════════════════════
     FASHION STUDIO
     ══════════════════════════════════════════════════════ */
  views['/app/fashion'] = function (view) {
    const seasons = [...new Set(State.products.map((p) => p.season))];
    const collections = seasons.map((s) => ({ name: s, items: State.products.filter((p) => p.season === s) }));
    view.innerHTML = pageHead('Fashion Studio', 'Size & colour matrices, seasonal collections and made-to-measure orders — the fashion-specific layer of Servixa.') + `
      <div class="grid-2">
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Size × colour matrix</div>
          <select class="input" id="f-prod" style="margin-bottom:var(--s4)">${State.products.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
          <div class="matrix" id="f-matrix"></div>
        </div>
        <div class="stack">
          <div class="card card-pad">
            <div class="eyebrow" style="margin-bottom:var(--s4)">Fabric consumption</div>
            ${State.products.filter((p) => ['Unstitched', 'Women', 'Men'].includes(p.category)).slice(0, 6).map((p) => `
              <div style="margin-bottom:var(--s3)"><div style="display:flex;justify-content:space-between;font-size:var(--fs-small)"><span>${esc(p.name)}</span><span class="muted tiny">${esc(p.fabric)}</span></div>
              <div class="bar thin" style="margin-top:5px"><span style="width:${Math.min(100, p.stock)}%"></span></div></div>`).join('')}
          </div>
          <div class="card card-pad">
            <div class="eyebrow" style="margin-bottom:var(--s4)">Seasonal collections</div>
            ${collections.map((c) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:var(--s2) 0;border-bottom:1px solid var(--line-soft)">
              <span class="small strong">${esc(c.name)}</span><span class="badge">${c.items.length} products</span></div>`).join('')}
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Custom &amp; tailoring orders</h3><button class="btn btn-sm" id="f-add">${I.tag} New order</button></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Details</th><th class="num">Price</th><th>Due</th><th>Status</th></tr></thead>
          <tbody id="f-orders"></tbody>
        </table></div>
      </div>`;

    const renderMatrix = (id) => {
      const p = prod(id); if (!p) return;
      $('#f-matrix').innerHTML = `<div class="tiny muted" style="margin-bottom:var(--s3)">${esc(p.sku)} · total ${NUM(p.stock)} units</div>
        <table class="table"><thead><tr><th>Size</th>${p.colours.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Total</th></tr></thead>
        <tbody>${p.sizes.map((s) => { const row = p.colours.reduce((a, c) => a + (p.matrix[s] ? p.matrix[s][c] : 0), 0);
          return `<tr><td class="strong small">${esc(s)}</td>${p.colours.map((c) => { const v = p.matrix[s] ? p.matrix[s][c] : 0;
            return `<td class="${v === 0 ? 'zero' : v <= 2 ? 'low' : ''}">${v}</td>`; }).join('')}<td class="num strong small">${row}</td></tr>`; }).join('')}</tbody></table>`;
    };
    $('#f-prod').addEventListener('change', (e) => renderMatrix(e.target.value));
    renderMatrix(State.products[0] ? State.products[0].id : null);

    const orders = State.tailoring || [
      { id: 'TO1', customer: 'Mariam Sheikh', type: 'Custom', details: 'Embroidered formal — kameez with raw silk dupatta', price: 18500, due: window.SX.daysAgo(-4), status: 'In Progress' },
      { id: 'TO2', customer: 'Ayesha Khan', type: 'Alteration', details: 'Hem adjustment & sleeve taper — ChenOne coat', price: 1800, due: window.SX.daysAgo(-1), status: 'Ready' },
      { id: 'TO3', customer: 'Fatima Zahra', type: 'Tailoring', details: 'Bridal lehnga — fitted bodice, can-can finish', price: 65000, due: window.SX.daysAgo(-14), status: 'In Progress' },
      { id: 'TO4', customer: 'Sana Malik', type: 'Alteration', details: 'Waist take-in — two pret kurtis', price: 1200, due: window.SX.daysAgo(2), status: 'Delivered' },
    ];
    State.tailoring = orders;
    const renderOrders = () => {
      $('#f-orders').innerHTML = orders.length ? orders.map((o) => `<tr>
        <td class="strong small">${esc(o.id)}</td><td class="small">${esc(o.customer)}</td>
        <td><span class="badge ${o.type === 'Custom' ? 'badge-dark' : 'badge-outline'}">${esc(o.type)}</span></td>
        <td class="small muted" style="max-width:340px">${esc(o.details)}</td>
        <td class="num small strong">${money(o.price)}</td>
        <td class="small">${C.fmtDate(o.due)}</td>
        <td><span class="badge ${o.status === 'Delivered' ? 'badge-green' : o.status === 'Ready' ? 'badge-dark' : ''}">${esc(o.status)}</span></td></tr>`).join('')
        : `<tr><td colspan="7">${emptyState('No orders yet', 'Custom, tailoring and alteration orders will appear here.')}</td></tr>`;
    };
    renderOrders();
    $('#f-add').onclick = () => {
      const m = openModal({ title: 'New custom / tailoring order', body: `
        <div class="field"><label>Customer</label><select class="input" id="to-cust">${State.customers.map((c) => `<option>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Type</label><select class="input" id="to-type"><option>Custom</option><option>Tailoring</option><option>Alteration</option></select></div>
        <div class="field"><label>Details / measurements</label><textarea class="textarea" id="to-details" placeholder="Fabric, fit notes, embroidery reference…"></textarea></div>
        <div class="form-grid"><div class="field"><label>Price</label><input class="input" id="to-price" type="number" min="0"></div>
        <div class="field"><label>Due date</label><input class="input" id="to-due" type="date"></div></div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Create Order</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const details = $('#to-details', m.body).value.trim();
        const price = parseFloat($('#to-price', m.body).value) || 0;
        if (!details) { toast('Please describe the order.', 'error'); return; }
        orders.unshift({ id: 'TO' + (State.tailoring.length + 1), customer: $('#to-cust', m.body).value, type: $('#to-type', m.body).value, details, price, due: $('#to-due', m.body).value || new Date().toISOString(), status: 'In Progress' });
        m.close(); renderOrders(); toast('Order created.', 'success');
      };
    };
  };

  /* ══════════════════════════════════════════════════════
     INVENTORY
     ══════════════════════════════════════════════════════ */
  views['/app/inventory'] = function (view) {
    const units = State.products.reduce((a, p) => a + p.stock, 0);
    const valuation = State.products.reduce((a, p) => a + p.cost * p.stock, 0);
    const low = State.products.filter((p) => p.stock > 0 && p.stock <= p.reorder).length;
    const out = State.products.filter((p) => p.stock === 0).length;
    view.innerHTML = pageHead('Inventory', 'Stock across all branches, adjustments, transfers and reorder control.') + `
      <div class="kpi-grid k5">
        ${[['Total units', NUM(units)], ['Inventory valuation', money(valuation)], ['In stock', NUM(State.products.length - out)], ['Low stock', low], ['Out of stock', out]].map(([l, v]) => `<div class="kpi"><div class="k-label"><span>${l}</span></div><div class="k-value" style="font-size:1.35rem">${v}</div></div>`).join('')}
      </div>
      <div class="card">
        <div class="card-head"><h3>Stock ledger</h3><div style="display:flex;gap:var(--s2)">
          <button class="btn btn-sm btn-ghost" id="inv-transfer">Transfer</button>
          <button class="btn btn-sm" id="inv-adjust">Adjust Stock</button>
        </div></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Product</th><th class="num">Stock</th><th class="num">Reorder</th>${State.branches.map((b) => `<th class="num">${esc(b.city)}</th>`).join('')}<th>Status</th><th></th></tr></thead>
          <tbody>${State.products.map((p) => `<tr>
            <td><div style="display:flex;gap:var(--s3);align-items:center">${thumb(p)}<div><div class="strong small">${esc(p.name)}</div><div class="tiny muted">${esc(p.sku)}</div></div></div></td>
            <td class="num strong small">${NUM(p.stock)}</td><td class="num small muted">${p.reorder}</td>
            ${State.branches.map((b) => `<td class="num small">${NUM(p.branchStock[b.id] || 0)}</td>`).join('')}
            <td>${stockBadge(p)}</td>
            <td><div class="row-actions"><button class="link-btn" data-adj="${p.id}">Adjust</button><button class="link-btn" data-tr="${p.id}">Transfer</button></div></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;

    const adjustModal = (p) => {
      const m = openModal({ title: 'Adjust stock — ' + p.name, narrow: true, body: `
        <div class="field"><label>Adjustment</label><select class="input" id="ad-type"><option value="add">Add (goods received / correction)</option><option value="remove">Remove (damage / write-off)</option></select></div>
        <div class="field"><label>Quantity</label><input class="input" id="ad-qty" type="number" min="1" value="1"></div>
        <div class="field"><label>Reason</label><input class="input" id="ad-reason" placeholder="e.g. Damaged in store, count correction"></div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Apply</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const qty = parseInt($('#ad-qty', m.body).value) || 0;
        if (qty < 1) { toast('Enter a quantity of 1 or more.', 'error'); return; }
        const delta = $('#ad-type', m.body).value === 'add' ? qty : -qty;
        applyStockDelta(p, delta);
        State.adjustments.push({ id: 'ADJ' + Date.now(), product: p.name, delta, reason: $('#ad-reason', m.body).value.trim(), date: new Date().toISOString(), source: 'user' });
        m.close(); toast('Stock adjusted.', 'success'); render();
      };
    };
    const transferModal = (p) => {
    if (State.branches.length < 2) { toast('Add at least two locations on the Branches page to transfer stock.', 'error'); return; }
      const m = openModal({ title: 'Transfer — ' + p.name, narrow: true, body: `
        <div class="form-grid">
          <div class="field"><label>From</label><select class="input" id="tr-from">${State.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
          <div class="field"><label>To</label><select class="input" id="tr-to">${State.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Quantity</label><input class="input" id="tr-qty" type="number" min="1" value="1"></div>
        <div class="tiny muted">Available at source: <span id="tr-avail"></span></div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Transfer</button>` });
      const upd = () => { $('#tr-avail', m.body).textContent = NUM((p.branchStock[$('#tr-from', m.body).value] || 0)); };
      $('#tr-from', m.body).addEventListener('change', upd); upd();
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const from = $('#tr-from', m.body).value, to = $('#tr-to', m.body).value;
        const qty = parseInt($('#tr-qty', m.body).value) || 0;
        if (from === to) { toast('Choose two different branches.', 'error'); return; }
        if (qty < 1 || (p.branchStock[from] || 0) < qty) { toast('Insufficient stock at the source branch.', 'error'); return; }
        p.branchStock[from] -= qty; p.branchStock[to] = (p.branchStock[to] || 0) + qty;
        State.transfers.push({ id: 'TRF' + Date.now(), product: p.name, from, to, qty, date: new Date().toISOString() });
        m.close(); toast('Stock transferred.', 'success'); render();
      };
    };
    const render = () => views['/app/inventory'](view);
    $$('[data-adj]', view).forEach((b) => b.onclick = () => adjustModal(prod(b.dataset.adj)));
    $$('[data-tr]', view).forEach((b) => b.onclick = () => transferModal(prod(b.dataset.tr)));
    $('#inv-adjust').onclick = () => adjustModal(State.products[0]);
    $('#inv-transfer').onclick = () => transferModal(State.products[0]);
  };

  /* ══════════════════════════════════════════════════════
     POINT OF SALE
     ══════════════════════════════════════════════════════ */
  views['/app/pos'] = function (view) {
    const cart = State.pos.cart;
    const render = () => {
      const groups = {};
      State.products.forEach((p) => { if (p.stock > 0) (groups[p.category] = groups[p.category] || []).push(p); });
      view.innerHTML = pageHead('Point of Sale', 'Fast sale entry for the selected branch. Search, tap a product, take payment, issue the invoice.') + `
      <div class="pos">
        <div>
          <div class="toolbar">
            <div class="search-wrap" style="flex:1">${I.search}<input class="input" id="pos-q" placeholder="Search product, SKU or scan barcode"></div>
            <select class="input" id="pos-cat" style="width:160px"><option value="All">All categories</option>${Object.keys(groups).map((c) => `<option>${esc(c)}</option>`).join('')}</select>
          </div>
          <div class="pos-grid" id="pos-grid"></div>
        </div>
        <div class="pos-cart">
          <div class="card">
            <div class="card-head"><h3>Current sale</h3><button class="link-btn" id="pos-hold">Hold</button></div>
            <div style="padding:var(--s4) var(--s5)">
              <select class="input" id="pos-customer"><option value="">Walk-in customer</option>${State.customers.map((c) => `<option>${esc(c.name)}</option>`).join('')}</select>
              <div style="display:flex;gap:var(--s2);margin-top:var(--s3)">
                <input class="input" id="pos-disc" placeholder="Discount %" type="number" min="0" max="60" style="width:110px">
                <select class="input" id="pos-pay" style="flex:1">${window.SX.PAY_METHODS.map((p) => `<option>${esc(p)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="cart-lines" id="pos-lines"></div>
            <div style="padding:var(--s4) var(--s5);border-top:1px solid var(--line)">
              <div class="cart-total-row"><span class="muted">Subtotal</span><span class="tabular" id="pos-sub">${money(0)}</span></div>
              <div class="cart-total-row"><span class="muted">Discount</span><span class="tabular" id="pos-dsc">${money(0)}</span></div>
              <div class="cart-total-row"><span class="muted">GST (${State.settings.taxRate}%)</span><span class="tabular" id="pos-tax">${money(0)}</span></div>
              <div class="cart-total-row grand"><span>Total</span><span class="tabular" id="pos-total">${money(0)}</span></div>
              <button class="btn btn-block" id="pos-checkout" style="margin-top:var(--s4);height:44px">Charge ${money(0)}</button>
            </div>
          </div>
          <div class="card" style="margin-top:var(--s4)">
            <div class="card-head"><h3>Held orders</h3><span class="badge">${State.pos.held.length}</span></div>
            <div class="rowlist" id="pos-held"></div>
          </div>
        </div>
      </div>`;
      renderGrid('All', '');
      renderLines();
      $('#pos-q').addEventListener('input', (e) => renderGrid($('#pos-cat').value, e.target.value.trim().toLowerCase()));
      $('#pos-cat').addEventListener('change', (e) => renderGrid(e.target.value, $('#pos-q').value.trim().toLowerCase()));
      $('#pos-disc').addEventListener('input', renderLines);
      $('#pos-checkout').addEventListener('click', checkout);
      $('#pos-hold').addEventListener('click', hold);
      renderHeld();
    };

    const renderGrid = (cat, q) => {
      const items = State.products.filter((p) => (cat === 'All' || p.category === cat) && p.stock > 0 && (q === '' || (p.name + ' ' + p.sku + ' ' + p.barcode).toLowerCase().includes(q)));
      $('#pos-grid').innerHTML = items.length ? items.map((p) => `
        <button class="pos-card" data-add="${p.id}">
          <span class="pc-stock badge ${p.stock <= p.reorder ? 'badge-red' : 'badge-green'}">${NUM(p.stock)}</span>
          <img src="${p.image}" alt="${esc(p.name)}" loading="lazy">
          <span class="pc-body"><span class="pc-name">${esc(p.name)}</span><span class="pc-price" style="display:block">${money(p.retail)}</span></span>
        </button>`).join('') : emptyState('No products', 'Nothing matches this search or category.');
      $$('#pos-grid [data-add]').forEach((b) => b.onclick = () => addToCart(b.dataset.add));
    };

    const addToCart = (id) => {
      const p = prod(id);
      const line = cart.find((l) => l.id === id);
      if (line) { if (line.qty >= p.stock) { toast('No more stock available for this product.', 'error'); return; } line.qty++; }
      else cart.push({ id, name: p.name, sku: p.sku, price: p.retail, image: p.image, qty: 1, size: p.sizes[0], colour: p.colours[0] });
      renderLines();
    };

    const totals = () => {
      const sub = cart.reduce((a, l) => a + l.price * l.qty, 0);
      const disc = Math.round(sub * (parseFloat($('#pos-disc').value) || 0) / 100);
      const taxable = sub - disc;
      const tax = Math.round(taxable * State.settings.taxRate / 100);
      return { sub, disc, tax, total: taxable + tax };
    };
    const renderLines = () => {
      const box = $('#pos-lines');
      box.innerHTML = cart.length ? cart.map((l, i) => `
        <div class="cart-line">
          <img src="${l.image}" alt="">
          <div class="grow"><div class="strong small">${esc(l.name)}</div><div class="tiny muted">${money(l.price)}</div></div>
          <div class="qty"><button data-q="-1" data-i="${i}">−</button><span>${l.qty}</span><button data-q="1" data-i="${i}">+</button></div>
          <button class="modal-x" data-rm="${i}" aria-label="Remove">${I.x}</button>
        </div>`).join('') : `<div class="empty" style="padding:var(--s8)"><div class="t">Cart is empty</div><div class="d">Tap a product to add it to this sale.</div></div>`;
      const t = totals();
      $('#pos-sub').textContent = money(t.sub);
      $('#pos-dsc').textContent = '− ' + money(t.disc);
      $('#pos-tax').textContent = money(t.tax);
      $('#pos-total').textContent = money(t.total);
      $('#pos-checkout').textContent = 'Charge ' + money(t.total);
      $$('#pos-lines [data-q]').forEach((b) => b.onclick = () => {
        const l = cart[+b.dataset.i];
        const p = prod(l.id);
        l.qty += +b.dataset.q;
        if (l.qty <= 0) cart.splice(+b.dataset.i, 1);
        if (l.qty > p.stock) { l.qty = p.stock; toast('Limited to available stock (' + p.stock + ').', 'error'); }
        renderLines();
      });
      $$('#pos-lines [data-rm]').forEach((b) => b.onclick = () => { cart.splice(+b.dataset.rm, 1); renderLines(); });
    };

    const hold = () => {
      if (!cart.length) { toast('Add items before holding an order.', 'error'); return; }
      State.pos.held.push({ id: 'H' + Date.now().toString(36), cart: [...cart], customer: $('#pos-customer').value });
      cart.length = 0; renderLines(); renderHeld(); toast('Order held. It will return to the cart when recalled.', 'success');
    };
    const renderHeld = () => {
      $('#pos-held').innerHTML = State.pos.held.length ? State.pos.held.map((h) => `
        <div class="rowlist-item"><div class="grow"><div class="t">Held · ${esc(h.customer || 'Walk-in')}</div><div class="s">${h.cart.length} item(s) · ${money(h.cart.reduce((a, l) => a + l.price * l.qty, 0))}</div></div>
        <button class="link-btn" data-recall="${h.id}">Recall</button><button class="link-btn danger" data-drop="${h.id}">Discard</button></div>`).join('')
        : '<div class="empty" style="padding:var(--s6)"><div class="d">No held orders.</div></div>';
      $$('#pos-held [data-recall]').forEach((b) => b.onclick = () => {
        const h = State.pos.held.find((x) => x.id === b.dataset.recall);
        cart.push(...h.cart); State.pos.held = State.pos.held.filter((x) => x !== h); renderLines(); renderHeld();
      });
      $$('#pos-held [data-drop]').forEach((b) => b.onclick = () => { State.pos.held = State.pos.held.filter((x) => x.id !== b.dataset.drop); renderHeld(); });
    };

    const checkout = () => {
      if (!cart.length) { toast('The cart is empty.', 'error'); return; }
      const t = totals();
      const pay = $('#pos-pay').value;
      const sale = {
        id: 'SO' + Date.now().toString(36), invoice: State.settings.invoicePrefix + (State.settings.invoiceNext++),
        date: new Date().toISOString(), branch: (State.branches[0] || {}).id || null, customer: $('#pos-customer').value || 'Walk-in Customer',
        items: cart.map((l) => ({ id: l.id, name: l.name, sku: l.sku, size: l.size, colour: l.colour, qty: l.qty, price: l.price })),
        subtotal: t.sub, discount: t.disc, tax: t.tax, total: t.total, payment: pay, status: 'Completed',
        employee: State.session.name, source: 'user',
      };
      State.sales.unshift(sale);
      cart.forEach((l) => { const p = prod(l.id); if (p) { p.stock = Math.max(0, p.stock - l.qty); if (p.matrix[l.size] && p.matrix[l.size][l.colour] != null) p.matrix[l.size][l.colour] = Math.max(0, p.matrix[l.size][l.colour] - l.qty); p.status = p.stock === 0 ? 'Out of Stock' : p.stock <= p.reorder ? 'Low Stock' : 'Active'; } });
      State.notifications.unshift({ id: 'N' + Date.now().toString(36), type: 'Sales', title: 'Sale completed — ' + sale.invoice, desc: sale.items.length + ' item(s) · ' + money(sale.total) + ' · ' + pay, time: new Date().toISOString(), read: false });
      cart.length = 0;
      renderLines(); updateNotifBadge();
      invoiceModal(sale);
    };
    const updateNotifBadge = () => { const c = $('#notif-count'); const unread = State.notifications.filter((n) => !n.read).length; if (c) c.textContent = unread; else if (unread) C.renderRoute(); };
    const invoiceModal = (s) => {
      const m = openModal({ title: 'Invoice ' + s.invoice, wide: true, body: `
        <div style="border:1px solid var(--line);border-radius:var(--r-md);padding:var(--s6);background:var(--paper)">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--s6)">
            <div style="display:flex;gap:var(--s3);align-items:center">${C.logoMark(34)}<div><div class="strong">${esc(State.settings.businessName || 'Servixa Fashion House')}</div><div class="tiny muted">${esc(State.settings.tagline || '')}</div></div></div>
            <div style="text-align:right"><div class="eyebrow">Tax Invoice</div><div class="strong small">${esc(s.invoice)}</div><div class="tiny muted">${C.fmtDateTime(s.date)}</div></div>
          </div>
          <div class="tiny muted" style="margin-bottom:var(--s4)">Billed to: <strong>${esc(s.customer)}</strong> · Served by ${esc(s.employee)} · ${esc((branch(s.branch) || {}).name || '')}</div>
          <table class="table"><thead><tr><th>Item</th><th>Size/Colour</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
          <tbody>${s.items.map((it) => `<tr><td class="small">${esc(it.name)}</td><td class="small muted">${esc(it.size)} / ${esc(it.colour)}</td><td class="num small">${it.qty}</td><td class="num small">${money(it.price * it.qty)}</td></tr>`).join('')}</tbody></table>
          <div style="margin-top:var(--s5);max-width:280px;margin-left:auto">
            <div class="stat-line"><span class="muted">Subtotal</span><span class="v">${money(s.subtotal)}</span></div>
            <div class="stat-line"><span class="muted">Discount</span><span class="v">− ${money(s.discount)}</span></div>
            <div class="stat-line"><span class="muted">${esc(State.settings.taxLabel)} (${State.settings.taxRate}%)</span><span class="v">${money(s.tax)}</span></div>
            <div class="stat-line" style="font-size:var(--fs-body)"><span class="strong">Total</span><span class="v strong">${money(s.total)}</span></div>
            <div class="tiny muted" style="margin-top:var(--s2)">Paid via ${esc(s.payment)}</div>
          </div>
          <div class="tiny muted" style="margin-top:var(--s6);text-align:center">${esc(State.settings.receiptFooter || 'Thank you for shopping with us.')}</div>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Close</button><button class="btn" onclick="window.print()">Print</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
    };
    render();
  };

  /* ══════════════════════════════════════════════════════
     PURCHASES
     ══════════════════════════════════════════════════════ */
  views['/app/purchases'] = function (view) {
    const total = State.purchases.reduce((a, p) => a + p.total, 0);
    const pending = State.purchases.filter((p) => p.status !== 'Received').length;
    view.innerHTML = pageHead('Purchases', `${State.purchases.length} purchase orders · ${money(total)} total · ${pending} awaiting receipt.`, `
      <button class="btn" id="po-new">${I.truck} New Purchase Order</button>`) + `
      <div class="card">
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Order</th><th>Date</th><th>Supplier</th><th class="num">Items</th><th class="num">Total</th><th>Status</th><th></th></tr></thead>
          <tbody>${State.purchases.map((p) => `<tr>
            <td class="strong small">${esc(p.id)}</td><td class="small">${C.fmtDate(p.date)}</td>
            <td class="small">${esc(p.supplier)}</td><td class="num small">${p.items.reduce((a, i) => a + i.qty, 0)}</td>
            <td class="num small strong">${money(p.total)}</td>
            <td><span class="badge ${p.status === 'Received' ? 'badge-green' : p.status === 'Partial' ? '' : 'badge-outline'}">${esc(p.status)}</span></td>
            <td><div class="row-actions">${p.status !== 'Received' ? `<button class="link-btn" data-rec="${p.id}">Mark received</button>` : ''}<button class="link-btn danger" data-del="${p.id}">Delete</button></div></td>
          </tr>`).join('') || `<tr><td colspan="7">${emptyState('No purchase orders', 'Create a purchase order to restock your shelves.')}</td></tr>`}</tbody>
        </table></div>
      </div>`;
    $('#po-new').onclick = () => {
      const m = openModal({ title: 'New purchase order', wide: true, body: `
        <div class="form-grid">
          <div class="field"><label>Supplier</label><select class="input" id="po-sup">${State.suppliers.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Expected by</label><input class="input" id="po-due" type="date"></div>
        </div>
        <div class="eyebrow" style="margin-bottom:var(--s2)">Lines</div>
        <div id="po-lines"></div>
        <button class="link-btn" id="po-addline" style="margin-top:var(--s2)">+ Add line</button>
        <div style="text-align:right;margin-top:var(--s4)" class="strong">Order total: <span id="po-total">${money(0)}</span></div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Create Order</button>` });
      const lines = [];
      const addLine = () => {
        const div = document.createElement('div');
        div.className = 'cart-line';
        div.innerHTML = `<select class="input" style="flex:1">${State.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${money(p.cost)})</option>`).join('')}</select>
          <input class="input pq" type="number" min="1" value="10" style="width:90px"><span class="tiny muted pl" style="min-width:90px;text-align:right"></span>
          <button class="modal-x rm" aria-label="Remove">${I.x}</button>`;
        $('#po-lines', m.body).appendChild(div);
        const upd = () => {
          const p = prod(div.querySelector('select').value);
          const q = parseInt(div.querySelector('.pq').value) || 0;
          div.querySelector('.pl').textContent = money(p.cost * q);
          $('#po-total', m.body).textContent = money(linesTotal());
        };
        div.querySelector('select').addEventListener('change', upd);
        div.querySelector('.pq').addEventListener('input', upd);
        div.querySelector('.rm').onclick = () => { div.remove(); upd(); };
        upd();
      };
      const linesTotal = () => $$('#po-lines .cart-line', m.body).reduce((a, d) => { const p = prod(d.querySelector('select').value); return a + p.cost * (parseInt(d.querySelector('.pq').value) || 0); }, 0);
      addLine();
      $('#po-addline', m.body).onclick = addLine;
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const sup = State.suppliers.find((s) => s.id === $('#po-sup', m.body).value);
        const items = $$('#po-lines .cart-line', m.body).map((d) => { const p = prod(d.querySelector('select').value); return { id: p.id, name: p.name, sku: p.sku, qty: parseInt(d.querySelector('.pq').value) || 1, cost: p.cost }; });
        if (!items.length) { toast('Add at least one line.', 'error'); return; }
        const subtotal = items.reduce((a, i) => a + i.cost * i.qty, 0);
        State.purchases.unshift({ id: 'PO' + (State.purchases.length + 3001), date: new Date().toISOString(), supplier: sup.name, supplierId: sup.id, items, subtotal, tax: Math.round(subtotal * State.settings.taxRate / 100), total: Math.round(subtotal * (1 + State.settings.taxRate / 100)), status: 'Ordered', due: $('#po-due', m.body).value || new Date().toISOString(), source: 'user' });
        m.close(); toast('Purchase order created.', 'success'); C.renderRoute();
      };
    };
    $$('[data-rec]', view).forEach((b) => b.onclick = () => {
      const p = State.purchases.find((x) => x.id === b.dataset.rec);
      p.items.forEach((it) => { const prod2 = prod(it.id); if (prod2) applyStockDelta(prod2, it.qty); });
      p.status = 'Received'; toast(p.id + ' received — stock updated.', 'success'); C.renderRoute();
    });
    $$('[data-del]', view).forEach((b) => b.onclick = () => confirmDialog('Delete purchase order', 'Remove ' + b.dataset.del + ' from the record?', () => {
      State.purchases = State.purchases.filter((x) => x.id !== b.dataset.del); toast('Purchase order deleted.', 'success'); C.renderRoute();
    }, true));
  };

  /* ══════════════════════════════════════════════════════
     CUSTOMERS
     ══════════════════════════════════════════════════════ */
  views['/app/customers'] = function (view) {
    view.innerHTML = pageHead('Customers', `${State.customers.length} profiles · tiers, loyalty points, credit and purchase history.`, `
      <button class="btn" id="c-add">${I.users} Add Customer</button>`) + `
      <div class="card"><div class="table-wrap"><table class="table">
        <thead><tr><th>Customer</th><th>Contact</th><th>City</th><th>Tier</th><th class="num">Visits</th><th class="num">Lifetime spend</th><th class="num">Points</th><th class="num">Credit due</th><th></th></tr></thead>
        <tbody>${State.customers.map((c) => `<tr>
          <td><div class="strong small">${esc(c.name)}</div><div class="tiny muted">since ${C.fmtDate(c.joined)}</div></td>
          <td class="small">${esc(c.phone)}</td><td class="small">${esc(c.city)}</td>
          <td><span class="badge ${c.tier === 'Platinum' ? 'badge-dark' : c.tier === 'Gold' ? '' : 'badge-outline'}">${esc(c.tier)}</span></td>
          <td class="num small">${c.visits}</td><td class="num small strong">${money(c.spent)}</td>
          <td class="num small">${NUM(c.points)}</td>
          <td class="num small ${c.balance ? '' : 'muted'}">${c.balance ? money(c.balance) : '—'}</td>
          <td><div class="row-actions"><button class="link-btn" data-view="${c.id}">View</button><button class="link-btn danger" data-del="${c.id}">Delete</button></div></td>
        </tr>`).join('') || `<tr><td colspan="9">${emptyState('No customers yet', 'Add a customer or record a sale to a walk-in guest.')}</td></tr>`}</tbody>
      </table></div></div>`;
    const form = (c) => {
      const m = openModal({ title: c ? 'Edit customer' : 'Add customer', body: `
        <div class="form-grid">
          <div class="field"><label>Full name</label><input class="input" id="cu-name" value="${esc(c ? c.name : '')}"></div>
          <div class="field"><label>Phone</label><input class="input" id="cu-phone" placeholder="+92 300 0000000" value="${esc(c ? c.phone : '')}"></div>
          <div class="field"><label>City</label><input class="input" id="cu-city" value="${esc(c ? c.city : '')}"></div>
          <div class="field"><label>Membership tier</label><select class="input" id="cu-tier">${['Bronze', 'Silver', 'Gold', 'Platinum'].map((t) => `<option ${c && c.tier === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        </div>
        <div class="eyebrow" style="margin-bottom:var(--s2)">Communication preferences</div>
        <div style="display:flex;gap:var(--s5)">
          <label class="check-row"><input type="checkbox" id="cu-sms" ${!c || c.prefs.sms ? 'checked' : ''}> SMS</label>
          <label class="check-row"><input type="checkbox" id="cu-email" ${!c || c.prefs.email ? 'checked' : ''}> Email</label>
          <label class="check-row"><input type="checkbox" id="cu-wa" ${!c || c.prefs.whatsapp ? 'checked' : ''}> WhatsApp</label>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Save</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const name = $('#cu-name', m.body).value.trim();
        if (name.length < 3) { toast('Please enter the customer name.', 'error'); return; }
        const data = { name, phone: $('#cu-phone', m.body).value.trim() || '—', city: $('#cu-city', m.body).value.trim() || '—', tier: $('#cu-tier', m.body).value, prefs: { sms: $('#cu-sms', m.body).checked, email: $('#cu-email', m.body).checked, whatsapp: $('#cu-wa', m.body).checked } };
        if (c) Object.assign(c, data);
        else State.customers.unshift({ id: 'C' + Date.now().toString(36), ...data, spent: 0, visits: 0, points: 0, balance: 0, joined: new Date().toISOString(), source: 'user' });
        m.close(); toast('Customer saved.', 'success'); C.renderRoute();
      };
    };
    $('#c-add').onclick = () => form(null);
    $$('[data-view]', view).forEach((b) => b.onclick = () => {
      const c = State.customers.find((x) => x.id === b.dataset.view);
      const history = State.sales.filter((s) => s.customer === c.name).slice(0, 6);
      openModal({ title: c.name, wide: true, body: `
        <div style="display:flex;gap:var(--s4);align-items:center;margin-bottom:var(--s5)">
          <div class="avatar" style="width:48px;height:48px">${C.initials(c.name)}</div>
          <div><div class="strong">${esc(c.tier)} member</div><div class="small muted">${esc(c.phone)} · ${esc(c.city)}</div></div>
          <div style="margin-left:auto;text-align:right"><div class="eyebrow">Loyalty points</div><div class="h2 tabular">${NUM(c.points)}</div></div>
        </div>
        <div class="info-grid" style="margin-bottom:var(--s5)">
          <div class="info-item"><div class="l">Lifetime spend</div><div class="v">${money(c.spent)}</div></div>
          <div class="info-item"><div class="l">Visits</div><div class="v">${c.visits}</div></div>
          <div class="info-item"><div class="l">Store credit due</div><div class="v">${c.balance ? money(c.balance) : 'None'}</div></div>
        </div>
        <div class="eyebrow" style="margin-bottom:var(--s2)">Recent purchases</div>
        <table class="table"><thead><tr><th>Invoice</th><th>Date</th><th class="num">Total</th><th>Payment</th></tr></thead>
        <tbody>${history.length ? history.map((s) => `<tr><td class="small strong">${esc(s.invoice)}</td><td class="small">${C.fmtDate(s.date)}</td><td class="num small">${money(s.total)}</td><td class="small muted">${esc(s.payment)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted small">No purchases recorded.</td></tr>'}</tbody></table>` });
    });
    $$('[data-del]', view).forEach((b) => b.onclick = () => confirmDialog('Delete customer', 'Remove this customer profile? Their sales history stays in reports.', () => {
      State.customers = State.customers.filter((x) => x.id !== b.dataset.del); toast('Customer deleted.', 'success'); C.renderRoute();
    }, true));
  };

  /* ══════════════════════════════════════════════════════
     SUPPLIERS
     ══════════════════════════════════════════════════════ */
  views['/app/suppliers'] = function (view) {
    view.innerHTML = pageHead('Suppliers', `${State.suppliers.length} trade suppliers · ${money(State.suppliers.reduce((a, s) => a + s.balance, 0))} outstanding.`, `
      <button class="btn" id="s-add">${I.truck} Add Supplier</button>`) + `
      <div class="grid-3">${State.suppliers.map((s) => `
        <div class="card card-pad">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--s3)">
            <div class="strong">${esc(s.name)}</div><span class="badge badge-outline">${esc(s.category)}</span>
          </div>
          <div class="small muted">${esc(s.contact)} · ${esc(s.phone)}</div>
          <div class="tiny muted" style="margin-bottom:var(--s4)">${esc(s.city)} · lead time ${esc(s.leadTime)}</div>
          <div class="stat-line"><span class="muted">Outstanding</span><span class="v">${money(s.balance)}</span></div>
          <div class="stat-line"><span class="muted">Paid to date</span><span class="v">${money(s.paid)}</span></div>
          <div style="display:flex;gap:var(--s2);margin-top:var(--s4)">
            <button class="btn btn-sm btn-ghost" data-pay="${s.id}">Record payment</button>
            <button class="btn btn-sm btn-ghost" data-view="${s.id}">Details</button>
          </div>
        </div>`).join('') || emptyState('No suppliers', 'Add a supplier to raise purchase orders.')}</div>`;
    const form = (s) => {
      const m = openModal({ title: s ? 'Edit supplier' : 'Add supplier', body: `
        <div class="form-grid">
          <div class="field"><label>Company name</label><input class="input" id="su-name" value="${esc(s ? s.name : '')}"></div>
          <div class="field"><label>Category</label><input class="input" id="su-cat" value="${esc(s ? s.category : '')}"></div>
          <div class="field"><label>Contact person</label><input class="input" id="su-contact" value="${esc(s ? s.contact : '')}"></div>
          <div class="field"><label>Phone</label><input class="input" id="su-phone" value="${esc(s ? s.phone : '')}"></div>
          <div class="field"><label>City</label><input class="input" id="su-city" value="${esc(s ? s.city : '')}"></div>
          <div class="field"><label>Lead time</label><input class="input" id="su-lead" value="${esc(s ? s.leadTime : '7 days')}"></div>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Save</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const name = $('#su-name', m.body).value.trim();
        if (name.length < 3) { toast('Enter the supplier name.', 'error'); return; }
        const data = { name, category: $('#su-cat', m.body).value.trim() || 'General', contact: $('#su-contact', m.body).value.trim(), phone: $('#su-phone', m.body).value.trim() || '—', city: $('#su-city', m.body).value.trim() || '—', leadTime: $('#su-lead', m.body).value.trim() || '7 days' };
        if (s) Object.assign(s, data);
        else State.suppliers.push({ id: 'S' + Date.now().toString(36), ...data, balance: 0, paid: 0, source: 'user' });
        m.close(); toast('Supplier saved.', 'success'); C.renderRoute();
      };
    };
    $('#s-add').onclick = () => form(null);
    $$('[data-view]', view).forEach((b) => b.onclick = () => {
      const s = State.suppliers.find((x) => x.id === b.dataset.view);
      const pos = State.purchases.filter((p) => p.supplierId === s.id).slice(0, 6);
      openModal({ title: s.name, wide: true, body: `
        <div class="info-grid" style="margin-bottom:var(--s5)">
          <div class="info-item"><div class="l">Outstanding balance</div><div class="v">${money(s.balance)}</div></div>
          <div class="info-item"><div class="l">Paid to date</div><div class="v">${money(s.paid)}</div></div>
          <div class="info-item"><div class="l">Lead time</div><div class="v">${esc(s.leadTime)}</div></div>
          <div class="info-item"><div class="l">Contact</div><div class="v" style="font-size:var(--fs-small)">${esc(s.contact)}<br>${esc(s.phone)}</div></div>
        </div>
        <div class="eyebrow" style="margin-bottom:var(--s2)">Purchase history</div>
        <table class="table"><thead><tr><th>Order</th><th>Date</th><th class="num">Total</th><th>Status</th></tr></thead>
        <tbody>${pos.length ? pos.map((p) => `<tr><td class="small strong">${esc(p.id)}</td><td class="small">${C.fmtDate(p.date)}</td><td class="num small">${money(p.total)}</td><td class="small muted">${esc(p.status)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted small">No orders yet.</td></tr>'}</tbody></table>` });
    });
    $$('[data-pay]', view).forEach((b) => b.onclick = () => {
      const s = State.suppliers.find((x) => x.id === b.dataset.pay);
      const m = openModal({ title: 'Record payment — ' + s.name, narrow: true, body: `
        <div class="tiny muted" style="margin-bottom:var(--s4)">Outstanding balance: <strong>${money(s.balance)}</strong></div>
        <div class="field"><label>Amount</label><input class="input" id="pay-amt" type="number" min="1" max="${s.balance}" value="${s.balance}"></div>
        <div class="field"><label>Method</label><select class="input" id="pay-method"><option>Bank Transfer</option><option>Cash</option><option>JazzCash</option><option>EasyPaisa</option></select></div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Record</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const amt = parseFloat($('#pay-amt', m.body).value) || 0;
        if (amt <= 0 || amt > s.balance) { toast('Enter an amount up to the outstanding balance.', 'error'); return; }
        s.balance -= amt; s.paid += amt;
        State.notifications.unshift({ id: 'N' + Date.now().toString(36), type: 'Payment', title: 'Supplier payment recorded', desc: money(amt) + ' paid to ' + s.name + ' via ' + $('#pay-method', m.body).value, time: new Date().toISOString(), read: false });
        m.close(); toast('Payment recorded.', 'success'); C.renderRoute();
      };
    });
  };

  /* ══════════════════════════════════════════════════════
     FINANCE
     ══════════════════════════════════════════════════════ */
  views['/app/finance'] = function (view) {
    const revenue = State.sales.reduce((a, s) => a + s.total, 0);
    const cogs = State.sales.reduce((a, s) => a + s.items.reduce((x, it) => { const p = prod(it.id); return x + (p ? p.cost * it.qty : 0); }, 0), 0);
    const expenses = State.expenses.reduce((a, e) => a + e.amount, 0);
    const gp = revenue - cogs;
    const net = gp - expenses;
    const receivables = State.sales.filter((s) => s.payment === 'Store Credit').reduce((a, s) => a + s.total, 0);
    const payables = State.suppliers.reduce((a, s) => a + s.balance, 0);
    const cashByMethod = {};
    State.sales.forEach((s) => { cashByMethod[s.payment] = (cashByMethod[s.payment] || 0) + s.total; });
    const monthly = [];
    for (let m = 5; m >= 0; m--) {
      const d = new Date(); d.setMonth(d.getMonth() - m);
      const key = d.toDateString().slice(4, 7) + ' ' + String(d.getFullYear()).slice(2);
      monthly.push({ label: key, inflow: State.sales.filter((s) => new Date(s.date).toDateString().slice(4, 7) === d.toDateString().slice(4, 7) && new Date(s.date).getFullYear() === d.getFullYear()).reduce((a, s) => a + s.total, 0) });
    }
    view.innerHTML = pageHead('Finance', 'Income, cost of goods, operating expenses and cash position for the current period.') + `
      <div class="grid-2-even">
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Profit &amp; loss (demo period)</div>
          <div class="stat-line"><span>Retail &amp; wholesale revenue</span><span class="v">${money(revenue)}</span></div>
          <div class="stat-line"><span>Cost of goods sold</span><span class="v">− ${money(cogs)}</span></div>
          <div class="stat-line" style="font-size:var(--fs-body)"><span class="strong">Gross profit</span><span class="v strong">${money(gp)}</span></div>
          <div class="stat-line"><span>Operating expenses</span><span class="v">− ${money(expenses)}</span></div>
          <hr style="margin:var(--s3) 0">
          <div class="stat-line" style="font-size:var(--fs-body)"><span class="strong">Net profit</span><span class="v strong" style="color:${net >= 0 ? 'var(--positive)' : 'var(--negative)'}">${money(net)}</span></div>
          <div class="tiny muted" style="margin-top:var(--s2)">Gross margin ${(revenue ? (gp / revenue * 100) : 0).toFixed(1)}% · Net margin ${(revenue ? (net / revenue * 100) : 0).toFixed(1)}%</div>
        </div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Cash &amp; receivables / payables</div>
          <div class="stat-line"><span>Cash, cards &amp; wallets</span><span class="v">${money(revenue - receivables)}</span></div>
          <div class="stat-line"><span>Receivables (store credit)</span><span class="v">${money(receivables)}</span></div>
          <div class="stat-line"><span>Payables (suppliers)</span><span class="v">${money(payables)}</span></div>
          <hr style="margin:var(--s3) 0">
          ${Object.entries(cashByMethod).slice(0, 4).map(([k, v]) => `<div class="stat-line"><span class="muted">${esc(k)}</span><span class="v">${money(v)}</span></div>`).join('')}
        </div>
      </div>
      <div class="card card-pad" style="margin-bottom:var(--s6)">
        <div class="eyebrow" style="margin-bottom:var(--s3)">Cash inflow — last 6 months</div>
        <div id="cf-chart"></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Expenses</h3><span class="badge">${State.expenses.length} entries</span></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Expense</th><th>Category</th><th>Branch</th><th>Date</th><th class="num">Amount</th></tr></thead>
          <tbody>${State.expenses.map((e) => `<tr><td class="small strong">${esc(e.name)}</td><td class="small">${esc(e.category)}</td><td class="small muted">${esc((branch(e.branch) || {}).city || '—')}</td><td class="small muted">${C.fmtDate(e.date)}</td><td class="num small strong">${money(e.amount)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>`;
    window.SXCharts.lineChart($('#cf-chart'), [{ data: monthly.map((m) => m.inflow), labels: monthly.map((m) => m.label), area: true }], { height: 220, xLabels: monthly.map((m) => m.label) });
  };

  /* ══════════════════════════════════════════════════════
     ACCOUNTING
     ══════════════════════════════════════════════════════ */
  views['/app/accounting'] = function (view) {
    const balances = {};
    (State.journal || []).forEach((j) => {
      j.debit.forEach(([a, v]) => { balances[a] = balances[a] || { d: 0, c: 0 }; balances[a].d += v; });
      j.credit.forEach(([a, v]) => { balances[a] = balances[a] || { d: 0, c: 0 }; balances[a].c += v; });
    });
    view.innerHTML = pageHead('Accounting', 'Chart of accounts, general ledger and trial balance generated from this session\'s transactions.') + `
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h3>Chart of accounts</h3></div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th>Code</th><th>Account</th><th>Type</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead>
            <tbody>${window.SX.CHART.map(([code, name, type]) => { const b = balances[code] || { d: 0, c: 0 }; return `<tr><td class="strong small">${code}</td><td class="small">${esc(name)}</td><td><span class="badge badge-outline">${type}</span></td><td class="num small">${b.d ? money(b.d) : '—'}</td><td class="num small">${b.c ? money(b.c) : '—'}</td></tr>`; }).join('')}</tbody>
          </table></div>
        </div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Trial balance</div>
          ${(() => { const td = Object.values(balances).reduce((a, b) => a + b.d, 0), tc = Object.values(balances).reduce((a, b) => a + b.c, 0); return `
            <div class="stat-line"><span>Total debits</span><span class="v">${money(td)}</span></div>
            <div class="stat-line"><span>Total credits</span><span class="v">${money(tc)}</span></div>
            <div class="stat-line"><span class="strong">Difference</span><span class="v strong" style="color:${Math.abs(td - tc) < 1 ? 'var(--positive)' : 'var(--negative)'}">${money(Math.abs(td - tc))}</span></div>
            <div class="tiny muted" style="margin-top:var(--s2)">${Math.abs(td - tc) < 1 ? 'Books are balanced for recorded entries.' : 'Some entries may be unposted in this demo.'}</div>`; })()}
          <hr>
          <div class="eyebrow" style="margin-bottom:var(--s2)">Period</div>
          <div class="small">1 December 2026 — present (demo fiscal period)</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>General ledger</h3><span class="badge">${(State.journal || []).length} entries</span></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Entry</th><th>Date</th><th>Memo</th><th>Accounts</th><th class="num">Amount</th></tr></thead>
          <tbody>${(State.journal || []).slice(0, 30).map((j) => { const amt = j.debit.reduce((a, x) => a + x[1], 0); return `<tr><td class="strong small">${esc(j.id)}</td><td class="small muted">${C.fmtDate(j.date)}</td><td class="small">${esc(j.memo)}</td><td class="tiny muted">${[...j.debit, ...j.credit].map(([a, v]) => a + ' ' + money(v)).join(', ')}</td><td class="num small strong">${money(amt)}</td></tr>`; }).join('')}</tbody>
        </table></div>
      </div>`;
  };

  /* ══════════════════════════════════════════════════════
     EMPLOYEES
     ══════════════════════════════════════════════════════ */
  views['/app/employees'] = function (view) {
    const payroll = State.employees.reduce((a, e) => a + e.salary, 0);
    view.innerHTML = pageHead('Employees', `${State.employees.length} staff across ${State.branches.length} branches · monthly payroll ${money(payroll)}.`, `
      <button class="btn" id="e-add">${I.brief} Add Employee</button>`) + `
      <div class="card"><div class="table-wrap"><table class="table">
        <thead><tr><th>Employee</th><th>Role</th><th>Branch</th><th class="num">Salary</th><th>Attendance</th><th class="num">Commission</th><th>Status</th></tr></thead>
        <tbody>${State.employees.map((e) => { const att = e.attendance.present + e.attendance.leave + e.attendance.absent || 1; return `<tr>
          <td><div class="strong small">${esc(e.name)}</div><div class="tiny muted">${esc(e.phone)}</div></td>
          <td class="small">${esc(e.role)}</td><td class="small muted">${esc((branch(e.branch) || {}).city || '—')}</td>
          <td class="num small strong">${money(e.salary)}</td>
          <td class="small"><div style="display:flex;align-items:center;gap:var(--s2)"><div class="bar thin" style="width:70px"><span style="width:${Math.round(e.attendance.present / att * 100)}%"></span></div><span class="tiny muted">${Math.round(e.attendance.present / att * 100)}%</span></div></td>
          <td class="num small">${esc(e.commission)}</td>
          <td><span class="badge badge-green">${esc(e.status)}</span></td></tr>`; }).join('')}</tbody>
      </table></div></div>`;
    $('#e-add').onclick = () => {
      const m = openModal({ title: 'Add employee', body: `
        <div class="form-grid">
          <div class="field"><label>Full name</label><input class="input" id="em-name"></div>
          <div class="field"><label>Role</label><input class="input" id="em-role"></div>
          <div class="field"><label>Branch</label><select class="input" id="em-branch">${State.branches.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Monthly salary</label><input class="input" id="em-salary" type="number" min="0"></div>
          <div class="field"><label>Phone</label><input class="input" id="em-phone" placeholder="+92 300 0000000"></div>
          <div class="field"><label>Commission</label><input class="input" id="em-comm" value="3%"></div>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Add</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const name = $('#em-name', m.body).value.trim();
        if (name.length < 3) { toast('Enter the employee name.', 'error'); return; }
        State.employees.push({ id: 'E' + Date.now().toString(36), name, role: $('#em-role', m.body).value.trim() || 'Sales Associate', branch: $('#em-branch', m.body).value, salary: parseFloat($('#em-salary', m.body).value) || 0, phone: $('#em-phone', m.body).value.trim() || '—', commission: $('#em-comm', m.body).value || '0%', attendance: { present: 22, leave: 2, absent: 0 }, joined: new Date().toISOString(), status: 'Active', source: 'user' });
        m.close(); toast('Employee added.', 'success'); C.renderRoute();
      };
    };
  };

  /* ══════════════════════════════════════════════════════
     MARKETING
     ══════════════════════════════════════════════════════ */
  views['/app/marketing'] = function (view) {
    const tiers = {};
    State.customers.forEach((c) => tiers[c.tier] = (tiers[c.tier] || 0) + 1);
    view.innerHTML = pageHead('Marketing', 'Campaigns, coupons and loyalty performance.', `
      <button class="btn" id="m-add">${I.tag} New Campaign</button>`) + `
      <div class="grid-2-even" style="margin-bottom:var(--s6)">
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Loyalty membership</div>
          ${Object.entries(tiers).map(([t, n]) => `<div class="stat-line"><span><span class="badge ${t === 'Platinum' ? 'badge-dark' : 'badge-outline'}" style="margin-right:var(--s2)">${t}</span></span><span class="v">${n} members</span></div>`).join('')}
          <div class="tiny muted" style="margin-top:var(--s3)">${NUM(State.customers.reduce((a, c) => a + c.points, 0))} points outstanding across the base.</div>
        </div>
        <div class="card card-pad">
          <div class="eyebrow" style="margin-bottom:var(--s4)">Active coupons</div>
          ${[['FESTIVE15', '15% off unstitched', 'Eid campaign'], ['LOYAL500', 'PKR 500 off above PKR 5,000', 'Loyalty reward'], ['WELCOME10', '10% off first purchase', 'New members']].map(([c, d, o]) => `<div class="stat-line"><span><strong class="kbd">${c}</strong> <span class="muted tiny">${d}</span></span><span class="tiny muted">${o}</span></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Campaigns</h3></div>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Campaign</th><th>Type</th><th>Channel</th><th>Offer</th><th>Window</th><th class="num">Spend</th><th class="num">Attributed revenue</th><th>Status</th></tr></thead>
          <tbody>${State.campaigns.map((c) => `<tr>
            <td class="strong small">${esc(c.name)}</td><td class="small">${esc(c.type)}</td><td class="small muted">${esc(c.channel)}</td>
            <td class="small muted">${esc(c.discount)}</td><td class="small muted">${C.fmtDate(c.start)} → ${C.fmtDate(c.end)}</td>
            <td class="num small">${money(c.spend)}</td><td class="num small strong">${c.revenue ? money(c.revenue) : '—'}</td>
            <td><span class="badge ${c.status === 'Active' ? 'badge-green' : c.status === 'Scheduled' ? 'badge-outline' : ''}">${esc(c.status)}</span></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
    $('#m-add').onclick = () => {
      const m = openModal({ title: 'New campaign', body: `
        <div class="field"><label>Campaign name</label><input class="input" id="cp-name"></div>
        <div class="form-grid">
          <div class="field"><label>Type</label><select class="input" id="cp-type"><option>Discount Campaign</option><option>Seasonal Sale</option><option>Loyalty Program</option><option>Coupon</option></select></div>
          <div class="field"><label>Channel</label><select class="input" id="cp-channel"><option>In-store + SMS</option><option>WhatsApp + Email</option><option>In-store signage</option><option>Social media</option></select></div>
          <div class="field"><label>Offer</label><input class="input" id="cp-offer" placeholder="e.g. 10% off winter wear"></div>
          <div class="field"><label>Budget</label><input class="input" id="cp-spend" type="number" min="0"></div>
          <div class="field"><label>Start</label><input class="input" id="cp-start" type="date"></div>
          <div class="field"><label>End</label><input class="input" id="cp-end" type="date"></div>
        </div>`,
        foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-save>Create</button>` });
      m.root.querySelector('[data-c]').onclick = m.close;
      m.root.querySelector('[data-save]').onclick = () => {
        const name = $('#cp-name', m.body).value.trim();
        if (!name) { toast('Enter a campaign name.', 'error'); return; }
        State.campaigns.unshift({ id: 'CP' + Date.now().toString(36), name, type: $('#cp-type', m.body).value, channel: $('#cp-channel', m.body).value, discount: $('#cp-offer', m.body).value.trim() || '—', spend: parseFloat($('#cp-spend', m.body).value) || 0, start: $('#cp-start', m.body).value || new Date().toISOString(), end: $('#cp-end', m.body).value || new Date().toISOString(), revenue: 0, status: 'Scheduled', audience: 'All customers' });
        m.close(); toast('Campaign created.', 'success'); C.renderRoute();
      };
    };
  };

  /* ══════════════════════════════════════════════════════
     REPORTS
     ══════════════════════════════════════════════════════ */
  views['/app/reports'] = function (view) {
    let type = 'Sales', from = '', to = '';
    const inRange = (d) => (!from || new Date(d) >= new Date(from)) && (!to || new Date(d) <= new Date(to + 'T23:59:59'));
    const render = () => {
      let head = '', rows = '', summary = '';
      if (type === 'Sales') {
        const data = State.sales.filter((s) => inRange(s.date));
        const total = data.reduce((a, s) => a + s.total, 0);
        const tax = data.reduce((a, s) => a + s.tax, 0);
        head = ['Invoice', 'Date', 'Customer', 'Branch', 'Items', 'Payment', 'Total'];
        rows = data.map((s) => [s.invoice, C.fmtDate(s.date), s.customer, (branch(s.branch) || {}).city || '', s.items.reduce((a, i) => a + i.qty, 0), s.payment, s.total]);
        summary = `${data.length} invoices · ${money(total)} incl. ${money(tax)} tax`;
      } else if (type === 'Products') {
        head = ['SKU', 'Product', 'Brand', 'Category', 'Cost', 'Retail', 'Stock', 'Valuation'];
        rows = State.products.map((p) => [p.sku, p.name, p.brand, p.category, p.cost, p.retail, p.stock, p.cost * p.stock]);
        summary = `${State.products.length} products · ${money(State.products.reduce((a, p) => a + p.cost * p.stock, 0))} stock value`;
      } else if (type === 'Inventory') {
        head = ['SKU', 'Product', 'Stock', 'Reorder', 'Branch split', 'Status'];
        rows = State.products.map((p) => [p.sku, p.name, p.stock, p.reorder, State.branches.map((b) => (b.city || '').split(' ')[0] + ': ' + (p.branchStock[b.id] || 0)).join(' · '), p.stock === 0 ? 'Out of stock' : p.stock <= p.reorder ? 'Low' : 'OK']);
        summary = `${State.products.filter((p) => p.stock <= p.reorder).length} products at or below reorder level`;
      } else if (type === 'Customers') {
        head = ['Customer', 'City', 'Tier', 'Visits', 'Lifetime spend', 'Points', 'Credit due'];
        rows = State.customers.map((c) => [c.name, c.city, c.tier, c.visits, c.spent, c.points, c.balance || '—']);
        summary = `${State.customers.length} customers · ${money(State.customers.reduce((a, c) => a + c.spent, 0))} lifetime value`;
      } else if (type === 'Suppliers') {
        head = ['Supplier', 'Category', 'Phone', 'Outstanding', 'Paid to date'];
        rows = State.suppliers.map((s) => [s.name, s.category, s.phone, s.balance, s.paid]);
        summary = `${money(State.suppliers.reduce((a, s) => a + s.balance, 0))} outstanding across ${State.suppliers.length} suppliers`;
      } else if (type === 'Expenses') {
        head = ['Expense', 'Category', 'Branch', 'Date', 'Amount'];
        rows = State.expenses.filter((e) => inRange(e.date)).map((e) => [e.name, e.category, (branch(e.branch) || {}).city || '', C.fmtDate(e.date), e.amount]);
        summary = `${money(rows.reduce((a, r) => a + r[4], 0))} total expenses in range`;
      }
      const numCols = head.map((h) => ['Total', 'Cost', 'Retail', 'Stock', 'Valuation', 'Visits', 'Lifetime spend', 'Points', 'Credit due', 'Outstanding', 'Paid to date', 'Amount', 'Items'].includes(h));
      view.innerHTML = pageHead('Reports', 'Every report supports custom date ranges and CSV / JSON export.') + `
        <div class="card">
          <div class="card-head">
            <div class="toolbar" style="margin:0">
              <select class="input" id="r-type" style="width:180px">${['Sales', 'Products', 'Inventory', 'Customers', 'Suppliers', 'Expenses'].map((t) => `<option ${t === type ? 'selected' : ''}>${t}</option>`).join('')}</select>
              <input class="input" id="r-from" type="date" value="${from}" style="width:150px">
              <span class="muted small">to</span>
              <input class="input" id="r-to" type="date" value="${to}" style="width:150px">
            </div>
            <div style="display:flex;gap:var(--s2)">
              <button class="btn btn-sm btn-ghost" id="r-csv">${I.download} CSV</button>
              <button class="btn btn-sm btn-ghost" id="r-json">${I.download} JSON</button>
            </div>
          </div>
          <div class="tiny muted" style="padding:var(--s3) var(--s6);background:var(--paper);border-bottom:1px solid var(--line-soft)">${esc(summary)}</div>
          <div class="table-wrap" style="max-height:560px"><table class="table">
            <thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${rows.slice(0, 200).map((r) => `<tr>${r.map((c, i) => `<td class="small ${numCols[i] ? 'num' : ''} ${i === r.length - 1 && type === 'Sales' ? 'strong' : ''}">${typeof c === 'number' ? money(c) : esc(c)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="' + head.length + '">' + emptyState('No records in range', 'Adjust the report type or date range.') + '</td></tr>'}</tbody>
          </table></div>
        </div>`;
      $('#r-type').addEventListener('change', (e) => { type = e.target.value; render(); });
      $('#r-from').addEventListener('change', (e) => { from = e.target.value; render(); });
      $('#r-to').addEventListener('change', (e) => { to = e.target.value; render(); });
      const payload = () => rows.slice(0, 200).map((r) => Object.fromEntries(head.map((h, i) => [h, typeof r[i] === 'number' ? r[i] : r[i]])));
      $('#r-csv').onclick = () => { download(`servixa-${type.toLowerCase()}-report.csv`, toCSV([head, ...rows.slice(0, 200)]), 'text/csv'); toast('Report exported as CSV.', 'success'); };
      $('#r-json').onclick = () => { download(`servixa-${type.toLowerCase()}-report.json`, JSON.stringify(payload(), null, 2), 'application/json'); toast('Report exported as JSON.', 'success'); };
    };
    render();
  };

  /* ══════════════════════════════════════════════════════
     IMPORT / EXPORT WIZARD
     ══════════════════════════════════════════════════════ */
  const IMPORT_SCHEMAS = {
    Products: { fields: ['name', 'brand', 'category', 'subcategory', 'sku', 'barcode', 'cost', 'retail', 'wholesale', 'sizes', 'colours', 'stock', 'reorder', 'season', 'fabric'], key: 'sku', num: ['cost', 'retail', 'wholesale', 'stock', 'reorder'] },
    Customers: { fields: ['name', 'phone', 'city', 'tier', 'spent', 'points', 'balance'], key: 'phone', num: ['spent', 'points', 'balance'] },
    Suppliers: { fields: ['name', 'category', 'contact', 'phone', 'city', 'balance'], key: 'name', num: ['balance'] },
    Sales: { fields: ['invoice', 'date', 'customer', 'total', 'payment', 'status'], key: 'invoice', num: ['total'] },
    Purchases: { fields: ['id', 'date', 'supplier', 'total', 'status'], key: 'id', num: ['total'] },
    Categories: { fields: ['name', 'parent'], key: 'name', num: [] },
  };

  function importExportModal() {
    const m = openModal({ title: 'Import / Export data', wide: true, body: `
      <div class="seg" style="margin-bottom:var(--s5)"><button data-m="import" class="active">Import</button><button data-m="export">Export</button></div>
      <div id="ie-body"></div>`,
      foot: `<button class="btn btn-ghost" data-close>Close</button>` });
    m.root.querySelector('[data-close]').onclick = m.close;
    const body = $('#ie-body', m.body);

    const renderImport = () => {
      const types = Object.keys(IMPORT_SCHEMAS);
      body.innerHTML = `
        <div class="form-grid">
          <div class="field"><label>Data type</label><select class="input" id="ie-type">${types.map((t) => `<option>${t}</option>`).join('')}</select></div>
          <div class="field"><label>File (CSV or JSON)</label><input class="input" id="ie-file" type="file" accept=".csv,.json"></div>
        </div>
        <div class="tiny muted" style="margin-bottom:var(--s4)">Expected columns: <span id="ie-cols"></span>. Duplicate detection uses the record key.</div>
        <div id="ie-map"></div>
        <div id="ie-preview"></div>
        <div id="ie-progress"></div>
        <div id="ie-report"></div>
        <button class="btn" id="ie-run" disabled style="margin-top:var(--s4)">Run import</button>`;
      const updCols = () => { $('#ie-cols').textContent = IMPORT_SCHEMAS[$('#ie-type').value].fields.join(', '); };
      updCols();
      $('#ie-type').addEventListener('change', () => { updCols(); $('#ie-preview').innerHTML = ''; $('#ie-map').innerHTML = ''; $('#ie-run').disabled = true; });
      $('#ie-file').addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const raw = String(reader.result);
            let rows;
            if (f.name.toLowerCase().endsWith('.json')) {
              const j = JSON.parse(raw);
              rows = Array.isArray(j) ? j : (j.records || j.data || null);
              if (!rows) throw new Error('JSON must be an array of records or an object with a "records" array.');
            } else {
              const grid = parseCSV(raw);
              const head = grid[0].map((h) => h.trim());
              rows = grid.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
            }
            prepareMapping(rows, f.name);
          } catch (err) { toast('Could not parse file: ' + err.message, 'error'); }
        };
        reader.readAsText(f);
      });
      $('#ie-run').onclick = runImport;
    };

    let staged = null;
    function prepareMapping(rows, fname) {
      const schema = IMPORT_SCHEMAS[$('#ie-type').value];
      const cols = rows.length ? Object.keys(rows[0]) : [];
      const missing = schema.fields.filter((f) => !cols.includes(f));
      const auto = {};
      cols.forEach((c) => { auto[c] = schema.fields.includes(c) ? c : ''; });
      $('#ie-map').innerHTML = `
        <div class="eyebrow" style="margin-bottom:var(--s2)">Column mapping — ${esc(fname)} · ${rows.length} rows detected</div>
        ${missing.length ? `<div class="report-line err">${I.alert}<span>Missing expected columns: ${missing.join(', ')}. These will be left at defaults.</span></div>` : `<div class="report-line ok">${I.check}<span>All expected columns detected.</span></div>`}
        ${cols.map((c) => `<div class="mapping-row"><span class="small"><strong>${esc(c)}</strong></span><select class="input" data-map="${esc(c)}" style="height:34px">
          <option value="">— ignore column —</option>${schema.fields.map((f) => `<option ${auto[c] === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>`).join('')}`;
      $('#ie-preview').innerHTML = `
        <div class="eyebrow" style="margin:var(--s4) 0 var(--s2)">Preview — first ${Math.min(8, rows.length)} rows</div>
        <div class="import-preview"><table class="table"><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${rows.slice(0, 8).map((r) => `<tr>${cols.map((c) => `<td class="small">${esc(r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      $('#ie-run').disabled = false;
      staged = { rows, fname };
    }

    function runImport() {
      if (!staged) return;
      const schema = IMPORT_SCHEMAS[$('#ie-type').value];
      const map = {};
      $$('#ie-map [data-map]', body).forEach((sel) => { if (sel.value) map[sel.dataset.map] = sel.value; });
      const report = [];
      let added = 0, dup = 0, failed = 0;
      const seen = new Set();
      const existingKeys = new Set((State[schema.key === 'sku' ? 'products' : schema.key === 'phone' && $('#ie-type').value === 'Customers' ? 'customers' : schema.key === 'name' && $('#ie-type').value === 'Suppliers' ? 'suppliers' : schema.key === 'invoice' ? 'sales' : schema.key === 'id' ? 'purchases' : 'products'] || []).map((r) => String(r[schema.key] || '').toLowerCase()));
      const prog = $('#ie-progress');
      prog.innerHTML = `<div class="bar"><span id="ie-bar" style="width:0%"></span></div><div class="tiny muted" id="ie-pct"></div>`;
      let i = 0;
      const step = () => {
        const batch = staged.rows.slice(i, i + Math.ceil(staged.rows.length / 20));
        batch.forEach((raw) => {
          const rec = {};
          Object.entries(map).forEach(([src, dst]) => rec[dst] = raw[src]);
          const keyVal = String(rec[schema.key] || '').toLowerCase();
          if (!keyVal) { failed++; report.push({ t: 'err', m: 'Row skipped — missing key (' + schema.key + '): ' + JSON.stringify(rec).slice(0, 80) }); return; }
          if (seen.has(keyVal) || existingKeys.has(keyVal)) { dup++; return; }
          seen.add(keyVal);
          schema.num.forEach((f) => rec[f] = parseFloat(rec[f]) || 0);
          applyImport($('#ie-type').value, rec);
          added++;
        });
        i += batch.length;
        const pct = Math.min(100, Math.round(i / staged.rows.length * 100));
        $('#ie-bar').style.width = pct + '%';
        $('#ie-pct').textContent = pct + '% — ' + added + ' added, ' + dup + ' duplicates, ' + failed + ' errors';
        if (i < staged.rows.length) setTimeout(step, 90);
        else {
          const r = $('#ie-report');
          r.innerHTML = `<div class="report-line ok">${I.check}<span>Import complete: ${added} record(s) added, ${dup} duplicate(s) skipped, ${failed} error(s).</span></div>` +
            report.slice(0, 12).map((x) => `<div class="report-line err">${I.alert}<span>${esc(x.m)}</span></div>`).join('');
          toast('Import finished — ' + added + ' added.', added ? 'success' : 'error');
          C.renderRoute();
        }
      };
      step();
    }

    function applyImport(type, rec) {
      if (type === 'Products') {
        const sizes = String(rec.sizes || '').split(/[;,]/).map((x) => x.trim()).filter(Boolean);
        const colours = String(rec.colours || '').split(/[;,]/).map((x) => x.trim()).filter(Boolean);
        const matrix = {};
        (sizes.length ? sizes : ['One Size']).forEach((s2) => { matrix[s2] = {}; (colours.length ? colours : ['Assorted']).forEach((c) => matrix[s2][c] = parseInt(rec.stock) || 0); });
        State.products.push({ id: 'P' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: rec.name || 'Imported product', brand: rec.brand || 'Generic', category: rec.category || 'General', subcategory: rec.subcategory || '—', sku: rec.sku || 'IMP-' + Date.now(), barcode: rec.barcode || '', cost: rec.cost || 0, retail: rec.retail || 0, wholesale: rec.wholesale || Math.round((rec.retail || 0) * 0.75), sizes: sizes.length ? sizes : ['One Size'], colours: colours.length ? colours : ['Assorted'], stock: parseInt(rec.stock) || 0, matrix, reorder: parseInt(rec.reorder) || 5, season: rec.season || 'All Season', fabric: rec.fabric || 'Mixed', image: 'assets/img/p-linen-shirt.jpg', status: 'Active', branchStock: {}, source: 'imported' });
      } else if (type === 'Customers') {
        State.customers.push({ id: 'C' + Date.now().toString(36), name: rec.name, phone: rec.phone, city: rec.city || '—', tier: rec.tier || 'Bronze', spent: rec.spent || 0, points: rec.points || 0, balance: rec.balance || 0, joined: new Date().toISOString(), prefs: { sms: true, email: false, whatsapp: true }, source: 'imported' });
      } else if (type === 'Suppliers') {
        State.suppliers.push({ id: 'S' + Date.now().toString(36), name: rec.name, category: rec.category || 'General', contact: rec.contact || '—', phone: rec.phone || '—', city: rec.city || '—', balance: rec.balance || 0, paid: 0, leadTime: '7 days', source: 'imported' });
      } else if (type === 'Sales') {
        State.sales.unshift({ id: 'SO' + Date.now().toString(36), invoice: rec.invoice, date: rec.date || new Date().toISOString(), customer: rec.customer || 'Walk-in', items: [], subtotal: rec.total || 0, tax: 0, discount: 0, total: rec.total || 0, payment: rec.payment || 'Cash', status: rec.status || 'Completed', branch: 'B1', employee: 'Import', source: 'imported' });
      } else if (type === 'Purchases') {
        State.purchases.unshift({ id: rec.id, date: rec.date || new Date().toISOString(), supplier: rec.supplier, supplierId: '', items: [], subtotal: rec.total || 0, tax: 0, total: rec.total || 0, status: rec.status || 'Ordered', due: rec.date || new Date().toISOString(), source: 'imported' });
      } else if (type === 'Categories') {
        State.notifications.unshift({ id: 'N' + Date.now().toString(36), type: 'System', title: 'Category imported', desc: (rec.name || '') + (rec.parent ? ' (parent: ' + rec.parent + ')' : ''), time: new Date().toISOString(), read: false });
      }
    }

    const renderExport = () => {
      const types = [['Products', State.products], ['Customers', State.customers], ['Suppliers', State.suppliers], ['Sales', State.sales], ['Purchases', State.purchases]];
      body.innerHTML = `
        <div class="field"><label>Data type</label><select class="input" id="ex-type">${types.map(([t]) => `<option>${t}</option>`).join('')}</select></div>
        <div class="tiny muted" id="ex-count" style="margin-bottom:var(--s4)"></div>
        <div style="display:flex;gap:var(--s3)">
          <button class="btn" id="ex-csv">${I.download} Export CSV</button>
          <button class="btn btn-ghost" id="ex-json">${I.download} Export JSON</button>
        </div>
        <div class="eyebrow" style="margin:var(--s5) 0 var(--s2)">Preview</div>
        <div class="import-preview" id="ex-preview"></div>`;
      const upd = () => {
        const [t, rows] = types.find(([x]) => x === $('#ex-type').value);
        $('#ex-count').textContent = rows.length + ' record(s) ready to export. Money values are exported as numbers.';
        const cols = rows.length ? Object.keys(rows[0]).filter((k) => !['id', 'matrix', 'branchStock', 'prefs', 'image', 'items'].includes(k)) : [];
        $('#ex-preview').innerHTML = rows.length ? `<table class="table"><thead><tr>${cols.slice(0, 8).map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 6).map((r) => `<tr>${cols.slice(0, 8).map((c) => `<td class="small">${esc(typeof r[c] === 'object' ? JSON.stringify(r[c]) : r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<div class="empty"><div class="d">Nothing to export yet.</div></div>';
      };
      $('#ex-type').addEventListener('change', upd); upd();
      const payload = () => types.find(([x]) => x === $('#ex-type').value)[1];
      $('#ex-csv').onclick = () => { const rows = payload(); const cols = rows.length ? Object.keys(rows[0]).filter((k) => !['id', 'matrix', 'branchStock', 'prefs', 'image', 'items'].includes(k)) : []; download(`servixa-${$('#ex-type').value.toLowerCase()}.csv`, toCSV([cols, ...rows.map((r) => cols.map((c) => typeof r[c] === 'object' ? JSON.stringify(r[c]) : r[c]))]), 'text/csv'); toast('CSV exported.', 'success'); };
      $('#ex-json').onclick = () => { download(`servixa-${$('#ex-type').value.toLowerCase()}.json`, JSON.stringify(payload(), null, 2), 'application/json'); toast('JSON exported.', 'success'); };
    };

    $$('.seg button', m.body).forEach((b) => b.onclick = () => {
      $$('.seg button', m.body).forEach((x) => x.classList.remove('active')); b.classList.add('active');
      if (b.dataset.m === 'import') renderImport(); else renderExport();
    });
    renderImport();
  }

  /* ══════════════════════════════════════════════════════
     LEGAL PAGES
     ══════════════════════════════════════════════════════ */
  C.route('/privacy', () => renderLegal('/privacy'));
  C.route('/terms', () => renderLegal('/terms'));

  function renderLegal(r) {
    $('#app-shell').classList.add('hidden');
    $('#auth-root').classList.add('hidden');
    const root = $('#auth-root');
    root.classList.remove('hidden');
    const isPrivacy = r.startsWith('/privacy');
    root.innerHTML = `<div style="min-height:100vh;background:var(--off-white);padding:var(--s10) clamp(var(--s5),6vw,120px)">
      <div class="legal" style="margin:0 auto">
        <a class="link-btn" href="#/app/settings" style="display:inline-block;margin-bottom:var(--s8)">← Back to Settings</a>
        <h1>${isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}</h1>
        <div class="effective">Effective Date: 6 July 2022</div>
        ${isPrivacy ? privacyHTML() : termsHTML()}
      </div></div>`;
    window.scrollTo(0, 0);
  }

  function privacyHTML() {
    return `
      <h3>1. Introduction</h3>
      <p>Servixa ("the Product") is a browser-based demonstration of a fashion and lifestyle retail enterprise application. This policy explains, in plain language, how information is handled within the Product. Servixa is provided as a demonstration; it is not a production service and does not operate a backend, database or analytics pipeline.</p>
      <h3>2. Information the Product processes</h3>
      <p>The Product processes only the data you enter or generate while using it: business profile details, product records, inventory counts, customer and supplier profiles, sales and purchase records, and employee information. All of this data is held in your browser's working memory.</p>
      <h3>3. Storage and retention</h3>
      <ul>
        <li>Servixa does not use persistent browser storage (no cookies, local storage, session storage or IndexedDB).</li>
        <li>Data is not transmitted to, or retained by, any server operated by us.</li>
        <li>A full page reload, closing the tab or closing the browser permanently discards all records.</li>
        <li>File imports and exports happen entirely on your device; uploaded files are read locally and never uploaded.</li>
      </ul>
      <h3>4. Third-party services</h3>
      <p>The Product loads display typography from a public font CDN when a network connection is available. No application data, personal data or usage data is shared with third parties.</p>
      <h3>5. Your responsibilities</h3>
      <p>If you adapt this demonstration for real operations, you are responsible for configuring lawful data collection, obtaining consents where required, and securing any infrastructure you introduce. Nothing in this document creates a data-processing agreement.</p>
      <h3>6. Changes</h3>
      <p>As a demonstration, this policy may change between versions without notice. The effective date above reflects the current version.</p>`;
  }
  function termsHTML() {
    return `
      <h3>1. Acceptance</h3>
      <p>By accessing or using Servixa you acknowledge that it is a non-commercial demonstration of enterprise retail software, provided "as is" for evaluation and learning purposes.</p>
      <h3>2. Nature of the service</h3>
      <ul>
        <li>Servixa has no backend, database, account system or offline mode. Sign-in is illustrative and is not secure authentication.</li>
        <li>No uptime, accuracy, fitness-for-purpose or merchantability warranty is given or implied.</li>
      </ul>
      <h3>3. Acceptable use</h3>
      <p>You agree not to enter unlawful content, not to attempt to extract or infer other users' data (there is none), and not to present the demonstration as a production-certified system. Any compliance certification implied elsewhere is not granted by these terms.</p>
      <h3>4. Intellectual property</h3>
      <p>The Servixa name, mark, interface design and source are provided for demonstration. You may not redistribute the Product as a commercial offering without permission.</p>
      <h3>5. Limitation of liability</h3>
      <p>To the maximum extent permitted by law, the authors accept no liability for loss of data, lost profits or business interruption arising from use of the demonstration, including data loss caused by reloading or closing the browser.</p>
      <h3>6. Governing terms</h3>
      <p>These terms are effective as of 6 July 2022 and may be revised in future versions. Continued use after a version change constitutes acceptance of the then-current terms.</p>`;
  }

  /* ══════════════════════════════════════════════════════
     ACCESS GATE (Pause / Resume)
     Reuses the former availability-monitor polling loop.

     Primary signal — Vercel's own Pause Project: when the operator
     pauses the project (dashboard Settings → General → Pause
     Project, a Spend Management budget, or the pause REST API),
     Vercel intercepts requests to the production deployment before
     any app code and answers 503 DEPLOYMENT_PAUSED (manual/spend
     pause) or 402 DEPLOYMENT_DISABLED (usage/billing pause), with
     the code in the `x-vercel-error` response header. Every open
     tab polls its own origin (15 s, cache-busted, no-store), so it
     reads that platform answer directly and shows the error screen
     automatically; on Resume the origin serves 200 again and the
     tab restores itself. No file edits, redeploy, or console
     commands are involved in the Vercel workflow.

     Secondary signal — `access-status.json` next to index.html
     ({"status":"paused","v":N}): an app-level pause for hosts where
     publishing a file is acceptable. On Vercel a changed file needs
     a new deployment, so it is NOT the production control path.

     Scope limits: Vercel pauses the production deployment/domain;
     preview deployments keep serving (Vercel docs), so tabs open on
     a preview URL are unaffected. If the origin is unreachable at
     network level (DNS/outage) the poll is 'unknown' and the tab
     keeps its last confirmed state — no frontend can do better.

     Confirmation rules (brief network blips never flip state):
       - one confirmed "paused"  → pause now
       - two consecutive "active" → resume (while paused)
       - fetch error / 5xx / timeout → unknown: keep last state
       - stale responses (lower `v`/`updatedAt`) are ignored
     ══════════════════════════════════════════════════════ */
  const AccessGate = (() => {
    const POLL_MS = 15000, RETRY_MS = 5000, TIMEOUT_MS = 8000;
    const ROOT_SEL = ['#app-shell', '#auth-root', '#modal-root', '#toast-root', '#onboard-root', '#loader'];
    const PAUSE_WORDS = /^(paused|suspended|inactive|disabled|expired|maintenance)$/i;
    let state = 'active';          // last confirmed state
    let override = null;           // in-memory local override (console demo only)
    let activeStreak = 0;          // consecutive confirmed "active" while paused
    let lastVersion = -Infinity;   // monotonic guard vs stale cached payloads
    let timer = null, checking = false;
    let savedHidden = null, savedOverflow = '';
    let bc = null;
    try { bc = new BroadcastChannel('servixa-access'); bc.onmessage = () => check(); } catch (e) { /* older browser: polling alone still syncs within 15 s */ }

    const pauseScreen = () => $('#pause-screen');
    const isPaused = () => (override || state) === 'paused';

    function showPause() {
      const screen = pauseScreen(); if (!screen) return;
      if (!savedHidden) {
        savedHidden = {};
        ROOT_SEL.forEach((sel) => { const el = $(sel); if (el) savedHidden[sel] = el.classList.contains('hidden'); });
        savedOverflow = document.body.style.overflow || '';
      }
      ROOT_SEL.forEach((sel) => {
        const el = $(sel); if (!el) return;
        el.classList.add('hidden');
        if (sel !== '#loader') { el.setAttribute('aria-hidden', 'true'); try { el.inert = true; } catch (e) {} }
      });
      screen.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      screen.setAttribute('tabindex', '-1');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      screen.focus({ preventScroll: true });
    }

    function hidePause(rerender) {
      const screen = pauseScreen(); if (!screen) return;
      screen.classList.add('hidden');
      ROOT_SEL.forEach((sel) => {
        const el = $(sel); if (!el) return;
        el.removeAttribute('aria-hidden'); try { el.inert = false; } catch (e) {}
        if (savedHidden && sel in savedHidden) el.classList.toggle('hidden', savedHidden[sel]);
      });
      savedHidden = null;
      document.body.style.overflow = savedOverflow;
      if (rerender) { try { C.renderRoute(); } catch (e) { /* route renders on next navigation */ } }
    }

    function apply() {
      if (isPaused()) showPause(); else hidePause(true);
    }

    /* Reads one availability response. Returns 'paused' | 'active' | null(unknown). */
    async function fetchStatus() {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const killer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null;
      try {
        const res = await fetch('access-status.json?t=' + Date.now(), {
          cache: 'no-store', credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined,
        });
        /* Vercel platform pause — the real Pause Project button. Vercel
           intercepts the request before any deployment code runs and
           answers 503 DEPLOYMENT_PAUSED (manual/Spend Management pause)
           or 402 DEPLOYMENT_DISABLED (usage/billing pause), carrying the
           code in the `x-vercel-error` header. The poll is same-origin,
           so the header is readable here. Only Vercel emits that header,
           so this is definitive — no streak needed. Other platform codes
           (e.g. FUNCTION_THROTTLED) fall through to 'unknown'. */
        const platformErr = String(res.headers.get('x-vercel-error') || '').toUpperCase();
        if (platformErr === 'DEPLOYMENT_PAUSED' || platformErr === 'DEPLOYMENT_DISABLED') return 'paused';
        if (res.status === 404) return 'active';            // status file removed = resumed
        if (!res.ok) {
          /* Body fallback if a proxy stripped the header: the platform
             error page carries the same code / wording. Anything else
             (5xx, other platform codes) stays unknown: keep last state. */
          try {
            const body = await res.text();
            if (/DEPLOYMENT_PAUSED|DEPLOYMENT_DISABLED|deployment is temporarily paused/i.test(body)) return 'paused';
          } catch (e) { /* unreadable body: unknown */ }
          return null;
        }
        const text = (await res.text()).trim();
        if (/^paused\b/i.test(text)) return 'paused';        // plain-text status file
        let data = null;
        try { data = JSON.parse(text); } catch (e) { return 'active'; }  // SPA fallback HTML = no file published
        const ver = Number(data && (data.v !== undefined ? data.v : data.updatedAt));
        if (Number.isFinite(ver)) {
          if (ver < lastVersion) return null;                // stale cached payload: ignore
          lastVersion = ver;
        }
        const word = String((data && (data.status || data.state)) || '').trim();
        if ((data && data.paused === true) || PAUSE_WORDS.test(word)) return 'paused';
        return 'active';
      } catch (e) {
        return null;                                         // network blip/timeout: unknown
      } finally {
        if (killer) clearTimeout(killer);
      }
    }

    async function check() {
      if (checking) return;
      checking = true;
      const before = isPaused();
      let delay = POLL_MS;
      try {
        const confirmed = override ? null : await fetchStatus();
        if (confirmed === 'paused') {
          state = 'paused'; activeStreak = 0;
        } else if (confirmed === 'active') {
          if (state === 'paused' && !override) {
            activeStreak += 1;
            if (activeStreak >= 2) { state = 'active'; activeStreak = 0; }
          } else { state = 'active'; activeStreak = 0; }
        } else if (!override) {
          delay = RETRY_MS;                                  // unknown: keep state, retry sooner
        }
        if (isPaused() !== before) {
          apply();
          try { if (bc) bc.postMessage('recheck'); } catch (e) {}
        } else if (isPaused()) {
          showPause();                                       // re-assert: defeats background re-renders
        }
      } finally {
        checking = false;
        clearTimeout(timer);
        timer = setTimeout(check, override ? POLL_MS : delay);
      }
    }

    /* Route lock while paused: internal hashchange renders happen behind
       the screen; re-assert the hidden roots and skip explicit renders. */
    const origRenderRoute = C.renderRoute;
    C.renderRoute = function () { if (isPaused()) { showPause(); return; } return origRenderRoute.apply(null, arguments); };
    window.addEventListener('hashchange', () => { if (isPaused()) showPause(); });

    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('online', () => check());
    window.addEventListener('load', () => check());

    /* Local simulation hooks for the operator console (no UI panel,
       nothing persisted). NOT the production control — production is
       Vercel's Pause/Resume Project (see header). pause() forces this
       tab only; resume() clears the override and re-reads the origin. */
    window.ServixaAccess = {
      pause() { override = 'paused'; apply(); try { if (bc) bc.postMessage('recheck'); } catch (e) {} },
      resume() { override = null; check(); },
      check() { return check(); },
      get state() { return override || state; },
    };

    check();
    return { check, get state() { return override || state; } };
  })();

  /* ══════════════════════════════════════════════════════
     BOOT
     ══════════════════════════════════════════════════════ */
  document.documentElement.dataset.font = '1';
  document.documentElement.dataset.nav = 'c';
  window.addEventListener('load', () => {
    setTimeout(() => $('#loader').classList.add('done'), 900);
    if (!window.location.hash) window.location.hash = '/login';
    C.renderRoute();
  });
  // fallback if load already fired
  if (document.readyState === 'complete') { setTimeout(() => $('#loader').classList.add('done'), 900); if (!window.location.hash) window.location.hash = '/login'; C.renderRoute(); }
  C.importExport = importExportModal;
})();
