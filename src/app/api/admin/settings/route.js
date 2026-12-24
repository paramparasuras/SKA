import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession } from '@/lib/security';

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const store = readDb();

  if (body.brand) Object.assign(store.brand, {
    name: String(body.brand.name || store.brand.name).slice(0, 40),
    sub: String(body.brand.sub ?? store.brand.sub).slice(0, 40),
    legal: String(body.brand.legal || store.brand.legal).slice(0, 100),
    announcement: String(body.brand.announcement ?? store.brand.announcement).slice(0, 240)
  });
  if (body.theme) Object.assign(store.theme, {
    primary: /^#[0-9a-f]{6}$/i.test(body.theme.primary) ? body.theme.primary : store.theme.primary,
    accent: /^#[0-9a-f]{6}$/i.test(body.theme.accent) ? body.theme.accent : store.theme.accent,
    ink: /^#[0-9a-f]{6}$/i.test(body.theme.ink) ? body.theme.ink : store.theme.ink,
    cream: /^#[0-9a-f]{6}$/i.test(body.theme.cream) ? body.theme.cream : store.theme.cream
  });
  if (body.shop) Object.assign(store.shop, {
    taxRate: Math.min(28, Math.max(0, Number(body.shop.taxRate) || 0)),
    upiId: String(body.shop.upiId || store.shop.upiId).trim().slice(0, 80),
    gstin: String(body.shop.gstin ?? store.shop.gstin).trim().slice(0, 25)
  });

  writeDb(store);
  return NextResponse.json({ brand: store.brand, theme: store.theme, shop: store.shop });
}
