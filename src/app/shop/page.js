'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProductCard } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';

const SORT_OPTS = [
  ['featured', 'Featured'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['discount', 'Biggest saving'],
  ['rating', 'Top rated'],
  ['title-asc', 'Alphabetically, A-Z'],
  ['title-desc', 'Alphabetically, Z-A'],
  ['oldest', 'Date, old to new'],
  ['newest', 'Newest']
];

function ShopContent() {
  const { boot } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSheet, setFilterSheet] = useState(false);
  const [sortSheet, setSortSheet] = useState(false);

  const category = params.get('category') || '';
  const concern = params.get('concern') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'featured';
  const inStock = params.get('inStock') === '1';

  const [draftCat, setDraftCat] = useState(category);
  const [draftConcern, setDraftConcern] = useState(concern);
  const [draftInStock, setDraftInStock] = useState(inStock);

  useEffect(() => {
    setDraftCat(category);
    setDraftConcern(concern);
    setDraftInStock(inStock);
    const qs = new URLSearchParams();
    if (category) qs.set('category', category);
    if (concern) qs.set('concern', concern);
    if (q) qs.set('q', q);
    if (sort) qs.set('sort', sort);
    if (inStock) qs.set('inStock', '1');
    qs.set('limit', '120');
    setLoading(true);
    fetch(`/api/products?${qs.toString()}`)
      .then(r => r.json())
      .then(d => { setProducts(d.products || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [category, concern, q, sort, inStock]);

  const updateParams = patch => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    const s = next.toString();
    router.push(s ? `/shop?${s}` : '/shop');
  };

  const cats = boot?.categories || [];
  const concerns = boot?.concerns || [];
  const activeCat = cats.find(c => c.slug === category);
  const activeConcern = concerns.find(c => c.slug === concern);
  const totalCount = cats.reduce((n, c) => n + (c.count || 0), 0) || products.length;
  const title = q ? `Results for “${q}”` : activeCat ? activeCat.name : 'All Organic Products';

  return (
    <div className="wrap">
      <div className="shop-head">
        <div>
          <div className="muted" style={{ fontSize: 12.5 }}>
            <Link href="/">Home</Link> / <Link href="/shop">Collections</Link>
            {activeCat ? ` / ${activeCat.name}` : ''}
          </div>
          <h1>{title}</h1>
          <div className="muted" style={{ fontSize: 13 }}>
            {products.length} product{products.length === 1 ? '' : 's'} · per-product shipping shown on each item
          </div>
        </div>
        <select aria-label="Sort products" value={sort} onChange={e => updateParams({ sort: e.target.value })}>
          {SORT_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      <div className="toolbar">
        <button type="button" onClick={() => setFilterSheet(true)}>Filters</button>
        <button type="button" onClick={() => setSortSheet(true)}>Sort</button>
      </div>

      <div className="shop-layout">
        <aside className="sidebar">
          <h4>Categories</h4>
          <ul>
            <li>
              <Link href="/shop" className={!category ? 'on' : ''}>
                All products <span>{totalCount}</span>
              </Link>
            </li>
            {cats.map(c => (
              <li key={c.slug}>
                <Link href={`/shop?category=${c.slug}`} className={category === c.slug ? 'on' : ''}>
                  {c.name} <span>{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>

          <h4>Shop by Concern</h4>
          <ul>
            {concerns.map(c => (
              <li key={c.slug}>
                <Link href={`/shop?concern=${c.slug}`} className={concern === c.slug ? 'on' : ''}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div>
          {(category || concern || q || inStock) && (
            <div className="chips">
              {category && <button type="button" className="chip" onClick={() => updateParams({ category: '' })}>{activeCat?.name || category} ×</button>}
              {concern && <button type="button" className="chip" onClick={() => updateParams({ concern: '' })}>{activeConcern?.name || concern} ×</button>}
              {q && <button type="button" className="chip" onClick={() => updateParams({ q: '' })}>“{q}” ×</button>}
              {inStock && <button type="button" className="chip" onClick={() => updateParams({ inStock: '' })}>In stock only ×</button>}
            </div>
          )}

          {loading ? (
            <div className="spin" />
          ) : products.length ? (
            <div className="grid">{products.map(p => <ProductCard key={p.id} product={p} />)}</div>
          ) : (
            <div className="empty">
              <h2>Nothing matched those filters</h2>
              <p>Try searching “ghee”, “khapli”, “honey”, or clearing filters.</p>
              <Link className="btn btn-primary" href="/shop">View all products</Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Sheet */}
      <div className={`sheet ${filterSheet ? 'on' : ''}`} aria-label="Filters">
        <div className="sheet-head"><h3>Filters</h3><button type="button" className="close-x" onClick={() => setFilterSheet(false)}>&times;</button></div>
        <div className="sheet-body">
          <h4>Availability</h4>
          <label className="opt"><input type="checkbox" checked={draftInStock} onChange={e => setDraftInStock(e.target.checked)} /> <span>In stock only</span></label>
          <h4>Category</h4>
          <label className="opt"><input type="radio" name="fcat" checked={!draftCat} onChange={() => setDraftCat('')} /> <span>All products</span></label>
          {cats.map(c => (
            <label key={c.slug} className="opt"><input type="radio" name="fcat" checked={draftCat === c.slug} onChange={() => setDraftCat(c.slug)} /> <span>{c.name}</span></label>
          ))}
          <h4>Concern</h4>
          <label className="opt"><input type="radio" name="fcon" checked={!draftConcern} onChange={() => setDraftConcern('')} /> <span>Any</span></label>
          {concerns.map(c => (
            <label key={c.slug} className="opt"><input type="radio" name="fcon" checked={draftConcern === c.slug} onChange={() => setDraftConcern(c.slug)} /> <span>{c.name}</span></label>
          ))}
        </div>
        <div className="sheet-foot">
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => { setFilterSheet(false); router.push('/shop'); }}>Clear all</button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => { setFilterSheet(false); updateParams({ category: draftCat, concern: draftConcern, inStock: draftInStock ? '1' : '' }); }}>Show results</button>
        </div>
      </div>

      {/* Mobile Sort Sheet */}
      <div className={`sheet ${sortSheet ? 'on' : ''}`} aria-label="Sort">
        <div className="sheet-head"><h3>Sort by</h3><button type="button" className="close-x" onClick={() => setSortSheet(false)}>&times;</button></div>
        <div className="sheet-body">
          {SORT_OPTS.map(([v, l]) => (
            <label key={v} className="opt">
              <input type="radio" name="fsort" checked={sort === v} onChange={() => { setSortSheet(false); updateParams({ sort: v }); }} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </div>
      {(filterSheet || sortSheet) && <div className="overlay on" onClick={() => { setFilterSheet(false); setSortSheet(false); }} />}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="spin" />}>
      <ShopContent />
    </Suspense>
  );
}
