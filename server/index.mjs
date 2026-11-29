
import { supabase, supabaseAuth, supabaseConfigured } from './supabase.mjs';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { URL } from 'node:url';
import { canAccess, canSeePayment, roleCanAccessRoute } from './security.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const envPath = path.join(root, '.env');

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const RESTAURANT_ID = 'fd01f016-eaac-42c4-81fa-fcc082d7bcee';
const port = Number(process.env.PORT || 4174);
const isProduction = process.env.NODE_ENV === 'production';
const dataMode = process.env.DATA_MODE || (isProduction ? 'supabase' : 'demo');
const authMode = process.env.AUTH_MODE || (isProduction ? 'supabase' : 'demo');
const sessionSecret = process.env.SESSION_SECRET || (isProduction ? '' : 'local-development-session-secret-change-me');

if (isProduction && dataMode === 'supabase' && !supabaseConfigured) {
  throw new Error('Supabase URL, anon key, and service-role key are required in production');
}

if (isProduction && authMode === 'supabase' && sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must be at least 32 characters in production');
}

const sessions = new Map();
const auditLog = [];
const waiterRequests = [];
const demoTables = Array.from({ length: 8 }, (_, i) => ({
  id: crypto.randomUUID(), table_number: `T-${String(i + 1).padStart(2, '0')}`,
  zone: i < 4 ? 'Main room' : 'Terrace', active: true,
  qr_secret: crypto.randomBytes(24).toString('hex')
}));

const orders = [{
  id: 'LH-2048',
  table: 'T-07',
  tableSessionId: 'demo-table-T-07',
  items: [
    { name: 'Cured Salmon', qty: 1 },
    { name: 'Charred Sea Bass', qty: 1 }
  ],
  total: 1920,
  status: 'preparing',
  note: 'Sea bass sauce on the side.',
  createdAt: new Date().toISOString()
}];

const menu = [
  { id: 'm1', name: 'Heirloom Tomato', category: 'Starters', price: 420, description: 'Stracciatella, basil oil, aged balsamic, toasted sourdough.', available: true },
  { id: 'm2', name: 'Cured Salmon', category: 'Starters', price: 680, description: 'Citrus crème fraîche, fennel pollen, rye tuile, dill.', available: true },
  { id: 'm3', name: 'Wild Mushroom', category: 'Starters', price: 560, description: 'Forest mushrooms, smoked potato, truffle jus, chive.', available: true },
  { id: 'm4', name: 'Charred Sea Bass', category: 'Main Course', price: 1240, description: 'Saffron beurre blanc, baby leeks, preserved lemon, herbs.', available: true },
  { id: 'm5', name: 'Black Garlic Chicken', category: 'Main Course', price: 1080, description: 'Jus gras, confit potato, baby carrots, tarragon.', available: true },
  { id: 'm6', name: 'Truffle Tagliolini', category: 'Main Course', price: 980, description: 'Hand-cut pasta, parmesan fondue, black truffle, parsley.', available: true },
  { id: 'm7', name: 'Pear & Tonka', category: 'Desserts', price: 520, description: 'Poached pear, tonka sabayon, almond crumble, vanilla gelato.', available: true },
  { id: 'm8', name: 'Dark Chocolate', category: 'Desserts', price: 540, description: '70% cacao crémeux, salted caramel, cocoa nib tuile.', available: true },
  { id: 'm9', name: 'Citrus Spritz', category: 'Beverages', price: 340, description: 'Blood orange, elderflower, tonic, rosemary, zero proof.', available: true }
];

const demoMenuImages = {
  m1: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=85',
  m2: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=85',
  m3: 'https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?auto=format&fit=crop&w=900&q=85',
  m4: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85',
  m5: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=85',
  m6: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=85',
  m7: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=900&q=85',
  m8: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=85',
  m9: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85'
};

let demoUsers = [
  makeDemoUser('waiter', process.env.DEMO_WAITER_EMAIL, process.env.DEMO_WAITER_PASSWORD),
  makeDemoUser('kitchen', process.env.DEMO_KITCHEN_EMAIL, process.env.DEMO_KITCHEN_PASSWORD),
  makeDemoUser('manager', process.env.DEMO_MANAGER_EMAIL, process.env.DEMO_MANAGER_PASSWORD),
  makeDemoUser('cashier', process.env.DEMO_CASHIER_EMAIL, process.env.DEMO_CASHIER_PASSWORD),
  makeDemoUser('admin', process.env.DEMO_ADMIN_EMAIL, process.env.DEMO_ADMIN_PASSWORD)
].filter(Boolean);

function makeDemoUser(role, email, password) {
  if (!email || !password || password.startsWith('replace-with-')) return null;

  const salt = crypto.randomBytes(16).toString('hex');

  return {
    id: crypto.randomUUID(),
    fullName: email.split('@')[0],
    active: true,
    email: email.toLowerCase(),
    role,
    restaurantId: RESTAURANT_ID,
    passwordHash: hashPassword(password, salt),
    salt
  };
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password, user) {
  return crypto.timingSafeEqual(
    Buffer.from(hashPassword(password, user.salt), 'hex'),
    Buffer.from(user.passwordHash, 'hex')
  );
}

function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function sealSession(payload) {
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash('sha256').update(sessionSecret).digest();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

function openSession(value) {
  try {
    const raw = Buffer.from(value || '', 'base64url');
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = crypto.createHash('sha256').update(sessionSecret).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const payload = JSON.parse(Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]).toString('utf8'));
    if (!payload?.user?.id || !payload?.csrf || Number(payload.expiresAt) < Date.now()) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

async function databaseStaffProfile(userId) {
  const { data, error } = await supabase
    .from('staff_profiles')
    .select('id, restaurant_id, full_name, role, active')
    .eq('id', userId)
    .eq('restaurant_id', RESTAURANT_ID)
    .maybeSingle();

  if (error) throw error;
  if (!data || !data.active) return null;
  return {
    id: data.id,
    email: null,
    role: data.role,
    restaurantId: data.restaurant_id,
    fullName: data.full_name
  };
}

function parseCookies(req) {
  return Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .filter(Boolean)
      .map(pair => {
        const i = pair.indexOf('=');
        return [
          pair.slice(0, i).trim(),
          decodeURIComponent(pair.slice(i + 1))
        ];
      })
  );
}

function send(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra
  });

  res.end(JSON.stringify(body));
}

function html(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    ...extra
  });

  res.end(body);
}

function setCookie(name, value, options = {}) {
  const bits = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'SameSite=Lax'
  ];

  if (options.httpOnly) bits.push('HttpOnly');
  if (isProduction) bits.push('Secure');
  if (options.maxAge !== undefined) bits.push(`Max-Age=${options.maxAge}`);

  return bits.join('; ');
}

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https://images.unsplash.com https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' data: https://images.unsplash.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; script-src 'self'; script-src-attr 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'"
  );
}

function audit(actor, action, target, meta = {}) {
  const event = {
    id: randomToken(10),
    actorId: actor?.id || 'anonymous',
    actorRole: actor?.role || 'public',
    action,
    target,
    meta,
    createdAt: new Date().toISOString()
  };
  auditLog.push(event);

  if (dataMode === 'supabase') {
    supabase.from('audit_logs').insert({
      restaurant_id: RESTAURANT_ID,
      actor_id: /^[0-9a-f-]{36}$/i.test(String(event.actorId)) ? event.actorId : null,
      actor_role: event.actorRole,
      action: event.action,
      target: event.target,
      meta: event.meta,
      created_at: event.createdAt
    }).then(({ error }) => {
      if (error) console.error('Audit log write failed:', error);
    }).catch(error => console.error('Audit log write failed:', error));
  }

  if (auditLog.length > 5000) auditLog.shift();
}

function rateLimit(req, key, max = 60) {
  const now = Date.now();
  const bucket = req._rate || (req._rate = {});

  bucket[key] = (bucket[key] || []).filter(x => x > now - 60000);

  if (bucket[key].length >= max) return false;

  bucket[key].push(now);
  return true;
}

async function readJson(req) {
  let body = '';

  for await (const chunk of req) {
    body += chunk;

    if (body.length > 256000) {
      throw new Error('payload_too_large');
    }
  }

  return body ? JSON.parse(body) : {};
}

