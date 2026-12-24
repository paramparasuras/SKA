import { NextResponse } from 'next/server';
import { readDb, evaluateCoupon } from '@/lib/db';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const result = evaluateCoupon(store, body.code, Number(body.subtotal) || 0);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
