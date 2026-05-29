/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ref,
  set,
  get,
  child,
  push,
  update,
  remove
} from 'firebase/database';
import { getFirebase } from './firebase';
import { Product, Order, Review, OrderStatus } from '../types';
import { INITIAL_PRODUCTS, INITIAL_REVIEWS } from '../data';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirebaseErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export type FirestoreErrorInfo = FirebaseErrorInfo;

function handleFirebaseError(error: unknown, operationType: OperationType, path: string | null) {
  const { auth } = getFirebase();
  const errMsg = error instanceof Error ? error.message : String(error);
  
  const errInfo: FirebaseErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  
  console.error('Firebase Error Detailed: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Ensure settings exist (defaults for hero content)
export interface WebSettings {
  heroTitle: string;
  heroSubtitle: string;
  bannerImage: string;
  phone: string;
  whatsapp: string;
  deliveryFee: number;
  featuredFlavors: string;
  socialInstagram: string;
  footerText: string;
}

const DEFAULT_SETTINGS: WebSettings = {
  heroTitle: "Cake Magic by KK",
  heroSubtitle: "Handcrafted Custom Baking & Premium Organic Confectioneries in Gojra",
  bannerImage: "/src/assets/images/hero_cake_banner_1780076099917.png",
  phone: "03019020955",
  whatsapp: "03019020955",
  deliveryFee: 150,
  featuredFlavors: "Gojra Chocolate Truffle Dream, Shahi wedding Vanilla",
  socialInstagram: "https://instagram.com/cakemagic_by_kk",
  footerText: "Delighting Gojra citizens with organic customized baking."
};

/**
 * Products Service
 */
export async function fetchProducts(): Promise<Product[]> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  }

  try {
    const dbRef = ref(db);
    const snapshot = await get(child(dbRef, 'products'));
    const items: Product[] = [];
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (typeof data === 'object') {
        Object.keys(data).forEach(key => {
          if (data[key]) {
            items.push(data[key]);
          }
        });
      }
    }
    if (items.length > 0) {
      localStorage.setItem('kk_products', JSON.stringify(items));
      return items;
    }
  } catch (err) {
    try {
      handleFirebaseError(err, OperationType.LIST, 'products');
    } catch (e) {
      // Return local as robust fallback
    }
  }
  const saved = localStorage.getItem('kk_products');
  return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
}

export async function saveProduct(product: Product): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_products');
    const prods: Product[] = saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    const existingIdx = prods.findIndex(p => p.id === product.id);
    if (existingIdx > -1) {
      prods[existingIdx] = product;
    } else {
      prods.push(product);
    }
    localStorage.setItem('kk_products', JSON.stringify(prods));
    return;
  }

  try {
    await set(ref(db, `products/${product.id}`), product);
  } catch (err) {
    handleFirebaseError(err, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_products');
    let prods: Product[] = saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    prods = prods.filter(p => p.id !== productId);
    localStorage.setItem('kk_products', JSON.stringify(prods));
    return;
  }

  try {
    await remove(ref(db, `products/${productId}`));
  } catch (err) {
    handleFirebaseError(err, OperationType.DELETE, `products/${productId}`);
  }
}

/**
 * Orders Service
 */
export async function fetchOrders(): Promise<Order[]> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_orders');
    return saved ? JSON.parse(saved) : [];
  }

  try {
    const dbRef = ref(db);
    const snapshot = await get(child(dbRef, 'orders'));
    const items: Order[] = [];
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (typeof data === 'object') {
        Object.keys(data).forEach(key => {
          if (data[key]) {
            items.push(data[key]);
          }
        });
      }
    }
    items.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
    localStorage.setItem('kk_orders', JSON.stringify(items));
    return items;
  } catch (err) {
    try {
      handleFirebaseError(err, OperationType.LIST, 'orders');
    } catch (e) {
      // Robust offline local lookup
    }
  }
  const saved = localStorage.getItem('kk_orders');
  return saved ? JSON.parse(saved) : [];
}

