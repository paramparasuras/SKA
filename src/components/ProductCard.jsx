'use client';
import Link from 'next/link';
import { inr, stars, shortName } from '@/lib/format';
import { useStore } from '@/context/StoreContext';
import { useState } from 'react';

const ART_BY_CAT = {
  ghee: { type: 'jar', bg: '#fff8d6', fill: '#f4c400', lid: '#b92618' },
  oil: { type: 'bottle', bg: '#fff6d1', fill: '#d99a00', cap: '#e53927' },
  atta: { type: 'pouch', bg: '#fdf4e3', fill: '#d6a564', accent: '#e53927' },
  sweetener: { type: 'jar', bg: '#fff5cc', fill: '#e08d12', lid: '#b92618' },
  immunity: { type: 'jar', bg: '#fdeeeb', fill: '#e53927', lid: '#8f1d13' },
  rice: { type: 'pouch', bg: '#fff9e6', fill: '#e0cf9c', accent: '#b92618' },
  breakfast: { type: 'jar', bg: '#fff2d8', fill: '#c85a17', lid: '#e53927' },
  grains: { type: 'pouch', bg: '#fcf6dc', fill: '#cfb44a', accent: '#b92618' },
  spices: { type: 'jar', bg: '#fff8d6', fill: '#e53927', lid: '#b92618' }
};

export function PackArt({ product, weight }) {
  if (product?.image) {
    return (
      <div className="pack">
        <img className="photo" src={product.image} alt={product.name} loading="lazy" />
      </div>
    );
  }
  const art = ART_BY_CAT[product?.category] || ART_BY_CAT.atta;
  const top = shortName(product?.name || 'SURAS').toUpperCase().slice(0, 14);
  const bottom = String(weight || product?.weight || 'ORGANIC').slice(0, 16);

  return (
    <div className="pack">
      <svg viewBox="0 0 320 320" className="art" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={product?.name || 'Product'}>
        <rect width="320" height="320" fill={art.bg} />
        <circle cx="255" cy="70" r="56" fill="#e6dac6" opacity="0.5" />
        <circle cx="62" cy="242" r="46" fill="#d9e5dc" opacity="0.5" />
        {art.type === 'jar' && (
          <>
            <ellipse cx="160" cy="254" rx="68" ry="12" fill="rgba(36,28,24,0.10)" />
            <rect x="114" y="64" width="92" height="24" rx="7" fill={art.lid} />
            <rect x="106" y="84" width="108" height="14" rx="4" fill="#e9dfd2" />
            <rect x="92" y="96" width="136" height="154" rx="30" fill={art.fill} />
            <rect x="106" y="124" width="108" height="90" rx="10" fill="#fcfaf8" />
            <rect x="106" y="124" width="108" height="6" rx="3" fill={art.lid} opacity="0.9" />
            <text x="160" y="162" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11.5" fontWeight="700" fill="#e53927">{top}</text>
            <text x="160" y="182" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9" fontWeight="600" fill="#2b150e">{bottom}</text>
          </>
        )}
        {art.type === 'bottle' && (
          <>
            <ellipse cx="160" cy="256" rx="54" ry="10" fill="rgba(36,28,24,0.10)" />
            <rect x="142" y="42" width="36" height="22" rx="5" fill={art.cap} />
            <path d="M138 64 H182 L192 106 V236 A18 18 0 0 1 174 254 H146 A18 18 0 0 1 128 236 V106 Z" fill={art.fill} />
            <rect x="128" y="126" width="64" height="90" rx="8" fill="#fcfaf8" />
            <rect x="128" y="126" width="64" height="6" rx="3" fill={art.cap} />
            <text x="160" y="164" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="8.5" fontWeight="700" fill="#e53927">{top.slice(0, 10)}</text>
            <text x="160" y="180" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="7.5" fontWeight="600" fill="#2b150e">{bottom}</text>
          </>
        )}
        {art.type === 'pouch' && (
          <>
            <ellipse cx="160" cy="254" rx="74" ry="11" fill="rgba(36,28,24,0.10)" />
            <rect x="92" y="64" width="136" height="186" rx="16" fill={art.fill} />
            <rect x="92" y="64" width="136" height="26" rx="8" fill="rgba(36,28,24,0.14)" />
            <line x1="104" y1="77" x2="216" y2="77" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="6 5" />
            <rect x="110" y="114" width="100" height="96" rx="10" fill={art.accent} />
            <rect x="118" y="122" width="84" height="80" rx="7" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
            <text x="160" y="158" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="700" fill="#fffdf4">{top.slice(0, 12)}</text>
            <text x="160" y="177" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="8.5" fontWeight="600" fill="#fff001">{bottom}</text>
          </>
        )}
      </svg>
    </div>
  );
}

export function ProductCard({ product }) {
  const { addToCart, wish, toggleWish } = useStore();
  const [selectedId, setSelectedId] = useState(product.variants?.[0]?.id);
  const activeVar = (product.variants || []).find(v => String(v.id) === String(selectedId)) || product.variants?.[0];
  const wished = wish.includes(product.id);
  const soldOut = (activeVar?.stock ?? product.stock) <= 0;
  const price = activeVar?.price ?? product.price;
  const mrp = activeVar?.mrp ?? product.mrp;
  const off = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
  const badgeText = soldOut ? 'Sold Out' : product.badge;
  const badgeCls = product.badge === 'Sale' ? 'sale' : product.badge === 'New Launch' ? 'new' : '';

  return (
    <article className="card">
      {badgeText && <span className={`badge ${badgeCls}`}>{badgeText}</span>}
      <button
        type="button"
        className={`wish ${wished ? 'on' : ''}`}
        aria-label={`Save ${product.name}`}
        onClick={() => toggleWish(product.id)}
      >
        {wished ? '♥' : '♡'}
      </button>
      <Link href={`/product/${product.slug}`}>
        <PackArt product={product} weight={activeVar?.label} />
      </Link>
      <div className="card-body">
        <h3><Link href={`/product/${product.slug}`}>{product.name}</Link></h3>
        <div className="tag">{product.tagline || ''}</div>
        <div className="rate">
          {Number(product.reviews || 0) > 0 ? (
            <>
              <span className="stars">{stars(product.rating || 5)}</span>
              <span> {product.rating} ({product.reviews})</span>
            </>
          ) : (
            <span className="muted">No reviews yet</span>
          )}
        </div>
        <div className="price">
          <b>{inr(price)}</b>
          {mrp > price && <s>{inr(mrp)}</s>}
          {off > 0 && <span className="off">{off}% off</span>}
        </div>
        {product.variants?.length > 0 && (
          <select
            className="variant"
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            aria-label="Pack size"
          >
            {product.variants.map(v => (
              <option key={v.id} value={v.id}>
                {v.label}{v.stock <= 0 ? ' — sold out' : ''}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="add-btn"
          disabled={soldOut}
          onClick={() => addToCart(product, activeVar?.id, 1, true)}
        >
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
