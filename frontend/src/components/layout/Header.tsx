import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, Menu, X, ChevronDown, ShieldCheck, Gem, Sparkles, CircleDot, Crown, Gift, MapPin, Phone } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { api, formatINR } from '../../services/api';

type MegaKey = 'all' | 'gold' | 'diamond' | 'silver' | 'collections' | null;

const MEGA_MENUS: Record<Exclude<MegaKey, null>, {
  categories: { label: string; to: string; icon: typeof Gem }[];
  prices: { label: string; to: string }[];
  occasions: { label: string; to: string }[];
  promoTitle: string;
  promoSub: string;
  promoImg: string;
  promoTo: string;
}> = {
  all: {
    categories: [
      { label: 'Earrings', to: '/shop?category=earrings', icon: Sparkles },
      { label: 'Rings', to: '/shop?category=rings', icon: CircleDot },
      { label: 'Necklaces', to: '/shop?category=necklaces', icon: Crown },
      { label: 'Bangles', to: '/shop?category=bangles', icon: Gem },
      { label: 'Mangalsutra', to: '/shop?category=mangalsutra', icon: Sparkles },
      { label: 'Pendants', to: '/shop?category=pendants', icon: Gem },
      { label: 'Bracelets', to: '/shop?category=bracelets', icon: CircleDot },
      { label: 'Gold Coins', to: '/shop?category=gold-coins-bars', icon: Gift },
    ],
    prices: [
      { label: 'Under ₹25K', to: '/shop?maxPrice=25000' },
      { label: '₹25K – ₹50K', to: '/shop?minPrice=25000&maxPrice=50000' },
      { label: '₹50K – ₹1L', to: '/shop?minPrice=50000&maxPrice=100000' },
      { label: '₹1L – ₹2L', to: '/shop?minPrice=100000&maxPrice=200000' },
      { label: 'Above ₹2L', to: '/shop?minPrice=200000' },
    ],
    occasions: [
      { label: 'Daily Wear', to: '/shop?occasion=Everyday' },
      { label: 'Wedding & Bridal', to: '/shop?occasion=Bridal' },
      { label: 'Work & Office', to: '/shop?occasion=Office' },
      { label: 'Festive', to: '/shop?occasion=Festive' },
    ],
    promoTitle: 'Timeless Elegance, Crafted in Gold',
    promoSub: 'BIS HUID Hallmarked Creations',
    promoImg: '/images/hero-arnika.jpg',
    promoTo: '/shop',
  },
  gold: {
    categories: [
      { label: '22K Necklaces', to: '/shop?metal=Gold&purity=22K&category=necklaces', icon: Crown },
      { label: '22K Bangles & Kadas', to: '/shop?metal=Gold&purity=22K&category=bangles', icon: Gem },
      { label: '18K Everyday Gold', to: '/shop?metal=Gold&purity=18K', icon: Sparkles },
      { label: '24K Sovereign Coins', to: '/shop?metal=Gold&purity=24K', icon: Gift },
      { label: 'Gold Earrings', to: '/shop?metal=Gold&category=earrings', icon: Sparkles },
    ],
    prices: [
      { label: 'Under ₹50K', to: '/shop?metal=Gold&maxPrice=50000' },
      { label: '₹50K – ₹1L', to: '/shop?metal=Gold&minPrice=50000&maxPrice=100000' },
      { label: '₹1L – ₹3L', to: '/shop?metal=Gold&minPrice=100000&maxPrice=300000' },
      { label: 'Bridal Trousseau (₹3L+)', to: '/shop?metal=Gold&minPrice=300000' },
    ],
    occasions: [
      { label: '22K Heritage Bridal', to: '/shop?purity=22K&occasion=Bridal' },
      { label: '18K Workwear', to: '/shop?purity=18K&occasion=Office' },
      { label: 'Festive & Dhanteras', to: '/shop?occasion=Festive' },
    ],
    promoTitle: '24-Karat Transparency',
    promoSub: 'Live Bullion Rate Breakdown',
    promoImg: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85',
    promoTo: '/shop?metal=Gold',
  },
  diamond: {
    categories: [
      { label: 'Solitaire Rings', to: '/shop?category=rings', icon: CircleDot },
      { label: 'Diamond Bracelets', to: '/shop?category=bracelets', icon: Sparkles },
      { label: 'Diamond Mangalsutra', to: '/shop?category=mangalsutra', icon: Gem },
      { label: 'Diamond Drops', to: '/shop?category=earrings', icon: Sparkles },
      { label: 'Diamond Pendants', to: '/shop?category=pendants', icon: Gem },
    ],
    prices: [
      { label: 'Under ₹50K', to: '/shop?maxPrice=50000' },
      { label: '₹50K – ₹1.5L', to: '/shop?minPrice=50000&maxPrice=150000' },
      { label: 'Above ₹1.5L', to: '/shop?minPrice=150000' },
    ],
    occasions: [
      { label: 'Everyday Solitaires', to: '/shop?collection=lumina-everyday' },
      { label: 'Evening Glamour', to: '/shop?occasion=Bridal' },
    ],
    promoTitle: 'IGI Certified VVS-EF',
    promoSub: 'Natural Diamonds Only',
    promoImg: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=700&q=85',
    promoTo: '/shop?collection=lumina-everyday',
  },
  silver: {
    categories: [
      { label: '925 Sterling Silver', to: '/shop?metal=Silver', icon: Sparkles },
      { label: 'Silver Coins & Bars', to: '/shop?category=gold-coins-bars', icon: Gift },
    ],
    prices: [
      { label: 'Under ₹10K', to: '/shop?maxPrice=10000' },
      { label: '₹10K – ₹25K', to: '/shop?minPrice=10000&maxPrice=25000' },
    ],
    occasions: [
      { label: 'Festive Gifting', to: '/shop?occasion=Festive' },
      { label: 'Daily Wear', to: '/shop?occasion=Everyday' },
    ],
    promoTitle: 'Contemporary Silverware',
    promoSub: 'Crafted for Modern Gifting',
    promoImg: '/images/occasions-arnika.jpg',
    promoTo: '/shop?metal=Silver',
  },
  collections: {
    categories: [
      { label: 'Aurelia Bridal', to: '/shop?collection=aurelia-bridal', icon: Crown },
      { label: 'Lumina Everyday', to: '/shop?collection=lumina-everyday', icon: Sparkles },
      { label: 'Sovereign Heritage', to: '/shop?collection=sovereign-heritage', icon: Gem },
      { label: 'Atelier Workwear', to: '/shop?collection=atelier-workwear', icon: CircleDot },
    ],
    prices: [
      { label: 'View All Collections', to: '/collections' },
      { label: 'New Arrivals', to: '/shop?newArrival=true' },
      { label: 'Bestsellers', to: '/shop?bestseller=true' },
    ],
    occasions: [
      { label: '90 Years Heritage', to: '/heritage' },
      { label: 'About Arnika', to: '/about' },
      { label: 'Book Private Viewing', to: '/visit' },
    ],
    promoTitle: 'Aurelia Bridal Edit',
    promoSub: 'Heirloom Polki & Jadau',
    promoImg: '/images/hero-arnika.jpg',
    promoTo: '/collections',
  },
};

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const { cart, wishlistIds, setCartOpen } = useCartStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<MegaKey>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeMega, setActiveMega] = useState<MegaKey>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ id: string; name: string; slug: string; sku: string; sellingPrice: number; mainImageUrl: string; purity: string }>>([]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (query.trim().length >= 2) {
        const { data } = await api.get(`/products/suggestions?q=${encodeURIComponent(query)}`);
        setSuggestions(data.data || []);
      } else {
        setSuggestions([]);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  const dashboardPath = user?.roles.includes('super_admin') || user?.roles.includes('admin')
    ? '/admin'
    : user?.roles.includes('store_manager')
      ? '/manager'
      : user?.roles.includes('warehouse_manager')
        ? '/warehouse'
        : user?.roles.includes('employee')
          ? '/employee'
          : user?.roles.includes('delivery')
            ? '/delivery'
            : '/customer';

  const bagCount = cart.items.reduce((s, i) => s + i.quantity, 0);
  const currentMega = activeMega ? MEGA_MENUS[activeMega] : null;

  return (
    <>
    <header
      className={`fixed top-0 inset-x-0 z-50 bg-white border-b border-[#0B4A44]/10 transition-shadow duration-300 ${isScrolled ? 'shadow-[0_6px_24px_rgba(11,74,68,0.1)]' : ''}`}
      onMouseLeave={() => setActiveMega(null)}
    >
      {/* Top Announcement Bar */}
      <div className="bg-[#0B4A44] text-[#FBF8F2] text-[10px] sm:text-[11px] tracking-[0.14em] sm:tracking-[0.2em] uppercase py-2 px-3 text-center flex items-center justify-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5 text-[#CBA86A] shrink-0" />
        <span className="truncate">BIS HUID Hallmarked • 90 Years Legacy (1936–2026)</span>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
        <button onClick={() => setMobileOpen(true)} className="lg:hidden p-1.5 text-[#0B4A44] shrink-0" aria-label="Open Menu">
          <Menu className="w-5 h-5" />
        </button>

        {/* Official Arnika Brand Logo */}
        <Link to="/" className="flex items-center shrink-0">
          <img src="/arnika-logo.png" alt="Arnika — Crafted by Khimji Dayabhai Co. Group" className="h-8 sm:h-11 w-auto max-w-[140px] sm:max-w-none object-contain" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-[12px] tracking-[0.1em] uppercase font-normal text-[#3C3C3C]">
          {[
            { key: 'all' as const, label: 'All Jewellery', to: '/shop' },
            { key: 'gold' as const, label: 'Gold', to: '/shop?metal=Gold' },
            { key: 'diamond' as const, label: 'Diamond', to: '/shop?collection=lumina-everyday' },
            { key: 'silver' as const, label: 'Silver', to: '/shop?metal=Silver' },
            { key: 'collections' as const, label: 'Collections', to: '/collections' },
          ].map((item) => (
            <div key={item.key} onMouseEnter={() => setActiveMega(item.key)} className="py-4">
              <Link
                to={item.to}
                onClick={() => setActiveMega(null)}
                className={`nav-link-underline flex items-center gap-1 hover:text-[#0B4A44] transition-colors ${activeMega === item.key ? 'text-[#0B4A44] font-medium' : ''}`}
              >
                {item.label} <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </Link>
            </div>
          ))}
          <Link to="/heritage" onMouseEnter={() => setActiveMega(null)} className={`nav-link-underline hover:text-[#0B4A44] ${location.pathname === '/heritage' ? 'text-[#0B4A44] font-medium' : ''}`}>
            Heritage
          </Link>
          <Link to="/visit" onMouseEnter={() => setActiveMega(null)} className={`nav-link-underline hover:text-[#0B4A44] ${location.pathname === '/visit' ? 'text-[#0B4A44] font-medium' : ''}`}>
            Visit Store
          </Link>
        </nav>

        {/* Right Icons */}
        <div className="flex items-center gap-1.5 sm:gap-4 text-[#0B4A44] shrink-0">
          <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search" className="p-1.5 hover:text-[#B98E4C] transition-colors">
            <Search className="w-5 h-5" />
          </button>
          <Link to="/visit" className="hidden sm:inline-flex p-1.5 hover:text-[#B98E4C] transition-colors" aria-label="Showroom Locator">
            <MapPin className="w-5 h-5" />
          </Link>
          <Link to="/customer?tab=wishlist" className="relative p-1.5 hover:text-[#B98E4C] transition-colors" aria-label="Wishlist">
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-[#0B4A44] text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>
          <Link to={user ? dashboardPath : '/login'} className="p-1.5 hover:text-[#B98E4C] transition-colors flex items-center gap-1.5" aria-label="Account">
            <User className="w-5 h-5" />
            {user && <span className="hidden xl:inline text-xs font-medium">{user.fullName.split(' ')[0]}</span>}
          </Link>
          <button onClick={() => setCartOpen(true)} className="relative p-1.5 hover:text-[#B98E4C] transition-colors" aria-label="Shopping Bag">
            <ShoppingBag className="w-5 h-5" />
            {bagCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-[#B98E4C] text-white font-semibold text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {bagCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Full-Width 4-Column Luxury Mega Menu */}
      <AnimatePresence>
        {currentMega && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="hidden lg:block absolute inset-x-0 top-full bg-white border-t border-b border-[#0B4A44]/15 shadow-2xl z-50"
          >
            <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-3">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A7468] font-medium mb-4">By Category</p>
                <div className="space-y-2.5">
                  {currentMega.categories.map((c) => (
                    <Link key={c.label} to={c.to} onClick={() => setActiveMega(null)} className="flex items-center gap-2.5 text-xs text-[#3C3C3C] hover:text-[#0B4A44] transition-colors">
                      <c.icon className="w-4 h-4 text-[#B98E4C]" />
                      <span>{c.label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-2">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A7468] font-medium mb-4">By Price</p>
                <div className="space-y-2.5">
                  {currentMega.prices.map((p) => (
                    <Link key={p.label} to={p.to} onClick={() => setActiveMega(null)} className="block text-xs text-[#3C3C3C] hover:text-[#0B4A44]">
                      {p.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-3">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A7468] font-medium mb-4">By Occasion &amp; World</p>
                <div className="space-y-2.5">
                  {currentMega.occasions.map((o) => (
                    <Link key={o.label} to={o.to} onClick={() => setActiveMega(null)} className="block text-xs text-[#3C3C3C] hover:text-[#0B4A44]">
                      {o.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-4">
                <Link to={currentMega.promoTo} onClick={() => setActiveMega(null)} className="group block relative h-52 overflow-hidden rounded-[4px] bg-[#083833]">
                  <img src={currentMega.promoImg} alt={currentMega.promoTitle} className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#083833]/90 via-transparent to-transparent p-5 flex flex-col justify-end text-white">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#E4D2B0]">{currentMega.promoSub}</p>
                    <p className="font-serif text-2xl mt-0.5">{currentMega.promoTitle}</p>
                  </div>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-[#E8E7DF] bg-[#FBF8F2] overflow-hidden"
          >
            <div className="max-w-3xl mx-auto p-4 relative">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchOpen(false);
                  navigate(`/shop?q=${encodeURIComponent(query)}`);
                }}
                className="flex gap-2"
              >
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by jewellery name, SKU (e.g. ARN-RNG-101), or collection..."
                  className="flex-1 bg-white border border-[#E8E7DF] px-4 py-2.5 text-sm focus:outline-none focus:border-[#0B4A44]"
                />
                <button type="submit" className="btn-primary">Search</button>
              </form>
              {suggestions.length > 0 && (
                <div className="mt-2 divide-y divide-[#E8E7DF] border border-[#E8E7DF] bg-white">
                  {suggestions.map((s) => (
                    <Link
                      key={s.id}
                      to={`/product/${s.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between p-2.5 hover:bg-[#FBF8F2]"
                    >
                      <div className="flex items-center gap-3">
                        <img src={s.mainImageUrl} alt={s.name} className="w-10 h-10 object-cover" />
                        <div>
                          <p className="text-sm font-medium text-[#0B4A44]">{s.name}</p>
                          <p className="text-[11px] text-[#7A7468]">{s.sku} • {s.purity}</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#3C3C3C]">{formatINR(s.sellingPrice)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

      {/* Mobile Drawer (Rendered outside <header> so fixed inset-0 covers full screen) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-[60] bg-black/60 lg:hidden flex"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-80 max-w-[85vw] h-full bg-[#FBF8F2] p-6 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E8E7DF]">
                <img src="/arnika-logo.png" alt="Arnika" className="h-9 w-auto" />
                <button onClick={() => setMobileOpen(false)} aria-label="Close Menu"><X className="w-6 h-6 text-[#0B4A44]" /></button>
              </div>
              <div className="mt-5 flex flex-col gap-1">
                {([
                  { key: 'all' as const, label: 'All Jewellery', to: '/shop' },
                  { key: 'gold' as const, label: 'Gold', to: '/shop?metal=Gold' },
                  { key: 'diamond' as const, label: 'Diamond', to: '/shop?collection=lumina-everyday' },
                  { key: 'silver' as const, label: 'Silver', to: '/shop?metal=Silver' },
                  { key: 'collections' as const, label: 'Collections', to: '/collections' },
                ]).map((section) => {
                  const isOpen = mobileExpanded === section.key;
                  const menuData = MEGA_MENUS[section.key];
                  return (
                    <div key={section.key} className="border-b border-[#E8E7DF]">
                      <div className="flex items-center justify-between py-2.5">
                        <Link
                          to={section.to}
                          onClick={() => setMobileOpen(false)}
                          className="text-sm uppercase tracking-[0.14em] text-[#0B4A44] font-medium"
                        >
                          {section.label}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setMobileExpanded(isOpen ? null : section.key)}
                          className="p-1.5 text-[#0B4A44]"
                          aria-label={`Toggle ${section.label}`}
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                      {isOpen && (
                        <div className="pb-3 pl-3 space-y-3 text-xs">
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B98E4C] font-semibold mb-1.5">By Category</p>
                            <div className="grid grid-cols-2 gap-1.5">
                              {menuData.categories.map((c) => (
                                <Link key={c.label} to={c.to} onClick={() => setMobileOpen(false)} className="py-1 text-[#3C3C3C] hover:text-[#0B4A44]">
                                  {c.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B98E4C] font-semibold mb-1.5">By Price</p>
                            <div className="flex flex-wrap gap-1.5">
                              {menuData.prices.map((p) => (
                                <Link key={p.label} to={p.to} onClick={() => setMobileOpen(false)} className="px-2 py-1 bg-white border border-[#E8E7DF] text-[11px] text-[#3C3C3C]">
                                  {p.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B98E4C] font-semibold mb-1.5">By Occasion</p>
                            <div className="flex flex-wrap gap-2">
                              {menuData.occasions.map((o) => (
                                <Link key={o.label} to={o.to} onClick={() => setMobileOpen(false)} className="text-[#0B4A44] underline text-[11px]">
                                  {o.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {[
                  { label: '90-Year Heritage', to: '/heritage' },
                  { label: 'About Arnika', to: '/about' },
                  { label: 'Visit Store', to: '/visit' },
                  { label: user ? 'My Account / Portal' : 'Sign In / Register', to: user ? dashboardPath : '/login' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="text-sm uppercase tracking-[0.14em] py-2.5 border-b border-[#E8E7DF] text-[#3C3C3C] hover:text-[#0B4A44]"
                  >
                    {item.label}
                  </Link>
                ))}
                <a href="tel:+917008318008" className="flex items-center gap-2 text-xs text-[#0B4A44] pt-3 font-medium">
                  <Phone className="w-4 h-4 text-[#B98E4C]" /> 070083 18008
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
