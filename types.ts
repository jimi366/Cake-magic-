/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum OrderStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  PREPARING = 'Preparing',
  OUT_FOR_DELIVERY = 'Out for Delivery',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled'
}

export interface Product {
  id: string;
  name: string;
  price: number; // in PKR
  description: string;
  image: string;
  category: string;
  rating: number;
  flavors: string[];
  weights: number[]; // in lbs
}

export interface CartItem {
  id: string; // unique for this cart item configuration
  productId: string;
  name: string;
  image: string;
  price: number;
  flavor: string;
  weight: number; // in lbs
  quantity: number;
  messageOnCake: string;
  deliveryDate: string;
}

export interface Order {
  id: string; // Order Tracking Number (e.g., CM-KK-12345)
  customerName: string;
  phone: string;
  whatsapp: string;
  homeAddress: string;
  deliveryAddress: string;
  eventType: string;
  flavor: string;
  weight: number; // in lbs
  budget: number; // in PKR
  deliveryDate: string;
  messageOnCake: string;
  notes: string;
  status: OrderStatus;
  paymentMethod: 'JazzCash' | 'Easypaisa' | 'Cash on Delivery' | 'Bank Transfer';
  transactionId?: string;
  items?: CartItem[];
  total: number;
  referenceImages: string[]; // Base64 data URLs
  createdAt: string;
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  image?: string; // Optional review image
  approved: boolean;
}