function requireAuth(req, res) {
  if (req.staffSessionChecked) {
    if (!req.staffSession) {
      send(res, 401, { error: 'authentication_required' });
      return null;
    }
    return { ...req.staffSession.user, csrf: req.staffSession.csrf };
  }
  const sid = parseCookies(req).lumiere_sid;

  if (authMode === 'supabase') {
    const session = openSession(sid);

    if (!session) {
      send(res, 401, { error: 'authentication_required' });
      return null;
    }

    return { ...session.user, csrf: session.csrf };
  }

  const session = sid && sessions.get(sid);

  if (!session) {
    send(res, 401, { error: 'authentication_required' });
    return null;
  }

  if (session.expiresAt < Date.now()) {
    sessions.delete(sid);
    send(res, 401, { error: 'session_expired' });
    return null;
  }

  return session.user;
}

function requirePermission(req, res, permission) {
  const user = requireAuth(req, res);

  return user && canAccess(user.role, permission)
    ? user
    : (user ? (send(res, 403, { error: 'forbidden' }), null) : null);
}

function requireCsrf(req, res, session) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;

  const cookies = parseCookies(req);
  const token = req.headers['x-csrf-token'];
  const expected = session?.csrf || openSession(cookies.lumiere_sid)?.csrf;

  if (!token || token !== cookies.lumiere_csrf || token !== expected) {
    send(res, 403, { error: 'csrf_validation_failed' });
    return false;
  }

  return true;
}

/* SECURE CUSTOMER DINING SESSION VERIFICATION */

async function requireCustomerSession(req, res) {
  const token = req.headers['x-table-token'];

  if (!token || typeof token !== 'string' || token.length > 200) {
    send(res, 403, { error: 'valid_table_session_required' });
    return null;
  }

  if (dataMode === 'demo') {
    const table = demoTables.find(t => t.active && t.qr_secret === token);
    if (!table) { send(res, 403, { error: 'valid_table_session_required' }); return null; }
    return { id: `demo-table-${table.table_number}`, table: table.table_number,
      tableId: table.id, restaurantId: RESTAURANT_ID, role: 'customer' };
  }

  const tokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  try {
    const { data, error } = await supabase
      .from('dining_sessions')
      .select(`
        id,
        restaurant_id,
        table_id,
        status,
        restaurant_tables!inner (
          table_number,
          active
        )
      `)
      .eq('session_token_hash', tokenHash)
      .eq('restaurant_id', RESTAURANT_ID)
      .eq('status', 'open')
      .eq('restaurant_tables.active', true)
      .maybeSingle();

    if (error) {
      console.error('Customer session lookup failed:', error);
      send(res, 500, { error: 'session_verification_failed' });
      return null;
    }

    if (!data) {
      send(res, 403, { error: 'valid_table_session_required' });
      return null;
    }

    return {
      id: data.id,
      table: data.restaurant_tables.table_number,
      tableId: data.table_id,
      restaurantId: data.restaurant_id,
      role: 'customer'
    };
  } catch (error) {
    console.error('Customer session error:', error);
    send(res, 500, { error: 'session_verification_failed' });
    return null;
  }
}

function safeOrder(order, includePayment = false) {
  const clean = {
    id: order.id,
    table: order.table,
    items: order.items,
    status: order.status,
    note: order.note,
    createdAt: order.createdAt,
    total: order.total,
    paymentStatus: order.paymentStatus || 'unpaid'
  };

  if (includePayment) {
    clean.paymentMethod = order.paymentMethod || null;
    clean.paymentStatus = order.paymentStatus || 'unpaid';
  }

  return clean;
}

function publicMenu() {
  return menu
    .filter(x => x.available)
    .map(({ id, name, category, price }) => ({ id, name, category, price }));
}

function tableBills() {
  return demoTables.filter(t => t.active).map(({ table_number: table }) => {
    const tableOrders = orders.filter(
      o => o.table === table && o.paymentStatus !== 'paid'
    );

    const lines = [];

    tableOrders.forEach(order => {
      order.items.forEach(item => {
        const found = menu.find(m => m.name === item.name);
        const unitPrice = Number(item.unitPrice || found?.price || 0);
        const quantity = Number(item.qty || item.quantity || 0);

        lines.push({
          name: item.name,
          quantity,
          unitPrice,
          subtotal: unitPrice * quantity,
          orderId: order.id
        });
      });
    });

    const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0);
    const discount = subtotal >= 1800 ? Math.round(subtotal * 0.1) : 0;
    const tax = Math.round((subtotal - discount) * 0.05);

    return {
      table,
      orders: tableOrders.map(o => safeOrder(o, false)),
      lines,
      subtotal,
      discount,
      tax,
      total: subtotal - discount + tax,
      status: lines.length ? 'Occupied' : 'Available'
    };
  });
}

function minorToMajor(value) {
  return Number(value || 0) / 100;
}

function dbOrderQuery() {
  return supabase
    .from('orders')
    .select(`
      id,
      order_number,
      status,
      subtotal_minor,
      discount_minor,
      tax_minor,
      tip_minor,
      total_minor,
      special_instructions,
      created_at,
      updated_at,
      session_id,
      order_items (
        id,
        menu_item_id,
        item_name_snapshot,
        unit_price_minor,
        quantity,
        customization,
        special_instructions
      ),
      dining_sessions!inner (
        restaurant_tables!inner (table_number)
      ),
      payments (provider, status, amount_minor, provider_payment_id)
    `)
    .eq('restaurant_id', RESTAURANT_ID);
}

function mapDbOrder(row, includePayment = false) {
  const paidPayment = (row.payments || []).find(payment => payment.status === 'paid');
  const table = row.dining_sessions?.restaurant_tables?.table_number || 'Unknown';
  const clean = {
    id: row.order_number || row.id,
    table,
    items: (row.order_items || []).map(item => ({
      id: item.menu_item_id,
      name: item.item_name_snapshot,
      qty: item.quantity,
      quantity: item.quantity,
      unitPrice: minorToMajor(item.unit_price_minor),
      note: item.special_instructions || ''
    })),
    status: row.status,
    note: row.special_instructions || '',
    createdAt: row.created_at,
    total: minorToMajor(row.total_minor),
    paymentStatus: paidPayment ? 'paid' : 'unpaid'
  };

  if (includePayment) {
    clean.paymentMethod = paidPayment?.provider === 'cash' ? 'Cash' : (paidPayment?.provider || null);
  }

  return clean;
}

async function ensureOpenDiningSession(table) {
  const { data: tableData, error: tableError } = await supabase
    .from('restaurant_tables')
    .select('id, restaurant_id, table_number, qr_secret')
    .eq('restaurant_id', RESTAURANT_ID)
    .eq('table_number', table)
    .eq('active', true)
    .maybeSingle();

  if (tableError || !tableData) throw new Error('table_not_found');

  const { data: existing, error: existingError } = await supabase
    .from('dining_sessions')
    .select('id')
    .eq('restaurant_id', RESTAURANT_ID)
    .eq('table_id', tableData.id)
    .eq('status', 'open')
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) return { ...existing, tableData };

  const tokenHash = crypto.createHash('sha256').update(tableData.qr_secret).digest('hex');
  const { data: created, error: createError } = await supabase
    .from('dining_sessions')
    .insert({
      restaurant_id: RESTAURANT_ID,
      table_id: tableData.id,
      session_token_hash: tokenHash,
      status: 'open'
    })
    .select('id')
    .single();

  if (createError || !created) throw createError || new Error('session_creation_failed');
  return { ...created, tableData };
}

