import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { hashPassword, setSessionCookie, sanitizeUser, randomId } from '@/lib/security';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const password = String(body.password || '');

  if (name.length < 2) return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  if (phone && phone.length !== 10) return NextResponse.json({ error: 'Mobile must be 10 digits.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });

  const store = readDb();
  if (store.users.some(u => u.email === email)) {
    return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
  }

  const user = {
    id: randomId('u'),
    name: name.slice(0, 80),
    email,
    phone,
    role: 'customer', /* Self-registration NEVER grants admin */
    pass: hashPassword(password),
    created_at: new Date().toISOString()
  };
  store.users.push(user);
  writeDb(store);

  await setSessionCookie(user);
  return NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
}
