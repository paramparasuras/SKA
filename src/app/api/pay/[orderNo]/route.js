import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { luhnCheck, cardBrand, randomId } from '@/lib/security';

const VPA_RE = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/;

export async function POST(req, context) {
  const { orderNo } = await context.params;
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const order = store.orders.find(o => o.order_no === orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (order.payment_status === 'paid') return NextResponse.json({ error: 'Order is already paid.' }, { status: 409 });

  const method = String(body.method || 'upi');

  if (method === 'upi') {
    const mode = String(body.upiMode || 'utr');

    if (mode === 'vpa') {
      const vpa = String(body.vpa || '').trim().toLowerCase();
      if (!VPA_RE.test(vpa)) {
        return NextResponse.json({ error: 'Enter a valid UPI ID (e.g. name@okaxis, 9876543210@ybl).' }, { status: 400 });
      }
      const ref = randomId('UPI').toUpperCase();
      Object.assign(order, {
        payment_status: 'awaiting_verification',
        payment_gateway: 'upi_collect',
        payment_method: 'upi',
        payment_detail: `UPI ID (${vpa})`,
        payment_vpa: vpa,
        payment_ref: ref,
        payment_fail_reason: null,
        claimed_at: new Date().toISOString()
      });
    } else if (mode === 'intent') {
      /* Customer tapped "I Have Completed Payment" after launching GPay/PhonePe/Paytm/BHIM */
      const appName = String(body.app || 'UPI App').trim().slice(0, 30);
      const utr = String(body.utr || '').replace(/\D/g, '');
      if (utr && !/^\d{12}$/.test(utr)) {
        return NextResponse.json({ error: 'If provided, UTR must be exactly 12 digits.' }, { status: 400 });
      }
      if (utr && store.orders.some(o => o.order_no !== orderNo && o.payment_utr === utr)) {
        return NextResponse.json({ error: 'That UTR is already linked to another order.' }, { status: 409 });
      }
      Object.assign(order, {
        payment_status: 'awaiting_verification',
        payment_gateway: 'upi_intent',
        payment_method: 'upi',
        payment_detail: `UPI App (${appName})`,
        payment_ref: utr || randomId('UPI').toUpperCase(),
        payment_utr: utr || order.payment_utr || null,
        payment_fail_reason: null,
        claimed_at: new Date().toISOString()
      });
    } else {
      const utr = String(body.utr || '').replace(/\D/g, '');
      if (!/^\d{12}$/.test(utr)) {
        return NextResponse.json({ error: 'Enter the exact 12-digit UPI reference / UTR number.' }, { status: 400 });
      }
      if (store.orders.some(o => o.order_no !== orderNo && o.payment_utr === utr)) {
        return NextResponse.json({ error: 'That UTR is already linked to another order.' }, { status: 409 });
      }
      Object.assign(order, {
        payment_status: 'awaiting_verification',
        payment_gateway: 'upi_direct',
        payment_method: 'upi',
        payment_detail: 'UPI QR / Transfer',
        payment_ref: utr,
        payment_utr: utr,
        payment_fail_reason: null,
        claimed_at: new Date().toISOString()
      });
    }
  } else if (method === 'card') {
    const num = String(body.number || '').replace(/\D/g, '');
    const exp = String(body.expiry || '').trim();
    const cvv = String(body.cvv || '').replace(/\D/g, '');
    const otp = String(body.otp || '').replace(/\D/g, '');
    if (!luhnCheck(num)) return NextResponse.json({ error: 'Invalid card number.' }, { status: 400 });
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) return NextResponse.json({ error: 'Use MM/YY expiry.' }, { status: 400 });
    if (cvv.length < 3 || cvv.length > 4) return NextResponse.json({ error: 'Invalid CVV.' }, { status: 400 });
    if (otp !== '123456') return NextResponse.json({ error: 'Invalid sandbox OTP. Use 123456.' }, { status: 400 });

    /* NEVER store raw card number or CVV */
    Object.assign(order, {
      payment_status: 'paid',
      payment_gateway: 'sandbox_card',
      payment_method: 'card',
      payment_detail: `${cardBrand(num)} •••• ${num.slice(-4)}`,
      payment_ref: randomId('SBX').toUpperCase(),
      payment_fail_reason: null,
      paid_at: new Date().toISOString(),
      status: order.status === 'pending' ? 'packed' : order.status
    });
  } else if (method === 'netbanking') {
    const bank = String(body.bank || '').trim();
    if (!bank) return NextResponse.json({ error: 'Select a bank.' }, { status: 400 });
    Object.assign(order, {
      payment_status: 'paid',
      payment_gateway: 'sandbox_nb',
      payment_method: 'netbanking',
      payment_detail: bank.slice(0, 60),
      payment_ref: randomId('NB').toUpperCase(),
      payment_fail_reason: null,
      paid_at: new Date().toISOString(),
      status: order.status === 'pending' ? 'packed' : order.status
    });
  } else if (method === 'wallet') {
    const wallet = String(body.wallet || '').trim();
    if (!wallet) return NextResponse.json({ error: 'Select a wallet.' }, { status: 400 });
    Object.assign(order, {
      payment_status: 'paid',
      payment_gateway: 'sandbox_wallet',
      payment_method: 'wallet',
      payment_detail: wallet.slice(0, 40),
      payment_ref: randomId('WL').toUpperCase(),
      payment_fail_reason: null,
      paid_at: new Date().toISOString(),
      status: order.status === 'pending' ? 'packed' : order.status
    });
  } else {
    return NextResponse.json({ error: 'Unsupported payment method.' }, { status: 400 });
  }

  writeDb(store);
  return NextResponse.json({ order });
}
