import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { ArrowRight, Award, BadgeCheck, Gem, Store, MapPin, Clock, Phone, Sparkles, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { Product } from '../types';
import { ProductCard } from '../components/product/ProductCard';
import { JewelleryShowcase3D } from '../components/three/JewelleryShowcase3D';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';

const HERO_SLIDES = [
  {
    eyebrow: 'FOREVER BEGINS WITH TRANSPARENCY',
    title: 'Wedding Collection',
    sub: '24-KARAT TRANSPARENT',
    ctaText: 'Explore Bridal',
    ctaLink: '/shop?collection=aurelia-bridal',
    img: '/images/hero-gen-1.jpg',
    thumbLabel: 'Bridal Couture',
    loc: 'Bhubaneswar · Janpath Road',
  },
  {
    eyebrow: 'FOR EVERY WAY SHE MOVES',
    title: 'Lumina Everyday',
    sub: 'WEIGHTLESS 22K & 18K GOLD',
    ctaText: 'Shop Everyday',
    ctaLink: '/shop?collection=lumina-everyday',
    img: '/images/hero-gen-2.jpg',
    thumbLabel: 'Everyday Silk',
    loc: 'IGI Certified Natural Diamonds',
  },
  {
    eyebrow: 'CRAFTED BY KHIMJI DAYABHAI CO. GROUP',
    title: 'Aurelia Heritage',
    sub: 'BIS HUID HALLMARKED PURITY',
    ctaText: 'Discover Heritage',
    ctaLink: '/heritage',
    img: '/images/hero-arnika.jpg',
    thumbLabel: 'Heritage Edit',
    loc: '90 Years of Trust (1936 – 2026)',
  },
  {
    eyebrow: 'SCULPTED MODERN SILHOUETTES',
    title: 'Atelier Workwear',
    sub: 'EFFORTLESS DAY-TO-EVENING GOLD',
    ctaText: 'Shop Workwear',
    ctaLink: '/shop?collection=atelier-workwear',
    img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1800&q=90',
    thumbLabel: 'Workwear',
    loc: '18K Architectural Fine Jewellery',
  },
  {
    eyebrow: 'HAND-CHISELED NAKSHI & FILIGREE',
    title: 'Royal Kadas & Bangles',
    sub: 'CELEBRATE EVERY MILESTONE',
    ctaText: 'Explore Bangles',
    ctaLink: '/shop?category=bangles',
    img: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1800&q=90',
    thumbLabel: 'Royal Bangles',
    loc: 'Lifetime Buyback & Exchange',
  },
  {
    eyebrow: 'VVS-EF NATURAL DIAMONDS',
    title: 'Noor Solitaires',
    sub: 'INSPECT IN INTERACTIVE 3D',
    ctaText: 'View Solitaires',
    ctaLink: '/product/noor-solitaire-diamond-ring',
    img: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1800&q=90',
    thumbLabel: 'Solitaires',
    loc: '100% Insured Express Delivery',
  },
];

const HERITAGE_TIMELINE = [
  { year: '1936', place: 'BARIPADA', label: 'The Foundation of Khimji Dayabhai & Brothers' },
  { year: '1950s', place: 'PURITY & HONESTY', label: 'A foundation built on values.' },
  { year: '1970s', place: 'TRUST & BONDS', label: 'Growing with generations.' },
  { year: '1998', place: 'BALASORE', label: 'Store opens in Balasore.' },
  { year: '1999', place: 'MILESTONE', label: 'The Beginning of Khimji Dayabhai Co. Group' },
  { year: '2016', place: 'BHADRAK', label: 'The legacy reaches Bhadrak.' },
  { year: '2020', place: 'youlry.com', label: 'The journey goes digital.' },
  { year: '2025', place: 'ARNIKA', label: 'A new chapter in a trusted legacy.' },
];

const OCCASIONS = [
  { name: 'Everyday', note: 'Light. Effortless. Hers.', slug: 'lumina-everyday', img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=700&q=85' },
  { name: 'Work & Occasion', note: 'Elegant from day to evening.', slug: 'atelier-workwear', img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=85' },
  { name: 'Celebrations', note: 'For moments to remember.', slug: 'sovereign-heritage', img: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85' },
  { name: 'Weddings', note: "For life's biggest moments.", slug: 'aurelia-bridal', img: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=700&q=85' },
];

const VISUAL_CATS = [
  { label: 'Gold Bar', slug: 'gold-coins-bars', img: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=600&q=85' },
  { label: 'Necklaces', slug: 'necklaces', img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=85' },
  { label: 'Earrings', slug: 'earrings', img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=600&q=85' },
  { label: 'Rings', slug: 'rings', img: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=85' },
  { label: 'Bangles', slug: 'bangles', img: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=600&q=85' },
];

const GLAMOUR_LOOKS = [
  { title: 'Temple Nakshi', img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=85', to: '/shop?collection=sovereign-heritage' },
  { title: 'Emerald Solitaire', img: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=600&q=85', to: '/shop?category=earrings' },
  { title: 'Aurelia Bridal', img: '/images/hero-arnika.jpg', to: '/shop?collection=aurelia-bridal' },
  { title: 'Diamond Drops', img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=600&q=85', to: '/shop?category=earrings' },
  { title: 'Lumina Gold', img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=600&q=85', to: '/shop?collection=lumina-everyday' },
];

export function HomePage() {
  const [heroIdx, setHeroIdx] = useState(0);
  const [glamourIdx, setGlamourIdx] = useState(2);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [showOfferPopup, setShowOfferPopup] = useState(false);
  const [offerEmail, setOfferEmail] = useState('');
  const [offerSent, setOfferSent] = useState(false);
  const { addItem } = useCartStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    const timer = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length), 6500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const seen = sessionStorage.getItem('arnika_offer_seen');
    if (!seen) {
      const t = setTimeout(() => setShowOfferPopup(true), 4500);
      return () => clearTimeout(t);
    }
  }, []);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['home-products'],
    queryFn: async () => (await api.get('/products?limit=24')).data.data,
  });

  const { data: goldRates = [] } = useQuery<Array<{ metalType: string; purity: string; ratePerGram: number }>>({
    queryKey: ['gold-rates'],
    queryFn: async () => (await api.get('/gold-rates')).data.data,
  });

  const activeSlide = HERO_SLIDES[heroIdx];
  const featuredProducts = products.slice(0, 8);

  return (
    <div>
      <Helmet>
        <title>Arnika — Contemporary Jewellery, Bhubaneswar | Crafted by Khimji Dayabhai Co. Group</title>
        <meta name="description" content="Arnika is a contemporary jewellery experience crafted by Khimji Dayabhai Co. Group. 90 years of trust and craftsmanship. Visit our showroom at Janpath Road, Bhubaneswar." />
      </Helmet>

      {/* Live Bullion Rate Bar */}
      {goldRates.length > 0 && (
        <div className="bg-[#FBF8F2] border-b border-[#0B4A44]/10 py-2 px-4 overflow-x-auto">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-6 text-[11px] tracking-[0.14em] uppercase whitespace-nowrap">
            <span className="text-[#0B4A44] font-medium">Today&apos;s Bullion Rates:</span>
            {goldRates.slice(0, 4).map((r) => (
              <span key={`${r.metalType}-${r.purity}`} className="text-[#3C3C3C]">
                {r.purity} {r.metalType}: <strong className="text-[#0B4A44] font-medium">{formatINR(r.ratePerGram)}/g</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 01 · MULTI-SLIDE EYE-CATCHING HERO CAROUSEL */}
      <section className="relative md:min-h-[680px] lg:min-h-[720px] flex flex-col md:flex-row md:items-center text-white overflow-hidden bg-[#083833]">
        {/* Mobile Top Portrait Image (100% visible, never hidden by dark scrim) */}
        <div className="md:hidden relative w-full h-[300px] sm:h-[380px] overflow-hidden bg-[#083833]">
          <AnimatePresence mode="wait">
            <motion.img
              key={`mob-${activeSlide.img}`}
              src={activeSlide.img}
              alt={activeSlide.title}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="w-full h-full object-cover object-top"
            />
          </AnimatePresence>
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#083833] to-transparent" />
        </div>

        {/* Desktop Full-Bleed Campaign Image */}
        <AnimatePresence mode="wait">
          <motion.img
            key={activeSlide.img}
            src={activeSlide.img}
            alt={activeSlide.title}
            initial={{ opacity: 0, scale: 1.07 }}
            animate={{ opacity: 0.9, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="hidden md:block absolute inset-0 w-full h-full object-cover object-right"
          />
        </AnimatePresence>
        <div
          className="hidden md:block absolute inset-0"
          style={{ background: 'linear-gradient(90deg, rgba(8,40,36,0.92) 0%, rgba(8,40,36,0.68) 40%, rgba(8,40,36,0.18) 70%, rgba(8,40,36,0.05) 100%)' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-2 pb-14 md:py-16 w-full">
          <motion.div
            key={activeSlide.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-xl"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="h-[1px] w-8 bg-[#CBA86A]" />
              <p className="text-xs sm:text-sm tracking-[0.2em] uppercase text-[#E4D2B0] font-medium">
                {activeSlide.eyebrow}
              </p>
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl text-white font-light leading-[1.03] mb-3">
              {activeSlide.title}
            </h1>
            <p className="text-base sm:text-xl tracking-[0.12em] text-[#E4D2B0] mb-8 font-light">
              {activeSlide.sub}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to={activeSlide.ctaLink} className="btn-primary shadow-[0_8px_24px_rgba(11,74,68,0.45)]">
                {activeSlide.ctaText}
              </Link>
              <Link
                to="/visit"
                className="text-[12px] uppercase tracking-[0.14em] text-white border-b border-white/55 pb-1 hover:text-[#E4D2B0] hover:border-[#E4D2B0] transition-colors"
              >
                Visit the store
              </Link>
            </div>
            <p className="text-xs tracking-[0.06em] text-white/85 mt-6 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#CBA86A]" /> {activeSlide.loc}
            </p>
          </motion.div>
        </div>

        {/* Interactive Thumbnail Strip (Bottom Right) */}
        <div className="hidden md:flex absolute bottom-6 right-12 z-20 items-center gap-2.5 bg-[#092522]/75 backdrop-blur-md p-2 rounded-[4px] border border-[#B98E4C]/30">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.title}
              onClick={() => setHeroIdx(i)}
              className={`group relative w-16 h-11 overflow-hidden rounded-[2px] border transition-all ${
                heroIdx === i ? 'border-[#CBA86A] ring-1 ring-[#CBA86A] scale-105' : 'border-white/20 opacity-65 hover:opacity-100'
              }`}
              title={s.thumbLabel}
            >
              <img src={s.img} alt={s.thumbLabel} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>

        {/* Carousel Controls */}
        <button
          onClick={() => setHeroIdx((heroIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous slide"
          className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-[#0B4A44] items-center justify-center text-white transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => setHeroIdx((heroIdx + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="hidden md:flex absolute right-12 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-[#0B4A44] items-center justify-center text-white transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="md:hidden absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setHeroIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${heroIdx === i ? 'w-7 bg-[#CBA86A]' : 'w-2 bg-white/40'}`}
            />
          ))}
        </div>

        <span className="hidden sm:block absolute right-5 top-1/2 -translate-y-1/2 rotate-180 [writing-mode:vertical-rl] text-[10px] tracking-[0.34em] uppercase text-white/70 z-10">
          T &amp; C Apply*
        </span>
      </section>

      {/* 02 · SEASONAL PICKS BENTO GRID */}
      <section className="bg-white py-16 border-b border-[#E8E7DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4 grid grid-rows-2 gap-4">
              <Link to="/shop?category=necklaces" className="group relative overflow-hidden rounded-[6px] bg-[#FBF8F2] h-56">
                <img src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=85" alt="22K Gold Necklaces" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-1 text-[11px] uppercase tracking-wider text-[#0B4A44]">22K Heritage Necklaces</span>
              </Link>
              <Link to="/shop?collection=lumina-everyday" className="group relative overflow-hidden rounded-[6px] bg-[#FBF8F2] h-56">
                <img src="https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=700&q=85" alt="Emerald & Diamond" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-1 text-[11px] uppercase tracking-wider text-[#0B4A44]">Emerald &amp; Diamonds</span>
              </Link>
            </div>

            <Link to="/collections" className="md:col-span-4 group relative overflow-hidden rounded-[6px] bg-[#083833] min-h-[464px] flex items-end justify-center p-8 text-center">
              <img src="/images/occasions-arnika.jpg" alt="Shine with Seasonal Picks" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#083833]/85 via-transparent to-transparent" />
              <div className="relative text-white">
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#E4D2B0]">Curated Edit</p>
                <h2 className="font-serif text-3xl sm:text-4xl text-white mt-1">Shine with Seasonal Picks</h2>
              </div>
            </Link>

            <div className="md:col-span-4 grid grid-rows-2 gap-4">
              <Link to="/shop?metal=Silver" className="group relative overflow-hidden rounded-[6px] bg-[#FBF8F2] h-56">
                <img src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85" alt="Bangles & Kadas" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-1 text-[11px] uppercase tracking-wider text-[#0B4A44]">Handcrafted Kadas</span>
              </Link>
              <Link to="/shop?category=mangalsutra" className="group relative overflow-hidden rounded-[6px] bg-[#FBF8F2] h-56">
                <img src="https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=700&q=85" alt="Modern Mangalsutra" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-1 text-[11px] uppercase tracking-wider text-[#0B4A44]">Modern Mangalsutras</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 03 · FOR EVERY WAY SHE MOVES */}
      <section className="bg-[#FBF8F2] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl sm:text-5xl text-[#0B4A44] text-center mb-10">For every way she moves.</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            {OCCASIONS.map((o) => (
              <Link key={o.name} to={`/shop?collection=${o.slug}`} className="group bg-white block hover:shadow-[0_10px_28px_rgba(11,74,68,0.12)] transition-shadow">
                <div className="aspect-[3/4] overflow-hidden bg-[#E6D6BE]">
                  <img src={o.img} alt={o.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-4 text-center">
                  <h3 className="text-[12px] uppercase tracking-[0.18em] text-[#0B4A44] group-hover:text-[#B98E4C] transition-colors mb-1 font-sans">
                    {o.name}
                  </h3>
                  <p className="text-xs text-[#7A7468]">{o.note}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 04 · SPLIT STORY BANNER (Why Arnika) */}
      <section className="bg-[#0B4A44] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden rounded-tr-[48px] rounded-bl-[48px] border border-[#B98E4C]/30">
              <img src="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=85" alt="Arnika Boutique Consultation" className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#E4D2B0]">Why Arnika</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-white leading-tight">
              Odisha&apos;s 90-Year <span className="italic text-[#CBA86A]">Trusted</span> Jewellery Legacy
            </h2>
            <p className="text-sm text-[#D8E6DF]/85 leading-relaxed">
              Born from the legacy of Khimji Dayabhai Co. Group (since 1936), Arnika unites generational karigari with 24-karat transparency — itemized weight, live bullion rates, and BIS HUID certification on every piece.
            </p>
            <Link to="/heritage" className="btn-outline inline-flex items-center gap-2 border-white/50 text-white hover:bg-white hover:text-[#0B4A44]">
              Our 90-Year Story <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 05 · CURATED CREATIONS (Real Database Products) */}
      <section className="bg-white py-16 lg:py-20 border-b border-[#E8E7DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#B98E4C]">Signature Pieces</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#0B4A44] mt-1">Curated Creations</h2>
            </div>
            <Link to="/shop" className="text-xs uppercase tracking-[0.16em] text-[#0B4A44] hover:text-[#B98E4C] flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        </div>
      </section>

      {/* 06 · INFINITY BRIDAL BANNER */}
      <section className="relative bg-[#083833] text-white py-20 overflow-hidden">
        <img src="https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=1600&q=85" alt="Infinity Bridal" className="absolute right-0 top-0 h-full w-full lg:w-1/2 object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#083833] via-[#083833]/90 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-lg space-y-5">
            <Gem className="w-6 h-6 text-[#CBA86A]" />
            <h2 className="font-serif text-4xl sm:text-5xl text-white">
              Infinity <span className="italic text-[#CBA86A]">Bridal</span> Options
            </h2>
            <p className="text-sm text-[#D8E6DF]/85 leading-relaxed">
              For your big day and every celebration around it, adorn yourself with heirloom 22K polki, jadau, and temple masterpieces crafted over 240 artisan hours.
            </p>
            <Link to="/shop?collection=aurelia-bridal" className="btn-gold inline-flex items-center gap-2">
              View Bridal Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 07 · DESIGNED TO FEEL GLAMOUR (Center-Zoom Carousel) */}
      <section className="bg-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-serif text-4xl sm:text-5xl text-[#0B4A44] mb-10">
            Designed to Feel <span className="italic text-[#B98E4C]">Glamour</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
            {GLAMOUR_LOOKS.map((look, i) => {
              const isCenter = i === glamourIdx;
              return (
                <div
                  key={look.title}
                  onClick={() => setGlamourIdx(i)}
                  className={`cursor-pointer relative overflow-hidden rounded-[4px] transition-all duration-300 ${
                    isCenter ? 'aspect-[3/4] ring-2 ring-[#B98E4C] shadow-xl scale-105 z-10' : 'aspect-[4/5] opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={look.img} alt={look.title} className="w-full h-full object-cover" />
                  {isCenter && (
                    <div className="absolute inset-x-0 bottom-4 flex justify-center">
                      <Link to={look.to} className="bg-[#0B4A44] text-white px-5 py-2 text-[10px] uppercase tracking-[0.18em]">
                        View More
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-center gap-2 mt-8">
            {GLAMOUR_LOOKS.map((_, i) => (
              <button
                key={i}
                onClick={() => setGlamourIdx(i)}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${glamourIdx === i ? 'bg-[#0B4A44] ring-2 ring-[#B98E4C]' : 'bg-[#E8E7DF]'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 08 · A CLOSER LOOK AT ARNIKA (5-Column Deep Teal) */}
      <section className="bg-[#0B4A44] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl sm:text-5xl text-white text-center mb-12">A closer look at Arnika.</h2>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-4 lg:gap-6 justify-center">
            {VISUAL_CATS.map((c) => (
              <Link key={c.label} to={`/shop?category=${c.slug}`} className="group text-center block">
                <div className="aspect-square rounded-[2px] overflow-hidden bg-[#0F5A52] mb-3">
                  <img src={c.img} alt={c.label} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-white/85 group-hover:text-[#E4D2B0]">
                  {c.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 09 · INTERACTIVE 3D ATELIER */}
      <section className="bg-[#FBF8F2] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#0B4A44] flex items-center gap-2 font-medium">
              <Sparkles className="w-4 h-4 text-[#B98E4C]" /> Real-Time 3D Inspection
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#0B4A44] leading-tight">
              Examine Every Facet in Interactive 3D
            </h2>
            <p className="text-sm text-[#7A7468] leading-relaxed">
              Rotate our signature solitaire silhouette in 360° studio lighting. Each diamond is hand-set in hallmarked gold with complete price transparency.
            </p>
            <div className="pt-2 flex gap-4">
              <Link to="/product/noor-solitaire-diamond-ring" className="btn-primary">Inspect Solitaire</Link>
              <Link to="/shop?category=rings" className="btn-outline">All Rings</Link>
            </div>
          </div>
          <div className="lg:col-span-7">
            <JewelleryShowcase3D />
          </div>
        </div>
      </section>

      {/* 10 · SPECIAL DEALS 50/50 SPLIT */}
      <section className="grid grid-cols-1 lg:grid-cols-2">
        <div className="h-80 lg:h-[420px] bg-[#F6F2E9] overflow-hidden">
          <img src="https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=85" alt="Special Deals" className="w-full h-full object-cover" />
        </div>
        <div className="bg-[#092522] text-white p-10 lg:p-16 flex flex-col justify-center items-center text-center space-y-4">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#E4D2B0]">Limited Offer &amp; Privilege</p>
          <h2 className="font-serif text-4xl sm:text-5xl text-white">
            Enjoy <span className="italic text-[#CBA86A]">Special Deals</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#D8E6DF]/80 max-w-md">
            Use code <strong className="text-[#E4D2B0]">ARNIKA10</strong> for 10% off making charges or <strong className="text-[#E4D2B0]">BRIDAL5000</strong> on bridal orders above ₹1,00,000.
          </p>
          <Link to="/shop" className="btn-gold mt-2 inline-flex items-center gap-2">
            Shop Privileges <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 11 · HERITAGE TIMELINE (1936–2025) */}
      <section className="bg-[#F6F2E9] py-16 lg:py-20" id="heritage">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-3">
            <div className="aspect-[4/3] overflow-hidden bg-[#DCCBB4] max-w-xs mx-auto">
              <img src="https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=700&q=85" alt="Khimji Dayabhai Heritage" loading="lazy" className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="lg:col-span-7 text-center">
            <h2 className="font-serif text-3xl sm:text-5xl text-[#0B4A44]">90 years of trust.</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6 my-8">
              {HERITAGE_TIMELINE.map((node) => (
                <div key={node.year} className="relative pt-4 border-t-2 border-[#B98E4C] text-center">
                  <span className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#B98E4C]" />
                  <div className="font-serif text-xl text-[#0B4A44]">{node.year}</div>
                  <div className="text-[10px] tracking-[0.14em] uppercase text-[#B98E4C] font-medium mt-0.5">{node.place}</div>
                  <p className="text-[11px] text-[#7A7468] mt-1 leading-snug">{node.label}</p>
                </div>
              ))}
            </div>
            <Link to="/heritage" className="btn-outline py-2 px-5">Explore Full Timeline</Link>
          </div>
          <div className="hidden lg:block lg:col-span-2 text-right">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#7A7468] leading-[2.1]">
              A rich<br />legacy<br /><br />A brighter<br />tomorrow
            </p>
          </div>
        </div>
      </section>

      {/* 12 · TRUST INDICATORS + GOOGLE REVIEWS */}
      <section className="bg-white py-14 border-y border-[#0B4A44]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center pb-12 border-b border-[#E8E7DF]">
            {[
              { icon: Award, title: '90 years', note: 'Trust & craftsmanship' },
              { icon: BadgeCheck, title: 'BIS hallmarked', note: 'Quality assurance' },
              { icon: Gem, title: 'Contemporary', note: "Designed for today's woman" },
              { icon: Store, title: 'Bhubaneswar', note: 'A new jewellery experience' },
            ].map((item) => (
              <div key={item.title}>
                <div className="w-12 h-12 mx-auto mb-3 border border-[#B98E4C] rounded-full flex items-center justify-center text-[#B98E4C]">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="text-xs uppercase tracking-[0.16em] text-[#0B4A44] font-sans font-medium mb-1">{item.title}</h3>
                <p className="text-xs text-[#7A7468]">{item.note}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-12">
            <div className="bg-[#FBF8F2] border border-[#0B4A44]/15 rounded-[3px] p-6 flex flex-col justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#7A7468] mb-1">Google rating</p>
                <div className="flex items-end gap-2">
                  <span className="font-serif text-5xl text-[#0B4A44] leading-none">4.9</span>
                  <span className="text-[#CBA86A] text-sm tracking-widest mb-1">★★★★★</span>
                </div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#7A7468] mt-2">337 Google reviews</p>
              </div>
              <a href="https://maps.app.goo.gl/6fCtcnYuuLEkU1xn8" target="_blank" rel="noopener noreferrer" className="btn-outline w-full text-center mt-5 py-2.5">
                Read all Google reviews
              </a>
            </div>
            {[
              { quote: 'Warm, premium interiors and a collection spanning everyday pieces to bridal jewellery.', cite: '— Google review' },
              { quote: 'Great range of gold jewellery, friendly staff and a pleasant shopping experience.', cite: '— Debasmita, Google review' },
              { quote: 'Helpful, friendly staff made for a smooth visit and a strong new collection.', cite: '— Google review' },
            ].map((r, i) => (
              <blockquote key={i} className="bg-[#FBF8F2] border border-[#0B4A44]/15 rounded-[3px] p-5 flex flex-col justify-between">
                <div>
                  <div className="text-[#CBA86A] text-sm tracking-widest mb-2">★★★★★</div>
                  <p className="text-[13px] italic text-[#3C3C3C] leading-relaxed">{r.quote}</p>
                </div>
                <cite className="text-xs not-italic text-[#7A7468] mt-4 block">{r.cite}</cite>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 13 · SHOWROOM + MAP */}
      <section className="bg-[#FBF8F2] py-16" id="visit">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 space-y-3 text-sm text-[#3C3C3C]">
            <h2 className="font-serif text-3xl sm:text-4xl text-[#0B4A44]">Come experience Arnika.</h2>
            <p className="text-[#7A7468]">Arnika — Crafted by Khimji Dayabhai Co. Group</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#B98E4C] shrink-0 mt-1" />
              <span>H1, Maharishi College Square, Satya Nagar, Janpath Road, Saheed Nagar, Bhubaneswar, Odisha – 751007</span>
            </p>
            <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-[#B98E4C]" /> 11:00 AM – 9:00 PM</p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#B98E4C]" /> <a href="tel:+917008318008" className="text-[#0B4A44]">070083 18008</a></p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/visit" className="btn-primary py-2.5 px-4">Book Appointment</Link>
              <a href="https://wa.me/917008318008" target="_blank" rel="noopener noreferrer" className="btn-outline py-2.5 px-4">WhatsApp</a>
            </div>
          </div>
          <div className="lg:col-span-8">
            <iframe
              className="w-full h-[270px] border-0 rounded-[3px] bg-[#F6F2E9]"
              src="https://www.google.com/maps?q=Arnika%20Janpath%20Road%20Bhubaneswar&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Map to Arnika, Janpath Road, Bhubaneswar"
            />
          </div>
        </div>
      </section>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setQuickViewProduct(null)}>
          <div className="bg-[#FBF8F2] max-w-2xl w-full grid grid-cols-1 sm:grid-cols-2 overflow-hidden shadow-2xl rounded-[3px]" onClick={(e) => e.stopPropagation()}>
            <img src={quickViewProduct.mainImageUrl} alt={quickViewProduct.name} className="w-full h-80 sm:h-full object-cover" />
            <div className="p-6 flex flex-col justify-between bg-white">
              <div>
                <div className="flex justify-between items-start">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#B98E4C]">{quickViewProduct.purity} {quickViewProduct.metalType}</p>
                  <button onClick={() => setQuickViewProduct(null)}><X className="w-5 h-5 text-[#3C3C3C]" /></button>
                </div>
                <h3 className="font-serif text-2xl text-[#0B4A44] mt-1">{quickViewProduct.name}</h3>
                <p className="text-lg font-semibold text-[#3C3C3C] mt-2">{formatINR(quickViewProduct.sellingPrice)}</p>
                <p className="text-xs text-[#7A7468] mt-3 leading-relaxed">{quickViewProduct.shortDescription}</p>
              </div>
              <div className="mt-6 space-y-2">
                <button
                  onClick={async () => {
                    if (!user) return (window.location.href = '/login');
                    await addItem(quickViewProduct.id);
                    setQuickViewProduct(null);
                  }}
                  className="btn-primary w-full"
                >
                  Add to Bag
                </button>
                <Link to={`/product/${quickViewProduct.slug}`} onClick={() => setQuickViewProduct(null)} className="btn-outline w-full block text-center">
                  View Full Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exclusive Jewellery Offers Modal */}
      {showOfferPopup && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => {
            sessionStorage.setItem('arnika_offer_seen', '1');
            setShowOfferPopup(false);
          }}
        >
          <div className="bg-white max-w-2xl w-full grid grid-cols-1 sm:grid-cols-2 overflow-hidden shadow-2xl rounded-[4px]" onClick={(e) => e.stopPropagation()}>
            <div className="relative bg-[#0B4A44] text-white p-8 flex flex-col justify-between min-h-[280px]">
              <img src="/images/hero-arnika.jpg" alt="Arnika Offers" className="absolute inset-0 w-full h-full object-cover opacity-40" />
              <div className="relative z-10">
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#E4D2B0]">90 Years Legacy</p>
                <h3 className="font-serif text-3xl text-white mt-2">Shine With Memories</h3>
              </div>
              <p className="relative z-10 text-[11px] text-[#D8E6DF]">Bhubaneswar • Baripada • Balasore • Bhadrak</p>
            </div>
            <div className="p-8 flex flex-col justify-center relative">
              <button
                onClick={() => {
                  sessionStorage.setItem('arnika_offer_seen', '1');
                  setShowOfferPopup(false);
                }}
                className="absolute top-4 right-4 text-[#7A7468] hover:text-[#0B4A44]"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-serif text-3xl text-[#0B4A44]">Exclusive Jewellery <span className="italic text-[#B98E4C]">Offers</span></h3>
              <p className="text-xs text-[#7A7468] mt-2">Subscribe for new collections, bridal privileges &amp; daily gold rate alerts.</p>
              {offerSent ? (
                <p className="mt-5 text-xs text-[#0B4A44] font-medium">Thank you! Use code <strong>ARNIKA10</strong> at checkout.</p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (offerEmail) setOfferSent(true);
                  }}
                  className="mt-5 space-y-3"
                >
                  <input
                    type="email"
                    required
                    value={offerEmail}
                    onChange={(e) => setOfferEmail(e.target.value)}
                    placeholder="ENTER YOUR EMAIL ADDRESS"
                    className="w-full border border-[#E8E7DF] px-3 py-3 text-xs focus:outline-none focus:border-[#0B4A44]"
                  />
                  <button type="submit" className="btn-primary w-full">Submit Now →</button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
