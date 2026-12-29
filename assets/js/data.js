/* ════════════════════════════════════════════════════════════
   SERVIXA · In-memory data layer (no persistence by design)
   All records live in RAM only. A full reload or browser close
   discards every change. This mirrors the no-backend demo brief.
   ════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* Deterministic pseudo-random so the demo dataset is stable */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(20261228);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  const PKR = (n) => 'PKR ' + new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Math.round(n));
  const NUM = (n) => new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Math.round(n));
  const PKR2 = (n) => 'PKR ' + new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  const IMG = {
    shirt: 'assets/img/p-linen-shirt.jpg',
    kameez: 'assets/img/p-kameez.jpg',
    handbag: 'assets/img/p-handbag.jpg',
    trousers: 'assets/img/p-trousers.jpg',
    sneakers: 'assets/img/p-sneakers.jpg',
    fabric: 'assets/img/p-fabric.jpg',
    watch: 'assets/img/p-watch.jpg',
    dress: 'assets/img/p-dress.jpg',
  };

  /* ── State container ─────────────────────────────────── */
  const State = {
    accounts: [],            // demo accounts (memory only)
    session: null,           // { name, business, username }
    products: [],
    sales: [],
    purchases: [],
    customers: [],
    suppliers: [],
    expenses: [],
    employees: [],
    branches: [],
    notifications: [],
    adjustments: [],
    transfers: [],
    campaigns: [],
    settings: {
      businessName: '',
      tagline: '',
      currency: 'PKR',
      taxRate: 18,           // GST %
      taxLabel: 'GST',
      invoicePrefix: 'INV-',
      invoiceNext: 1042,
      receiptFooter: 'Thank you for shopping with us.',
      nav: 'c',
      font: 1,
      lowStockThreshold: 8,
      logoMark: 'S',
    },
    flags: { demoLoaded: false, onboarded: false },
    pos: { cart: [], held: [] },
    seq: 2000,
  };
  const nextId = (p) => (State.seq += 1);

  function daysAgo(n, hour) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(hour == null ? int(9, 20) : hour, int(0, 59), 0, 0);
    return d.toISOString();
  }
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtDateTime = (iso) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const timeAgo = (iso) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };

  /* ── Branches ────────────────────────────────────────── */
  const BRANCHES = [
    { id: 'B1', name: 'Lahore — MM Alam Road', city: 'Lahore', manager: 'Ayesha Rahman', phone: '+92 42 3577 0011' },
    { id: 'B2', name: 'Karachi — Dolmen Clifton', city: 'Karachi', manager: 'Bilal Sheikh', phone: '+92 21 3580 0022' },
    { id: 'B3', name: 'Islamabad — Centaurus Mall', city: 'Islamabad', manager: 'Fatima Noor', phone: '+92 51 260 0033' },
  ];

  /* ── Products (Pakistani market) ─────────────────────── */
  const PRODUCT_SEED = [
    { name: 'Khaadi Cotton Kurti — Ivory', brand: 'Khaadi', cat: 'Women', sub: 'Kurti', cost: 1450, retail: 2890, wholesale: 2100, sizes: ['XS', 'S', 'M', 'L', 'XL'], colours: ['Ivory', 'Black', 'Olive'], season: 'Summer Lawn', img: IMG.kameez, reorder: 10 },
    { name: 'Gul Ahmed Linen Shirt — White', brand: 'Gul Ahmed', cat: 'Men', sub: 'Shirts', cost: 1680, retail: 3490, wholesale: 2600, sizes: ['S', 'M', 'L', 'XL', 'XXL'], colours: ['White', 'Sky', 'Charcoal'], season: 'All Season', img: IMG.shirt, reorder: 8 },
    { name: 'Alkaram Lawn 3-Piece — Noor', brand: 'Alkaram', cat: 'Unstitched', sub: 'Lawn', cost: 2200, retail: 4550, wholesale: 3400, sizes: ['Unstitched'], colours: ['Teal', 'Maroon', 'Ivory'], season: 'Summer Lawn', img: IMG.fabric, reorder: 12 },
    { name: 'Sapphire Pret Kurti — Onyx', brand: 'Sapphire', cat: 'Women', sub: 'Kurti', cost: 1980, retail: 3990, wholesale: 2950, sizes: ['XS', 'S', 'M', 'L', 'XL'], colours: ['Onyx', 'Blush', 'Navy'], season: 'Pret', img: IMG.dress, reorder: 8 },
    { name: 'Outfitters Chino Trousers — Stone', brand: 'Outfitters', cat: 'Men', sub: 'Trousers', cost: 1150, retail: 2490, wholesale: 1800, sizes: ['28', '30', '32', '34', '36'], colours: ['Stone', 'Navy', 'Black'], season: 'All Season', img: IMG.trousers, reorder: 8 },
    { name: 'J. Classic Kameez Shalwar — White', brand: 'J.', cat: 'Men', sub: 'Shalwar Kameez', cost: 2650, retail: 5490, wholesale: 4100, sizes: ['S', 'M', 'L', 'XL'], colours: ['White', 'Cream', 'Black'], season: 'All Season', img: IMG.shirt, reorder: 6 },
    { name: 'ChenOne Wool Coat — Camel', brand: 'ChenOne', cat: 'Women', sub: 'Outerwear', cost: 6800, retail: 13900, wholesale: 10500, sizes: ['S', 'M', 'L'], colours: ['Camel', 'Charcoal'], season: 'Winter', img: IMG.dress, reorder: 4 },
    { name: 'Nishat Linen Dupatta — Rose', brand: 'Nishat Linen', cat: 'Accessories', sub: 'Dupatta', cost: 780, retail: 1650, wholesale: 1200, sizes: ['One Size'], colours: ['Rose', 'Ivory', 'Slate'], season: 'All Season', img: IMG.fabric, reorder: 10 },
    { name: 'Bata Formal Derby — Black', brand: 'Bata', cat: 'Footwear', sub: 'Formal', cost: 3200, retail: 6500, wholesale: 4900, sizes: ['40', '41', '42', '43', '44'], colours: ['Black', 'Tan'], season: 'All Season', img: IMG.sneakers, reorder: 5 },
    { name: 'Servis Court Sneaker — White', brand: 'Servis', cat: 'Footwear', sub: 'Casual', cost: 2450, retail: 4990, wholesale: 3700, sizes: ['39', '40', '41', '42', '43', '44'], colours: ['White', 'Grey'], season: 'All Season', img: IMG.sneakers, reorder: 6 },
    { name: 'Metro Slim Denim — Indigo', brand: 'Metro', cat: 'Men', sub: 'Jeans', cost: 1380, retail: 2990, wholesale: 2200, sizes: ['28', '30', '32', '34', '36'], colours: ['Indigo', 'Black'], season: 'All Season', img: IMG.trousers, reorder: 8 },
    { name: 'Khaasi Embroidered Waistcoat — Midnight', brand: 'Khaasi', cat: 'Men', sub: 'Waistcoat', cost: 2900, retail: 5990, wholesale: 4500, sizes: ['S', 'M', 'L', 'XL'], colours: ['Midnight', 'Ivory'], season: 'Festive', img: IMG.shirt, reorder: 5 },
    { name: 'Leena Rehman Party Dress — Noir', brand: 'Leena Rehman', cat: 'Women', sub: 'Evening', cost: 7400, retail: 15900, wholesale: 12000, sizes: ['XS', 'S', 'M', 'L'], colours: ['Noir', 'Burgundy'], season: 'Festive', img: IMG.dress, reorder: 4 },
    { name: 'HSY Classic Shirt — Sky Blue', brand: 'HSY', cat: 'Men', sub: 'Shirts', cost: 2100, retail: 4450, wholesale: 3300, sizes: ['S', 'M', 'L', 'XL', 'XXL'], colours: ['Sky', 'White', 'Lemon'], season: 'Summer', img: IMG.shirt, reorder: 7 },
    { name: 'Cotton County Kids Tee — Grey', brand: 'Cotton County', cat: 'Kids', sub: 'T-Shirts', cost: 420, retail: 990, wholesale: 700, sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'], colours: ['Grey', 'Navy', 'White'], season: 'All Season', img: IMG.dress, reorder: 10 },
    { name: 'Bonanza Silk Scarf — Charcoal', brand: 'Bonanza', cat: 'Accessories', sub: 'Scarves', cost: 640, retail: 1450, wholesale: 1050, sizes: ['One Size'], colours: ['Charcoal', 'Camel', 'Ivory'], season: 'Winter', img: IMG.fabric, reorder: 10 },
  ];

  function buildProducts() {
    return PRODUCT_SEED.map((p, i) => {
      const matrix = {};
      let total = 0;
      p.sizes.forEach((s) => {
        matrix[s] = {};
        p.colours.forEach((c) => {
          const q = rnd() < 0.28 ? 0 : int(1, 14);
          matrix[s][c] = q;
          total += q;
        });
      });
      return {
        id: 'P' + (101 + i),
        sku: 'SX-' + (1001 + i),
        barcode: '490' + String(100000 + i * 7919).slice(0, 6) + String(1000 + i),
        name: p.name, brand: p.brand, category: p.cat, subcategory: p.sub,
        fabric: p.cat === 'Unstitched' ? 'Lawn / Cotton' : pick(['Cotton', 'Linen Blend', 'Khaddar', 'Velvet', 'Denim', 'Wool Blend', 'Silk Blend']),
        cost: p.cost, retail: p.retail, wholesale: p.wholesale,
        sizes: p.sizes, colours: p.colours, season: p.season,
        stock: total, matrix, reorder: p.reorder,
        status: total === 0 ? 'Out of Stock' : total <= p.reorder ? 'Low Stock' : 'Active',
        image: p.img,
        branchStock: { B1: Math.round(total * 0.5), B2: Math.round(total * 0.3), B3: total - Math.round(total * 0.5) - Math.round(total * 0.3) },
        source: 'demo',
      };
    });
  }

  /* ── Customers ───────────────────────────────────────── */
  const CUSTOMER_SEED = [
    { name: 'Ayesha Khan', city: 'Lahore', tier: 'Gold', phone: '+92 300 1234567', spent: 184500, visits: 24 },
    { name: 'Bilal Ahmed', city: 'Lahore', tier: 'Silver', phone: '+92 321 9876543', spent: 62300, visits: 11 },
    { name: 'Mariam Sheikh', city: 'Karachi', tier: 'Platinum', phone: '+92 333 4567890', spent: 342800, visits: 41 },
    { name: 'Usman Tariq', city: 'Islamabad', tier: 'Silver', phone: '+92 345 2345678', spent: 54100, visits: 9 },
    { name: 'Fatima Zahra', city: 'Lahore', tier: 'Gold', phone: '+92 312 8765432', spent: 128900, visits: 19 },
    { name: 'Hassan Raza', city: 'Karachi', tier: 'Bronze', phone: '+92 301 5554433', spent: 21400, visits: 5 },
    { name: 'Sana Malik', city: 'Islamabad', tier: 'Gold', phone: '+92 300 6677889', spent: 98700, visits: 16 },
    { name: 'Imran Yousuf', city: 'Lahore', tier: 'Bronze', phone: '+92 334 1122334', spent: 15800, visits: 4 },
    { name: 'Zainab Abbas', city: 'Karachi', tier: 'Platinum', phone: '+92 321 9988776', spent: 276500, visits: 33 },
    { name: 'Omar Farooq', city: 'Islamabad', tier: 'Silver', phone: '+92 345 3344556', spent: 47200, visits: 8 },
    { name: 'Hina Aslam', city: 'Lahore', tier: 'Gold', phone: '+92 302 7788990', spent: 111300, visits: 17 },
    { name: 'Danish Ali', city: 'Karachi', tier: 'Bronze', phone: '+92 313 2233445', spent: 12600, visits: 3 },
  ];

  function buildCustomers() {
    return CUSTOMER_SEED.map((c, i) => ({
      id: 'C' + (201 + i),
      name: c.name, city: c.city, tier: c.tier,
      phone: c.phone,
      email: c.name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@example.com',
      spent: c.spent, visits: c.visits,
      points: Math.round(c.spent / 250),
      balance: rnd() < 0.25 ? int(2000, 18000) : 0,
      prefs: { sms: rnd() < 0.7, email: rnd() < 0.5, whatsapp: rnd() < 0.8 },
      joined: daysAgo(int(60, 700)),
      source: 'demo',
    }));
  }

  /* ── Suppliers ───────────────────────────────────────── */
  const SUPPLIER_SEED = [
    { name: 'Gul Ahmed Textile Mills', cat: 'Fabric & Apparel', contact: 'Tariq Mehmood', phone: '+92 42 3575 0100', balance: 286000 },
    { name: 'Khaadi (Pvt) Ltd', cat: 'Women\'s Ready-to-Wear', contact: 'Ammar K. Rasheed', phone: '+92 21 3455 0200', balance: 142500 },
    { name: 'Alkaram Studio', cat: 'Unstitched & Pret', contact: 'Sana Alvi', phone: '+92 42 3590 0300', balance: 96400 },
    { name: 'ChenOne Stores (Pvt) Ltd', cat: 'Fashion Retail Supply', contact: 'Nadia Chen', phone: '+92 42 111 004 004', balance: 218900 },
    { name: 'Bata Pakistan Ltd', cat: 'Footwear', contact: 'Peter R. D\'Souza', phone: '+92 21 3430 0500', balance: 67800 },
    { name: 'Servis Industries Ltd', cat: 'Footwear', contact: 'Omar Qureshi', phone: '+92 42 3630 0600', balance: 54100 },
    { name: 'Outfitters Brands', cat: 'Men\'s Casual', contact: 'Hira Taimur', phone: '+92 42 3580 0700', balance: 118200 },
    { name: 'Metro Cotton (Pvt) Ltd', cat: 'Denim & Bottoms', contact: 'Javed Iqbal', phone: '+92 42 3740 0800', balance: 43600 },
  ];

  function buildSuppliers() {
    return SUPPLIER_SEED.map((s, i) => ({
      id: 'S' + (301 + i),
      name: s.name, category: s.cat, contact: s.contact, phone: s.phone,
      email: 'accounts@' + s.name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12) + '.com.pk',
      balance: s.balance, paid: int(80000, 400000),
      city: pick(['Karachi', 'Lahore', 'Faisalabad', 'Sialkot']),
      leadTime: int(3, 14) + ' days',
      source: 'demo',
    }));
  }

  /* ── Sales ───────────────────────────────────────────── */
  const PAY_METHODS = ['Cash', 'Debit / Credit Card', 'JazzCash', 'EasyPaisa', 'Bank Transfer', 'Store Credit'];

  function buildSales(products) {
    const sales = [];
    for (let d = 29; d >= 0; d--) {
      const count = d === 0 ? int(2, 4) : int(1, 4);
      for (let k = 0; k < count; k++) {
        const items = [];
        const nItems = int(1, 3);
        for (let j = 0; j < nItems; j++) {
          const p = pick(products);
          const size = pick(p.sizes);
          const colour = pick(p.colours);
          const qty = 1;
          const price = rnd() < 0.12 ? Math.round(p.retail * 0.9) : p.retail;
          items.push({ id: p.id, name: p.name, sku: p.sku, size, colour, qty, price });
        }
        const subtotal = items.reduce((a, it) => a + it.price * it.qty, 0);
        const tax = Math.round(subtotal * 0.18);
        const discount = rnd() < 0.2 ? Math.round(subtotal * 0.05) : 0;
        const cust = pick(State.customers.length ? State.customers : [{ id: 'C201', name: 'Walk-in Customer', phone: '—' }]);
        sales.push({
          id: 'SO' + (nextId()),
          invoice: 'INV-' + (1001 + sales.length),
          date: daysAgo(d, int(10, 21)),
          branch: pick(BRANCHES).id,
          customer: cust.name, customerId: cust.id,
          items, subtotal, tax, discount,
          total: subtotal + tax - discount,
          payment: pick(PAY_METHODS),
          status: 'Completed',
          employee: pick(['Areeba Saleem', 'Danish Ali', 'Hira Taimur', 'Omar Farooq']),
          source: 'demo',
        });
      }
    }
    return sales;
  }

  /* ── Purchases ───────────────────────────────────────── */
  function buildPurchases(products) {
    const out = [];
    const statuses = ['Received', 'Received', 'Received', 'Partial', 'Ordered'];
    for (let d = 45; d >= 0; d -= int(2, 5)) {
      const sup = pick(State.suppliers);
      const items = [];
      const n = int(1, 3);
      for (let j = 0; j < n; j++) {
        const p = pick(products);
        const qty = int(10, 60);
        items.push({ id: p.id, name: p.name, sku: p.sku, qty, cost: p.cost });
      }
      const subtotal = items.reduce((a, it) => a + it.cost * it.qty, 0);
      out.push({
        id: 'PO' + nextId(),
        date: daysAgo(d),
        supplier: sup.name, supplierId: sup.id,
        items, subtotal, tax: Math.round(subtotal * 0.18),
        total: Math.round(subtotal * 1.18),
        status: pick(statuses),
        due: daysAgo(Math.max(-d, -14)),
        source: 'demo',
      });
    }
    return out;
  }

  /* ── Expenses ────────────────────────────────────────── */
  function buildExpenses() {
    const rows = [
      ['Store Rent — MM Alam', 'Rent', 385000, 0], ['Store Rent — Clifton', 'Rent', 460000, 1],
      ['Store Rent — Centaurus', 'Rent', 520000, 2], ['Staff Salaries', 'Payroll', 720000, 0],
      ['Electricity & Utilities', 'Utilities', 96500, 1], ['Marketing — Festive Campaign', 'Marketing', 145000, 2],
      ['Freight & Logistics', 'Logistics', 38200, 0], ['Packaging & Bags', 'Supplies', 21800, 1],
      ['POS Terminal Charges', 'Services', 12400, 2], ['Staff Salaries — Clifton', 'Payroll', 610000, 1],
      ['Staff Salaries — Centaurus', 'Payroll', 540000, 2], ['Interior Maintenance', 'Maintenance', 64000, 0],
    ];
    return rows.map((r, i) => ({
      id: 'EX' + (401 + i), name: r[0], category: r[1], amount: r[2],
      branch: 'B' + (r[3] + 1), date: daysAgo(int(1, 28)),
      source: 'demo',
    }));
  }

  /* ── Employees ───────────────────────────────────────── */
  const EMP_SEED = [
    { name: 'Areeba Saleem', role: 'Store Manager', branch: 'B1', salary: 95000 },
    { name: 'Danish Ali', role: 'Sales Associate', branch: 'B1', salary: 48000 },
    { name: 'Hira Taimur', role: 'Senior Stylist', branch: 'B1', salary: 62000 },
    { name: 'Omar Farooq', role: 'Cashier', branch: 'B1', salary: 42000 },
    { name: 'Zehra Naz', role: 'Store Manager', branch: 'B2', salary: 98000 },
    { name: 'Kamran Baloch', role: 'Sales Associate', branch: 'B2', salary: 46000 },
    { name: 'Mahnoor Anwar', role: 'Visual Merchandiser', branch: 'B2', salary: 70000 },
    { name: 'Saad Qureshi', role: 'Store Manager', branch: 'B3', salary: 96000 },
    { name: 'Rabab Imam', role: 'Sales Associate', branch: 'B3', salary: 47000 },
    { name: 'Taimur Fayyaz', role: 'Inventory Officer', branch: 'B3', salary: 58000 },
  ];
  function buildEmployees() {
    return EMP_SEED.map((e, i) => ({
      id: 'E' + (501 + i), name: e.name, role: e.role, branch: e.branch,
      salary: e.salary, phone: '+92 30' + int(0, 9) + ' ' + String(int(1000000, 9999999)),
      joined: daysAgo(int(120, 900)),
      attendance: { present: int(18, 26), leave: int(0, 3), absent: int(0, 2) },
      commission: int(2, 8) + '%',
      status: 'Active', source: 'demo',
    }));
  }

  /* ── Notifications ───────────────────────────────────── */
  function buildNotifications(products) {
    const low = products.filter((p) => p.stock <= p.reorder).sort((a, b) => a.stock - b.stock);
    const lowA = low[0] || [...products].sort((a, b) => a.stock - b.stock)[0];
    const lowB = low[1] || [...products].sort((a, b) => a.stock - b.stock)[1] || lowA;
    const ns = [];
    let t = 0;
    const add = (type, title, desc, read) => ns.push({ id: 'N' + (601 + t++), type, title, desc, time: daysAgo(0, int(8, 18)), read: !!read });
    add('Stock', 'Low stock — ' + lowA.name, 'Only ' + lowA.stock + ' units remain across all sizes. Reorder level is ' + lowA.reorder + '.', false);
    add('Stock', 'Stock check — ' + lowB.name, 'One or more size/colour combinations are at zero units.', false);
    add('Sales', 'Daily sales target reached', 'Lahore — MM Alam recorded PKR 182,400 in sales yesterday, 104% of target.', false);
    add('Purchase', 'Purchase order PO-2048 awaiting receipt', 'Gul Ahmed Textile Mills · 40 units · expected within 3 days.', false);
    add('Payment', 'Supplier payment due', 'Alkaram Studio invoice of PKR 96,400 is due in 5 days.', false);
    add('Payment', 'Customer credit outstanding', 'Hassan Raza carries a store-credit balance of PKR 12,400.', true);
    add('System', 'Sample dataset loaded', 'The sample Pakistani retail dataset is loaded for this workspace.', true);
    add('System', 'Nightly reconciliation completed', 'Stock counts reconciled across 3 branches. 2 minor variances flagged for review.', true);
    return ns;
  }

  /* ── Chart of accounts ───────────────────────────────── */
  const CHART = [
    ['1001', 'Cash on Hand', 'Asset'], ['1002', 'Bank — HBL Current', 'Asset'], ['1003', 'JazzCash Merchant', 'Asset'],
    ['1101', 'Accounts Receivable', 'Asset'], ['1201', 'Inventory', 'Asset'], ['1301', 'Store Fixtures & Equipment', 'Asset'],
    ['2001', 'Accounts Payable — Trade', 'Liability'], ['2002', 'GST Payable', 'Liability'], ['2101', 'Salaries Payable', 'Liability'],
    ['3001', 'Owner\'s Capital', 'Equity'], ['3002', 'Retained Earnings', 'Equity'],
    ['4001', 'Retail Sales', 'Revenue'], ['4002', 'Wholesale Sales', 'Revenue'], ['4003', 'Alteration & Tailoring Income', 'Revenue'],
    ['5001', 'Cost of Goods Sold', 'Expense'], ['6001', 'Rent Expense', 'Expense'], ['6002', 'Payroll Expense', 'Expense'],
    ['6003', 'Utilities Expense', 'Expense'], ['6004', 'Marketing Expense', 'Expense'], ['6005', 'Logistics Expense', 'Expense'],
  ];

  function buildJournal(sales, purchases, expenses) {
    const j = [];
    sales.slice(0, 24).forEach((s) => {
      j.push({ id: 'JE' + nextId(), date: s.date, memo: 'Sale ' + s.invoice, debit: [['1001', s.total]], credit: [['4001', s.subtotal], ['2002', s.tax]] });
    });
    purchases.slice(0, 12).forEach((p) => {
      j.push({ id: 'JE' + nextId(), date: p.date, memo: 'Purchase ' + p.id + ' — ' + p.supplier, debit: [['1201', p.subtotal], ['2002', p.tax]], credit: [['2001', p.total]] });
    });
    expenses.forEach((e) => {
      j.push({ id: 'JE' + nextId(), date: e.date, memo: e.name, debit: [[e.category === 'Rent' ? '6001' : e.category === 'Payroll' ? '6002' : e.category === 'Marketing' ? '6004' : e.category === 'Logistics' ? '6005' : '6003', e.amount]], credit: [['1002', e.amount]] });
    });
    return j;
  }

  /* ── Campaigns ───────────────────────────────────────── */
  function buildCampaigns() {
    return [
      { id: 'CP1', name: 'Festive Eid Collection Launch', type: 'Seasonal Sale', channel: 'In-store + SMS', discount: '15% off unstitched', start: daysAgo(21), end: daysAgo(-9), status: 'Active', spend: 85000, revenue: 412000, audience: 'Gold & Platinum members' },
      { id: 'CP2', name: 'Summer Lawn Early Access', type: 'Loyalty Program', channel: 'WhatsApp + Email', discount: 'PKR 500 off above PKR 5,000', start: daysAgo(48), end: daysAgo(12), status: 'Ended', spend: 32000, revenue: 268000, audience: 'All members' },
      { id: 'CP3', name: 'Winter Warmers — Outerwear', type: 'Discount Campaign', channel: 'In-store signage', discount: 'Bundle: coat + scarf PKR 14,999', start: daysAgo(-5), end: daysAgo(-30), status: 'Scheduled', spend: 18000, revenue: 0, audience: 'Islamabad & Lahore stores' },
    ];
  }

  /* ── Load / clear demo data ──────────────────────────── */
  /* Sample data. Records the user created or imported are kept. Locations are
     only created when explicitly requested (withBranches), never on sign-in. */
  function loadDemoData(opts) {
    const withBranches = !opts || opts.branches !== false;
    const userOnly = (k) => (State[k] || []).filter((x) => x.source !== 'demo');
    const demoProducts = buildProducts();
    State.branches = [...userOnly('branches'), ...(withBranches ? BRANCHES.map((b) => ({ ...b, source: 'demo' })) : [])];
    State.customers = [...userOnly('customers'), ...buildCustomers()];
    State.suppliers = [...userOnly('suppliers'), ...buildSuppliers()];
    State.products = [...userOnly('products'), ...demoProducts];
    State.sales = [...userOnly('sales'), ...buildSales(demoProducts)];
    State.purchases = [...userOnly('purchases'), ...buildPurchases(demoProducts)];
    State.expenses = [...userOnly('expenses'), ...buildExpenses()];
    State.employees = [...userOnly('employees'), ...buildEmployees()];
    State.notifications = [...userOnly('notifications'), ...buildNotifications(demoProducts)];
    State.journal = buildJournal(State.sales, State.purchases, State.expenses);
    State.campaigns = buildCampaigns();
    State.flags.demoLoaded = true;
    State.settings.businessName = State.settings.businessName || 'Servixa Fashion House';
    State.settings.tagline = State.settings.tagline || 'Premium apparel & lifestyle retail';
  }

  /* Adds the sample locations on explicit request. Returns false if already present. */
  function loadSampleLocations() {
    if (State.branches.some((b) => b.source === 'demo')) return false;
    State.branches = [...State.branches, ...BRANCHES.map((b) => ({ ...b, source: 'demo' }))];
    return true;
  }

  function clearDemoData() {
    const keep = (arr) => arr.filter((x) => x.source !== 'demo');
    ['products', 'sales', 'purchases', 'customers', 'suppliers', 'expenses', 'employees', 'branches', 'notifications'].forEach((k) => { State[k] = keep(State[k]); });
    State.journal = []; State.campaigns = [];
    State.flags.demoLoaded = false;
    State.pos = { cart: [], held: [] };
  }

  /* Seed a demo account so sign-in works immediately */
  State.accounts.push({ name: 'Demo Manager', business: 'Servixa Fashion House', username: 'demo', email: 'demo@servixa.pk', password: 'Servixa123' });

  /* Exports */
  window.SX = {
    State, PKR, PKR2, NUM, fmtDate, fmtDateTime, timeAgo, daysAgo, nextId,
    loadDemoData, clearDemoData, loadSampleLocations, CHART,
    PAY_METHODS,
  };
})();
