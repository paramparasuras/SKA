'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { inr } from '@/lib/format';

const STATES = ['Maharashtra', 'Karnataka', 'Delhi', 'Tamil Nadu', 'Telangana', 'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Kerala', 'Rajasthan', 'Punjab', 'Haryana', 'Other'];

export default function CheckoutPage() {
  const { lines, count, subtotal, discount, shipping, tax, taxRate, total, coupon, user, clearCart, showToast } = useStore();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', pincode: '', city: '', state: 'Maharashtra' });
  const [payment, setPayment] = useState('online');
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setForm(f => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || '' }));
    }
  }, [user]);

  if (!lines.length) {
    return (
      <div className="wrap empty">
        <h1>Nothing to check out</h1>
        <Link className="btn btn-primary" href="/shop">Shop All Products</Link>
      </div>
    );
  }

  const placeOrder = async e => {
    e.preventDefault();
    setBusy(true);
    setErrs({});
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        payment,
        coupon: coupon?.code || null,
        items: lines.map(l => ({ variantId: l.variantId, qty: l.qty }))
      })
    });
    const out = await res.json();
    setBusy(false);
    if (!res.ok) {
      if (out.fields) setErrs(out.fields);
      return showToast(out.error || 'Could not place order.', true);
    }
    clearCart();
    if (out.order.needsPayment) router.push(`/pay/${out.order.order_no}`);
    else router.push(`/order/${out.order.order_no}`);
  };

  return (
    <div className="wrap" style={{ paddingTop: 22 }}>
      <div className="muted" style={{ fontSize: 12 }}><Link href="/cart">Basket</Link> / Checkout</div>
      <h1 style={{ color: 'var(--primary)', marginBottom: 8 }}>Secure Checkout</h1>
      <div className="cart-layout">
        <form onSubmit={placeOrder} noValidate>
          <h3 style={{ marginBottom: 10 }}>Contact Details</h3>
          <div className="form-grid">
            <div className="field"><label>Full Name</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /><span className="err">{errs.name}</span></div>
            <div className="field"><label>Mobile (10 digits)</label><input inputMode="numeric" maxLength={10} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /><span className="err">{errs.phone}</span></div>
            <div className="field full"><label>Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /><span className="err">{errs.email}</span></div>
          </div>

          <h3 style={{ margin: '20px 0 10px' }}>Delivery Address</h3>
          <div className="form-grid">
            <div className="field full"><label>Address</label><input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /><span className="err">{errs.address}</span></div>
            <div className="field"><label>PIN Code</label><input inputMode="numeric" maxLength={6} value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value })} /><span className="err">{errs.pincode}</span></div>
            <div className="field"><label>City</label><input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /><span className="err">{errs.city}</span></div>
            <div className="field full"><label>State</label>
              <select value={form.state} onChange={e => setForm({ ...form, state: e.target.value })}>
                {STATES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <h3 style={{ margin: '20px 0 10px' }}>Payment Method</h3>
          <div className="pay-opts">
            <label className={`pay-opt ${payment === 'online' ? 'on' : ''}`} onClick={() => setPayment('online')}>
              <span className="radio" />
              <span><b>Pay Online (Gateway)</b><small>Razorpay (when configured) · UPI QR · Card · Netbanking · Wallets</small></span>
            </label>
            <label className={`pay-opt ${payment === 'cod' ? 'on' : ''}`} onClick={() => setPayment('cod')}>
              <span className="radio" />
              <span><b>Cash on Delivery</b><small>Pay {inr(total)} when delivered</small></span>
            </label>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary btn-block" style={{ marginTop: 18 }}>
            {busy ? 'Creating Order…' : `Continue · ${inr(total)}`}
          </button>
        </form>

        <div className="summary">
          <h3 style={{ marginBottom: 10 }}>{count} Item{count === 1 ? '' : 's'}</h3>
          {lines.map(l => (
            <div key={l.variantId} className="sum-row">
              <span>
                {l.qty} × {l.name}<br />
                <small>
                  {l.label} · {Number(l.shippingCost) > 0 ? `Shipping ${inr(l.shippingCost)}` : 'Free shipping'}
                  {l.deliveryDays ? ` · ${l.deliveryDays}` : ''}
                  {l.packageEmail ? ` · Pack desk: ${l.packageEmail}` : ''}
                </small>
              </span>
              <b>{inr(l.price * l.qty)}</b>
            </div>
          ))}
          <div className="sum-row" style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 10 }}><span>Subtotal</span><b>{inr(subtotal)}</b></div>
          {coupon && <div className="sum-row"><span>Coupon ({coupon.code})</span><b>− {inr(discount)}</b></div>}
          <div className="sum-row"><span>Shipping (per product)</span><b>{shipping ? inr(shipping) : 'Free'}</b></div>
          <div className="sum-row"><span>Includes GST ({taxRate}%)</span><b>{inr(tax)}</b></div>
          <div className="sum-total"><span>Total</span><span>{inr(total)}</span></div>
        </div>
      </div>
    </div>
  );
}
