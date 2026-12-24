import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'suras_session';
const SESSION_TTL_SEC = 60 * 60 * 8; /* 8 hours */

/* Persistent fallback secret per server process if SESSION_SECRET is unset in dev */
const g = globalThis;
function getSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!g.__surasDevSecret) {
    g.__surasDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__surasDevSecret;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash: derived, algo: 'scrypt-64' };
}

export function verifyPassword(password, record) {
  if (!record?.salt || !record?.hash) return false;
  const candidate = crypto.scryptSync(String(password), record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

function signPayload(payloadB64) {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

export function createSessionToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC
  };
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${b64}.${signPayload(b64)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return null;
  const expected = signPayload(b64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (!data?.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(user) {
  const store = await cookies();
  const token = createSessionToken(user);
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.SECURE_COOKIES === 'true' || process.env.VERCEL === '1',
    path: '/',
    maxAge: SESSION_TTL_SEC
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

/* Simple in-memory login rate limiter (swap for Redis in multi-instance production) */
if (!g.__surasLoginAttempts) g.__surasLoginAttempts = new Map();
const MAX_FAILS = 5;
const LOCK_MS = 30 * 1000;

export function checkLoginLock(key) {
  const rec = g.__surasLoginAttempts.get(key);
  if (!rec) return null;
  if (rec.lockUntil && Date.now() < rec.lockUntil) {
    return Math.ceil((rec.lockUntil - Date.now()) / 1000);
  }
  return null;
}

export function recordLoginFail(key) {
  const rec = g.__surasLoginAttempts.get(key) || { count: 0, lockUntil: 0 };
  rec.count += 1;
  if (rec.count >= MAX_FAILS) {
    rec.count = 0;
    rec.lockUntil = Date.now() + LOCK_MS;
  }
  g.__surasLoginAttempts.set(key, rec);
}

export function clearLoginFails(key) {
  g.__surasLoginAttempts.delete(key);
}

export function luhnCheck(num) {
  const s = String(num || '').replace(/\D/g, '');
  if (s.length < 13 || s.length > 19) return false;
  let sum = 0, dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = +s[i];
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function cardBrand(num) {
  const s = String(num || '').replace(/\D/g, '');
  if (/^4/.test(s)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(s)) return 'Mastercard';
  if (/^(60|65|81|82|508)/.test(s)) return 'RuPay';
  if (/^3[47]/.test(s)) return 'Amex';
  return 'Card';
}

export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(String(signature || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function sanitizeUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role, created_at: u.created_at };
}

export function randomId(prefix = 'id') {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}
