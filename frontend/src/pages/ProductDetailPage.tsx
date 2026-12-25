import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Heart, ShieldCheck, Truck, RotateCcw, Box, RotateCw, Star, CheckCircle2, Sparkles } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { JewelleryShowcase3D } from '../components/three/JewelleryShowcase3D';
import { ProductCard } from '../components/product/ProductCard';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SeoHead } from '../components/seo/SeoHead';

const STAR_LABELS: Record<number, string> = {
  5: '5 Stars — Exceptional',
  4: '4 Stars — Very Good',
  3: '3 Stars — Good',
  2: '2 Stars — Fair',
  1: '1 Star — Needs Improvement',
};

const REVIEW_TAGS = ['Craftsmanship', 'Bridal', 'Everyday Elegance', 'Gifting', 'Hallmark Trust'];

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { addItem, toggleWishlist, wishlistIds } = useCartStore();

  const [viewMode, setViewMode] = useState<'gallery' | '360' | '3d'>('gallery');
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pinResult, setPinResult] = useState<{ serviceable: boolean; estimatedDays: string; message: string } | null>(null);

  // Interactive Review State
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [selectedTag, setSelectedTag] = useState('Craftsmanship');
  const [reviewText, setReviewText] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const { data: product, isLoading, refetch } = useQuery<Product>({
    queryKey: ['product', slug],
    queryFn: async () => (await api.get(`/products/${slug}`)).data.data,
  });

  if (isLoading) return <div className="max-w-7xl mx-auto p-12 text-center">Loading creation...</div>;
  if (!product) return <div className="max-w-7xl mx-auto p-12 text-center">Product not found</div>;

  const images = product.images?.length ? product.images.map((i) => i.imageUrl) : [product.mainImageUrl];
  const isWished = wishlistIds.includes(product.id);
  const activeVariantId = selectedVariantId || product.variants?.[0]?.id;
  const reviewsList = product.reviews || [];
  const avgRating = reviewsList.length
    ? (reviewsList.reduce((s, r) => s + r.rating, 0) / reviewsList.length).toFixed(1)
    : '5.0';

  const productFaqs = [
    {
      q: `Is the ${product.name} BIS HUID hallmarked?`,
      a: `Yes. Every gold creation from Arnika (Khimji Dayabhai Co. Group) is 100% BIS Hallmarked (${product.bisHallmarkNumber || product.purity}) with a laser-etched HUID (${product.huidCode || 'Verified'}) verifiable via the BIS Care app.`,
    },
    {
      q: 'How is the final price calculated?',
      a: `Arnika follows 24-karat transparency: ${product.goldWeightGrams}g × live ${product.purity} rate (${formatINR(product.priceBreakdown.ratePerGram)}/g) + making charges + 3% GST.`,
    },
    {
      q: 'What is the delivery and return policy?',
      a: 'We offer complimentary insured express delivery on orders above ₹25,000 with OTP handover, plus a 15-day return & lifetime buyback guarantee.',
    },
  ];

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    image: images,
    description: product.description,
    brand: { '@type': 'Brand', name: 'Arnika Fine Jewellery' },
    material: `${product.purity} ${product.metalType}`,
    offers: {
      '@type': 'Offer',
      url: `https://arnika.co/product/${product.slug}`,
      priceCurrency: 'INR',
      price: product.priceBreakdown.totalPrice,
      availability: product.stockQuantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: avgRating,
      reviewCount: Math.max(1, reviewsList.length),
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: productFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const checkPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.get(`/shipping/check-pincode/${pincode}`);
      setPinResult(data.data);
    } catch {
      setPinResult({ serviceable: false, estimatedDays: '', message: 'Please enter a valid 6-digit PIN code' });
    }
  };

  const handleAddToCart = async (buyNow = false) => {
    if (!user) return navigate('/login');
    await addItem(product.id, activeVariantId, quantity);
    if (buyNow) navigate('/checkout');
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    await api.post(`/products/${product.id}/reviews`, {
      rating: reviewRating,
      title: reviewTitle || selectedTag,
      comment: reviewText,
    });
    setReviewText('');
    setReviewTitle('');
    setReviewSuccess(true);
    setTimeout(() => setReviewSuccess(false), 3500);
    refetch();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 relative z-10">
      <SeoHead
        title={`${product.name} | ${product.purity} ${product.metalType} | Arnika`}
        description={product.shortDescription || product.description}
        canonicalPath={`/product/${product.slug}`}
        ogImage={product.mainImageUrl}
        keywords={`${product.name}, ${product.purity} ${product.metalType}, BIS HUID jewellery, Arnika Bhubaneswar`}
        schemas={[productSchema, faqSchema]}
      />

      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Fine Jewellery', to: '/shop' },
          { label: `${product.purity} ${product.metalType}`, to: `/shop?purity=${product.purity}` },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setViewMode('gallery')} className={`px-4 py-2 text-xs uppercase tracking-wider border ${viewMode === 'gallery' ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}>Gallery</button>
            <button onClick={() => setViewMode('360')} className={`px-4 py-2 text-xs uppercase tracking-wider border flex items-center gap-1.5 ${viewMode === '360' ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}>
              <RotateCw className="w-3.5 h-3.5" /> 360° View
            </button>
            <button onClick={() => setViewMode('3d')} className={`px-4 py-2 text-xs uppercase tracking-wider border flex items-center gap-1.5 ${viewMode === '3d' ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}>
              <Box className="w-3.5 h-3.5" /> 3D Atelier
            </button>
          </div>

          {viewMode === '3d' ? (
            <JewelleryShowcase3D heightClass="h-[440px] sm:h-[520px]" />
          ) : (
            <div className="bg-white border border-[#E8E7DF] aspect-[4/5] max-h-[540px] w-full overflow-hidden group relative">
              <img
                src={images[selectedImage] || product.mainImageUrl}
                alt={product.name}
                className={`w-full h-full object-cover transition-transform duration-500 ${viewMode === '360' ? 'animate-pulse' : 'group-hover:scale-110'}`}
              />
            </div>
          )}

          <div className="flex gap-3 overflow-x-auto pb-1">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => {
                  setViewMode('gallery');
                  setSelectedImage(i);
                }}
                className={`w-20 h-20 shrink-0 border overflow-hidden ${selectedImage === i ? 'border-[#0B4A44] ring-1 ring-[#0B4A44]' : 'border-[#E8E7DF]'}`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#B98E4C] font-semibold">
              SKU: {product.sku} • {product.purity} {product.metalType}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#0B4A44] mt-1">{product.name}</h1>
            <div className="mt-2 flex items-center gap-2 text-xs text-[#7A7468]">
              <span className="text-[#B98E4C]">★★★★★</span>
              <span>{avgRating} ({reviewsList.length} verified reviews)</span>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-[#3C3C3C]">{formatINR(product.priceBreakdown.totalPrice)}</span>
              {product.mrp > product.priceBreakdown.totalPrice && (
                <span className="text-sm line-through text-[#7A7468]">{formatINR(product.mrp)}</span>
              )}
              <span className="text-[11px] text-[#7A7468]">(Incl. 3% GST)</span>
            </div>
          </div>

          <p className="text-sm text-[#3C3C3C]/85 leading-relaxed">{product.description}</p>

          {product.variants && product.variants.length > 0 && (
            <div>
              <label className="text-xs uppercase tracking-[0.15em] font-semibold block mb-2">Select Size</label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-4 py-2 text-xs border ${activeVariantId === v.id ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}
                  >
                    {v.sizeLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <div className="flex items-center border border-[#E8E7DF] bg-white">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-3 text-sm">-</button>
              <span className="px-3 text-sm">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-3 text-sm">+</button>
            </div>
            <button onClick={() => handleAddToCart(false)} disabled={product.stockQuantity === 0} className="btn-primary flex-1">
              {product.stockQuantity === 0 ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button
              onClick={async () => {
                await toggleWishlist(product.id);
                queryClient.invalidateQueries({ queryKey: ['wishlist'] });
              }}
              className="border border-[#E8E7DF] bg-white px-4 hover:border-[#0B4A44] text-[#0B4A44]"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" fill={isWished ? '#0B4A44' : 'none'} />
            </button>
          </div>
          <button onClick={() => handleAddToCart(true)} disabled={product.stockQuantity === 0} className="btn-outline w-full">
            Buy Now — Insured Express
          </button>

          <div className="bg-white border border-[#E8E7DF] p-5 space-y-2 text-xs">
            <h3 className="uppercase tracking-[0.18em] font-semibold text-[#0B4A44] mb-3">Transparent Price Breakdown</h3>
            <div className="flex justify-between"><span>{product.purity} {product.metalType} ({product.goldWeightGrams}g × {formatINR(product.priceBreakdown.ratePerGram)}/g)</span><span>{formatINR(product.priceBreakdown.metalValue)}</span></div>
            {product.diamondWeightCarats > 0 && (
              <div className="flex justify-between"><span>Natural Diamonds ({product.diamondWeightCarats} ct)</span><span>{formatINR(product.priceBreakdown.diamondValue)}</span></div>
            )}
            <div className="flex justify-between"><span>Making &amp; Karigari Charges</span><span>{formatINR(product.priceBreakdown.makingCharges)}</span></div>
            <div className="flex justify-between"><span>GST ({product.priceBreakdown.taxRatePercent}%)</span><span>{formatINR(product.priceBreakdown.taxAmount)}</span></div>
            <div className="flex justify-between font-semibold pt-2 border-t border-[#E8E7DF] text-sm">
              <span>Grand Total</span><span>{formatINR(product.priceBreakdown.totalPrice)}</span>
            </div>
          </div>

          <form onSubmit={checkPincode} className="bg-white border border-[#E8E7DF] p-4 space-y-2">
            <label className="text-[11px] uppercase tracking-[0.15em] font-semibold flex items-center gap-1.5 text-[#0B4A44]">
              <Truck className="w-4 h-4 text-[#B98E4C]" /> Check Insured Delivery
            </label>
            <div className="flex gap-2">
              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN code"
                className="flex-1 border border-[#E8E7DF] px-3 py-2 text-xs"
              />
              <button type="submit" className="btn-outline py-2 px-4">Check</button>
            </div>
            {pinResult && (
              <p className={`text-xs ${pinResult.serviceable ? 'text-[#0B4A44]' : 'text-red-700'}`}>
                {pinResult.message} {pinResult.estimatedDays && `(${pinResult.estimatedDays})`}
              </p>
            )}
          </form>

          <div className="space-y-2 text-xs text-[#7A7468] border-t border-[#E8E7DF] pt-4">
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#B98E4C]" /> BIS Hallmark: {product.bisHallmarkNumber} • HUID: {product.huidCode}</p>
            <p className="flex items-center gap-2"><RotateCcw className="w-4 h-4 text-[#B98E4C]" /> {product.isReturnable ? product.returnPolicyNote : 'Non-returnable item'}</p>
          </div>
        </div>
      </div>

      {/* AEO / GEO Frequently Asked Questions */}
      <section className="mt-16 pt-12 border-t border-[#E8E7DF]">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#B98E4C]">Purity &amp; Transparency Answers</p>
        <h2 className="font-serif text-3xl text-[#0B4A44] mt-1 mb-6">Frequently Asked Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {productFaqs.map((f) => (
            <div key={f.q} className="bg-white border border-[#E8E7DF] p-5 space-y-2">
              <h3 className="font-serif text-lg text-[#0B4A44] font-medium">{f.q}</h3>
              <p className="text-xs text-[#7A7468] leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stylish Patron Reviews & Interactive Write a Review Studio */}
      <section className="mt-16 pt-12 border-t border-[#E8E7DF] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#E8E7DF] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#B98E4C]">Patron Sentiment</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-serif text-5xl text-[#0B4A44]">{avgRating}</span>
                <span className="text-xs text-[#7A7468]">out of 5 ({reviewsList.length} reviews)</span>
              </div>
            </div>
            <div className="flex-1 max-w-xs space-y-1.5 text-[11px]">
              {[5, 4, 3].map((star) => {
                const count = reviewsList.filter((r) => r.rating === star).length;
                const pct = reviewsList.length ? Math.round((count / reviewsList.length) * 100) : star === 5 ? 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="w-6 text-[#0B4A44]">{star}★</span>
                    <div className="flex-1 h-1.5 bg-[#F6F2E9] overflow-hidden">
                      <div className="h-full bg-[#B98E4C]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-[#7A7468]">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {reviewsList.map((r) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-white border border-[#E8E7DF] p-6 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#0B4A44]">{r.authorName}</span>
                    {r.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-[#D8E6DF] text-[#0B4A44] px-2 py-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Verified Patron
                      </span>
                    )}
                  </div>
                  <div className="flex gap-0.5 text-[#B98E4C]">
                    {[...Array(r.rating)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-[#B98E4C]" />)}
                  </div>
                </div>
                {r.title && <p className="font-serif text-lg text-[#0B4A44]">{r.title}</p>}
                <p className="text-sm text-[#3C3C3C] leading-relaxed">{r.comment}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Stylish Write a Review Card */}
        <form onSubmit={submitReview} className="lg:col-span-5 bg-white border border-[#0B4A44]/20 p-6 sm:p-8 space-y-5 h-fit shadow-sm">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#B98E4C] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Share Your Impressions
            </p>
            <h3 className="font-serif text-3xl text-[#0B4A44] mt-1">Write a Review</h3>
          </div>

          {reviewSuccess && (
            <div className="p-3 bg-[#D8E6DF] text-[#0B4A44] text-xs font-medium">
              Thank you! Your review has been published.
            </div>
          )}

          {/* Interactive 5-Star Selector */}
          <div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoverRating || reviewRating) >= star;
                return (
                  <button
                    type="button"
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setReviewRating(star)}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star className={`w-6 h-6 ${active ? 'fill-[#B98E4C] text-[#B98E4C]' : 'text-[#E8E7DF]'}`} />
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#0B4A44] font-medium mt-1.5">
              {STAR_LABELS[hoverRating || reviewRating]}
            </p>
          </div>

          {/* Highlight Tag Pills */}
          <div className="flex flex-wrap gap-2">
            {REVIEW_TAGS.map((tag) => (
              <button
                type="button"
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1 text-[10px] uppercase tracking-wider border rounded-full transition-colors ${
                  selectedTag === tag ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-[#FBF8F2] border-[#E8E7DF] text-[#3C3C3C]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <input
            value={reviewTitle}
            onChange={(e) => setReviewTitle(e.target.value)}
            placeholder="Headline (e.g. Exquisite bridal finish)"
            className="w-full border border-[#E8E7DF] p-3 text-xs focus:outline-none focus:border-[#0B4A44]"
          />

          <textarea
            required
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={4}
            placeholder="Share your experience with this creation..."
            className="w-full border border-[#E8E7DF] p-3 text-xs focus:outline-none focus:border-[#0B4A44]"
          />

          <button type="submit" className="btn-primary w-full">Submit Review</button>
        </form>
      </section>

      {product.relatedProducts && product.relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E8E7DF]">
          <h2 className="font-serif text-3xl text-[#0B4A44] mb-6">You May Also Adore</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {product.relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
