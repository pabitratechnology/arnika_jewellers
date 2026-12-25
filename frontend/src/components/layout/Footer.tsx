import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MapPin, MessageCircle, ShieldCheck, Award, Truck, RotateCcw, Clock } from 'lucide-react';

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  return (
    <>
      <footer className="bg-[#092522] text-[#D8E6DF] pt-14 pb-20 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Trust Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-10 border-b border-[#D8E6DF]/15">
            {[
              { icon: ShieldCheck, title: 'BIS HUID Hallmarked', desc: '100% certified gold purity' },
              { icon: Award, title: '90 Years of Trust', desc: 'Khimji Dayabhai Co. Group (1936)' },
              { icon: Truck, title: 'Insured Express Delivery', desc: 'Armoured transit protection' },
              { icon: RotateCcw, title: '15-Day Returns & Buyback', desc: 'Lifetime value exchange' },
            ].map((p) => (
              <div key={p.title} className="flex items-start gap-3">
                <p.icon className="w-5 h-5 text-[#B98E4C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.15em] text-white font-medium">{p.title}</p>
                  <p className="text-xs text-[#D8E6DF]/75 mt-0.5">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 4-Column Architectural Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 py-12">
            <div className="lg:col-span-4 space-y-4">
              <Link to="/" className="inline-block bg-white px-4 py-2 rounded-[3px]">
                <img src="/arnika-logo.png" alt="Arnika — Crafted by Khimji Dayabhai Co. Group" className="h-10 w-auto" />
              </Link>
              <p className="text-xs leading-relaxed text-[#D8E6DF]/80 max-w-sm">
                A contemporary jewellery experience crafted by Khimji Dayabhai Co. Group. 24-karat transparency across every creation.
              </p>
              {subscribed ? (
                <p className="text-xs text-[#E4D2B0]">Subscribed! Welcome to the Arnika Circle.</p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email) setSubscribed(true);
                  }}
                  className="flex gap-2 max-w-sm"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email for gold alerts & offers"
                    className="flex-1 bg-white/10 border border-[#D8E6DF]/25 px-3 py-2 text-xs text-white placeholder:text-[#D8E6DF]/60 focus:outline-none focus:border-[#B98E4C]"
                  />
                  <button type="submit" className="btn-gold py-2 px-4 text-[10px]">Join</button>
                </form>
              )}
            </div>

            <div className="lg:col-span-2">
              <h4 className="text-[11px] uppercase tracking-[0.2em] text-[#B98E4C] font-semibold mb-4">Jewellery</h4>
              <ul className="space-y-2.5 text-xs">
                <li><Link to="/shop" className="hover:text-white transition-colors">All Jewellery</Link></li>
                <li><Link to="/collections" className="hover:text-white transition-colors">Collections</Link></li>
                <li><Link to="/shop?metal=Gold" className="hover:text-white transition-colors">22K &amp; 18K Gold</Link></li>
                <li><Link to="/shop?collection=lumina-everyday" className="hover:text-white transition-colors">Natural Diamonds</Link></li>
                <li><Link to="/shop?collection=aurelia-bridal" className="hover:text-white transition-colors">Bridal Trousseau</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="text-[11px] uppercase tracking-[0.2em] text-[#B98E4C] font-semibold mb-4">Heritage &amp; Care</h4>
              <ul className="space-y-2.5 text-xs">
                <li><Link to="/heritage" className="hover:text-white transition-colors">90-Year Heritage (1936–2026)</Link></li>
                <li><Link to="/about" className="hover:text-white transition-colors">About Arnika</Link></li>
                <li><Link to="/page/return-policy" className="hover:text-white transition-colors">Return &amp; Exchange Policy</Link></li>
                <li><Link to="/page/shipping-policy" className="hover:text-white transition-colors">Insured Shipping</Link></li>
                <li><Link to="/page/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/page/terms-and-conditions" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
                <li><Link to="/login" className="text-[#E4D2B0] underline">Customer &amp; Staff Portal</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <h4 className="text-[11px] uppercase tracking-[0.2em] text-[#B98E4C] font-semibold mb-4">Flagship Showroom</h4>
              <p className="flex items-start gap-2 text-[#D8E6DF]/85">
                <MapPin className="w-4 h-4 text-[#B98E4C] shrink-0 mt-0.5" />
                <span>H1, Maharishi College Square, Janpath Road, Saheed Nagar, Bhubaneswar – 751007</span>
              </p>
              <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-[#B98E4C]" /> 11:00 AM – 9:00 PM</p>
              <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#B98E4C]" /> <a href="tel:+917008318008" className="hover:text-white">070083 18008</a></p>
              <div className="flex gap-2 pt-2">
                {[
                  { label: 'IG', href: 'https://www.instagram.com/arnikajewelers/' },
                  { label: 'FB', href: 'https://www.facebook.com/arnikajewelers/' },
                  { label: 'YT', href: 'https://www.youtube.com/@arnikajewelers' },
                ].map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-[#D8E6DF]/25 flex items-center justify-center text-[10px] hover:bg-[#0B4A44] hover:border-[#B98E4C]">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#D8E6DF]/15 flex flex-col sm:flex-row justify-between items-center text-[11px] text-[#D8E6DF]/70 gap-3">
            <p>© {new Date().getFullYear()} KD Gold and Diamonds Pvt Ltd. All rights reserved.</p>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider">
              <span className="px-2 py-0.5 border border-[#D8E6DF]/25 rounded-sm">UPI</span>
              <span className="px-2 py-0.5 border border-[#D8E6DF]/25 rounded-sm">Visa / Mastercard</span>
              <span className="px-2 py-0.5 border border-[#D8E6DF]/25 rounded-sm">Razorpay</span>
              <span className="px-2 py-0.5 border border-[#D8E6DF]/25 rounded-sm">Insured COD</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#0B4A44]/15 flex shadow-[0_-4px_16px_rgba(11,74,68,0.08)]">
        <a href="tel:+917008318008" className="flex-1 py-2.5 flex flex-col items-center text-[10px] uppercase tracking-wider text-[#0B4A44]">
          <Phone className="w-4 h-4 text-[#B98E4C] mb-0.5" /> Call
        </a>
        <a href="https://www.google.com/maps/dir/?api=1&destination=Arnika+Janpath+Road+Bhubaneswar" target="_blank" rel="noopener noreferrer" className="flex-1 py-2.5 flex flex-col items-center text-[10px] uppercase tracking-wider text-[#0B4A44]">
          <MapPin className="w-4 h-4 text-[#B98E4C] mb-0.5" /> Directions
        </a>
        <a href="https://wa.me/917008318008" target="_blank" rel="noopener noreferrer" className="flex-1 py-2.5 flex flex-col items-center text-[10px] uppercase tracking-wider text-[#0B4A44]">
          <MessageCircle className="w-4 h-4 text-[#B98E4C] mb-0.5" /> WhatsApp
        </a>
      </div>
    </>
  );
}
