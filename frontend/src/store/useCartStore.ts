import { create } from 'zustand';
import { CartSummary, Product } from '../types';
import { api } from '../services/api';

interface CartState {
  cart: CartSummary;
  wishlistIds: string[];
  compareList: Product[];
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  fetchCart: () => Promise<void>;
  addItem: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateQty: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  fetchWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
  toggleCompare: (product: Product) => void;
}

const emptyCart: CartSummary = {
  items: [],
  subtotal: 0,
  discountAmount: 0,
  appliedCoupon: null,
  taxAmount: 0,
  shippingCharge: 0,
  totalAmount: 0,
};

const getGuestWishlist = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem('arnika_guest_wishlist') || '[]');
  } catch {
    return [];
  }
};

export const useCartStore = create<CartState>((set, get) => ({
  cart: emptyCart,
  wishlistIds: getGuestWishlist(),
  compareList: [],
  isCartOpen: false,

  setCartOpen: (open) => set({ isCartOpen: open }),

  fetchCart: async () => {
    if (!localStorage.getItem('arnika_access_token')) return;
    try {
      const { data } = await api.get('/cart');
      set({ cart: data.data });
    } catch {
      // ignore
    }
  },

  addItem: async (productId, variantId, quantity = 1) => {
    const { data } = await api.post('/cart/items', { productId, variantId, quantity });
    set({ cart: data.data, isCartOpen: true });
  },

  updateQty: async (itemId, quantity) => {
    const { data } = await api.patch(`/cart/items/${itemId}`, { quantity });
    set({ cart: data.data });
  },

  removeItem: async (itemId) => {
    const { data } = await api.delete(`/cart/items/${itemId}`);
    set({ cart: data.data });
  },

  applyCoupon: async (code) => {
    const { data } = await api.post('/cart/apply-coupon', { code });
    set({ cart: data.data });
  },

  fetchWishlist: async () => {
    if (!localStorage.getItem('arnika_access_token')) {
      set({ wishlistIds: getGuestWishlist() });
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      set({ wishlistIds: data.data.map((i: { product: Product }) => i.product.id) });
    } catch {
      // ignore
    }
  },

  toggleWishlist: async (productId) => {
    if (!localStorage.getItem('arnika_access_token')) {
      const current = get().wishlistIds;
      const exists = current.includes(productId);
      const next = exists ? current.filter((id) => id !== productId) : [...current, productId];
      localStorage.setItem('arnika_guest_wishlist', JSON.stringify(next));
      set({ wishlistIds: next });
      return !exists;
    }

    const { data } = await api.post('/wishlist/toggle', { productId });
    const current = get().wishlistIds;
    if (data.data.wished) {
      set({ wishlistIds: [...new Set([...current, productId])] });
      return true;
    } else {
      set({ wishlistIds: current.filter((id) => id !== productId) });
      return false;
    }
  },

  toggleCompare: (product) => {
    const list = get().compareList;
    if (list.some((p) => p.id === product.id)) {
      set({ compareList: list.filter((p) => p.id !== product.id) });
    } else if (list.length < 3) {
      set({ compareList: [...list, product] });
    }
  },
}));
