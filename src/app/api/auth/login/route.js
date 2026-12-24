import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import {
  verifyPassword, setSessionCookie, sanitizeUser,
  checkLoginLock, recordLoginFail, clearLoginFails
} from '@/lib/security';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const key = `${ip}:${email}`;

  const lockedSecs = checkLoginLock(key);
  if (lockedSecs) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${lockedSecs}s.` },
      { status: 429 }
    );
  }

  const store = readDb();
  const user = store.users.find(u => u.email === email);
  const ok = user ? verifyPassword(password, user.pass) : false;
  if (!ok) {
    recordLoginFail(key);
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  clearLoginFails(key);
  await setSessionCookie(user);
  return NextResponse.json({ user: sanitizeUser(user) });
}
