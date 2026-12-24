import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession, sanitizeUser } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = readDb();
  const session = await getSession();
  const hasAdmin = store.users.some(u => u.role === 'admin');
  if (!session) return NextResponse.json({ user: null, hasAdmin });
  const user = store.users.find(u => u.id === session.sub);
  return NextResponse.json({ user: sanitizeUser(user), hasAdmin });
}

export async function PATCH(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const user = store.users.find(u => u.id === session.sub);
  if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').replace(/\D/g, '');
  if (name.length >= 2) user.name = name.slice(0, 80);
  if (phone && phone.length !== 10) return NextResponse.json({ error: 'Mobile must be 10 digits.' }, { status: 400 });
  user.phone = phone;
  writeDb(store);
  return NextResponse.json({ user: sanitizeUser(user) });
}
