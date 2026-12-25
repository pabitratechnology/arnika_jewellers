import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div>
      <Helmet>
        <title>About Arnika — Crafted by Khimji Dayabhai Co. Group</title>
        <meta name="description" content="Discover the story of Arnika Fine Jewellery — contemporary Indian luxury rooted in 90 years of trust." />
      </Helmet>

      <section className="bg-[#F6F2E9] py-20 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <p className="text-[11px] uppercase tracking-[0.25em] text-[#B98E4C]">Our Philosophy</p>
            <h1 className="font-serif text-5xl text-[#0B4A44] leading-tight">Jewellery That Moves With You.</h1>
            <p className="text-sm text-[#7A7468] leading-relaxed">
              Born from the 90-year legacy of Khimji Dayabhai Co. Group, Arnika reimagines fine jewellery for the modern Indian woman. Every silhouette balances architectural lightness with enduring heirloom value.
            </p>
            <div className="flex gap-4 pt-2">
              <Link to="/collections" className="btn-primary">Explore Collections</Link>
              <Link to="/heritage" className="btn-outline">Our 90-Year Heritage</Link>
            </div>
          </div>
          <div className="aspect-[3/4] overflow-hidden bg-[#DCCBB4]">
            <img
              src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85"
              alt="Arnika Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
