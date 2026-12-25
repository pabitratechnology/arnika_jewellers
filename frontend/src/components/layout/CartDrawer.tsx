import { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { formatINR } from '../../services/api';

export function CartDrawer() {
  const navigate = useNavigate();
  const { cart, isCartOpen, setCartOpen, updateQty, removeItem, applyCoupon } = useCartStore();
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    try {
      await applyCoupon(coupon);
      setCoupon('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Invalid coupon';
      setCouponError(msg);
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FBF8F2] h-full flex flex-col shadow-2xl"
          >
            <div className="p-6 border-b border-[#E8E7DF] flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#0D5759]" />
                <h2 className="font-serif text-2xl text-[#252D2A]">Your Shopping Bag</h2>
              </div>
              <button onClick={() => setCartOpen(false)} aria-label="Close bag">
                <X className="w-5 h-5 text-[#252D2A]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.items.length === 0 ? (
                <div className="text-center py-16">
                  <p className="font-serif text-2xl text-[#252D2A]">Your bag is empty</p>
                  <p className="text-xs text-[#75817C] mt-2">Discover our BIS-hallmarked gold & diamond creations.</p>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="bg-white border border-[#E8E7DF] p-4 flex gap-4">
                    <img src={item.mainImageUrl} alt={item.name} className="w-20 h-24 object-cover bg-[#FBF8F2]" />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-base font-medium text-[#0D5759] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#75817C]">{item.purity} {item.metalType} {item.sizeLabel ? `• Size ${item.sizeLabel}` : ''}</p>
                      <p className="text-sm font-semibold text-[#252D2A] mt-1">{formatINR(item.lineTotal)}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center border border-[#E8E7DF]">
                          <button onClick={() => item.quantity > 1 && updateQty(item.id, item.quantity - 1)} className="px-2 py-1"><Minus className="w-3 h-3" /></button>
                          <span className="px-3 text-xs">{item.quantity}</span>
                          <button onClick={() => updateQty(item.id, item.quantity + 1)} className="px-2 py-1"><Plus className="w-3 h-3" /></button>
                        </div>
                        <button onClick={() => removeItem(item.id)} className="text-[#75817C] hover:text-[#0D5759]">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#E8E7DF] space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                    placeholder="Coupon (e.g. ARNIKA10)"
                    className="flex-1 border border-[#E8E7DF] px-3 py-2 text-xs uppercase focus:outline-none focus:border-[#0D5759]"
                  />
                  <button type="submit" className="btn-outline py-2 px-4">Apply</button>
                </form>
                {couponError && <p className="text-xs text-red-700">{couponError}</p>}

                <div className="space-y-1.5 text-xs text-[#252D2A]">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.subtotal)}</span></div>
                  {cart.discountAmount > 0 && (
                    <div className="flex justify-between text-[#0D5759]">
                      <span>Discount ({cart.appliedCoupon})</span>
                      <span>-{formatINR(cart.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between"><span>GST (3%)</span><span>{formatINR(cart.taxAmount)}</span></div>
                  <div className="flex justify-between"><span>Insured Shipping</span><span>{cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}</span></div>
                  <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#E8E7DF]">
                    <span>Total</span>
                    <span>{formatINR(cart.totalAmount)}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="btn-primary w-full"
                >
                  Proceed to Insured Checkout
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
