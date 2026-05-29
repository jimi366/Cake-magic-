/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShoppingCart, Star, Sparkles, MessageCircle, Phone, Menu, X, User, ShieldAlert, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const logoImg = "/src/assets/images/cake_magic_logo_1780077865541.png";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  cartCount: number;
  wishlistCount: number;
  openCart: () => void;
  openWishlist: () => void;
  openAdmin: () => void;
  isAdminLoggedIn: boolean;
}

export default function Navbar({
  activeTab,
  setActiveTab,
  cartCount,
  wishlistCount,
  openCart,
  openWishlist,
  openAdmin,
  isAdminLoggedIn
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'products', label: 'Products' },
    { id: 'customize', label: 'Customize' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'track', label: 'Track Order' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <header
      id="main-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 backdrop-blur-md py-3 shadow-[0_10px_30px_rgba(183,110,121,0.04)] border-b border-[#F8D7DA]'
          : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Brand Logo */}
        <div
          id="logo-container"
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => setActiveTab('home')}
        >
          <div className="relative w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-white border border-[#F8D7DA] shadow-sm group-hover:scale-105 transition-transform">
            <img
              src={logoImg}
              alt="Cake Magic Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-xl font-bold bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] bg-clip-text text-transparent tracking-tight leading-none">
              Cake Magic
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B76E79] font-bold leading-none mt-1">
              by KK • Gojra
            </span>
          </div>
        </div>

        {/* Desktop Web Nav */}
        <nav id="desktop-nav" className="hidden lg:flex items-center gap-8">
          {navItems.map((item) => (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`relative font-sans text-sm font-medium tracking-wide transition-colors duration-200 focus:outline-none cursor-pointer py-1 ${
                activeTab === item.id
                  ? 'text-[#B76E79]'
                  : 'text-[#5C4D4D] hover:text-[#B76E79]'
              }`}
            >
              {item.label}
              {activeTab === item.id && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] rounded-full origin-center"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Utility Actions */}
        <div id="nav-actions" className="flex items-center gap-4">
          {/* Wishlist Button */}
          <button
            id="wishlist-btn"
            onClick={openWishlist}
            className="relative p-2 rounded-full hover:bg-[#F8D7DA]/40 text-[#B76E79] hover:text-[#F4B6C2] transition-colors cursor-pointer"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-gradient-to-r from-amber-500 to-amber-600 rounded-full scale-100 transition-all">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Trigger Button */}
          <button
            id="cart-btn"
            onClick={openCart}
            className="relative p-2 rounded-full hover:bg-[#F8D7DA]/40 text-[#5C4D4D] hover:text-[#B76E79] transition-colors cursor-pointer"
            aria-label="ShoppingCart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-[#B76E79] rounded-full scale-100 transition-all animate-bounce">
                {cartCount}
              </span>
            )}
          </button>

          {/* Hidden/Admin Activation Core */}
          <button
            id="admin-login-btn"
            onClick={() => window.location.href = '/admin.html'}
            className="p-2 rounded-full transition-colors cursor-pointer text-zinc-400 hover:text-[#B76E79] hover:bg-[#F8D7DA]/30"
            title="Secure Login Portal"
          >
            <User className="w-5 h-5" />
          </button>

          {/* Mobile hamburger menu */}
          <button
            id="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 lg:hidden rounded-full hover:bg-zinc-100 text-[#5C4D4D] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-[#F8D7DA] bg-white/95 backdrop-blur-md overflow-hidden max-h-screen"
          >
            <div className="px-4 pt-3 pb-6 space-y-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  id={`mobile-nav-${item.id}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left py-3 px-4 rounded-xl text-sm font-medium tracking-wide transition-colors ${
                    activeTab === item.id
                      ? 'bg-gradient-to-r from-[#F8D7DA] to-[#FFF8F2] text-[#B76E79] font-bold'
                      : 'text-[#5C4D4D] hover:bg-[#FFF8F2]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
