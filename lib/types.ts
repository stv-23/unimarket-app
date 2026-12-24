import type { JwtPayload } from "jsonwebtoken";

/**
 * Minimal claims embedded in UniMarket authentication JWTs.
 */
export interface JWTPayload extends JwtPayload {
  sub: string;
  email: string;
}

/**
 * Public-safe user DTO exposed to authenticated sessions and client views.
 * Never includes password hashes.
 */
export interface User {
  id: number;
  name: string;
  email: string;
  bio?: string | null;
  university?: string | null;
  birthDate?: string | Date | null;
  profilePicture?: string | null;
  termsAcceptedAt?: string | Date | null;
  cookiePolicyAcceptedAt?: string | Date | null;
  /** False for passwordless accounts (Google sign-in); omitted when unknown. */
  hasPassword?: boolean;
}

/**
 * Minimal seller summary attached to marketplace listings.
 */
export interface SellerSummary {
  id?: number;
  name: string;
  university?: string | null;
  profilePicture?: string | null;
}

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  price: number;
  imageUrl: string;
  categoryId: number;
  category: Category;
  sellerId: number;
  seller: SellerSummary;
  isSold: boolean;
  createdAt: string | Date;
}

export interface ProductListMetadata {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Message {
  id: number;
  content: string;
  createdAt: string;
  senderId: number;
  sender?: {
    id: number;
    name: string;
    profilePicture?: string | null;
  };
  read: boolean;
}

export interface Conversation {
  id: number;
  users: Array<{
    id: number;
    name: string;
    profilePicture?: string | null;
    university?: string | null;
  }>;
  messages: Message[];
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: number;
  product: {
    id: number;
    title: string;
    imageUrl: string;
    sellerId: number;
    seller: SellerSummary;
    category: Category;
  };
}

export interface Order {
  id: number;
  buyerId: number;
  buyer?: SellerSummary;
  total: number;
  createdAt: string | Date;
  items: OrderItem[];
}

export interface PublicSellerProfile {
  id: number;
  name: string;
  bio?: string | null;
  university?: string | null;
  profilePicture?: string | null;
  activeCount: number;
  soldCount: number;
  products: Product[];
}
