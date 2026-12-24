import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { hashPassword, setSessionCookie, sanitizeUser, randomId } from '@/lib/security';

export async function POST(req) {
  const store = readDb();
  if (store.users.some(u => u.role === 'admin')) {
    return NextResponse.json({ error: 'An admin account already exists. Please use Sign In.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const password = String(body.password || '');

  if (name.length < 2) return NextResponse.json({ error: 'Enter the admin name.' }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });

  const user = {
    id: randomId('u'),
    name: name.slice(0, 80),
    email,
    phone: phone.length === 10 ? phone : '',
    role: 'admin',
    pass: hashPassword(password),
    created_at: new Date().toISOString()
  };
  store.users.push(user);
  writeDb(store);

  await setSessionCookie(user);
  return NextResponse.json({ user: sanitizeUser(user), hasAdmin: true }, { status: 201 });
}
