import { Heart, Eye, ShoppingBag, Scale } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { Product } from '../../types';
import { formatINR } from '../../services/api';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';

export function ProductCard({ product, onQuickView }: { product: Product; onQuickView?: (p: Product) => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { addItem, toggleWishlist, wishlistIds, toggleCompare, compareList } = useCartStore();
  const isWished = wishlistIds.includes(product.id);
  const isCompared = compareList.some((p) => p.id === product.id);

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    await addItem(product.id, product.variants?.[0]?.id, 1);
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    await toggleWishlist(product.id);
    queryClient.invalidateQueries({ queryKey: ['wishlist'] });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45 }}
      className="group luxury-card flex flex-col overflow-hidden"
    >
      <Link to={`/product/${product.slug}`} className="relative aspect-[4/5] overflow-hidden bg-[#FBF8F2]">
        <img
          src={product.mainImageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.isNewArrival && (
            <span className="bg-[#092522] text-white px-2.5 py-1 text-[10px] uppercase tracking-[0.18em]">New</span>
          )}
          {product.isBestseller && (
            <span className="bg-[#B99A62] text-white px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] font-semibold">Bestseller</span>
          )}
        </div>

        {/* Action Overlay */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={handleWish}
            aria-label="Toggle Wishlist"
            className="p-2 rounded-full bg-white/95 border border-[#E8E7DF] text-[#0D5759] hover:border-[#0D5759] transition-colors"
          >
            <Heart className="w-4 h-4" fill={isWished ? '#0D5759' : 'none'} />
          </button>
          {onQuickView && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onQuickView(product);
              }}
              aria-label="Quick View"
              className="p-2 rounded-full bg-white/95 border border-[#E8E7DF] text-[#252D2A] hover:text-[#0D5759] transition-colors"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleCompare(product);
            }}
            aria-label="Compare Product"
            className={`p-2 rounded-full bg-white/95 border border-[#E8E7DF] transition-colors ${
              isCompared ? 'text-[#B99A62] border-[#B99A62]' : 'text-[#252D2A] hover:text-[#0D5759]'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>

        {/* Minimalist Add to Cart */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 bg-[#0D5759]">
          <button
            onClick={handleAdd}
            disabled={product.stockQuantity === 0}
            className="w-full py-3 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white hover:bg-[#135E60] transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stockQuantity === 0 ? 'Out of Stock' : 'Add to Bag'}
          </button>
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between bg-white">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#B99A62] font-medium">
            {product.purity} {product.metalType} • {product.goldWeightGrams}g
          </p>
          <Link to={`/product/${product.slug}`} className="mt-1 block font-serif text-lg text-[#0D5759] hover:text-[#135E60] line-clamp-1 font-medium">
            {product.name}
          </Link>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-sm font-semibold text-[#252D2A]">{formatINR(product.sellingPrice)}</span>
          {product.mrp > product.sellingPrice && (
            <span className="text-xs text-[#75817C] line-through">{formatINR(product.mrp)}</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
