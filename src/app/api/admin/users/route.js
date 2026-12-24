import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession, sanitizeUser } from '@/lib/security';

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  if (body.userId === session.sub) {
    return NextResponse.json({ error: 'You cannot change your own role.' }, { status: 400 });
  }
  const role = body.role === 'admin' ? 'admin' : 'customer';
  const store = readDb();
  const user = store.users.find(u => u.id === body.userId);
  if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  user.role = role;
  writeDb(store);
  return NextResponse.json({ user: sanitizeUser(user) });
}
