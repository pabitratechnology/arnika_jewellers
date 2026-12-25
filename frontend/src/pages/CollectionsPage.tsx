import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SeoHead } from '../components/seo/SeoHead';
import { ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { Collection, Product } from '../types';
import { ProductCard } from '../components/product/ProductCard';

const OCCASION_FILTERS = ['All', 'Bridal', 'Everyday', 'Office', 'Festive'];

export function CollectionsPage() {
  const [occasion, setOccasion] = useState('All');

  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ['collections'],
    queryFn: async () => (await api.get('/collections')).data.data,
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['collections-products'],
    queryFn: async () => (await api.get('/products?limit=24')).data.data,
  });

  const filteredCols = occasion === 'All' ? collections : collections.filter((c) => c.occasion?.toLowerCase() === occasion.toLowerCase());

  return (
    <div>
      <SeoHead
        title="Signature Collections — Bridal, Everyday & Heritage | Arnika"
        description="Explore Aurelia Bridal, Lumina Everyday, Sovereign Heritage, and Atelier Workwear collections."
        canonicalPath="/collections"
      />

      <section className="bg-[#0B4A44] text-white py-20 text-center px-4">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#E4D2B0]">Signature Worlds</p>
        <h1 className="font-serif text-5xl sm:text-6xl text-white mt-2">Curated Collections</h1>
        <p className="text-sm text-[#D8E6DF] max-w-xl mx-auto mt-3">
          From heirloom 22K bridal polki to weightless 18K everyday solitaires — crafted for every expression of her life.
        </p>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Collections' }]} />
        {/* Occasion Filter Tabs */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {OCCASION_FILTERS.map((occ) => (
            <button
              key={occ}
              onClick={() => setOccasion(occ)}
              className={`px-5 py-2 text-xs uppercase tracking-[0.16em] border rounded-[3px] transition-colors ${
                occasion === occ ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF] text-[#3C3C3C] hover:border-[#0B4A44]'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>

        {/* Collection Editorial Cards */}
        <div className="space-y-16">
          {filteredCols.map((col, idx) => {
            const colProducts = products.filter((p) => p.collectionId === col.id).slice(0, 4);
            return (
              <div key={col.id} className="space-y-8">
                <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-[#E8E7DF] p-6 lg:p-10 ${idx % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                  <div className="lg:col-span-6 aspect-[16/10] overflow-hidden bg-[#F6F2E9]">
                    <img src={col.heroImageUrl} alt={col.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[#B98E4C]">{col.tagline}</p>
                    <h2 className="font-serif text-4xl text-[#0B4A44]">{col.name}</h2>
                    <p className="text-sm text-[#7A7468] leading-relaxed">{col.description}</p>
                    <Link to={`/shop?collection=${col.slug}`} className="btn-primary inline-flex items-center gap-2">
                      Explore {col.name} <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {colProducts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {colProducts.map((p) => <ProductCard key={p.id} product={p} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
