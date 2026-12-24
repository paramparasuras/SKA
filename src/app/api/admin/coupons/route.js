import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession } from '@/lib/security';

export const dynamic = 'force-dynamic';

function cleanCode(val) {
  return String(val || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const store = readDb();
  return NextResponse.json({ coupons: store.coupons || [] });
}

export async function POST(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const code = cleanCode(body.code);
  const type = body.type === 'flat' ? 'flat' : 'pct';
  const value = Math.round(Number(body.value) || 0);
  const minSubtotal = Math.max(0, Math.round(Number(body.minSubtotal) || 0));
  const active = body.active !== false;

  if (code.length < 3) {
    return NextResponse.json({ error: 'Coupon code must be at least 3 letters/numbers.' }, { status: 400 });
  }
  if (value <= 0) {
    return NextResponse.json({ error: 'Discount value must be greater than 0.' }, { status: 400 });
  }
  if (type === 'pct' && value > 100) {
    return NextResponse.json({ error: 'Percentage discount cannot exceed 100%.' }, { status: 400 });
  }

  const store = readDb();
  if (!Array.isArray(store.coupons)) store.coupons = [];
  if (store.coupons.some(c => c.code.toUpperCase() === code)) {
    return NextResponse.json({ error: `Coupon "${code}" already exists.` }, { status: 409 });
  }

  const coupon = { code, type, value, minSubtotal, active };
  store.coupons.push(coupon);
  writeDb(store);
  return NextResponse.json({ coupon, coupons: store.coupons }, { status: 201 });
}

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const origCode = cleanCode(body.originalCode || body.code);
  const store = readDb();
  if (!Array.isArray(store.coupons)) store.coupons = [];
  const idx = store.coupons.findIndex(c => c.code.toUpperCase() === origCode);
  if (idx < 0) {
    return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 });
  }

  const existing = store.coupons[idx];
  const nextCode = body.code !== undefined ? cleanCode(body.code) : existing.code;
  if (nextCode.length < 3) {
    return NextResponse.json({ error: 'Coupon code must be at least 3 letters/numbers.' }, { status: 400 });
  }
  if (nextCode !== existing.code && store.coupons.some((c, i) => i !== idx && c.code.toUpperCase() === nextCode)) {
    return NextResponse.json({ error: `Coupon "${nextCode}" already exists.` }, { status: 409 });
  }

  const nextType = body.type !== undefined ? (body.type === 'flat' ? 'flat' : 'pct') : existing.type;
  const nextValue = body.value !== undefined ? Math.round(Number(body.value) || 0) : existing.value;
  if (nextValue <= 0) {
    return NextResponse.json({ error: 'Discount value must be greater than 0.' }, { status: 400 });
  }
  if (nextType === 'pct' && nextValue > 100) {
    return NextResponse.json({ error: 'Percentage discount cannot exceed 100%.' }, { status: 400 });
  }

  const updated = {
    code: nextCode,
    type: nextType,
    value: nextValue,
    minSubtotal: body.minSubtotal !== undefined ? Math.max(0, Math.round(Number(body.minSubtotal) || 0)) : existing.minSubtotal,
    active: body.active !== undefined ? Boolean(body.active) : (existing.active !== false)
  };
  store.coupons[idx] = updated;
  writeDb(store);
  return NextResponse.json({ coupon: updated, coupons: store.coupons });
}

export async function DELETE(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const url = new URL(req.url);
  const code = cleanCode(url.searchParams.get('code'));
  const store = readDb();
  if (!Array.isArray(store.coupons)) store.coupons = [];
  const before = store.coupons.length;
  store.coupons = store.coupons.filter(c => c.code.toUpperCase() !== code);
  if (store.coupons.length === before) {
    return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 });
  }
  writeDb(store);
  return NextResponse.json({ ok: true, coupons: store.coupons });
}
