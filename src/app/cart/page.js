'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { inr } from '@/lib/format';
import { PackArt } from '@/components/ProductCard';

export default function CartPage() {
  const { boot, lines, subtotal, discount, shipping, tax, taxRate, total, coupon, setCoupon, setQty, showToast } = useStore();
  const [code, setCode] = useState(coupon?.code || '');
  const activeCoupons = boot?.coupons || [];

  const applyCoupon = async () => {
    if (!code.trim()) { setCoupon(null); return; }
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal })
    });
    const out = await res.json();
    if (!res.ok) return showToast(out.error, true);
    setCoupon({ code: out.coupon, type: out.type, value: out.value });
    showToast(`${out.coupon} applied — saved ${inr(out.discount)}`);
  };

  if (!lines.length) {
    return (
      <div className="wrap empty">
        <h1>Your basket is empty</h1>
        <p>Start with our Bilona Ghee or Khapli Atta.</p>
        <Link className="btn btn-primary" href="/shop">Shop All Products</Link>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 22 }}>
      <h1 style={{ color: 'var(--primary)' }}>Your Basket</h1>
      <div className="cart-layout">
        <div>
          {lines.map(l => (
            <div key={l.variantId} className="line-item">
              <Link href={`/product/${l.slug}`}><PackArt product={{ name: l.name, category: l.category }} weight={l.label} /></Link>
              <div>
                <h4><Link href={`/product/${l.slug}`}>{l.name}</Link></h4>
                <div className="meta">
                  {l.label} · {inr(l.price)} each · {Number(l.shippingCost) > 0 ? `Shipping ${inr(l.shippingCost)}` : 'Free Shipping'}
                </div>
                <div className="qty">
                  <button type="button" onClick={() => setQty(l.variantId, l.qty - 1)}>−</button>
                  <span>{l.qty}</span>
                  <button type="button" onClick={() => setQty(l.variantId, l.qty + 1)}>+</button>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <b>{inr(l.price * l.qty)}</b><br />
                <button type="button" className="rm" onClick={() => setQty(l.variantId, 0)}>Remove</button>
              </div>
            </div>
          ))}
        </div>

        <div className="summary">
          <h3 style={{ marginBottom: 10 }}>Order Summary</h3>
          <div className="sum-row"><span>Subtotal</span><b>{inr(subtotal)}</b></div>
          {coupon && <div className="sum-row"><span>Coupon ({coupon.code})</span><b>− {inr(discount)}</b></div>}
          <div className="sum-row"><span>Shipping</span><b>{shipping ? inr(shipping) : 'Free'}</b></div>
          <div className="sum-row"><span>Includes GST ({taxRate}%)</span><b>{inr(tax)}</b></div>
          <div className="coupon">
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="Coupon code" />
            <button type="button" onClick={applyCoupon}>Apply</button>
          </div>
          <div className="sum-total"><span>Total</span><span>{inr(total)}</span></div>
          <Link className="btn btn-primary btn-block" style={{ marginTop: 14 }} href="/checkout">Proceed to Checkout</Link>
          {activeCoupons.length > 0 && (
            <p className="muted" style={{ fontSize: 11, marginTop: 10 }}>
              Codes: {activeCoupons.map(c => `${c.code} (${c.type === 'pct' ? `${c.value}%` : inr(c.value)}${c.minSubtotal > 0 ? ` on ${inr(c.minSubtotal)}+` : ''})`).join(' · ')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
