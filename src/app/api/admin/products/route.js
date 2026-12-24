import { NextResponse } from 'next/server';
import { readDb, writeDb, recalcProduct } from '@/lib/db';
import { getSession } from '@/lib/security';

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== 'admin') return null;
  return session;
}

function cleanImage(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s)) return s;
  if (/^(https?:\/\/|\/)/i.test(s)) return s.slice(0, 600);
  return null;
}

function cleanNotes(raw) {
  if (Array.isArray(raw)) return raw.map(x => String(x || '').trim()).filter(Boolean).slice(0, 12);
  if (typeof raw === 'string') return raw.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12);
  return [];
}

function cleanVariants(raw) {
  const list = Array.isArray(raw) && raw.length ? raw : [{ label: '500 g', price: 399, mrp: 499, stock: 50 }];
  return list.map((v, i) => ({
    id: v.id || Date.now() + i,
    label: String(v.label || 'Standard').trim().slice(0, 50),
    price: Math.max(0, Number(v.price) || 0),
    mrp: Math.max(0, Number(v.mrp) || 0),
    stock: Math.max(0, Number(v.stock) || 0),
    isDefault: i === 0
  }));
}

export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const id = store.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  const name = String(body.name || '').trim();
  if (!name) return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });

  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `product-${id}`;
  const slug = store.products.some(p => p.slug === slugBase) ? `${slugBase}-${id}` : slugBase;
  const packageEmail = String(body.packageEmail || '').trim().slice(0, 120);
  if (packageEmail && !/^\S+@\S+\.\S+$/.test(packageEmail)) {
    return NextResponse.json({ error: 'Invalid package email address.' }, { status: 400 });
  }

  const product = recalcProduct({
    id,
    slug,
    name: name.slice(0, 120),
    category: String(body.category || 'spices'),
    tagline: String(body.tagline || '').trim().slice(0, 140),
    badge: body.badge ? String(body.badge).trim().slice(0, 30) : null,
    concerns: Array.isArray(body.concerns) ? body.concerns.map(String) : [],
    rating: 5,
    reviews: 0,
    description: String(body.description || '').trim().slice(0, 1500),
    ingredients: String(body.ingredients || '').trim().slice(0, 1000),
    storage: String(body.storage || '').trim().slice(0, 1000),
    usage: String(body.usage || '').trim().slice(0, 1000),
    notes: cleanNotes(body.notes),
    packageEmail,
    shippingCost: Math.max(0, Number(body.shippingCost) || 0),
    deliveryDays: String(body.deliveryDays || '2–4 business days').trim().slice(0, 80),
    variants: cleanVariants(body.variants),
    image: cleanImage(body.image)
  }, store.categories);

  store.products.push(product);
  writeDb(store);
  return NextResponse.json({ product }, { status: 201 });
}

export async function PATCH(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const prod = store.products.find(p => Number(p.id) === Number(body.id));
  if (!prod) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  if (body.name !== undefined) {
    const clean = String(body.name).trim();
    if (!clean) return NextResponse.json({ error: 'Product name cannot be empty.' }, { status: 400 });
    prod.name = clean.slice(0, 120);
  }
  if (body.packageEmail !== undefined) {
    const em = String(body.packageEmail || '').trim();
    if (em && !/^\S+@\S+\.\S+$/.test(em)) {
      return NextResponse.json({ error: 'Invalid package email address.' }, { status: 400 });
    }
    prod.packageEmail = em.slice(0, 120);
  }
  if (body.tagline !== undefined) prod.tagline = String(body.tagline).trim().slice(0, 140);
  if (body.category !== undefined) prod.category = String(body.category);
  if (body.badge !== undefined) prod.badge = body.badge ? String(body.badge).trim().slice(0, 30) : null;
  if (body.concerns !== undefined && Array.isArray(body.concerns)) prod.concerns = body.concerns.map(String);
  if (body.description !== undefined) prod.description = String(body.description).trim().slice(0, 1500);
  if (body.ingredients !== undefined) prod.ingredients = String(body.ingredients).trim().slice(0, 1000);
  if (body.storage !== undefined) prod.storage = String(body.storage).trim().slice(0, 1000);
  if (body.usage !== undefined) prod.usage = String(body.usage).trim().slice(0, 1000);
  if (body.notes !== undefined) prod.notes = cleanNotes(body.notes);
  if (body.shippingCost !== undefined) prod.shippingCost = Math.max(0, Number(body.shippingCost) || 0);
  if (body.deliveryDays !== undefined) prod.deliveryDays = String(body.deliveryDays).trim().slice(0, 80);
  if (body.image !== undefined) prod.image = cleanImage(body.image);
  if (body.variants !== undefined) prod.variants = cleanVariants(body.variants);

  recalcProduct(prod, store.categories);
  writeDb(store);
  return NextResponse.json({ product: prod });
}

export async function DELETE(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  const store = readDb();
  const before = store.products.length;
  store.products = store.products.filter(p => Number(p.id) !== id);
  if (store.products.length === before) {
    return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  }
  writeDb(store);
  return NextResponse.json({ ok: true });
}
