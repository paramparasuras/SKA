'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProductCard, PackArt } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';
import { inr, stars } from '@/lib/format';

export default function HomePage() {
  const { boot, showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [slide, setSlide] = useState(0);
  const [pickTab, setPickTab] = useState(0);
  const [concernTab, setConcernTab] = useState(0);

  useEffect(() => {
    fetch('/api/products?limit=120').then(r => r.json()).then(d => setProducts(d.products || []));
    fetch('/api/reviews').then(r => r.json()).then(d => setReviews(d.reviews || []));
  }, []);

  const hero = boot?.hero || {
    kicker: 'Atta Aandolan',
    title: 'Ancient Grains,',
    em: 'Stone-Ground Fresh!',
    sub: 'Heritage Khapli wheat, sprouted millets, A2 bilona ghee, and wood-pressed oils crafted in small batches directly from partner farms.'
  };

  const slides = [
    {
      kicker: hero.kicker,
      pills: ['12% OFF', 'Use KHAPLI12'],
      title: hero.title,
      em: hero.em,
      sub: hero.sub,
      cta: { label: 'Shop Attas', href: '/shop?category=atta' },
      bg: '#fff8d6',
      cats: ['atta', 'grains']
    },
    {
      kicker: 'Vedic Bilona Method',
      pills: ['Best Seller', 'A2 Cultured'],
      title: 'Ghee churned from curd,',
      em: 'never from malai.',
      sub: 'Slow-simmered cultured ghee from free-grazing indigenous cows in reusable glass jars.',
      cta: { label: 'Shop Ghee', href: '/shop?category=ghee' },
      bg: '#ffefa8',
      cats: ['ghee', 'sweetener']
    },
    {
      kicker: 'Clean Label Pantry',
      pills: ['Batch Tested', 'Farm-Direct'],
      title: 'Wood-pressed oils &',
      em: 'single-origin staples.',
      sub: 'Lakadong turmeric, raw forest honey, unpolished dals, and traditional preserves with full batch notes.',
      cta: { label: 'Shop All', href: '/shop' },
      bg: '#fdeeeb',
      cats: ['oil', 'spices']
    }
  ];

  useEffect(() => {
    const t = setInterval(() => setSlide(i => (i + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [slides.length]);

  const trending = products.filter(p => p.badge === 'Trending').slice(0, 4);
  const newLaunches = products.filter(p => p.badge === 'New Launch').slice(0, 4);
  const spices = products.filter(p => p.category === 'spices' || p.category === 'immunity').slice(0, 4);
  const pickTabs = [
    { label: 'Most Loved', cls: '', items: trending.length ? trending : products.slice(0, 4) },
    { label: 'New Launches', cls: 'terra', items: newLaunches.length ? newLaunches : products.slice(4, 8) },
    { label: 'Spices & Immunity', cls: 'gold', items: spices }
  ];

  const concerns = boot?.concerns || [
    { slug: 'low-gi', name: 'Low GI' },
    { slug: 'digestive', name: 'Digestive Support' },
    { slug: 'immunity', name: 'Immunity Support' },
    { slug: 'wellness', name: 'Overall Wellness' }
  ];
  const activeConcern = concerns[concernTab]?.slug;
  const concernItems = products.filter(p => (p.concerns || []).includes(activeConcern)).slice(0, 4);
  const spotlight = products.find(p => p.slug?.includes('ghee')) || products[0];

  const activeSlide = slides[slide];
  const heroPacks = activeSlide.cats
    .map(c => products.find(p => p.category === c))
    .filter(Boolean);

  return (
    <>
      <div className="hero" style={{ background: activeSlide.bg }}>
        <div className="wrap slide-inner">
          <div>
            <div className="row" style={{ margin: '0 0 10px' }}>
              {activeSlide.pills.map((x, j) => (
                <span key={x} className={`pill ${j ? 'dark' : ''}`}>{x}</span>
              ))}
            </div>
            <div className="kicker">{activeSlide.kicker}</div>
            <h1>{activeSlide.title} <em>{activeSlide.em}</em></h1>
            <p>{activeSlide.sub}</p>
            <div className="row">
              <Link className="btn btn-primary" href={activeSlide.cta.href}>{activeSlide.cta.label}</Link>
              <Link className="btn btn-ghost" href="/shop">Shop all products</Link>
            </div>
          </div>
          <div className="hero-packs">
            {(heroPacks.length ? heroPacks : products.slice(0, 2)).map(p => (
              <Link key={p.id} href={`/product/${p.slug}`}><PackArt product={p} /></Link>
            ))}
          </div>
        </div>
        <div className="hero-dots">
          {slides.map((_, i) => (
            <button key={i} type="button" className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} />
          ))}
        </div>
      </div>

      <div className="press">
        <div className="press-inner">
          <span>Regenerative Farming</span><span>Small-Batch Stone Ground</span><span>Wooden Bilona Method</span><span>Batch Traceable</span><span>Zero Refined Oils</span>
          <span>Regenerative Farming</span><span>Small-Batch Stone Ground</span><span>Wooden Bilona Method</span><span>Batch Traceable</span><span>Zero Refined Oils</span>
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="sec-head center"><h2>Top Picks For You</h2></div>
          <div className="tabs">
            {pickTabs.map((t, i) => (
              <button key={t.label} type="button" className={`tab ${t.cls} ${i === pickTab ? 'on' : ''}`} onClick={() => setPickTab(i)}>{t.label}</button>
            ))}
          </div>
          <div className="grid">
            {(pickTabs[pickTab]?.items || []).map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="center" style={{ marginTop: 22 }}>
            <Link className="viewall" href="/shop">View all {products.length} products &rarr;</Link>
          </div>
        </div>
      </section>

      <div className="trust">
        <div className="wrap trust-grid">
          <div className="trust-item"><span className="seal">BATCH<br />LAB<br />TESTED</span><div><b>Transparent lab batches</b><span>Every batch carries origin notes, processing method, and clean-label ingredients.</span></div></div>
          <div className="trust-item"><span className="seal">STONE<br />GROUND</span><div><b>Low-heat craft</b><span>Cool stone chakkis and wooden ghanis preserve natural aroma, fiber, and micronutrients.</span></div></div>
          <div className="trust-item"><span className="seal">FARM<br />DIRECT</span><div><b>Direct grower partnerships</b><span>Native heritage seeds grown in chemical-free living soils with fair farm pricing.</span></div></div>
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="sec-head center"><h2>Shop By Concern</h2></div>
          <div className="tabs">
            {concerns.map((c, i) => (
              <button key={c.slug} type="button" className={`tab ${i === concernTab ? 'on' : ''}`} onClick={() => setConcernTab(i)}>{c.name}</button>
            ))}
          </div>
          <div className="grid">
            {concernItems.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {spotlight && (
        <section style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="spot">
              <Link href={`/product/${spotlight.slug}`}><PackArt product={spotlight} /></Link>
              <div className="spot-copy">
                <div className="eyebrow">Spotlight Harvest</div>
                <h2>{spotlight.name}</h2>
                <p className="muted">{spotlight.description}</p>
                <div className="price">
                  <b>{inr(spotlight.price)}</b>{' '}
                  {spotlight.mrp > spotlight.price && <s>{inr(spotlight.mrp)}</s>}{' '}
                  {spotlight.off > 0 && <span className="off">{spotlight.off}% off</span>}
                </div>
                <div style={{ marginTop: 8 }}>
                  <Link className="btn btn-primary" href={`/product/${spotlight.slug}`}>Explore product</Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <h2>Customer Reviews</h2>
              <p>Real reviews posted directly on product pages.</p>
            </div>
          </div>
          {reviews.length ? (
            <div className="tgrid">
              {reviews.slice(0, 3).map(r => (
                <div key={r.id} className="tcard">
                  <div className="stars" style={{ marginBottom: 8 }}>{stars(r.rating)}</div>
                  <p>“{r.body}”</p>
                  <div className="who">
                    <span className="avatar">{(r.name || '?')[0]}</span>
                    <div><b>{r.name}</b><span>{r.city || 'India'}{r.verified ? ' · Verified Buyer' : ''}</span></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="tcard center" style={{ padding: 28 }}>
              <div className="stars" style={{ color: '#d8cfc3', fontSize: 20 }}>☆☆☆☆☆</div>
              <p style={{ margin: '6px 0 0' }}><strong>No reviews yet.</strong> Open any product page to post the first review.</p>
            </div>
          )}
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="farmers">
            <div className="eyebrow" style={{ color: '#fff001' }}>Soil to Kitchen</div>
            <h2>Honest ingredients, traditional methods</h2>
            <p>{boot?.brand?.legal || 'M/S Suras Kokan Agro'} brings pure spices, cold-pressed oils, cultured bilona ghee and organic staples directly from Konkan &amp; Maharashtra farms with live checkout, GST invoices, and per-product dispatch details.</p>
            <Link className="btn" href="/shop" style={{ background: '#fff001', color: '#2b150e' }}>Browse All Collections</Link>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="news">
            <div className="eyebrow">Seasonal Harvest Notes</div>
            <h2>Subscribe for fresh lots &amp; pantry guides</h2>
            <p className="muted" style={{ fontSize: 13 }}>Get notified when new seasonal Konkan harvests drop.</p>
            <form onSubmit={e => { e.preventDefault(); e.currentTarget.reset(); showToast('Subscribed to harvest notes!'); }}>
              <input type="email" placeholder="you@example.com" required aria-label="Email address" />
              <button type="submit" className="btn btn-primary">Join</button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
