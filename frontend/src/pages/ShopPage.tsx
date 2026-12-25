import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { Category, Collection, Product } from '../types';
import { ProductCard } from '../components/product/ProductCard';
import { useCartStore } from '../store/useCartStore';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SeoHead } from '../components/seo/SeoHead';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareList, toggleCompare } = useCartStore();
  const [showCompare, setShowCompare] = useState(false);

  const category = searchParams.get('category') || '';
  const collection = searchParams.get('collection') || '';
  const metal = searchParams.get('metal') || '';
  const purity = searchParams.get('purity') || '';
  const occasion = searchParams.get('occasion') || '';
  const sort = searchParams.get('sort') || 'featured';
  const q = searchParams.get('q') || '';
  const page = Number(searchParams.get('page') || 1);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ['collections'],
    queryFn: async () => (await api.get('/collections')).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['products', searchParams.toString()],
    queryFn: async () => (await api.get(`/products?${searchParams.toString()}`)).data,
  });

  const products: Product[] = data?.data || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SeoHead
        title="Fine Jewellery Collection — 22K Gold & Natural Diamonds | Arnika"
        description="Browse BIS HUID hallmarked 22K & 18K gold, diamond rings, necklaces, bangles, and bridal jewellery with transparent pricing."
        canonicalPath="/shop"
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Fine Jewellery' }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-[#E8E7DF] pb-6 mb-8 gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#B99A62]">Arnika Catalogue</p>
          <h1 className="font-serif text-4xl text-[#252D2A] mt-1">
            {q ? `Search: "${q}"` : collection ? collection.replace(/-/g, ' ') : category ? category.replace(/-/g, ' ') : 'All Fine Jewellery'}
          </h1>
          <p className="text-xs text-[#75817C] mt-1">{pagination.total} creations found</p>
        </div>

        <div className="flex items-center gap-3">
          {compareList.length > 0 && (
            <button onClick={() => setShowCompare(true)} className="btn-gold py-2 px-4">
              Compare ({compareList.length})
            </button>
          )}
          <select
            value={sort}
            onChange={(e) => setFilter('sort', e.target.value)}
            className="bg-white border border-[#E8E7DF] px-3 py-2 text-xs uppercase tracking-[0.12em] text-[#252D2A]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-[#E8E7DF] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold text-[#0D5759]">
                <SlidersHorizontal className="w-4 h-4 text-[#B99A62]" /> Filters
              </span>
              <button onClick={() => setSearchParams({})} className="text-[11px] text-[#0D5759] underline">Reset</button>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.15em] font-semibold block mb-2">Category</label>
              <select value={category} onChange={(e) => setFilter('category', e.target.value)} className="w-full border border-[#E8E7DF] p-2 text-xs">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.15em] font-semibold block mb-2">Collection</label>
              <select value={collection} onChange={(e) => setFilter('collection', e.target.value)} className="w-full border border-[#E8E7DF] p-2 text-xs">
                <option value="">All Collections</option>
                {collections.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.15em] font-semibold block mb-2">Purity</label>
              <div className="flex flex-wrap gap-2">
                {['24K', '22K', '18K', '14K'].map((pur) => (
                  <button
                    key={pur}
                    onClick={() => setFilter('purity', purity === pur ? '' : pur)}
                    className={`px-3 py-1 text-xs border ${purity === pur ? 'bg-[#0D5759] text-white border-[#0D5759]' : 'border-[#E8E7DF] text-[#252D2A]'}`}
                  >
                    {pur}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.15em] font-semibold block mb-2">Occasion</label>
              <select value={occasion} onChange={(e) => setFilter('occasion', e.target.value)} className="w-full border border-[#E8E7DF] p-2 text-xs">
                <option value="">All Occasions</option>
                <option value="Everyday">Everyday</option>
                <option value="Office">Work & Office</option>
                <option value="Festive">Festive</option>
                <option value="Bridal">Bridal</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.15em] font-semibold block mb-2">Metal</label>
              <select value={metal} onChange={(e) => setFilter('metal', e.target.value)} className="w-full border border-[#E8E7DF] p-2 text-xs">
                <option value="">All Metals</option>
                <option value="Gold">Gold</option>
                <option value="Silver">Silver</option>
                <option value="Platinum">Platinum</option>
              </select>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-96 bg-white border border-[#E8E7DF] animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#E8E7DF] p-16 text-center">
              <p className="font-serif text-2xl">No creations match your filters</p>
              <button onClick={() => setSearchParams({})} className="btn-primary mt-4">Clear Filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex justify-center gap-2">
              {[...Array(pagination.totalPages)].map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setFilter('page', String(idx + 1))}
                  className={`px-4 py-2 text-xs border ${page === idx + 1 ? 'bg-[#0D5759] text-white border-[#0D5759]' : 'bg-white border-[#E8E7DF]'}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCompare && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setShowCompare(false)}>
          <div className="bg-white max-w-4xl w-full p-6 max-h-[85vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-4 border-b border-[#E8E7DF]">
              <h2 className="font-serif text-2xl text-[#0D5759]">Compare Creations</h2>
              <button onClick={() => setShowCompare(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-6">
              {compareList.map((p) => (
                <div key={p.id} className="border border-[#E8E7DF] p-4 space-y-2 text-xs">
                  <img src={p.mainImageUrl} alt={p.name} className="w-full h-44 object-cover" />
                  <p className="font-serif text-base font-semibold text-[#0D5759]">{p.name}</p>
                  <p>Price: <strong>{formatINR(p.sellingPrice)}</strong></p>
                  <p>Purity: {p.purity} {p.metalType}</p>
                  <p>Gold Weight: {p.goldWeightGrams}g</p>
                  <p>Diamond: {p.diamondWeightCarats} ct</p>
                  <button onClick={() => toggleCompare(p)} className="text-[#0D5759] underline pt-2">Remove</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
