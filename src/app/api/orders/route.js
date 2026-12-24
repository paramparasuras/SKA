import { NextResponse } from 'next/server';
import { readDb, writeDb, evaluateCoupon, recalcProduct } from '@/lib/db';
import { getSession, randomId } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const store = readDb();
  const list = session.role === 'admin'
    ? store.orders
    : store.orders.filter(o => o.email === session.email || o.userId === session.sub);
  return NextResponse.json({ orders: list });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const session = await getSession();
  const store = readDb();

  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const email = String(body.email || '').trim().toLowerCase();
  const address = String(body.address || '').trim();
  const city = String(body.city || '').trim();
  const state = String(body.state || 'Maharashtra').trim();
  const pincode = String(body.pincode || '').replace(/\D/g, '');

  const fields = {};
  if (name.length < 2) fields.name = 'Please enter your full name.';
  if (phone.length !== 10) fields.phone = 'Enter a 10-digit mobile number.';
  if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = 'Enter a valid email address.';
  if (address.length < 6) fields.address = 'Enter your full delivery address.';
  if (city.length < 2) fields.city = 'Enter your city.';
  if (pincode.length !== 6) fields.pincode = 'PIN code must be 6 digits.';
  if (Object.keys(fields).length) {
    return NextResponse.json({ error: 'Please check the delivery details.', fields }, { status: 400 });
  }

  if (!Array.isArray(body.items) || !body.items.length) {
    return NextResponse.json({ error: 'Your basket is empty.' }, { status: 400 });
  }

  /* Always re-read prices & stock strictly from the server DB (never trust client prices!) */
  const picked = [];
  for (const item of body.items) {
    const prod = store.products.find(p => p.variants.some(v => String(v.id) === String(item.variantId)));
    if (!prod) return NextResponse.json({ error: 'One or more items are unavailable.' }, { status: 400 });
    const variant = prod.variants.find(v => String(v.id) === String(item.variantId));
    const qty = Math.min(20, Math.max(1, Math.floor(Number(item.qty) || 1)));
    if (qty > variant.stock) {
      return NextResponse.json({ error: `${prod.name} (${variant.label}) has only ${variant.stock} left.` }, { status: 409 });
    }
    picked.push({ prod, variant, qty });
  }

  const items = picked.map(k => ({
    name: k.prod.name,
    variant_label: k.variant.label,
    price: Number(k.variant.price),
    qty: k.qty,
    shippingCost: Math.max(0, Number(k.prod.shippingCost) || 0),
    packageEmail: k.prod.packageEmail || store.brand.email || ''
  }));
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const cp = evaluateCoupon(store, body.coupon, subtotal);
  if (cp.error) return NextResponse.json({ error: cp.error }, { status: 400 });

  /* Per-product shipping calculation (NOT a single global site rate) */
  const shipping = items.reduce((n, i) => n + i.shippingCost, 0);
  const shop = store.shop;
  const tax = Math.round((subtotal - cp.discount) * shop.taxRate / (100 + shop.taxRate));
  const total = Math.max(0, subtotal - cp.discount + shipping);
  const payment = body.payment === 'cod' ? 'cod' : 'online';
  const orderNo = randomId('SKA').toUpperCase();

  picked.forEach(k => {
    k.variant.stock = Math.max(0, k.variant.stock - k.qty);
    recalcProduct(k.prod, store.categories);
  });

  const order = {
    order_no: orderNo,
    userId: session?.sub || null,
    customer_name: name.slice(0, 80),
    email,
    phone,
    address: address.slice(0, 240),
    city: city.slice(0, 60),
    state: state.slice(0, 50),
    pincode,
    payment,
    payment_status: payment === 'cod' ? 'cod' : 'pending',
    payment_method: payment === 'cod' ? 'cod' : null,
    payment_gateway: payment === 'cod' ? 'cod' : null,
    payment_detail: null,
    payment_ref: null,
    payment_utr: null,
    razorpay_order_id: null,
    status: 'pending',
    items,
    subtotal,
    discount: cp.discount,
    coupon: cp.coupon,
    shipping,
    tax,
    total,
    created_at: new Date().toISOString(),
    eta: new Date(Date.now() + 4 * 864e5).toDateString()
  };

  store.orders.unshift(order);
  writeDb(store);
  return NextResponse.json({ order: { ...order, needsPayment: payment !== 'cod' } }, { status: 201 });
}
