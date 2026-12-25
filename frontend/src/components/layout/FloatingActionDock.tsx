import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, MessageCircle, PhoneCall, Sparkles, X, Send } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { api, formatINR } from '../../services/api';
import { Product } from '../../types';

interface ChatMsg {
  from: 'ai' | 'user';
  text: string;
  products?: Product[];
}

export function FloatingActionDock() {
  const [showTop, setShowTop] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      from: 'ai',
      text: 'Namaste! I am your Arnika AI Jewellery Concierge. Ask me about any ring, necklace, bangle, gold rate, or price range (e.g. "show diamond rings" or "today gold rate").',
    },
  ]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 280);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages((m) => [...m, { from: 'user', text: q }]);
    setLoading(true);

    try {
      const lower = q.toLowerCase();
      if (lower.includes('rate') || lower.includes('gold price') || lower.includes('22k') || lower.includes('24k')) {
        const { data } = await api.get('/gold-rates');
        const rates = (data.data || []).slice(0, 4);
        const rateSummary = rates.map((r: { purity: string; metalType: string; ratePerGram: number }) => `${r.purity} ${r.metalType}: ${formatINR(r.ratePerGram)}/g`).join(' • ');
        setMessages((m) => [...m, { from: 'ai', text: `Today's live bullion rates: ${rateSummary}.` }]);
      } else {
        // Search live catalogue
        const keywords = lower.replace(/(show|me|find|price|of|under|for|jewellery|jewelry)/g, '').trim() || q;
        const { data } = await api.get(`/products?q=${encodeURIComponent(keywords)}&limit=4`);
        let found: Product[] = data.data || [];
        if (found.length === 0) {
          const fallback = await api.get('/products?featured=true&limit=3');
          found = fallback.data.data || [];
        }
        setMessages((m) => [
          ...m,
          {
            from: 'ai',
            text: found.length > 0
              ? `Here are ${found.length} curated creations matching "${q}" with live BIS-hallmarked pricing:`
              : 'I could not find an exact match, please try searching by category like "ring", "necklace", "bangle", or "earrings".',
            products: found,
          },
        ]);
      }
    } catch {
      setMessages((m) => [...m, { from: 'ai', text: 'Unable to reach the catalogue right now. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Right-Side Floating Dock */}
      <div className="fixed right-3 sm:right-5 bottom-20 md:bottom-6 z-40 flex flex-col items-end gap-2.5">
        {/* Back to Top */}
        <AnimatePresence>
          {showTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Back to top"
              title="Back to Top"
              className="w-11 h-11 rounded-full bg-white border border-[#0B4A44]/25 text-[#0B4A44] shadow-lg hover:bg-[#0B4A44] hover:text-white transition-colors flex items-center justify-center"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Contact Us */}
        <Link
          to="/visit"
          aria-label="Contact Us"
          title="Contact Us & Book Viewing"
          className="w-11 h-11 rounded-full bg-white border border-[#0B4A44]/25 text-[#0B4A44] shadow-lg hover:bg-[#0B4A44] hover:text-white transition-colors flex items-center justify-center"
        >
          <PhoneCall className="w-4 h-4" />
        </Link>

        {/* WhatsApp */}
        <a
          href="https://wa.me/917008318008?text=Hi%20Arnika%2C%20I%20would%20like%20to%20enquire%20about%20your%20jewellery."
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Concierge"
          title="Chat on WhatsApp"
          className="w-11 h-11 rounded-full bg-[#0B4A44] text-white shadow-lg hover:bg-[#083833] border border-[#B98E4C]/50 transition-colors flex items-center justify-center"
        >
          <MessageCircle className="w-5 h-5 text-[#E4D2B0]" />
        </a>

        {/* AI Jewellery Query & Price Concierge */}
        <button
          onClick={() => setAiOpen(!aiOpen)}
          aria-label="AI Jewellery Concierge"
          title="AI Product & Price Concierge"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#092522] to-[#0B4A44] text-white shadow-xl border border-[#B98E4C] hover:scale-105 transition-transform text-xs tracking-[0.1em] uppercase"
        >
          <Sparkles className="w-4 h-4 text-[#E4D2B0]" />
          <span className="hidden sm:inline">Ask Arnika AI</span>
        </button>
      </div>

      {/* AI Product & Price Query Drawer */}
      <AnimatePresence>
        {aiOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed right-3 sm:right-5 bottom-36 md:bottom-24 z-50 w-[calc(100vw-24px)] max-w-sm bg-white border border-[#0B4A44]/25 shadow-2xl rounded-[6px] overflow-hidden flex flex-col max-h-[72vh]"
          >
            <div className="bg-[#0B4A44] text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E4D2B0]" />
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase">Arnika AI Concierge</p>
                  <p className="text-[10px] text-[#D8E6DF]">Live Product &amp; Price Finder</p>
                </div>
              </div>
              <button onClick={() => setAiOpen(false)} aria-label="Close AI">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FBF8F2] text-xs">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.from === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-3 py-2.5 rounded-[4px] max-w-[88%] ${m.from === 'user' ? 'bg-[#0B4A44] text-white' : 'bg-white border border-[#E8E7DF] text-[#3C3C3C]'}`}>
                    {m.text}
                  </div>
                  {m.products && m.products.length > 0 && (
                    <div className="mt-2 space-y-2 w-full">
                      {m.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/product/${p.slug}`}
                          onClick={() => setAiOpen(false)}
                          className="flex items-center gap-3 bg-white border border-[#E8E7DF] p-2 hover:border-[#0B4A44] transition-colors"
                        >
                          <img src={p.mainImageUrl} alt={p.name} className="w-11 h-11 object-cover" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-[#0B4A44] truncate">{p.name}</p>
                            <p className="text-[10px] text-[#7A7468]">{p.purity} • {p.goldWeightGrams}g • <strong>{formatINR(p.priceBreakdown?.totalPrice || p.sellingPrice)}</strong></p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && <p className="text-[11px] text-[#7A7468] italic">Searching Arnika vault...</p>}
            </div>

            <form onSubmit={handleAsk} className="p-3 bg-white border-t border-[#E8E7DF] flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask e.g. 'diamond ring' or 'gold rate'..."
                className="flex-1 border border-[#E8E7DF] px-3 py-2 text-xs focus:outline-none focus:border-[#0B4A44]"
              />
              <button type="submit" disabled={loading} className="btn-primary px-3 py-2" aria-label="Send">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
