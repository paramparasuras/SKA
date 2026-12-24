'use client';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { inr } from '@/lib/format';
import { PackArt } from './ProductCard';

export default function CartDrawer() {
  const { cartOpen, setCartOpen, lines, count, subtotal, shipping, total, setQty } = useStore();

  return (
    <>
      <aside className={`drawer right ${cartOpen ? 'on' : ''}`}>
        <div className="drawer-head">
          <strong>Your Basket ({count})</strong>
          <button type="button" className="close-x" onClick={() => setCartOpen(false)}>&times;</button>
        </div>
        <div className="drawer-scroll">
          {lines.length === 0 ? (
            <div className="empty">
              <p style={{ fontWeight: 700, color: 'var(--primary)' }}>Your basket is empty</p>
              <Link className="btn btn-primary" href="/shop" onClick={() => setCartOpen(false)}>Shop All</Link>
            </div>
          ) : (
            lines.map(l => (
              <div key={l.variantId} className="line-item">
                <Link href={`/product/${l.slug}`} onClick={() => setCartOpen(false)}>
                  <PackArt product={{ name: l.name, category: l.category }} weight={l.label} />
                </Link>
                <div>
                  <h4><Link href={`/product/${l.slug}`} onClick={() => setCartOpen(false)}>{l.name}</Link></h4>
                  <div className="meta">
                    {l.label} · {inr(l.price)} · {Number(l.shippingCost) > 0 ? `Shipping ${inr(l.shippingCost)}` : 'Free Shipping'}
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
            ))
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot-bar">
            <div className="sum-row"><span>Subtotal</span><b>{inr(subtotal)}</b></div>
            <div className="sum-row"><span>Shipping (per item)</span><b>{shipping ? inr(shipping) : 'Free'}</b></div>
            <Link className="btn btn-primary btn-block" style={{ marginTop: 10 }} href="/checkout" onClick={() => setCartOpen(false)}>Checkout · {inr(total)}</Link>
          </div>
        )}
      </aside>
      {cartOpen && <div className="overlay on" onClick={() => setCartOpen(false)} />}
    </>
  );
}
