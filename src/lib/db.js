import fs from 'fs';
import path from 'path';
import { createInitialStore } from './seed';
import { hashPassword, randomId } from './security';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function seedEnvAdmin(store) {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_SEED_PASSWORD;
  if (!email || !pw || pw.length < 8) return false;
  if (store.users.some(u => u.role === 'admin' || u.email === email)) return false;
  store.users.push({
    id: randomId('u'),
    name: process.env.ADMIN_SEED_NAME || 'Store Admin',
    email,
    phone: '',
    role: 'admin',
    pass: hashPassword(pw),
    created_at: new Date().toISOString()
  });
  return true;
}

export function readDb() {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    const fresh = createInitialStore();
    seedEnvAdmin(fresh);
    writeDb(fresh);
    return fresh;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8').replace(/^\uFEFF/, '');
  const store = JSON.parse(raw);
  if (seedEnvAdmin(store)) writeDb(store);
  return store;
}

export function writeDb(store) {
  ensureDir();
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function recalcProduct(p, categories) {
  const first = (p.variants || [])[0];
  if (first) {
    p.price = Number(first.price) || 0;
    p.mrp = Number(first.mrp) || 0;
    p.weight = first.label;
  }
  p.off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  p.stock = (p.variants || []).reduce((n, v) => n + (Number(v.stock) || 0), 0);
  if (categories) {
    p.categoryName = categories.find(c => c.slug === p.category)?.name || p.category;
  }
  return p;
}

export function evaluateCoupon(store, code, subtotal) {
  if (!code) return { coupon: null, discount: 0 };
  const clean = String(code).trim().toUpperCase();
  const found = (store.coupons || []).find(c => c.code.toUpperCase() === clean);
  if (!found) return { error: 'Invalid coupon code.' };
  if (found.active === false) return { error: `Coupon ${found.code} is currently disabled.` };
  if (subtotal < found.minSubtotal) {
    return { error: `Coupon ${found.code} requires a minimum order of ₹${found.minSubtotal}.` };
  }
  const discount = found.type === 'pct'
    ? Math.round(subtotal * found.value / 100)
    : Math.min(found.value, subtotal);
  return { coupon: found.code, type: found.type, value: found.value, discount };
}
