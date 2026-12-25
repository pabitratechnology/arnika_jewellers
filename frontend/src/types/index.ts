export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  roles: string[];
  permissions: string[];
  storeIds: string[];
}

export interface PriceBreakdown {
  metalType: string;
  purity: string;
  ratePerGram: number;
  goldWeightGrams: number;
  metalValue: number;
  diamondWeightCarats: number;
  diamondValue: number;
  makingCharges: number;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  totalPrice: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  collectionId?: string;
  shortDescription?: string;
  description: string;
  highlights?: string;
  mainImageUrl: string;
  images360?: string;
  metalType: string;
  purity: string;
  goldWeightGrams: number;
  diamondWeightCarats: number;
  makingCharges: number;
  mrp: number;
  sellingPrice: number;
  discountPercent: number;
  occasion?: string;
  bisHallmarkNumber?: string;
  huidCode?: string;
  warrantyInfo?: string;
  isReturnable: boolean;
  returnPolicyNote?: string;
  shippingInfo?: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  ratingAverage: number;
  reviewCount: number;
  stockQuantity: number;
  priceBreakdown: PriceBreakdown;
  variants?: Array<{ id: string; sku: string; sizeLabel: string; metalColor: string; purity: string; isDefault: boolean }>;
  images?: Array<{ id: string; imageUrl: string; altText?: string; isPrimary: boolean }>;
  certifications?: Array<{ id: string; authority: string; certificateNumber: string; details?: string }>;
  reviews?: Array<{ id: string; rating: number; title?: string; comment: string; authorName: string; createdAt: string; isVerifiedPurchase: boolean }>;
  relatedProducts?: Product[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  description?: string;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  tagline?: string;
  description?: string;
  heroImageUrl?: string;
  occasion?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  name: string;
  slug: string;
  sku: string;
  sizeLabel?: string;
  mainImageUrl: string;
  purity: string;
  metalType: string;
  unitTotal: number;
  lineTotal: number;
  priceBreakdown: PriceBreakdown;
}

export interface CartSummary {
  id?: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  appliedCoupon: string | null;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
}
