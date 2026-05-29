/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles, Heart, ChevronRight, Phone, MessageCircle, MapPin, Instagram,
  DollarSign, ShieldCheck, Milestone, Star, Sun, Moon, ArrowUpRight, Check, CheckCircle
} from 'lucide-react';

import { Product, CartItem, Order, Review, OrderStatus } from './types';
import { INITIAL_PRODUCTS, INITIAL_REVIEWS } from './data';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import QuickViewModal from './components/QuickViewModal';
import CustomizeOrderForm from './components/CustomizeOrderForm';
import CartDrawer from './components/CartDrawer';
import OrderTracker from './components/OrderTracker';
import ReviewsSection from './components/ReviewsSection';
import AdminPanel from './components/AdminPanel';
import {
  fetchProducts,
  fetchReviews,
  fetchOrders,
  saveOrder,
  saveReview
} from './lib/dbService';

// Import our custom generated cake hero wallpaper
const heroBg = "/src/assets/images/hero_updated_cake_1780080910064.png";
const logoImg = "/src/assets/images/cake_magic_logo_1780077865541.png";

export default function App() {
  // --- core states synced to LocalStorage ---
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('kk_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = localStorage.getItem('kk_reviews');
    return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
  });

  const [orders, setOrders] = useState<Order[]>([]);

  // Seed sample transactions or sync live Firestore entries on mount
  useEffect(() => {
    async function loadData() {
      try {
        const dbProds = await fetchProducts();
        if (dbProds && dbProds.length > 0) {
          setProducts(dbProds);
        }
        
        const dbReviews = await fetchReviews();
        if (dbReviews && dbReviews.length > 0) {
          setReviews(dbReviews);
        }

        const dbOrders = await fetchOrders();
        if (dbOrders && dbOrders.length > 0) {
          setOrders(dbOrders);
        } else {
          const saved = localStorage.getItem('kk_orders');
          if (saved) {
            setOrders(JSON.parse(saved));
          } else {
            const sampleOrders: Order[] = [
              {
                id: 'CM-KK-71402',
                customerName: 'Muhammad Hamza',
                phone: '03019020955',
                whatsapp: '03019020955',
                homeAddress: 'House 4, New Model Town, Gojra',
                deliveryAddress: 'House 4, New Model Town, Gojra',
                eventType: 'Birthday',
                flavor: 'Gojra Chocolate Truffle Dream (Belgium Dark Truffle)',
                weight: 2,
                budget: 2450,
                deliveryDate: new Date(Date.now() + 86450000).toISOString().split('T')[0], // Tomorrow
                messageOnCake: 'Happy Birthday Zainab',
                notes: 'Make sure it includes extra chocolate flakes!',
                status: OrderStatus.PENDING,
                paymentMethod: 'Cash on Delivery',
                createdAt: new Date().toISOString(),
                total: 2605,
                referenceImages: []
              },
              {
                id: 'CM-KK-39150',
                customerName: 'Amina Bibi',
                phone: '03450029302',
                whatsapp: '03450029302',
                homeAddress: 'Main Bazar, near HBL Branch, Gojra',
                deliveryAddress: 'Main Bazar, near HBL Branch, Gojra',
                eventType: 'Wedding',
                flavor: 'Rose Gold Shahi Wedding Cake (Vanilla Salted Caramel)',
                weight: 6,
                budget: 23250,
                deliveryDate: new Date(Date.now() + 172900000).toISOString().split('T')[0], // In 2 days
                messageOnCake: 'Best Wishes KK',
                notes: 'Deliver carefully directly to the banquet hall.',
                status: OrderStatus.CONFIRMED,
                paymentMethod: 'JazzCash',
                transactionId: 'TXN82093029509',
                createdAt: new Date(Date.now() - 86450000).toISOString(),
                total: 23410,
                referenceImages: []
              }
            ];
            setOrders(sampleOrders);
            localStorage.setItem('kk_orders', JSON.stringify(sampleOrders));
          }
        }
      } catch (err) {
        console.warn("Firestore mount synchronization warning:", err);
      }
    }
    loadData();
  }, []);

  // Sync state helpers
  useEffect(() => {
    localStorage.setItem('kk_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('kk_reviews', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('kk_orders', JSON.stringify(orders));
  }, [orders]);

  // --- Cart and Wishlist states ---
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('kk_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlistProducts, setWishlistProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('kk_wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('kk_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem('kk_wishlist', JSON.stringify(wishlistProducts));
  }, [wishlistProducts]);

  // --- UI Layout state togglers ---
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'products' | 'customize' | 'reviews' | 'track' | 'contact' | 'admin'
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  
  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isShowingWishlistOnly, setIsShowingWishlistOnly] = useState(false);

  // Search/Filters catalog controls
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Admin access toggles
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // WhatsApp constant config for KK
  const ADMIN_WHATSAPP = '+923019020955'; // KK Bakery business phone line

  // Toast Notification System
  interface Toast {
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
  }
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'info' | 'error') => {
    const id = `toast-${Math.random().toString(36).substr(2, 9)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // --- Theme Toggler ---
  useEffect(() => {
    const rootEl = document.documentElement;
    if (themeMode === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
  }, [themeMode]);

  // --- Cart Actions ---
  const handleAddToCart = (item: CartItem) => {
    setCartItems(prev => {
      const idx = prev.findIndex(i => i.id === item.id);
      if (idx > -1) {
        // Increment quantity if configuration is identical
        const copy = [...prev];
        copy[idx].quantity += item.quantity;
        return copy;
      }
      return [...prev, item];
    });
    showToast(`Successfully added ${item.quantity}x "${item.name}" to cart!`, 'success');
  };

  const handleBuyNow = (item: CartItem) => {
    setCartItems(prev => {
      const idx = prev.findIndex(i => i.id === item.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx].quantity += item.quantity;
        return copy;
      }
      return [...prev, item];
    });
    setIsModalOpen(false);
    setIsCartOpen(true);
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
    showToast('Treat removed from cart.', 'info');
  };

  const handleUpdateCartQty = (id: string, qty: number) => {
    setCartItems(prev => prev.map(item => item.id === id ? { ...item, quantity: qty } : item));
  };

  const handleCheckoutComplete = (newOrder: Order) => {
    setOrders(prev => [newOrder, ...prev]);
    setCartItems([]); // flush cart
    saveOrder(newOrder).catch(err => console.error("Firestore order save error:", err));
  };

  // --- Wishlist Actions ---
  const handleToggleWishlist = (product: Product) => {
    setWishlistProducts(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) {
        showToast(`Removed "${product.name}" from your wishlist.`, 'info');
        return prev.filter(p => p.id !== product.id);
      } else {
        showToast(`Saved "${product.name}" into wishlists!`, 'success');
        return [...prev, product];
      }
    });
  };

  // --- Admin Core Actions ---
  const handleAddProduct = (prod: Product) => {
    setProducts(prev => [prod, ...prev]);
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders(prev => prev.map(or => or.id === orderId ? { ...or, status } : or));
    showToast(`Order status updated to: ${status}`, 'success');
  };

  const handleApproveReview = (id: string) => {
    setReviews(prev => prev.map(r => r.id === id ? { ...r, approved: true } : r));
  };

  const handleDeleteReview = (id: string) => {
    setReviews(prev => prev.filter(r => r.id !== id));
  };

  const handleAddReviewState = (rev: Review) => {
    setReviews(prev => [rev, ...prev]);
    saveReview(rev).catch(err => console.error("Firestore review save error:", err));
  };

  // --- Search & Category Filters calculations ---
  const activeProductList = isShowingWishlistOnly ? wishlistProducts : products;

  const filteredProducts = activeProductList.filter(prod => {
    const matchesKeyword = prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           prod.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'All' || prod.category === activeCategory;
    return matchesKeyword && matchesCategory;
  });

  // Track ID extracted from URL queries when clicking WhatsApp support
  const [trackIdUrl, setTrackIdUrl] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trackCode = params.get('track');
    if (trackCode) {
      setTrackIdUrl(trackCode);
      setActiveTab('track');
    }
  }, []);

  return (
    <div className="min-h-screen font-sans bg-background-cream text-on-surface pb-16 overflow-x-hidden">
      
      {/* Toast Notification Stack */}
      <div id="toast-container" className="fixed bottom-6 right-6 z-60 space-y-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -10, opacity: 0, scale: 0.95 }}
              className={`p-4 rounded-2xl shadow-xl glass-panel border flex items-center gap-3 text-xs font-bold ring-1 ring-black/5 pointer-events-auto ${
                toast.type === 'success'
                  ? 'border-rose-200/20 bg-primary/10 text-primary'
                  : toast.type === 'error'
                  ? 'border-rose-200 bg-rose-500/10 text-rose-500'
                  : 'border-primary/20 bg-white text-primary'
              }`}
            >
              <div className="p-1 rounded-full bg-white shadow-sm shrink-0">
                <div className={`w-2.5 h-2.5 rounded-full ${
                  toast.type === 'success' ? 'bg-primary' : toast.type === 'error' ? 'bg-rose-500' : 'bg-[#B76E79]'
                }`} />
              </div>
              <p>{toast.message}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Primary Sticky blurring navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsShowingWishlistOnly(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cartItems.reduce((acc, item) => acc + item.quantity, 0)}
        wishlistCount={wishlistProducts.length}
        openCart={() => setIsCartOpen(true)}
        openWishlist={() => {
          setIsShowingWishlistOnly(true);
          setActiveTab('products');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        openAdmin={() => {
          setActiveTab('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isAdminLoggedIn={isAdminLoggedIn}
      />

      {/* VIEW PANEL ROUTING WITH SMOOTH MOTION SWITCHING */}
      <main className="pt-24 min-h-[70vh]">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: HOME PAGE */}
          {activeTab === 'home' && (
            <motion.div
              key="home-tab"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-24"
            >
              {/* HERO SECTION CONTAINER - FULL VISUAL BLISS */}
              <header className="relative w-full h-[768px] flex items-center justify-center text-center overflow-hidden">
                <div className="absolute inset-0 z-0">
                  <img
                    className="w-full h-full object-cover"
                    alt="Cake Magic Masterpiece"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuC1zaG5G0hq9NoJvg-I4K_4XWgCkjnmAvI7jqJPoIrvXRJZi0DUV6OZkIbcIBoJQKGfuE36P6kaeleI_66oDEXf0gyGt_Kk2h7-Vy3d2HnFgwcRIIXDFbHAH957ByJus1CJFt7UFXbEwrNtYAh5drsBwl8cjalh1P7gbAfSa1vGt0bq3KIQ_xIB_tGE9saKTnePq7QESNTKyn-iQxuB-QR-6_579Sb1rRoHNZkJKxeicTXaC_VSFZGuMb8_AjHZCdVNnKSyojs0WqY"
                  />
                  <div className="absolute inset-0 hero-gradient"></div>
                </div>

                <div className="relative z-10 max-w-4xl px-6">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.15, duration: 0.5 }}
                    className="mx-auto flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#fefccf]/90 border border-primary/20 text-primary bg-opacity-85 backdrop-blur-md shadow-xs w-max mb-6"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B76E79]" />
                    <span className="text-[10px] font-sans font-black tracking-widest text-[#B76E79] uppercase">Gojra's Finest Premium Cakery</span>
                  </motion.div>

                  <motion.h1
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                    className="font-serif text-5xl sm:text-6xl md:text-7xl font-sans font-black text-primary mb-2 tracking-tight"
                  >
                    Cake Magic by KK
                  </motion.h1>

                  <motion.h2
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4, duration: 0.6 }}
                    className="font-serif text-lg sm:text-xl md:text-2xl text-secondary mb-6 italic font-semibold"
                  >
                    Custom Cakes Made with Love in Gojra
                  </motion.h2>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                    className="text-xs sm:text-sm md:text-base text-on-surface-variant mb-10 max-w-2xl mx-auto leading-relaxed"
                  >
                    Luxury custom cakes crafted for birthdays, weddings, anniversaries, and special moments. Every bite is a journey through handcrafted indulgence.
                  </motion.p>

                  <motion.div
                    initial={{ y: 25, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="flex flex-col sm:flex-row gap-4 justify-center items-center"
                  >
                    <button
                      id="hero-products-btn"
                      onClick={() => {
                        setActiveTab('products');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full sm:w-auto rose-gold-gradient text-white px-8 py-4 text-xs font-black uppercase tracking-widest rounded-lg hover:scale-105 transition-transform shadow-lg cursor-pointer"
                    >
                      Explore Cakes
                    </button>
                    
                    <button
                      id="hero-customize-btn"
                      onClick={() => {
                        setActiveTab('customize');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full sm:w-auto bg-[#ffffff]/80 backdrop-blur-md border-2 border-primary text-primary px-8 py-4 text-xs font-black uppercase tracking-widest rounded-lg hover:bg-primary hover:text-white transition-all shadow-md cursor-pointer"
                    >
                      Customize Order
                    </button>
                  </motion.div>
                </div>
              </header>

              {/* PRODUCT CATEGORIES SECTION */}
              <section id="product-categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 bg-surface-cream/40 py-12 rounded-3xl border border-primary/5 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#B76E79]">Premium Cake Collection</span>
                    <h3 className="font-serif text-2xl md:text-3xl font-black text-primary">Discover Our Flavors</h3>
                    <p className="text-xs text-[#B76E79]/80 font-medium">Click any premium layout below to filter our bespoke collection</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const el = document.getElementById('category-scroll-container');
                        if (el) el.scrollBy({ left: -300, behavior: 'smooth' });
                      }}
                      className="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center bg-white text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                    </button>
                    <button
                      onClick={() => {
                        const el = document.getElementById('category-scroll-container');
                        if (el) el.scrollBy({ left: 300, behavior: 'smooth' });
                      }}
                      className="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center bg-white text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Horizontal scroll cards with hiding scrollbars */}
                <div
                  id="category-scroll-container"
                  className="flex gap-6 overflow-x-auto pb-4 -mx-2 px-2 scrollbar-none snap-x"
                >
                  {[
                    {
                      name: 'Birthday Cakes',
                      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA7khyFK1r55pXqLwXi84qP9CruaRovvA1bHDRM-5zRMbjOHhS7vz_PoHAocxs_rdq8FxyDAqVR2dHSOXSn7wz3Gzku17ZiEua1xc2g6CLtjPOzIk8zX1zGFdhVBg8mQ70K7_yGxK6xu4R8eInOPGIj2a_CuTC6sAupH0FCUevMKCguxPZafA-2c8OadqbpIviw8I46P2HhuSJYb1cFyja9OZB3OCuzA6nSR5kLRfu5z63hlXyaX1fXFKrE2VazYy1n672VfZtbLMI',
                      catFilter: 'Birthday'
                    },
                    {
                      name: 'Wedding Cakes',
                      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDXA08957lHlWsJILha6ycI_zFg_wez32VR4ktw0t5NPchY1ky_WGaMk27AKXhM8SsvAYkFQU0W4XT2pQkdowqk2_IomZ_I8NEKPY4881DTHcLb4wTLgMiY81dIWhlERyTeBkVnmawBZTcnBEYeOEMVVFmvJs9HOP-x__T-smhSe9D5Q23Eksn9XTw-sFH5b33s_zULXPZchRMe6jgQgoTKj0ovJCaQwwiSSNm4NOfXuX7YEOqq5m9wtWUQcQDaASqOq7og9ZDdjB4',
                      catFilter: 'Wedding'
                    },
                    {
                      name: 'Anniversary Cakes',
                      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjIbkusE8_RQTlVRu-vV_jQ-YMlfYkKWDSspSuqYfvKFc7ki1g1xeGeoPO9dVlecIgQ7_Vzhh1pUh3_p4OJckLJA7ySry3_VvFIsuiWatDdq_IPrmMfEAmJtE-5Y-DRHqdDd02xrjoTqUg2Al8PziTwXI9lR_j_bQOvlXhplFl58JkYRCA4lhagsU4cy1yyYuX6ppFGKq0WbaARUC00DgFpdHG6FLS7ea0wLkDq-JBuUVPqpq3d7JwEtdzPQaOhSObTzj_1QyMFYM',
                      catFilter: 'Anniversary'
                    },
                    {
                      name: 'Kids Cakes',
                      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuARjzzxy7vSqF_lKSBwLNyrxdAnYeDSo7h-ONVstJX_H7G346KT2ibpMllzlxETBdL-1DnjkVg9qEY_ujlQS0rtInoZM65WD8iWXJxTD3SSkLIEO32za1YaDkg90SV_oCwIz_1qsDl9mfuk2LDN_LXnKXXGvwLB0eEbbzLitt1HWmb_a1-Jo6OTXYoELjjf6W2tI8ziBGPXMO785K-N6HD42_K8ztlfDlaiMGOs4ZlwoxgwEOOUKolFEDDAEfNdGl9ZLbqPXGTrKAE',
                      catFilter: 'Kids'
                    },
                    {
                      name: 'Customized Cakes',
                      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD0zzC3vEHyAXtYwWsDutdL5REysjDXMFOVbPoKN9IaMJqkYXuQit4tqYRNOiptAHGtcTZq5tDWqSBEVQDPYr4fgL0852yfxSQ-OdHONZiiglEwKVlRuItK04P5Ane1PN_VD1wbcJTsv51erkZlGBWngstCCfbksNxCYg923PkkqCxWXARnwPfZChFDIymgbjwlOqe89_PrEYObqTBTNp4-p5B_1P_stUdyu1uxiN0kccdTmVpquYQLe5uo-CdSpcLw_Qc7G0fNA7o',
                      catFilter: 'Customized'
                    },
                    {
                      name: 'Cupcakes',
                      img: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?w=400&auto=format&fit=crop&q=80',
                      catFilter: 'Cupcakes'
                    }
                  ].map((category) => (
                    <div
                      key={category.name}
                      onClick={() => {
                        setActiveCategory(category.catFilter);
                        setActiveTab('products');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-shrink-0 w-40 md:w-56 snap-start group cursor-pointer"
                    >
                      <div className="aspect-square rounded-full overflow-hidden border-4 border-primary/30 mb-4 group-hover:scale-105 transition-transform duration-300 shadow-sm bg-white">
                        <img
                          src={category.img}
                          alt={category.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <p className="text-center font-sans text-xs md:text-sm font-semibold text-on-surface-variant group-hover:text-primary transition-colors">
                        {category.name}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* FEATURED PRODUCTS SECTION */}
              <section id="featured-products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10">
                  <div className="space-y-1 text-center md:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#B76E79]">Fresh From KK Studio Oven</span>
                    <h2 className="font-serif text-3xl font-black text-[#5C4D4D]">Featured Masterpieces</h2>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('products');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-6 py-3 bg-[#F8D7DA] hover:bg-[#F4B6C2]/40 text-[#B76E79] text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                  >
                    View Entire Catalog <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Popular grid using restructured light theme cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {products.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      onQuickView={(p) => {
                        setSelectedProduct(p);
                        setIsModalOpen(true);
                      }}
                      isWishlisted={wishlistProducts.some(w => w.id === prod.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              </section>

              {/* CUSTOM CAKE BANNER */}
              <section id="custom-cake-banner" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-hidden relative py-16">
                <div className="absolute inset-0 bg-[#fefccf]/20 rounded-3xl -z-10 border border-primary/5"></div>
                <div className="flex flex-col md:flex-row items-center gap-12 relative z-10">
                  <div className="flex-1 space-y-6 text-left">
                    <span className="text-primary font-black tracking-widest uppercase text-[10px] block">Bespoke Creations</span>
                    <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-black text-primary leading-tight">Dream it. We'll Bake it.</h2>
                    <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                      From your imagination to the final flourish of frosting. Our designers work with you to create a centerpiece that tells your story. High custom multi-tiered masterpieces are our signature specialty.
                    </p>
                    <button
                      onClick={() => {
                        setActiveTab('customize');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rose-gold-gradient text-white px-8 py-4 text-xs font-black uppercase tracking-widest rounded-full hover:scale-105 transition-transform shadow-xl flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                    >
                      <span>Start Your Design</span>
                      <Sparkles className="w-4 h-4 text-white" />
                    </button>
                  </div>
                  <div className="flex-1 relative w-full max-w-sm md:max-w-none">
                    <div className="w-full aspect-square rounded-2xl overflow-hidden shadow-2xl rotate-3 border-4 border-white bg-white">
                      <img
                        className="w-full h-full object-cover"
                        alt="Bespoke Cake Masterpiece"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCmpvGcJFFilQgUqWV-qBU2ZmKC92uOMLWwnTE2GaCidHjMgjiVaYWJe92BwBZc0QV_tW-d_e9FzlsvYm6cI-fIBb-aE4HGeiNOqB3yK0-ylEnDETJRwewRuEwgPzhJuPZwjAvllPgxgyHntbiaMxQyIFHXgsxZAN7VsjnvkUR9LX0GN2u-gH8RuoM81btl67utW4P1VXWZ3-xt-5h96b9sb1gaxuCgzjyuf217G93PS_adU0wp2KNx4NR0FGWY2WuWO4REqI6OtJE"
                      />
                    </div>
                    <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg -rotate-6 border border-primary/10">
                      <p className="font-serif text-primary text-sm font-black">Handcrafted in Gojra</p>
                      <p className="text-[10px] text-on-surface-variant font-medium">Every detail matters.</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* TESTIMONIALS / REVIEWS HARBOR */}
              <section id="testimonials-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center space-y-2 mb-10">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#B76E79]">Verified Gojra Stories</span>
                  <h3 className="font-serif text-3xl font-black text-[#5C4D4D]">Our Clients Say</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {reviews.filter(r => r.approved).slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(183,110,121,0.03)] border border-[#B76E79]/10 space-y-4"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-xs font-serif font-black text-[#5C4D4D]">{rev.name}</h4>
                          <span className="text-[9px] text-[#B76E79] tracking-wider uppercase font-bold">{rev.date}</span>
                        </div>
                        <div className="flex text-amber-450 gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < Math.floor(rev.rating) ? 'fill-current' : 'text-zinc-200 fill-zinc-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-[11px] text-[#5C4D4D]/85 italic leading-relaxed">
                        "{rev.comment}"
                      </p>
                    </div>
                  ))}
                </div>

                <div className="text-center mt-8">
                  <button
                    onClick={() => {
                      setActiveTab('reviews');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-6 py-3 bg-white hover:bg-[#FFF8F2] text-[#B76E79] border border-[#B76E79]/30 hover:border-[#B76E79] text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Read & Post Reviews
                  </button>
                </div>
              </section>
            </motion.div>
          )}

          {/* TAB 2: PRODUCTS CATALOG */}
          {activeTab === 'products' && (
            <motion.div
              key="products-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10"
            >
              {/* Product catalog title header */}
              <div className="text-center space-y-2">
                <h2 className="font-serif text-3xl sm:text-4xl font-black text-rose-500">
                  {isShowingWishlistOnly ? 'Your Heartbeat Wishlist' : 'Our Fresh Cake Catalog'}
                </h2>
                <p className="text-xs text-zinc-500">
                  {isShowingWishlistOnly 
                    ? 'Your handpicked favorites in Gojra city, ready to customize!'
                    : 'Authentic organic ingredients baked to soft divinity.'}
                </p>
              </div>

              {/* Dynamic Filtering Panel */}
              <div id="catalog-controls" className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-rose-50/50 pb-6 dark:border-zinc-800">
                {/* Search Bar */}
                <div className="relative w-full md:max-w-xs">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cakes (fudge, velvet, caramel...)"
                    className="w-full p-3 pl-4 rounded-xl border text-xs bg-white dark:bg-zinc-900 border-rose-100/50 dark:border-zinc-800 focus:border-rose-455 focus:outline-none dark:text-zinc-200"
                  />
                </div>

                {/* Categories Tabs */}
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {['All', 'Classic', 'Wedding', 'Chocolate', 'Bento', 'Traditional', 'Birthday', 'Anniversary', 'Kids', 'Customized', 'Cupcakes'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                        activeCategory === cat
                          ? 'bg-rose-500 text-white shadow-md'
                          : 'bg-white dark:bg-zinc-900 shadow-sm border border-zinc-150'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic cards render */}
              {filteredProducts.length === 0 ? (
                <div id="no-products-found" className="text-center py-20 text-zinc-400 space-y-3">
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-850 rounded-full w-max mx-auto text-zinc-350">
                    <Heart className="w-10 h-10" />
                  </div>
                  <h4 className="font-serif text-base font-bold text-zinc-700 dark:text-zinc-350">No Cakes Match Criteria</h4>
                  <p className="text-xs max-w-xs mx-auto">Try clearing search parameters or adjusting tab category selections!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredProducts.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      onQuickView={(p) => {
                        setSelectedProduct(p);
                        setIsModalOpen(true);
                      }}
                      isWishlisted={wishlistProducts.some(w => w.id === prod.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: CUSTOMIZE CUSTOM RECIPE ORDER */}
          {activeTab === 'customize' && (
            <motion.div
              key="customize-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            >
              <CustomizeOrderForm
                onSaveOrder={handleCheckoutComplete}
                adminWhatsApp={ADMIN_WHATSAPP}
                showToast={showToast}
              />
            </motion.div>
          )}

          {/* TAB 4: REVIEWS FEEDBACK CORNER */}
          {activeTab === 'reviews' && (
            <motion.div
              key="reviews-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            >
              <ReviewsSection
                reviews={reviews}
                onAddReview={handleAddReviewState}
                showToast={showToast}
              />
            </motion.div>
          )}

          {/* TAB 5: ORDER TRACKER SEARCH */}
          {activeTab === 'track' && (
            <motion.div
              key="track-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            >
              <OrderTracker
                orders={orders}
                adminWhatsApp={ADMIN_WHATSAPP}
                initialTrackingId={trackIdUrl}
                showToast={showToast}
              />
            </motion.div>
          )}

          {/* TAB 6: CONTACT INFORMATION */}
          {activeTab === 'contact' && (
            <motion.div
              key="contact-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10"
            >
              <div className="text-center space-y-2">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#C5A059]">Bake Studio Headquarters</span>
                <h2 className="font-serif text-3xl sm:text-4xl font-black text-rose-500">Contact Cake Magic</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                {/* Physical details block */}
                <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border space-y-6 shadow-sm border-rose-100/50">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-rose-50 text-rose-500 rounded-2xl">
                      <MapPin className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-405">KK Bake Studio Shop</h4>
                      <p className="text-xs text-zinc-650 mt-1 dark:text-zinc-350 leading-relaxed">
                        Main Bazar Road (near Post Office Chowk), Gojra City, Pakistan.
                      </p>
                      <span className="inline-block mt-2 font-display uppercase tracking-widest text-[9px] font-black text-[#A58239] padding px-2.5 py-0.5 rounded bg-amber-450/10">
                        Operational Gojra Territory Only
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-[#C5A059]/10 text-[#8C6D34] rounded-2xl">
                      <Phone className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-405">Phone Hotline</h4>
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        +92 301 9020955
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">Assistance available 9:00 AM - 10:00 PM</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                      <MessageCircle className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-405">Direct WhatsApp Support</h4>
                      <p className="text-xs text-zinc-650 dark:text-zinc-350 mt-1">
                        Open layout questions, references, and receipts dynamically through chat.
                      </p>
                      <a
                        href={`https://api.whatsapp.com/send?phone=+923019020955&text=Hello%20Cake%20Magic` }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 mt-3 px-4.5 py-2.5 bg-emerald-500 text-white hover:bg-emerald-600 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
                      >
                        Start WhatsApp Discussion <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Dynamic Location FAQ and Area map representation */}
                <div className="bg-gradient-to-tr from-[#C5A059]/10 to-transparent border rounded-3xl p-6 sm:p-8 space-y-6">
                  <div>
                    <h4 className="font-serif text-lg font-black text-rose-500">Gojra Safe-Baking Areas</h4>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      We offer same-day, secure motorcycle cooler carriage to all standard locales including:
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs font-medium">
                    {['Main Bazar Sector', 'New Model Town', 'Gojra Bypass Road', 'Nishatabad Areas', 'Standard Railway Colony Zones'].map((area) => (
                      <div key={area} className="flex items-center gap-2 text-zinc-700 dark:text-zinc-350">
                        <Check className="w-4 h-4 text-[#C5A059]" />
                        <span>{area}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border shadow-sm flex items-center justify-between text-xs">
                    <div>
                      <strong>Need visual layouts first?</strong>
                      <p className="text-[10px] text-zinc-400 mt-0.5">Send snaps of your inspiration!</p>
                    </div>
                    <button
                      onClick={() => {
                        setActiveTab('customize');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 cursor-pointer"
                    >
                      Upload Specs
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 7: ADMINISTRATIVE PORTAL HUB */}
          {activeTab === 'admin' && (
            <motion.div
              key="admin-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            >
              <AdminPanel
                products={products}
                orders={orders}
                reviews={reviews}
                onAddProduct={handleAddProduct}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onApproveReview={handleApproveReview}
                onDeleteReview={handleDeleteReview}
                onDeleteProduct={handleDeleteProduct}
                isAdminLoggedIn={isAdminLoggedIn}
                onSetIsAdminLoggedIn={setIsAdminLoggedIn}
                showToast={showToast}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER SECTION BRAND DETAILS */}
      <footer className="border-t border-rose-100/50 dark:border-zinc-900 bg-white dark:bg-zinc-950 text-xs py-12 mt-16 text-zinc-450">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Column 1: Brand details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-white border border-pink-100 shadow-sm">
                <img
                  src={logoImg}
                  alt="Cake Magic Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-serif text-lg font-bold bg-gradient-to-r from-rose-500 to-pink-600 bg-clip-text text-transparent">
                Cake Magic by KK
              </span>
            </div>
            <p className="text-[11px] leading-relaxed select-text">
              Gojra's premiere boutique bakery crafting luxury tiered products, buttered chocolate treasures, and fully custom visual cakes with shahi precision.
            </p>
            <div className="flex gap-3">
              {['Facebook', 'Instagram', 'Pinterest'].map((soc) => (
                <span key={soc} className="p-1 px-2 border hover:border-rose-400 rounded-md transition-colors cursor-pointer text-[10px] uppercase font-bold text-zinc-400">
                  {soc}
                </span>
              ))}
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-3.5">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#C5A059]">Bake Menu Links</h4>
            <div className="flex flex-col gap-2 font-medium">
              {[
                { id: 'home', l: 'Storefront Homepage' },
                { id: 'products', l: 'Cake Catalog Selection' },
                { id: 'customize', l: 'Custom Cake Designer' },
                { id: 'reviews', l: 'Verified Customer Reviews' },
                { id: 'track', l: 'Search & Track Status' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left hover:text-rose-555 pb-0.5 text-zinc-500 border-0 bg-transparent cursor-pointer"
                >
                  {item.l}
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: Contact details */}
          <div className="space-y-3.5">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#C5A059]">Gojra Headquarters</h4>
            <div className="space-y-2 text-[11px]">
              <p>📍 Shop Room: Main Bazar Road, near Post Office Chowk, Gojra, Pakistan.</p>
              <p>📞 Phone Call Support: +92 301 9020955</p>
              <p>🕒 Hours: Monday - Sunday (9:00 AM - 10:00 PM)</p>
            </div>
          </div>

          {/* Column 4: Quality statement */}
          <div className="space-y-3.5">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-rose-500">Royal Quality Standard</h4>
            <p className="text-[11px] leading-relaxed">
              Every single order is freshly whisked on the morning of delivery utilizing organic butter, unbleached cocoa, premium fruits, and zero trans fats.
            </p>
            <div className="flex items-center gap-2 p-2.5 rounded-xl border border-rose-50 bg-rose-50/15">
              <CheckCircle className="w-5 h-5 text-rose-505" />
              <div>
                <strong className="text-[10px] text-rose-600 block leading-tight font-bold">100% Chef-Crafted</strong>
                <span className="text-[9px] text-zinc-400 block leading-none">Freshly Baked in Gojra city</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-rose-100/30 dark:border-zinc-900 pt-6 mt-8 text-center text-[10px] text-zinc-400 select-none">
          <p>© 2026 Cake Magic by KK. All rights reserved. Delighting Gojra citizens with organic customized baking.</p>
        </div>
      </footer>

      {/* MODAL 1: PRODUCT QUICK VIEW DETAILED SHEET */}
      <QuickViewModal
        product={selectedProduct}
        isOpen={isModalOpen}
        onClose={() => {
          setSelectedProduct(null);
          setIsModalOpen(false);
        }}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        isWishlisted={selectedProduct ? wishlistProducts.some(w => w.id === selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        showToast={showToast}
      />

      {/* DRAWER 2: ACTIVE SHOP WORK SHEET (CART DRAWER) */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onUpdateQty={handleUpdateCartQty}
        onCheckout={handleCheckoutComplete}
        adminWhatsApp={ADMIN_WHATSAPP}
        showToast={showToast}
      />

    </div>
  );
}
