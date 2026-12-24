'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function WishlistPage() {
  const { wish } = useStore();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetch('/api/products?limit=100').then(r => r.json()).then(d => setProducts(d.products || []));
  }, []);

  const items = products.filter(p => wish.includes(p.id));
  if (!wish.length) {
    return (
      <div className="wrap empty">
        <h1>Wishlist is empty</h1>
        <Link className="btn btn-primary" href="/shop">Browse Products</Link>
      </div>
    );
  }
  return (
    <div className="wrap" style={{ paddingTop: 22 }}>
      <h1 style={{ color: 'var(--primary)', marginBottom: 16 }}>Saved for Later</h1>
      <div className="grid">{items.map(p => <ProductCard key={p.id} product={p} />)}</div>
    </div>
  );
}