async function dbOrdersForSession(sessionId) {
  const { data, error } = await dbOrderQuery()
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

async function dbOrderByPublicId(publicId) {
  const base = dbOrderQuery();
  const query = /^[0-9a-f-]{36}$/i.test(publicId)
    ? base.eq('id', publicId)
    : base.eq('order_number', publicId);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}

async function dbCreateOrder({ sessionId, table, items, specialInstructions, idempotencyKeyInput = null, takenBy = null }) {
  const menuIds = items.map(item => String(item.menuItemId || item.id || ''));
  const { data: menuRows, error: menuError } = await supabase
    .from('menu_items')
    .select('id, name, price_minor, available')
    .eq('restaurant_id', RESTAURANT_ID)
    .in('id', menuIds)
    .eq('available', true);

  if (menuError) throw menuError;
  const menuMap = new Map((menuRows || []).map(item => [item.id, item]));
  if (!items.length || items.length > 30) throw new Error('invalid_items');

  const normalized = items.map(item => {
    const id = String(item.menuItemId || item.id || '');
    const found = menuMap.get(id);
    const quantity = Number(item.quantity ?? item.qty);
    if (!found || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error('invalid_item');
    return { found, quantity };
  });

  const subtotal = normalized.reduce((sum, item) => sum + item.found.price_minor * item.quantity, 0);
  const discount = subtotal >= 180000 ? Math.round(subtotal * 0.1) : 0;
  const tax = Math.round((subtotal - discount) * 0.05);
  const total = subtotal - discount + tax;
  const orderNumber = `LH-${crypto.randomInt(1000, 10000)}`;
  const idempotencyKey = String(idempotencyKeyInput || randomToken(18));

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      restaurant_id: RESTAURANT_ID,
      session_id: sessionId,
      order_number: orderNumber,
      status: 'received',
      subtotal_minor: subtotal,
      discount_minor: discount,
      tax_minor: tax,
      tip_minor: 0,
      total_minor: total,
      special_instructions: String(specialInstructions || '').slice(0, 500),
      idempotency_key: idempotencyKey
    })
    .select('id, order_number')
    .single();

  if (orderError || !order) throw orderError || new Error('order_creation_failed');

  const { error: itemError } = await supabase.from('order_items').insert(
    normalized.map(({ found, quantity }) => ({
      order_id: order.id,
      menu_item_id: found.id,
      item_name_snapshot: found.name,
      unit_price_minor: found.price_minor,
      quantity,
      customization: {},
      special_instructions: ''
    }))
  );

  if (itemError) {
    await supabase.from('orders').delete().eq('id', order.id);
    throw itemError;
  }

  const { data: full, error: fullError } = await dbOrderQuery().eq('id', order.id).single();
  if (fullError || !full) throw fullError || new Error('order_reload_failed');
  return mapDbOrder(full, false);
}

async function dbTableBills() {
  const [{ data: tables, error: tableError }, { data: rows, error: orderError }] = await Promise.all([
    supabase.from('restaurant_tables').select('table_number').eq('restaurant_id', RESTAURANT_ID).eq('active', true).order('table_number'),
    dbOrderQuery().order('created_at', { ascending: true })
  ]);
  if (tableError) throw tableError;
  if (orderError) throw orderError;

  const grouped = new Map();
  for (const row of rows || []) {
    const payment = (row.payments || []).find(item => item.status === 'paid');
    if (payment) continue;
    const mapped = mapDbOrder(row, false);
    if (!grouped.has(mapped.table)) grouped.set(mapped.table, []);
    grouped.get(mapped.table).push({ row, mapped });
  }

  return (tables || []).map(tableRow => {
    const table = tableRow.table_number;
    const entries = grouped.get(table) || [];
    const lines = entries.flatMap(({ mapped }) => mapped.items.map(item => ({
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.unitPrice * item.quantity,
      orderId: mapped.id
    })));
    const subtotal = Math.round(lines.reduce((sum, line) => sum + line.subtotal, 0));
    const discount = subtotal >= 1800 ? Math.round(subtotal * 0.1) : 0;
    const tax = Math.round((subtotal - discount) * 0.05);
    return {
      table,
      orders: entries.map(({ mapped }) => mapped),
      lines,
      subtotal,
      discount,
      tax,
      total: subtotal - discount + tax,
      status: lines.length ? 'Occupied' : 'Available'
    };
  });
}

async function ensureMenuCategory(name) {
  const { data: existing, error: lookupError } = await supabase
    .from('menu_categories')
    .select('id')
    .eq('restaurant_id', RESTAURANT_ID)
    .eq('name', name)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return existing.id;
  const { data: created, error: createError } = await supabase
    .from('menu_categories')
    .insert({ restaurant_id: RESTAURANT_ID, name, sort_order: 0 })
    .select('id')
    .single();
  if (createError || !created) throw createError || new Error('category_creation_failed');
  return created.id;
}

function mapDbMenuItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.menu_categories?.name || 'Uncategorized',
    price: minorToMajor(item.price_minor),
    description: item.description || '',
    available: item.available,
    image: item.image_url || null,
    tags: item.dietary_labels || []
  };
}

function normalizedImageValue(value) {
  return String(value || '').trim().slice(0, 240000);
}

function validImageValue(value) {
  return !value || /^https?:\/\/\S+$/i.test(value) || /^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(value);
}

function pageFor(pathname) {
  const assetMatch = pathname.match(/\/(app\.js|styles\.css)$/);

  if (assetMatch) return path.join(root, assetMatch[1]);

  const spa = [
    '/',
    '/menu',
    '/staff/login',
    '/customer/orders',
    '/customer/billing',
    '/staff/dashboard',
    '/kitchen',
    '/manager',
    '/cashier',
    '/admin'
  ];

  return path.join(root, spa.includes(pathname) ? 'index.html' : pathname.slice(1));
}

/* API ROUTES */

