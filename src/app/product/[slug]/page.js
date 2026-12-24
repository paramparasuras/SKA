'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PackArt, ProductCard } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';
import { inr, stars } from '@/lib/format';

export default function ProductPage({ params }) {
  const { slug } = use(params);
  const { addToCart, wish, toggleWish, user, showToast } = useStore();
  const router = useRouter();

  const [data, setData] = useState(null);
  const [variantId, setVariantId] = useState(null);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('why');
  const [rev, setRev] = useState({ name: '', city: '', email: '', rating: 0, body: '' });
  const [revErr, setRevErr] = useState('');

  useEffect(() => {
    fetch(`/api/products/${encodeURIComponent(slug)}`).then(r => r.json()).then(d => {
      setData(d);
      setVariantId(d.product?.variants?.[0]?.id);
    });
  }, [slug]);

  useEffect(() => {
    if (user) setRev(r => ({ ...r, name: r.name || user.name, email: r.email || user.email }));
  }, [user]);

  if (!data?.product) return <div className="spin" />;
  const p = data.product;
  const active = p.variants.find(v => String(v.id) === String(variantId)) || p.variants[0];
  const wished = wish.includes(p.id);
  const save = active.mrp - active.price;

  const submitReview = async e => {
    e.preventDefault();
    setRevErr('');
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rev, slug: p.slug })
    });
    const out = await res.json();
    if (!res.ok) return setRevErr(out.error || 'Could not post review.');
    showToast('Review posted!');
    setData(prev => ({ ...prev, reviews: out.reviews }));
    setRev({ name: user?.name || '', city: '', email: user?.email || '', rating: 0, body: '' });
  };

  return (
    <div className="wrap">
      <div className="muted" style={{ fontSize: 12, paddingTop: 16 }}>
        <Link href="/">Home</Link> / <Link href={`/shop?category=${p.category}`}>{p.categoryName}</Link> / {p.name}
      </div>
      <div className="pdp">
        <div className="gallery">
          <PackArt product={p} weight={active.label} />
        </div>
        <div>
          {p.badge && <span className="badge" style={{ position: 'static', display: 'inline-block', marginBottom: 6 }}>{p.badge}</span>}
          <h1>{p.name}</h1>
          <div className="rate"><span className="stars">{stars(p.rating)}</span> {p.rating} | {Number(p.reviews).toLocaleString('en-IN')} Reviews</div>
          <div className="price" style={{ margin: '12px 0 4px' }}>
            <b>{inr(active.price)}</b>
            {active.mrp > active.price && <><s>{inr(active.mrp)}</s><span className="save-tag">Save {inr(save)}</span></>}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            Inclusive of all taxes · {Number(p.shippingCost) > 0 ? `Delivery: ${inr(p.shippingCost)}` : 'Free Delivery'} · {p.deliveryDays || '2–4 business days'}
          </div>
          <p style={{ margin: '14px 0 0', color: 'var(--ink-soft)' }}>{p.description}</p>

          <div className="variant-pick">
            {p.variants.map(v => (
              <button key={v.id} type="button" className={String(v.id) === String(active.id) ? 'on' : ''} disabled={v.stock <= 0} onClick={() => setVariantId(v.id)}>
                {v.label}{v.stock <= 0 ? ' · Sold out' : ''}
              </button>
            ))}
          </div>

          <div className="buy-row">
            <div className="qty">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => addToCart(p, active.id, qty, true)}>Add to Cart</button>
            <button type="button" className="btn btn-secondary" onClick={() => { addToCart(p, active.id, qty, false); router.push('/checkout'); }}>Buy Now</button>
          </div>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => toggleWish(p.id)}>{wished ? '♥ Saved in Wishlist' : '♡ Save to Wishlist'}</button>

          <div className="assure">
            <div><span>✓</span><span>Batch-checked for freshness and purity before dispatch</span></div>
            <div><span>✓</span><span>Delivery: <b>{Number(p.shippingCost) > 0 ? inr(p.shippingCost) : 'Free'}</b> ({p.deliveryDays || '2–4 business days'})</span></div>
            {p.packageEmail && <div><span>✉</span><span>Package / Support Email: <a className="link" href={`mailto:${p.packageEmail}`}>{p.packageEmail}</a></span></div>}
            <div><span>✓</span><span>UPI, Razorpay, Cards, Netbanking, Wallets &amp; COD</span></div>
          </div>

          <div className="ptabs">
            <div className="ptab-btns">
              {[['why', 'Why It Stands Out'], ['use', 'How to Use'], ['keep', 'Ingredients & Storage'], ['rev', `Reviews (${data.reviews.length})`]].map(([k, l]) => (
                <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>
            {tab === 'why' && (
              <div className="ptab">
                {(p.notes || []).length ? <ul>{p.notes.map((n, i) => <li key={i}>{n}</li>)}</ul> : <p className="muted">No highlights added yet.</p>}
              </div>
            )}
            {tab === 'use' && <div className="ptab">{p.usage || <span className="muted">No usage instructions added yet.</span>}</div>}
            {tab === 'keep' && (
              <div className="ptab">
                <p><b>Ingredients:</b> {p.ingredients || 'Not specified'}</p>
                <p><b>Storage Instructions:</b> {p.storage || 'Store in a cool, dry place.'}</p>
                {p.packageEmail && <p><b>Package Email:</b> {p.packageEmail}</p>}
              </div>
            )}
            {tab === 'rev' && (
              <div className="ptab">
                {data.reviews.map(r => (
                  <div key={r.id} className="rev">
                    <div className="rev-top"><span className="stars">{stars(r.rating)}</span>{r.verified && <span className="rev-verified">Verified Buyer</span>}</div>
                    <p className="rev-body">{r.body}</p>
                    <div className="rev-who">{r.name}{r.city ? ` · ${r.city}` : ''} · {new Date(r.created_at).toLocaleDateString('en-IN')}</div>
                  </div>
                ))}
                <form className="rev-form" onSubmit={submitReview}>
                  <h4>Write a review</h4>
                  <div className="rev-stars">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button key={n} type="button" className={`rstar ${n <= rev.rating ? 'on' : ''}`} onClick={() => setRev(prev => ({ ...prev, rating: n }))}>★</button>
                    ))}
                  </div>
                  <div className="form-grid">
                    <div className="field"><label>Name</label><input value={rev.name} onChange={e => setRev(prev => ({ ...prev, name: e.target.value }))} /></div>
                    <div className="field"><label>City</label><input value={rev.city} onChange={e => setRev(prev => ({ ...prev, city: e.target.value }))} /></div>
                    <div className="field full"><label>Email (verifies purchase)</label><input type="email" value={rev.email} onChange={e => setRev(prev => ({ ...prev, email: e.target.value }))} /></div>
                    <div className="field full"><label>Review</label><textarea rows={3} value={rev.body} onChange={e => setRev(prev => ({ ...prev, body: e.target.value }))} /></div>
                  </div>
                  {revErr && <div className="err" style={{ marginTop: 6 }}>{revErr}</div>}
                  <button type="submit" className="btn btn-primary" style={{ marginTop: 10 }}>Post Review</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      <section style={{ paddingTop: 8 }}>
        <div className="sec-head"><h2>Goes Well With</h2></div>
        <div className="grid">{data.related.map(rp => <ProductCard key={rp.id} product={rp} />)}</div>
      </section>
    </div>
  );
}
