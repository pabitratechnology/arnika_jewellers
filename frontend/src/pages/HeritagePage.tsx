import { useState } from 'react';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SeoHead } from '../components/seo/SeoHead';
import { Link } from 'react-router-dom';
import { ShieldCheck, Award, Gem, Sparkles } from 'lucide-react';

const MILESTONES = [
  { year: '1936', place: 'BARIPADA', title: 'The Foundation of Khimji Dayabhai & Brothers', detail: 'Established in Baripada, Odisha with a singular promise of pure gold and honest craftsmanship.' },
  { year: '1950s', place: 'PURITY & HONESTY', title: 'A Foundation Built on Values', detail: 'Earned multi-generational family trust across Eastern India through transparent weight and karigari.' },
  { year: '1970s', place: 'TRUST & BONDS', title: 'Growing with Generations', detail: 'Became the preferred bridal and heirloom jeweller for thousands of households.' },
  { year: '1998', place: 'BALASORE', title: 'Store Opens in Balasore', detail: 'Expanded our physical atelier footprint with dedicated bridal and hallmarking lounges.' },
  { year: '1999', place: 'MILESTONE', title: 'The Beginning of Khimji Dayabhai Co. Group', detail: 'Unified our heritage craftsmanship under a modern group governance structure.' },
  { year: '2016', place: 'BHADRAK', title: 'The Legacy Reaches Bhadrak', detail: 'Opened our contemporary showroom bringing BIS-hallmarked fine jewellery to Bhadrak.' },
  { year: '2020', place: 'youlry.com', title: 'The Journey Goes Digital', detail: 'Launched digital-first fine jewellery commerce with insured doorstep delivery.' },
  { year: '2025', place: 'ARNIKA', title: 'A New Chapter in a Trusted Legacy', detail: 'Unveiled Arnika at Janpath Road, Bhubaneswar — contemporary jewellery that moves with you.' },
];

export function HeritagePage() {
  const [selectedYear, setSelectedYear] = useState(MILESTONES[7]);

  return (
    <div>
      <SeoHead
        title="90 Years of Heritage & Craftsmanship (1936–2026) | Arnika"
        description="Explore the 90-year legacy of Khimji Dayabhai Co. Group from 1936 Baripada to Arnika Bhubaneswar."
        canonicalPath="/heritage"
      />

      <section className="bg-[#0B4A44] text-white py-20 px-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#E4D2B0]">1936 — 2026</p>
        <h1 className="font-serif text-5xl sm:text-6xl text-white mt-2">90 Years of Trust</h1>
        <p className="text-sm text-[#D8E6DF] max-w-2xl mx-auto mt-3">
          Crafted by Khimji Dayabhai Co. Group — nine decades of purity, transparency, and heirloom artistry.
        </p>
      </section>

      {/* Interactive Timeline */}
      <section className="bg-[#F6F2E9] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Heritage' }]} />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-10">
            {MILESTONES.map((m) => (
              <button
                key={m.year}
                onClick={() => setSelectedYear(m)}
                className={`p-3 border text-center transition-all rounded-[3px] ${
                  selectedYear.year === m.year
                    ? 'bg-[#0B4A44] text-white border-[#0B4A44]'
                    : 'bg-white text-[#0B4A44] border-[#E8E7DF] hover:border-[#B98E4C]'
                }`}
              >
                <div className="font-serif text-xl">{m.year}</div>
                <div className={`text-[9px] tracking-[0.14em] uppercase mt-0.5 ${selectedYear.year === m.year ? 'text-[#E4D2B0]' : 'text-[#B98E4C]'}`}>
                  {m.place}
                </div>
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E8E7DF] p-8 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 text-center md:text-left border-b md:border-b-0 md:border-r border-[#E8E7DF] pb-6 md:pb-0 md:pr-6">
              <p className="text-xs uppercase tracking-[0.22em] text-[#B98E4C]">{selectedYear.place}</p>
              <p className="font-serif text-6xl text-[#0B4A44] mt-1">{selectedYear.year}</p>
            </div>
            <div className="md:col-span-8 space-y-3">
              <h2 className="font-serif text-3xl text-[#0B4A44]">{selectedYear.title}</h2>
              <p className="text-sm text-[#7A7468] leading-relaxed">{selectedYear.detail}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship Pillars */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-4xl text-[#0B4A44] text-center mb-12">The Arnika Quality Charter</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { icon: ShieldCheck, title: 'BIS HUID Hallmarking', desc: 'Every gold piece carries a laser-etched 6-character HUID verifiable on the BIS Care app.' },
              { icon: Gem, title: 'IGI Certified Diamonds', desc: 'Natural VVS-EF diamonds graded for cut, clarity, colour, and ethical provenance.' },
              { icon: Sparkles, title: '24-Karat Transparency', desc: 'Itemized breakdown of metal weight, daily bullion rate, making charges, and 3% GST.' },
              { icon: Award, title: 'Lifetime Buyback', desc: '100% prevailing gold value on exchange and transparent buyback across our boutiques.' },
            ].map((p) => (
              <div key={p.title} className="bg-[#FBF8F2] border border-[#E8E7DF] p-6 space-y-3">
                <p.icon className="w-6 h-6 text-[#B98E4C]" />
                <h3 className="font-serif text-2xl text-[#0B4A44]">{p.title}</h3>
                <p className="text-xs text-[#7A7468] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link to="/shop" className="btn-primary">Explore Hallmarked Creations</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