async function handleApi(req, res, url) {
  if (!rateLimit(req, req.socket.remoteAddress || 'local', 180)) {
    return send(res, 429, { error: 'rate_limited' });
  }

  const method = req.method;
  const p = url.pathname;

  /* SUPABASE MENU */

  if (method === 'GET' && p === '/api/menu') {
    if (dataMode === 'supabase') {
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name, description, price_minor, available, image_url, dietary_labels, menu_categories(name)')
        .eq('restaurant_id', RESTAURANT_ID)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Supabase menu error:', error);
        return send(res, 500, { error: 'Could not load menu' });
      }

      return send(res, 200, {
        items: data.map(item => ({
          id: item.id,
          name: item.name,
          category: item.menu_categories?.name || 'Uncategorized',
          price: item.price_minor / 100,
          description: item.description || '',
          image: item.image_url || null,
          tags: item.dietary_labels || [],
          available: item.available !== false
        }))
      });
    }

    return send(res, 200, {
      items: menu.map(item => ({
        ...item,
        image: item.image || demoMenuImages[item.id] || null
      }))
    });
  }

  /* CREATE SECURE CUSTOMER SESSION */

  if (method === 'POST' && p === '/api/customer/session') {
    try {
      const body = await readJson(req);
      const table = String(body.table || '');
      let qrSecret = String(body.qrSecret || '');
      const localDevelopmentSession = !isProduction && !qrSecret;

      if (
        !/^T-\d{2,4}$/.test(table) ||
        (!localDevelopmentSession && !/^[a-f0-9]{32,128}$/i.test(qrSecret))
      ) {
        return send(res, 400, { error: 'invalid_table_credentials' });
      }

      if (dataMode === 'demo') {
        const row = demoTables.find(t => t.active && t.table_number === table);
        if (!row || (!localDevelopmentSession && qrSecret !== row.qr_secret)) {
          return send(res, 403, { error: 'invalid_table_credentials' });
        }
        return send(res, 201, { session: { id: `demo-table-${table}`, table, token: row.qr_secret } });
      }

      const { data: tableData, error: tableError } = await supabase
        .from('restaurant_tables')
        .select('id, restaurant_id, table_number, qr_secret, active')
        .eq('restaurant_id', RESTAURANT_ID)
        .eq('table_number', table)
        .eq('active', true)
        .maybeSingle();

      if (tableError) {
        console.error('Table lookup failed:', tableError);
        return send(res, 500, { error: 'table_lookup_failed' });
      }

      if (!tableData || !tableData.qr_secret) {
        return send(res, 403, { error: 'invalid_table_credentials' });
      }

      if (!localDevelopmentSession) {
        const supplied = Buffer.from(qrSecret, 'hex');
        const stored = Buffer.from(tableData.qr_secret, 'hex');

        if (
          supplied.length !== stored.length ||
          !crypto.timingSafeEqual(supplied, stored)
        ) {
          return send(res, 403, { error: 'invalid_table_credentials' });
        }
      } else {
        // Direct localhost table URLs remain convenient for development.
        // Production always requires the QR bearer secret.
        qrSecret = tableData.qr_secret;
      }

      // The QR secret is the table's bearer token. All guests at one table
      // join the same open dining session so additional orders share one bill.
      const token = qrSecret;
      const tokenHash = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

      const { data: existingSession, error: existingSessionError } = await supabase
        .from('dining_sessions')
        .select('id')
        .eq('restaurant_id', tableData.restaurant_id)
        .eq('table_id', tableData.id)
        .eq('status', 'open')
        .maybeSingle();

      if (existingSessionError) {
        console.error('Open session lookup failed:', existingSessionError);
        return send(res, 500, { error: 'could_not_load_session' });
      }

      let session = existingSession;
      let sessionError = null;

      if (!session) {
        const created = await supabase
          .from('dining_sessions')
          .insert({
            restaurant_id: tableData.restaurant_id,
            table_id: tableData.id,
            session_token_hash: tokenHash,
            status: 'open'
          })
          .select('id')
          .single();
        session = created.data;
        sessionError = created.error;
      }

      if (sessionError || !session) {
        console.error('Session creation failed:', sessionError);
        return send(res, 500, { error: 'could_not_create_session' });
      }

      return send(res, 201, {
        session: {
          id: session.id,
          token,
          table: tableData.table_number
        }
      });
    } catch (error) {
      console.error('Session API error:', error);
      return send(res, 400, { error: 'invalid_session_request' });
    }
  }

  /* STAFF LOGIN */

  if (method === 'POST' && p === '/api/auth/login') {
    return readJson(req).then(async body => {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (authMode === 'supabase') {
        if (!supabaseAuth) return send(res, 503, { error: 'auth_not_configured' });

        const { data: authData, error: authError } = await supabaseAuth.auth.signInWithPassword({
          email,
          password
        });

        if (authError || !authData.user) {
          audit(null, 'auth.login.failed', email);
          return send(res, 401, { error: 'invalid_credentials' });
        }

        const profile = await databaseStaffProfile(authData.user.id);

        if (!profile) {
          audit(null, 'auth.login.staff_profile_missing', authData.user.id);
          return send(res, 403, { error: 'staff_profile_required' });
        }

        if (profile.role === 'admin' && String(body.twoFactorCode || '') !== String(process.env.ADMIN_2FA_CODE || process.env.DEMO_ADMIN_2FA || '')) {
          audit(profile, 'auth.login.2fa_failed', profile.id);
          return send(res, 401, { error: 'admin_two_factor_required' });
        }

        profile.email = authData.user.email || email;
        const csrf = randomToken(24);
        const session = sealSession({
          user: profile,
          csrf,
          expiresAt: Date.now() + 8 * 60 * 60 * 1000
        });

        audit(profile, 'auth.login.success', profile.id);

        return send(res, 200, {
          user: { id: profile.id, email: profile.email, role: profile.role },
          csrfToken: csrf
        }, {
          'Set-Cookie': [
            setCookie('lumiere_sid', session, { httpOnly: true, maxAge: 8 * 60 * 60 }),
            setCookie('lumiere_csrf', csrf, { maxAge: 8 * 60 * 60 })
          ]
        });
      }

      const user = demoUsers.find(x => x.email === email);

      if (!user || user.active === false || !verifyPassword(password, user)) {
        audit(null, 'auth.login.failed', email);
        return send(res, 401, { error: 'invalid_credentials' });
      }

      if (
        user.role === 'admin' &&
        String(body.twoFactorCode || '') !== String(process.env.DEMO_ADMIN_2FA || '')
      ) {
        audit(user, 'auth.login.2fa_failed', user.id);
        return send(res, 401, { error: 'admin_two_factor_required' });
      }

      const sid = randomToken();
      const csrf = randomToken(24);

      sessions.set(sid, {
        user,
        csrf,
        expiresAt: Date.now() + 8 * 60 * 60 * 1000
      });

      audit(user, 'auth.login.success', user.id);

      return send(
        res,
        200,
        {
          user: { id: user.id, email: user.email, role: user.role },
          csrfToken: csrf
        },
        {
          'Set-Cookie': [
            setCookie('lumiere_sid', sid, { httpOnly: true, maxAge: 8 * 60 * 60 }),
            setCookie('lumiere_csrf', csrf, { maxAge: 8 * 60 * 60 })
          ]
        }
      );
    }).catch(() => send(res, 400, { error: 'invalid_json' }));
  }

  if (method === 'GET' && p === '/api/auth/me') {
    const user = requireAuth(req, res);

    return user && send(res, 200, {
      user: { id: user.id, email: user.email, role: user.role }
    });
  }

  if (method === 'POST' && p === '/api/auth/logout') {
    const user = requireAuth(req, res);
    if (!user) return;

    const session = sessions.get(parseCookies(req).lumiere_sid);

    if (!requireCsrf(req, res, session)) return;

    sessions.delete(parseCookies(req).lumiere_sid);
    audit(user, 'auth.logout', user.id);

    return send(res, 200, { ok: true }, {
      'Set-Cookie': [
        setCookie('lumiere_sid', '', { httpOnly: true, maxAge: 0 }),
        setCookie('lumiere_csrf', '', { maxAge: 0 })
      ]
    });
  }

  /* CUSTOMER ORDERS */

  if (method === 'GET' && p === '/api/customer/orders') {
    const guest = await requireCustomerSession(req, res);
    if (!guest) return;

    if (dataMode === 'supabase') {
      try {
        const rows = await dbOrdersForSession(guest.id);
        return send(res, 200, { orders: rows.map(row => mapDbOrder(row, false)) });
      } catch (error) {
        console.error('Customer order lookup failed:', error);
        return send(res, 500, { error: 'orders_lookup_failed' });
      }
    }

    return send(res, 200, {
      orders: orders
        .filter(o => o.tableSessionId === guest.id)
        .map(o => safeOrder(o, false))
    });
  }

  if (method === 'POST' && p === '/api/customer/orders') {
    const guest = await requireCustomerSession(req, res);
    if (!guest) return;

    return readJson(req).then(async body => {
      if (dataMode === 'supabase') {
        try {
          const order = await dbCreateOrder({
            sessionId: guest.id,
            table: guest.table,
            items: Array.isArray(body.items) ? body.items : [],
            specialInstructions: body.specialInstructions,
            idempotencyKeyInput: req.headers['x-idempotency-key']
          });
          audit(guest, 'customer.order.created', order.id, { table: guest.table });
          return send(res, 201, { order });
        } catch (error) {
          console.error('Customer order creation failed:', error);
          return send(res, 422, { error: 'invalid_order' });
        }
      }

      const items = Array.isArray(body.items) ? body.items : [];

      if (!items.length || items.length > 30) {
        return send(res, 422, { error: 'invalid_items' });
      }

      const total = items.reduce((sum, item) => {
        const found = menu.find(m => m.id === item.menuItemId && m.available);
        const qty = Number(item.quantity);

        if (!found || !Number.isInteger(qty) || qty < 1 || qty > 20) {
          throw new Error('invalid_item');
        }

        return sum + found.price * qty;
      }, 0);

      const id = `LH-${Math.floor(1000 + Math.random() * 8999)}`;

      const order = {
        id,
        table: guest.table,
        tableSessionId: guest.id,
        items: items.map(item => {
          const found = menu.find(m => m.id === item.menuItemId);

          return {
            name: found.name,
            qty: Number(item.quantity),
            unitPrice: found.price
          };
        }),
        total,
        status: 'received',
        paymentMethod: null,
        paymentStatus: 'unpaid',
        note: String(body.specialInstructions || '').slice(0, 500),
        createdAt: new Date().toISOString()
      };

      orders.unshift(order);
      audit(guest, 'customer.order.created', order.id, { table: guest.table });

      return send(res, 201, { order: safeOrder(order, false) });
    }).catch(() => send(res, 422, { error: 'invalid_order' }));
  }

  /* STAFF ORDERS */

  if (method === 'POST' && p === '/api/staff/orders') {
    const user = requirePermission(req, res, 'staff:orders:update');
    if (!user) return;

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(async body => {
      if (dataMode === 'supabase') {
        try {
          const table = String(body.table || '').trim().toUpperCase();
          if (!/^T-\d{2,4}$/.test(table)) return send(res, 422, { error: 'invalid_staff_order' });
          const diningSession = await ensureOpenDiningSession(table);
          const order = await dbCreateOrder({
            sessionId: diningSession.id,
            table,
            items: Array.isArray(body.items) ? body.items : [],
            specialInstructions: body.specialInstructions,
            idempotencyKeyInput: req.headers['x-idempotency-key'],
            takenBy: user.id
          });
          audit(user, 'staff.order.created_for_table', order.id, { table });
          return send(res, 201, { order });
        } catch (error) {
          console.error('Staff order creation failed:', error);
          return send(res, 422, { error: 'invalid_staff_order' });
        }
      }

      const table = String(body.table || '').trim().toUpperCase();
      const items = Array.isArray(body.items) ? body.items : [];

      if (!demoTables.some(t => t.active && t.table_number === table) || !items.length || items.length > 30) {
        return send(res, 422, { error: 'invalid_staff_order' });
      }

      const total = items.reduce((sum, item) => {
        const found = menu.find(m => m.id === item.id && m.available);
        const qty = Number(item.qty);

        if (!found || !Number.isInteger(qty) || qty < 1 || qty > 20) {
          throw new Error('invalid_item');
        }

        return sum + found.price * qty;
      }, 0);

      const id = `LH-${Math.floor(1000 + Math.random() * 8999)}`;

      const order = {
        id,
        table,
        tableSessionId: `demo-table-${table}`,
        items: items.map(item => {
          const found = menu.find(m => m.id === item.id);

          return {
            name: found.name,
            qty: Number(item.qty),
            unitPrice: found.price
          };
        }),
        total,
        status: 'received',
        paymentMethod: null,
        paymentStatus: 'unpaid',
        note: String(body.specialInstructions || '').slice(0, 500),
        createdAt: new Date().toISOString(),
        takenBy: user.id
      };

      orders.unshift(order);
      audit(user, 'staff.order.created_for_table', order.id, { table });

      return send(res, 201, { order: safeOrder(order, false) });
    }).catch(() => send(res, 422, { error: 'invalid_staff_order' }));
  }

  /* CUSTOMER BILLING */

  if (method === 'GET' && p === '/api/customer/billing') {
    const guest = await requireCustomerSession(req, res);
    if (!guest) return;

    if (dataMode === 'supabase') {
      try {
        const rows = await dbOrdersForSession(guest.id);
        return send(res, 200, {
          table: guest.table,
          orders: rows.map(row => mapDbOrder(row, true)),
          paymentProvider: 'server_verified_gateway'
        });
      } catch (error) {
        console.error('Customer billing lookup failed:', error);
        return send(res, 500, { error: 'billing_lookup_failed' });
      }
    }

    return send(res, 200, {
      table: guest.table,
      orders: orders
        .filter(o => o.tableSessionId === guest.id)
        .map(o => safeOrder(o, true)),
      paymentProvider: 'server_verified_gateway'
    });
  }

  if (method === 'POST' && p === '/api/customer/billing/checkout') {
    const guest = await requireCustomerSession(req, res);
    if (!guest) return;

    return readJson(req).then(async body => {
      const paymentMethod = String(body.paymentMethod || '');

      if (!['UPI', 'Card', 'Cash', 'Wallet'].includes(paymentMethod)) {
        return send(res, 422, { error: 'invalid_payment_method' });
      }

      if (dataMode === 'supabase') {
        // Customer checkout only creates a payment-intent state. Cash is
        // finalized by an authorized cashier/manager after physical payment;
        // digital methods require a verified gateway webhook.
        return send(res, 202, {
          status: paymentMethod === 'Cash' ? 'cash_pending_cashier' : 'payment_pending_verification',
          table: guest.table,
          paymentMethod
        });
      }

      const mine = orders.filter(
        o => o.tableSessionId === guest.id && o.paymentStatus !== 'paid'
      );

      if (!mine.length) return send(res, 409, { error: 'no_open_bill' });

      if (paymentMethod !== 'Cash') {
        return send(res, 202, {
          status: 'payment_pending_verification',
          table: guest.table,
          paymentMethod
        });
      }

      mine.forEach(order => {
        order.paymentMethod = paymentMethod;
        order.paymentStatus = 'paid';
        order.status = 'served';
      });

      audit(guest, 'customer.billing.paid', guest.table, {
        paymentMethod,
        total: mine.reduce((sum, o) => sum + o.total, 0)
      });

      return send(res, 200, {
        status: 'paid',
        table: guest.table,
        paymentMethod
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* WAITER REQUESTS */

  if (method === 'POST' && p === '/api/customer/waiter-requests') {
    const guest = await requireCustomerSession(req, res);
    if (!guest) return;

    return readJson(req).then(async body => {
      const type = String(body.type || '').trim().slice(0, 80);

      const allowed = [
        'Waiter assistance',
        'Water',
        'Additional cutlery',
        'Napkins',
        'Menu assistance',
        'Something else'
      ];

      if (!allowed.includes(type)) {
        return send(res, 422, { error: 'invalid_request_type' });
      }

      if (dataMode === 'supabase') {
        const { data: existing, error: existingError } = await supabase
          .from('waiter_requests')
          .select('id')
          .eq('restaurant_id', RESTAURANT_ID)
          .eq('session_id', guest.id)
          .eq('request_type', type)
          .eq('status', 'open')
          .maybeSingle();
        if (existingError) return send(res, 500, { error: 'request_lookup_failed' });
        if (existing) return send(res, 409, { error: 'request_already_open' });

        const { data: created, error: createError } = await supabase.from('waiter_requests').insert({
          restaurant_id: RESTAURANT_ID,
          session_id: guest.id,
          request_type: type,
          status: 'open'
        }).select('id, request_type, status').single();
        if (createError || !created) return send(res, 500, { error: 'request_creation_failed' });
        audit(guest, 'customer.waiter_request.created', created.id, { type });
        return send(res, 201, { request: { id: created.id, type: created.request_type, status: created.status } });
      }

      if (
        waiterRequests.some(
          r => r.tableSessionId === guest.id && r.type === type && r.status === 'open'
        )
      ) {
        return send(res, 409, { error: 'request_already_open' });
      }

      const request = {
        id: randomToken(12),
        table: guest.table,
        tableSessionId: guest.id,
        type,
        status: 'open',
        createdAt: new Date().toISOString()
      };

      waiterRequests.unshift(request);
      audit(guest, 'customer.waiter_request.created', request.id, { type });

      return send(res, 201, {
        request: {
          id: request.id,
          type: request.type,
          status: request.status
        }
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* STAFF REQUESTS */

  if (method === 'GET' && p === '/api/staff/requests') {
    const user = requirePermission(req, res, 'staff:requests:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      const { data, error } = await supabase
        .from('waiter_requests')
        .select('id, request_type, status, created_at, dining_sessions!inner(restaurant_tables!inner(table_number))')
        .eq('restaurant_id', RESTAURANT_ID)
        .order('created_at', { ascending: false });
      if (error) return send(res, 500, { error: 'request_lookup_failed' });
      return send(res, 200, {
        requests: (data || []).map(item => ({
          id: item.id,
          table: item.dining_sessions?.restaurant_tables?.table_number || 'Unknown',
          type: item.request_type,
          status: item.status,
          createdAt: item.created_at
        }))
      });
    }

    return send(res, 200, {
      requests: waiterRequests.map(({ table, type, status, createdAt, id }) => ({
        id,
        table,
        type,
        status,
        createdAt
      }))
    });
  }

  if (method === 'POST' && /^\/api\/staff\/requests\/[^/]+\/complete$/.test(p)) {
    const user = requirePermission(req, res, 'staff:requests:update');
    if (!user) return;

    const id = p.split('/')[4];

    if (dataMode === 'supabase') {
      const session = sessions.get(parseCookies(req).lumiere_sid);
      if (!requireCsrf(req, res, session)) return;
      const { data, error } = await supabase.from('waiter_requests').update({
        status: 'complete',
        completed_at: new Date().toISOString()
      }).eq('id', id).eq('restaurant_id', RESTAURANT_ID).select('id').maybeSingle();
      if (error) return send(res, 500, { error: 'request_update_failed' });
      if (!data) return send(res, 404, { error: 'not_found' });
      audit(user, 'staff.waiter_request.completed', id);
      return send(res, 200, { ok: true });
    }

    const request = waiterRequests.find(x => x.id === id);

    if (!request) return send(res, 404, { error: 'not_found' });

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    request.status = 'complete';
    request.completedAt = new Date().toISOString();

    audit(user, 'staff.waiter_request.completed', id);

    return send(res, 200, { ok: true });
  }

  /* STAFF ORDER LIST */

  if (method === 'GET' && p === '/api/staff/orders') {
    const user = requirePermission(req, res, 'staff:orders:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      try {
        const { data, error } = await dbOrderQuery().order('created_at', { ascending: false });
        if (error) throw error;
        return send(res, 200, {
          orders: (data || []).map(order => mapDbOrder(order, canSeePayment(user.role)))
        });
      } catch (error) {
        console.error('Staff order lookup failed:', error);
        return send(res, 500, { error: 'orders_lookup_failed' });
      }
    }

    return send(res, 200, {
      orders: orders.map(o => safeOrder(o, canSeePayment(user.role)))
    });
  }

  if (method === 'POST' && /^\/api\/staff\/orders\/[^/]+\/status$/.test(p)) {
    const user = requirePermission(req, res, 'staff:orders:update');
    if (!user) return;

    const id = p.split('/')[4];

    if (dataMode === 'supabase') {
      const session = sessions.get(parseCookies(req).lumiere_sid);
      if (!requireCsrf(req, res, session)) return;
      return readJson(req).then(async body => {
        const allowed = ['received', 'confirmed', 'preparing', 'ready', 'served'];
        const status = String(body.status || '');
        if (!allowed.includes(status)) return send(res, 422, { error: 'invalid_status' });
        try {
          const existing = await dbOrderByPublicId(id);
          if (!existing) return send(res, 404, { error: 'not_found' });
          const { data, error } = await supabase
            .from('orders')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', existing.id)
            .eq('restaurant_id', RESTAURANT_ID)
            .select('id, order_number, status')
            .single();
          if (error) throw error;
          audit(user, 'staff.order.status_changed', id, { status });
          return send(res, 200, { order: { id: data.order_number || data.id, status: data.status } });
        } catch (error) {
          console.error('Staff order status update failed:', error);
          return send(res, 500, { error: 'order_status_update_failed' });
        }
      }).catch(() => send(res, 422, { error: 'invalid_json' }));
    }

    const order = orders.find(x => x.id === id);

    if (!order) return send(res, 404, { error: 'not_found' });

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(body => {
      const allowed = ['received', 'confirmed', 'preparing', 'ready', 'served'];
      const status = String(body.status || '');

      if (!allowed.includes(status)) {
        return send(res, 422, { error: 'invalid_status' });
      }

      order.status = status;
      audit(user, 'staff.order.status_changed', id, { status });

      return send(res, 200, {
        order: safeOrder(order, canSeePayment(user.role))
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* KITCHEN */

  if (method === 'GET' && p === '/api/kitchen/orders') {
    const user = requirePermission(req, res, 'kitchen:orders:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      try {
        const { data, error } = await dbOrderQuery().order('created_at', { ascending: false });
        if (error) throw error;
        return send(res, 200, {
          orders: (data || []).map(order => {
            const clean = mapDbOrder(order, false);
            return { id: clean.id, table: clean.table, items: clean.items, status: clean.status, note: clean.note, createdAt: clean.createdAt };
          })
        });
      } catch (error) {
        console.error('Kitchen order lookup failed:', error);
        return send(res, 500, { error: 'orders_lookup_failed' });
      }
    }

    return send(res, 200, {
      orders: orders.map(o => ({
        id: o.id,
        table: o.table,
        items: o.items,
        status: o.status,
        note: o.note,
        createdAt: o.createdAt
      }))
    });
  }

  if (method === 'POST' && /^\/api\/kitchen\/orders\/[^/]+\/status$/.test(p)) {
    const user = requirePermission(req, res, 'kitchen:orders:update');
    if (!user) return;

    const id = p.split('/')[4];

    if (dataMode === 'supabase') {
      const session = sessions.get(parseCookies(req).lumiere_sid);
      if (!requireCsrf(req, res, session)) return;
      return readJson(req).then(async body => {
        const allowed = ['confirmed', 'preparing', 'ready'];
        const status = String(body.status || '');
        if (!allowed.includes(status)) return send(res, 422, { error: 'invalid_kitchen_status' });
        try {
          const existing = await dbOrderByPublicId(id);
          if (!existing) return send(res, 404, { error: 'not_found' });
          const { data, error } = await supabase
            .from('orders')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', existing.id)
            .eq('restaurant_id', RESTAURANT_ID)
            .select('id, order_number, status')
            .single();
          if (error) throw error;
          audit(user, 'kitchen.order.status_changed', id, { status });
          return send(res, 200, { order: { id: data.order_number || data.id, status: data.status } });
        } catch (error) {
          console.error('Kitchen order status update failed:', error);
          return send(res, 500, { error: 'order_status_update_failed' });
        }
      }).catch(() => send(res, 422, { error: 'invalid_json' }));
    }

    const order = orders.find(x => x.id === id);

    if (!order) return send(res, 404, { error: 'not_found' });

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(body => {
      const allowed = ['confirmed', 'preparing', 'ready'];
      const status = String(body.status || '');

      if (!allowed.includes(status)) {
        return send(res, 422, { error: 'invalid_kitchen_status' });
      }

      order.status = status;
      audit(user, 'kitchen.order.status_changed', id, { status });

      return send(res, 200, {
        order: { id: order.id, status: order.status }
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* MANAGER OPERATIONS */

  if (method === 'GET' && p === '/api/manager/ops') {
    const user = requirePermission(req, res, 'manager:ops:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      const [{ count: openOrders, error: orderError }, { count: openRequests, error: requestError }, { data: audit, error: auditError }] = await Promise.all([
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', RESTAURANT_ID).not('status', 'in', '(served,cancelled)'),
        supabase.from('waiter_requests').select('id', { count: 'exact', head: true }).eq('restaurant_id', RESTAURANT_ID).eq('status', 'open'),
        supabase.from('audit_logs').select('id, actor_id, actor_role, action, target, meta, created_at').eq('restaurant_id', RESTAURANT_ID).order('created_at', { ascending: false }).limit(50)
      ]);
      if (orderError || requestError || auditError) return send(res, 500, { error: 'operations_lookup_failed' });
      return send(res, 200, { openOrders: openOrders || 0, openRequests: openRequests || 0, audit: audit || [] });
    }

    return send(res, 200, {
      openOrders: orders.filter(x => x.status !== 'served').length,
      openRequests: waiterRequests.filter(x => x.status === 'open').length,
      audit: auditLog.slice(-50)
    });
  }

  if (method === 'GET' && p === '/api/manager/tables') {
    const user = requirePermission(req, res, 'manager:billing:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      try {
        return send(res, 200, { tables: await dbTableBills() });
      } catch (error) {
        console.error('Table bill lookup failed:', error);
        return send(res, 500, { error: 'table_bills_lookup_failed' });
      }
    }

    return send(res, 200, { tables: tableBills() });
  }

  if (method === 'POST' && /^\/api\/manager\/tables\/T-\d{2,4}\/checkout$/.test(p)) {
    const user = requirePermission(req, res, 'manager:billing:checkout');
    if (!user) return;

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    const table = p.split('/')[4];

    return readJson(req).then(async body => {
      const paymentMethod = String(body.paymentMethod || '');

      if (!['UPI', 'Card', 'Cash', 'Wallet'].includes(paymentMethod)) {
        return send(res, 422, { error: 'invalid_payment_method' });
      }

      if (user.role === 'cashier' && paymentMethod !== 'Cash') {
        return send(res, 403, { error: 'cashier_cash_only' });
      }

      if (dataMode === 'supabase') {
        if (paymentMethod !== 'Cash') {
          return send(res, 202, {
            status: 'payment_pending_verification',
            table,
            paymentMethod
          });
        }

        try {
          const bills = await dbTableBills();
          const bill = bills.find(item => item.table === table);
          if (!bill?.orders?.length) return send(res, 409, { error: 'no_open_bill' });

          for (const order of bill.orders) {
            const internal = await dbOrderByPublicId(order.id);
            if (!internal) continue;
            const alreadyPaid = (internal.payments || []).some(payment => payment.status === 'paid');
            if (alreadyPaid) continue;
            const { error: paymentError } = await supabase.from('payments').insert({
              order_id: internal.id,
              provider: 'cash',
              status: 'paid',
              amount_minor: internal.total_minor,
              verified_at: new Date().toISOString()
            });
            if (paymentError) throw paymentError;
            const { error: orderError } = await supabase.from('orders').update({
              status: 'served',
              updated_at: new Date().toISOString()
            }).eq('id', internal.id).eq('restaurant_id', RESTAURANT_ID);
            if (orderError) throw orderError;
          }

          const { data: tableRow } = await supabase.from('restaurant_tables').select('id').eq('restaurant_id', RESTAURANT_ID).eq('table_number', table).maybeSingle();
          if (tableRow) await supabase.from('dining_sessions').update({ status: 'closed', closed_at: new Date().toISOString() }).eq('restaurant_id', RESTAURANT_ID).eq('table_id', tableRow.id).eq('status', 'open');
          audit(user, 'manager.billing.paid', table, { paymentMethod, total: bill.total });
          return send(res, 200, { status: 'paid', table, paymentMethod });
        } catch (error) {
          console.error('Table checkout failed:', error);
          return send(res, 500, { error: 'checkout_failed' });
        }
      }

      const mine = orders.filter(
        o => o.table === table && o.paymentStatus !== 'paid'
      );

      if (!mine.length) return send(res, 409, { error: 'no_open_bill' });

      if (paymentMethod !== 'Cash') {
        return send(res, 202, {
          status: 'payment_pending_verification',
          table,
          paymentMethod
        });
      }

      mine.forEach(order => {
        order.paymentMethod = paymentMethod;
        order.paymentStatus = 'paid';
        order.status = 'served';
      });

      audit(user, 'manager.billing.paid', table, {
        paymentMethod,
        total: mine.reduce((sum, o) => sum + o.total, 0)
      });

      return send(res, 200, {
        status: 'paid',
        table,
        paymentMethod
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* ADMIN AUDIT */

  if (method === 'GET' && p === '/api/admin/audit') {
    const user = requirePermission(req, res, 'admin:audit:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      const { data, error } = await supabase.from('audit_logs').select('id, actor_id, actor_role, action, target, meta, created_at').eq('restaurant_id', RESTAURANT_ID).order('created_at', { ascending: false }).limit(200);
      if (error) return send(res, 500, { error: 'audit_lookup_failed' });
      return send(res, 200, { events: data || [] });
    }

    return send(res, 200, { events: auditLog.slice(-200) });
  }

  /* ADMIN STAFF CREATION */

  if (method === 'GET' && p === '/api/admin/staff') {
    const user = requirePermission(req, res, 'admin:staff:read');
    if (!user) return;
    if (dataMode === 'supabase' || authMode === 'supabase') {
      const { data, error } = await supabase.from('staff_profiles')
        .select('id, full_name, role, active').eq('restaurant_id', RESTAURANT_ID).order('created_at');
      if (error) return send(res, 500, { error: 'staff_lookup_failed' });
      return send(res, 200, { staff: data.map(p => ({ id: p.id, fullName: p.full_name, role: p.role, active: p.active })) });
    }
    return send(res, 200, { staff: demoUsers.map(({ id, fullName, role, active }) => ({ id, fullName, role, active })) });
  }

  if (method === 'PUT' && /^\/api\/admin\/staff\/[^/]+$/.test(p)) {
    const user = requirePermission(req, res, 'admin:staff:write');
    if (!user || !requireCsrf(req, res, req.staffSession)) return;
    const id = p.split('/')[4];
    const body = await readJson(req).catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 422, { error: 'invalid_staff_account' });
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const { role, active } = body;
    if (!fullName || fullName.length > 120 || typeof active !== 'boolean' ||
        !['waiter','kitchen','cashier','manager','admin'].includes(role)) {
      return send(res, 422, { error: 'invalid_staff_account' });
    }
    if (id === user.id && (role !== user.role || !active)) {
      return send(res, 403, { error: 'cannot_change_own_access' });
    }
    let updated;
    if (dataMode === 'supabase' || authMode === 'supabase') {
      const { data, error } = await supabase.from('staff_profiles').update({ full_name: fullName, role, active })
        .eq('id', id).eq('restaurant_id', RESTAURANT_ID).select('id, full_name, role, active').maybeSingle();
      if (error) return send(res, 500, { error: 'staff_update_failed' });
      if (data) updated = { id: data.id, fullName: data.full_name, role: data.role, active: data.active };
    } else {
      const found = demoUsers.find(x => x.id === id);
      if (found) {
        if (found.role !== role || found.active !== active) {
          for (const [sid, session] of sessions) if (session.user.id === id) sessions.delete(sid);
        }
        Object.assign(found, { fullName, role, active });
        updated = { id, fullName, role, active };
      }
    }
    if (!updated) return send(res, 404, { error: 'staff_not_found' });
    audit(user, 'admin.staff.updated', id, { fullName, role, active });
    return send(res, 200, { user: updated });
  }

  if (method === 'POST' && p === '/api/admin/staff') {
    const user = requirePermission(req, res, 'admin:staff:write');
    if (!user) return;

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(async body => {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const role = String(body.role || '');
      const fullName = String(body.fullName || email.split('@')[0]).trim();

      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        password.length < 12 || !fullName || fullName.length > 120 ||
        !['waiter', 'kitchen', 'cashier', 'manager', 'admin'].includes(role)
      ) {
        return send(res, 422, { error: 'invalid_staff_account' });
      }

      if (dataMode === 'supabase' || authMode === 'supabase') {
        const { data: createdAuth, error: authError } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true
        });
        if (authError || !createdAuth.user) {
          const duplicate = String(authError?.message || '').toLowerCase().includes('already');
          return send(res, duplicate ? 409 : 422, { error: duplicate ? 'staff_account_exists' : 'invalid_staff_account' });
        }

        const { data: profile, error: profileError } = await supabase.from('staff_profiles').insert({
          id: createdAuth.user.id,
          restaurant_id: RESTAURANT_ID,
          full_name: fullName,
          role,
          active: true
        }).select('id, role').single();

        if (profileError || !profile) {
          await supabase.auth.admin.deleteUser(createdAuth.user.id);
          console.error('Staff profile creation failed:', profileError);
          return send(res, 500, { error: 'staff_profile_creation_failed' });
        }

        audit(user, 'admin.staff.created', profile.id, { email, role });
        return send(res, 201, { user: { id: profile.id, email, role } });
      }

      if (demoUsers.some(x => x.email === email)) {
        return send(res, 409, { error: 'staff_account_exists' });
      }

      const created = makeDemoUser(role, email, password);

      if (!created) return send(res, 422, { error: 'invalid_staff_account' });

      created.fullName = fullName;
      demoUsers.push(created);
      audit(user, 'admin.staff.created', created.id, { email, role });

      return send(res, 201, {
        user: {
          id: created.id,
          email: created.email,
          role: created.role
        }
      });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* ADMIN MENU */

  if (method === 'GET' && p === '/api/staff/tables') {
    const user = requireAuth(req, res);
    if (!user) return;
    if (!['waiter','manager','cashier','admin'].includes(user.role)) return send(res, 403, { error: 'forbidden' });
    if (dataMode === 'supabase') {
      const { data, error } = await supabase.from('restaurant_tables').select('id, table_number, zone, active')
        .eq('restaurant_id', RESTAURANT_ID).eq('active', true).order('table_number');
      if (error) return send(res, 500, { error: 'table_lookup_failed' });
      return send(res, 200, { tables: data });
    }
    return send(res, 200, { tables: demoTables.filter(t => t.active).map(({ qr_secret, ...t }) => t) });
  }

  if (method === 'POST' && p === '/api/admin/tables') {
    const user = requirePermission(req, res, 'admin:tables:write');
    if (!user || !requireCsrf(req, res, req.staffSession)) return;
    const body = await readJson(req).catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 422, { error: 'invalid_table' });
    const number = String(body.tableNumber || '').trim().replace(/^T-/i, '');
    const zone = typeof body.zone === 'string' ? body.zone.trim() : '';
    if (!/^\d{1,4}$/.test(number) || Number(number) < 1 || zone.length > 80) {
      return send(res, 422, { error: 'invalid_table' });
    }
    const tableNumber = `T-${String(Number(number)).padStart(2, '0')}`;
    const row = { table_number: tableNumber, zone, active: true, qr_secret: crypto.randomBytes(24).toString('hex') };
    let created;
    if (dataMode === 'supabase') {
      const { data, error } = await supabase.from('restaurant_tables')
        .insert({ ...row, restaurant_id: RESTAURANT_ID }).select('id, table_number, zone, active, qr_secret').single();
      if (error) return send(res, error.code === '23505' ? 409 : 500,
        { error: error.code === '23505' ? 'table_exists' : 'table_creation_failed' });
      created = data;
    } else {
      if (demoTables.some(t => t.table_number === tableNumber)) return send(res, 409, { error: 'table_exists' });
      created = { id: crypto.randomUUID(), ...row };
      demoTables.push(created);
    }
    audit(user, 'admin.table.created', created.id, { tableNumber, zone });
    return send(res, 201, { table: created });
  }

  if (method === 'GET' && p === '/api/admin/tables') {
    const user = requirePermission(req, res, 'admin:tables:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      const { data, error } = await supabase
        .from('restaurant_tables')
        .select('id, table_number, zone, active, qr_secret')
        .eq('restaurant_id', RESTAURANT_ID)
        .order('table_number');
      if (error) return send(res, 500, { error: 'table_lookup_failed' });
      return send(res, 200, { tables: data || [] });
    }

    return send(res, 200, {
      tables: demoTables
    });
  }

  if (method === 'GET' && p === '/api/admin/menu') {
    const user = requirePermission(req, res, 'admin:menu:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name, description, price_minor, available, image_url, dietary_labels, menu_categories(name)')
        .eq('restaurant_id', RESTAURANT_ID)
        .order('created_at', { ascending: true });
      if (error) return send(res, 500, { error: 'menu_lookup_failed' });
      return send(res, 200, { items: (data || []).map(mapDbMenuItem) });
    }

    return send(res, 200, {
      items: menu.map(item => ({
        ...item,
        image: item.image || demoMenuImages[item.id] || null
      }))
    });
  }

  if (method === 'POST' && p === '/api/admin/menu') {
    const user = requirePermission(req, res, 'admin:menu:write');
    if (!user) return;

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(async body => {
      const name = String(body.name || '').trim();
      const price = Number(body.price);
      const category = String(body.category || '').trim();
      const description = String(body.description || '').trim().slice(0, 300);
      const imageUrl = normalizedImageValue(body.imageUrl);

      if (
        !name ||
        !category ||
        !Number.isInteger(price) ||
        price < 0 ||
        name.length > 120 ||
        !validImageValue(imageUrl)
      ) {
        return send(res, 422, { error: 'invalid_menu_item' });
      }

      if (dataMode === 'supabase') {
        try {
          const categoryId = await ensureMenuCategory(category);
          const { data: created, error } = await supabase.from('menu_items').insert({
            restaurant_id: RESTAURANT_ID,
            category_id: categoryId,
            name,
            description,
            price_minor: price * 100,
            available: body.available !== false,
            image_url: imageUrl || null,
            dietary_labels: Array.isArray(body.tags) ? body.tags.slice(0, 10).map(String) : []
          }).select('id, name, description, price_minor, available, image_url, dietary_labels, menu_categories(name)').single();
          if (error || !created) throw error || new Error('menu_creation_failed');
          const item = mapDbMenuItem(created);
          audit(user, 'admin.menu.created', item.id, { name });
          return send(res, 201, { item });
        } catch (error) {
          console.error('Menu creation failed:', error);
          return send(res, 500, { error: 'menu_creation_failed' });
        }
      }

      const item = {
        id: randomToken(10),
        name,
        category,
        price,
        description,
        available: body.available !== false,
        image: imageUrl || null
      };

      menu.push(item);
      audit(user, 'admin.menu.created', item.id, { name });

      return send(res, 201, { item });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  if (method === 'PUT' && /^\/api\/admin\/menu\/[^/]+$/.test(p)) {
    const user = requirePermission(req, res, 'admin:menu:write');
    if (!user) return;

    const id = p.split('/')[4];

    if (dataMode === 'supabase') {
      const session = sessions.get(parseCookies(req).lumiere_sid);
      if (!requireCsrf(req, res, session)) return;
      return readJson(req).then(async body => {
        const name = String(body.name || '').trim();
        const price = Number(body.price);
        const category = String(body.category || '').trim();
        const description = String(body.description || '').trim().slice(0, 300);
        const imageUrl = normalizedImageValue(body.imageUrl);
        if (!name || !category || !Number.isInteger(price) || price < 0 || name.length > 120 || !validImageValue(imageUrl)) return send(res, 422, { error: 'invalid_menu_item' });
        try {
          const categoryId = await ensureMenuCategory(category);
          const menuUpdate = {
            category_id: categoryId,
            name,
            description,
            price_minor: price * 100,
            available: body.available !== false,
            updated_at: new Date().toISOString()
          };
          if (body.imageUrl !== undefined) menuUpdate.image_url = imageUrl || null;
          if (Array.isArray(body.tags)) menuUpdate.dietary_labels = body.tags.slice(0, 10).map(String);
          const { data: updated, error } = await supabase.from('menu_items').update(menuUpdate).eq('id', id).eq('restaurant_id', RESTAURANT_ID).select('id, name, description, price_minor, available, image_url, dietary_labels, menu_categories(name)').maybeSingle();
          if (error) throw error;
          if (!updated) return send(res, 404, { error: 'menu_item_not_found' });
          const item = mapDbMenuItem(updated);
          audit(user, 'admin.menu.updated', id, { name });
          return send(res, 200, { item });
        } catch (error) {
          console.error('Menu update failed:', error);
          return send(res, 500, { error: 'menu_update_failed' });
        }
      }).catch(() => send(res, 422, { error: 'invalid_json' }));
    }

    const item = menu.find(x => x.id === id);

    if (!item) return send(res, 404, { error: 'menu_item_not_found' });

    const session = sessions.get(parseCookies(req).lumiere_sid);
    if (!requireCsrf(req, res, session)) return;

    return readJson(req).then(body => {
      const name = String(body.name || '').trim();
      const price = Number(body.price);
      const category = String(body.category || '').trim();
      const description = String(body.description || '').trim().slice(0, 300);
      const imageUrl = normalizedImageValue(body.imageUrl);

      if (
        !name ||
        !category ||
        !Number.isInteger(price) ||
        price < 0 ||
        name.length > 120 ||
        !validImageValue(imageUrl)
      ) {
        return send(res, 422, { error: 'invalid_menu_item' });
      }

      Object.assign(item, {
        name,
        category,
        price,
        description,
        available: body.available !== false,
        ...(imageUrl ? {image:imageUrl} : {})
      });

      audit(user, 'admin.menu.updated', item.id, { name });

      return send(res, 200, { item });
    }).catch(() => send(res, 422, { error: 'invalid_json' }));
  }

  /* ADMIN ANALYTICS */

  if (method === 'GET' && p === '/api/admin/analytics') {
    const user = requirePermission(req, res, 'admin:analytics:read');
    if (!user) return;

    if (dataMode === 'supabase') {
      try {
        const { data: rows, error } = await dbOrderQuery();
        if (error) throw error;
        const paid = (rows || []).filter(row => (row.payments || []).some(payment => payment.status === 'paid'));
        const revenueMinor = paid.reduce((sum, row) => sum + Number(row.total_minor || 0), 0);
        const bills = await dbTableBills();
        const occupied = bills.filter(bill => bill.status === 'Occupied').length;
        return send(res, 200, {
          revenueMinor,
          totalOrders: paid.length,
          averageOrderMinor: paid.length ? Math.round(revenueMinor / paid.length) : 0,
          tableUtilization: bills.length ? Math.round((occupied / bills.length) * 100) : 0
        });
      } catch (error) {
        console.error('Analytics lookup failed:', error);
        return send(res, 500, { error: 'analytics_lookup_failed' });
      }
    }

    return send(res, 200, {
      revenueMinor: 1842000,
      totalOrders: 1842,
      averageOrderMinor: 1128,
      tableUtilization: 58
    });
  }

  return send(res, 404, { error: 'api_route_not_found' });
}

/* HTTP / VERCEL HANDLER */

async function requestHandler(req, res) {
  securityHeaders(res);

  const url = new URL(
    req.url,
    `http://${req.headers.host || 'localhost'}`
  );

  // Re-read access on every protected request; signed cookies must not retain an old role.
  const protectedPage = ['/staff/dashboard','/kitchen','/manager','/cashier','/admin'].includes(url.pathname);
  if (protectedPage || /^\/api\/(auth\/me|auth\/logout|admin|staff|kitchen|manager)(\/|$)/.test(url.pathname)) {
    req.staffSessionChecked = true;
    const sid = parseCookies(req).lumiere_sid;
    const session = authMode === 'supabase' ? openSession(sid) : sessions.get(sid);
    if (session && session.expiresAt > Date.now()) {
      try {
        const current = authMode === 'supabase' ? await databaseStaffProfile(session.user.id)
          : demoUsers.find(u => u.id === session.user.id && u.active !== false);
        if (current && current.role === session.user.role) {
          req.staffSession = { ...session, user: { ...session.user, ...current, email: session.user.email } };
        }
      } catch (_) { return send(res, 503, { error: 'session_verification_failed' }); }
    }
  }

  if (url.pathname.startsWith('/api/')) {
    try {
      return await handleApi(req, res, url);
    } catch (error) {
      console.error('Unhandled API error:', error);

      if (!res.headersSent) {
        return send(res, 500, { error: 'internal_server_error' });
      }

      return res.end();
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, { error: 'method_not_allowed' });
  }

  if ([
    '/staff/dashboard',
    '/kitchen',
    '/manager',
    '/cashier',
    '/admin'
  ].includes(url.pathname)) {
    const session = req.staffSession;

    if (!session || !roleCanAccessRoute(session.user.role, url.pathname)) {
      return res.writeHead(302, {
        Location: `/staff/login?returnTo=${encodeURIComponent(url.pathname)}`
      }).end();
    }
  }

  const file = pageFor(url.pathname);

  if (!file.startsWith(root)) {
    return html(res, 404, 'Not found');
  }

  fs.readFile(file, (err, data) => {
    if (err) return html(res, 404, 'Not found');

    const ext = path.extname(file);

    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json'
    };

    res.setHeader(
      'Content-Type',
      types[ext] || 'application/octet-stream'
    );

    res.end(data);
  });
}

if (process.env.VERCEL !== '1') {
  const server = http.createServer(requestHandler);
  server.listen(port, () => {
  console.log(`Lumière House secure server listening on http://localhost:${port}`);
  });
}

export { requestHandler };