export async function saveOrder(order: Order): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_orders');
    const orders: Order[] = saved ? JSON.parse(saved) : [];
    orders.push(order);
    localStorage.setItem('kk_orders', JSON.stringify(orders));
    return;
  }

  try {
    await set(ref(db, `orders/${order.id}`), order);
    await addDashboardNotification(`New Order placed by ${order.customerName}`, `Order reference: ${order.id}. Expected deliver date: ${order.deliveryDate}. total: Rs. ${order.total}`);
  } catch (err) {
    handleFirebaseError(err, OperationType.WRITE, `orders/${order.id}`);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_orders');
    const orders: Order[] = saved ? JSON.parse(saved) : [];
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
      orders[idx].status = status;
      localStorage.setItem('kk_orders', JSON.stringify(orders));
    }
    return;
  }

  try {
    await update(ref(db, `orders/${orderId}`), { status });
    await addDashboardNotification(`Order status updated: ${orderId}`, `The order status is now changed to: ${status}`);
  } catch (err) {
    handleFirebaseError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

/**
 * Reviews Service
 */
export async function fetchReviews(): Promise<Review[]> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_reviews');
    return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
  }

  try {
    const dbRef = ref(db);
    const snapshot = await get(child(dbRef, 'reviews'));
    const items: Review[] = [];
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (typeof data === 'object') {
        Object.keys(data).forEach(key => {
          if (data[key]) {
            items.push(data[key]);
          }
        });
      }
    }
    if (items.length > 0) {
      localStorage.setItem('kk_reviews', JSON.stringify(items));
      return items;
    }
  } catch (err) {
    try {
      handleFirebaseError(err, OperationType.LIST, 'reviews');
    } catch (e) {
      // offline lookup
    }
  }
  const saved = localStorage.getItem('kk_reviews');
  return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
}

export async function saveReview(review: Review): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_reviews');
    const reviews: Review[] = saved ? JSON.parse(saved) : INITIAL_REVIEWS;
    reviews.push(review);
    localStorage.setItem('kk_reviews', JSON.stringify(reviews));
    return;
  }

  try {
    await set(ref(db, `reviews/${review.id}`), review);
  } catch (err) {
    handleFirebaseError(err, OperationType.WRITE, `reviews/${review.id}`);
  }
}

export async function approveReviewStatus(reviewId: string): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_reviews');
    const reviews: Review[] = saved ? JSON.parse(saved) : INITIAL_REVIEWS;
    const idx = reviews.findIndex(r => r.id === reviewId);
    if (idx > -1) {
      reviews[idx].approved = true;
      localStorage.setItem('kk_reviews', JSON.stringify(reviews));
    }
    return;
  }

  try {
    await update(ref(db, `reviews/${reviewId}`), { approved: true });
  } catch (err) {
    handleFirebaseError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_reviews');
    let reviews: Review[] = saved ? JSON.parse(saved) : INITIAL_REVIEWS;
    reviews = reviews.filter(r => r.id !== reviewId);
    localStorage.setItem('kk_reviews', JSON.stringify(reviews));
    return;
  }

  try {
    await remove(ref(db, `reviews/${reviewId}`));
  } catch (err) {
    handleFirebaseError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

/**
 * Settings Service
 */
export async function getWebSettings(): Promise<WebSettings> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  }

  try {
    const dbRef = ref(db);
    const snapshot = await get(child(dbRef, 'settings/web'));
    if (snapshot.exists()) {
      return snapshot.val() as WebSettings;
    } else {
      await set(ref(db, 'settings/web'), DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
  } catch (err) {
    // Return local
  }
  const saved = localStorage.getItem('kk_settings');
  return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
}

export async function saveWebSettings(settings: WebSettings): Promise<void> {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    localStorage.setItem('kk_settings', JSON.stringify(settings));
    return;
  }

  try {
    await set(ref(db, 'settings/web'), settings);
  } catch (err) {
    handleFirebaseError(err, OperationType.WRITE, 'settings/web');
  }
}

/**
 * Notifications Service (real-time alerts)
 */
export async function fetchNotifications() {
  const { db, isConfigured } = getFirebase();
  if (!isConfigured) {
    const saved = localStorage.getItem('kk_notifications');
    return saved ? JSON.parse(saved) : [];
  }

  try {
    const dbRef = ref(db);
    const snapshot = await get(child(dbRef, 'notifications'));
    const alerts: any[] = [];
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (typeof data === 'object') {
        Object.keys(data).forEach(key => {
          if (data[key]) {
            alerts.push({ id: key, ...data[key] });
          }
        });
      }
    }
    alerts.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
    return alerts.slice(0, 15);
  } catch (err) {
    return [];
  }
}

export async function addDashboardNotification(title: string, message: string) {
  const { db, isConfigured } = getFirebase();
  const alertObj = {
    title,
    message,
    read: false,
    createdAt: new Date().toISOString()
  };

  if (!isConfigured) {
    const saved = localStorage.getItem('kk_notifications');
    const alerts = saved ? JSON.parse(saved) : [];
    alerts.unshift({ id: `notif-${Date.now()}`, ...alertObj });
    localStorage.setItem('kk_notifications', JSON.stringify(alerts.slice(0, 30)));
    return;
  }

  try {
    const newNotifRef = push(ref(db, 'notifications'));
    await set(newNotifRef, alertObj);
  } catch (err) {
    // ignore failed alerts logging to keep execution simple
  }
}
