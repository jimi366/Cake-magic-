/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Star, Sparkles, MessageCircle, ShoppingCart, Calendar, Info, Heart, Minus, Plus } from 'lucide-react';
import { Product, CartItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
  onBuyNow: (item: CartItem) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  showToast?: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function QuickViewModal({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onBuyNow,
  isWishlisted,
  onToggleWishlist,
  showToast
}: QuickViewModalProps) {
  if (!product) return null;

  const defaultWeight = product.weights[0] || 2;
  const [selectedWeight, setSelectedWeight] = useState<number>(defaultWeight);
  const [selectedFlavor, setSelectedFlavor] = useState<string>(product.flavors[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [message, setMessage] = useState<string>('');
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [price, setPrice] = useState<number>(product.price);

  // Update starting selects when product changes
  useEffect(() => {
    setSelectedWeight(product.weights[0] || 2);
    setSelectedFlavor(product.flavors[0]);
    setQuantity(1);
    setMessage('');
    setDeliveryDate('');
  }, [product]);

  // Dynamically calculate price based on weight factor + quantity
  useEffect(() => {
    const baseWeight = product.weights[0] || 2;
    const factor = selectedWeight / baseWeight;
    setPrice(Math.round(product.price * factor * quantity));
  }, [selectedWeight, quantity, product]);

  const handleAddToCart = () => {
    if (!deliveryDate) {
      if (showToast) {
        showToast('Kindly choose a preferred delivery/pickup date before ordering.', 'error');
      } else {
        alert('Kindly choose a preferred delivery/pickup date before ordering.');
      }
      return;
    }
    const item: CartItem = {
      id: `${product.id}-${selectedWeight}-${selectedFlavor}-${message}-${deliveryDate}`,
      productId: product.id,
      name: product.name,
      image: product.image,
      price: Math.round(product.price * (selectedWeight / (product.weights[0] || 2))),
      flavor: selectedFlavor,
      weight: selectedWeight,
      quantity,
      messageOnCake: message,
      deliveryDate
    };
    onAddToCart(item);
    onClose();
  };

  const handleBuyNow = () => {
    if (!deliveryDate) {
      if (showToast) {
        showToast('Kindly choose a preferred delivery/pickup date before checking out.', 'error');
      } else {
        alert('Kindly choose a preferred delivery/pickup date before checking out.');
      }
      return;
    }
    const item: CartItem = {
      id: `${product.id}-${selectedWeight}-${selectedFlavor}-${message}-${deliveryDate}`,
      productId: product.id,
      name: product.name,
      image: product.image,
      price: Math.round(product.price * (selectedWeight / (product.weights[0] || 2))),
      flavor: selectedFlavor,
      weight: selectedWeight,
      quantity,
      messageOnCake: message,
      deliveryDate
    };
    onBuyNow(item);
  };

  // Get current today date for boundary restriction
  const todayStr = new Date(Date.now() + 86450000).toISOString().split('T')[0]; // Tomorrow at earliest

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="quickview-modal" className="fixed inset-0 z-55 overflow-y-auto">
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
          />

          <div className="flex min-h-screen items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#F8D7DA] grid grid-cols-1 md:grid-cols-2 text-[#5C4D4D]"
            >
              {/* Close Button */}
              <button
                id="close-modal-btn"
                onClick={onClose}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 hover:bg-[#F8D7DA]/40 hover:text-[#B76E79] shadow-[#B76E79]/10 shadow transition-all cursor-pointer text-[#B76E79]"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Photos Gallery Panel */}
              <div id="modal-gallery" className="relative h-64 md:h-auto bg-[#FFF8F2] flex items-center justify-center overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover select-none"
                />
                
                {/* Visual Highlights */}
                <div className="absolute bottom-4 left-4 right-4 bg-[#FFF8F2]/90 backdrop-blur-md p-4 rounded-2xl flex items-center gap-3 border border-[#F8D7DA]/50">
                  <div className="p-2 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] rounded-xl text-white">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#B76E79] uppercase tracking-wider">KK Bakery Custom Studio</h4>
                    <p className="text-[10px] text-zinc-500">100% Chef-crafted in Gojra city</p>
                  </div>
                </div>
              </div>

              {/* Form Details Selection Panel */}
              <div id="modal-form" className="p-6 sm:p-8 max-h-[85vh] md:max-h-[90vh] overflow-y-auto flex flex-col gap-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#B76E79]">{product.category}</span>
                    <span className="text-xs text-zinc-350">•</span>
                    <div className="flex items-center text-amber-500 gap-0.5">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span className="text-xs font-bold text-zinc-600">{product.rating}</span>
                    </div>
                  </div>
                  <h2 className="font-serif text-2xl font-black text-[#B76E79] tracking-tight leading-tight">
                    {product.name}
                  </h2>
                </div>

                <p className="text-xs text-zinc-600 leading-relaxed border-b border-[#F8D7DA]/60 pb-4">
                  {product.description}
                </p>

                {/* Flavor Selection */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-[#B76E79] uppercase tracking-widest">
                    1. Select Cake Flavor
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {product.flavors.map((flavor) => (
                      <button
                        key={flavor}
                        id={`flavor-${flavor.replace(/\s+/g, '-')}`}
                        onClick={() => setSelectedFlavor(flavor)}
                        className={`text-left p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                          selectedFlavor === flavor
                            ? 'bg-[#FFF8F2] border-[#B76E79] text-[#B76E79] shadow-sm ring-1 ring-[#B76E79]'
                            : 'border-[#F8D7DA]/60 hover:border-[#B76E79] text-zinc-500 hover:text-[#B76E79] bg-white'
                        }`}
                      >
                        {flavor}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Weight Selection */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-[#B76E79] uppercase tracking-widest">
                    2. Select Weight (lbs)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.weights.map((weight) => (
                      <button
                        key={weight}
                        id={`weight-${weight}`}
                        onClick={() => setSelectedWeight(weight)}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                          selectedWeight === weight
                            ? 'bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] border-[#B76E79] text-white shadow-md shadow-rose-200/10'
                            : 'border-[#F8D7DA]/60 hover:border-[#B76E79] text-zinc-550 hover:text-[#B76E79]'
                        }`}
                      >
                        {weight} Lb{weight > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message on Cake */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-[#B76E79] uppercase tracking-widest flex justify-between">
                    <span>3. Message on Cake (Optional)</span>
                    <span className="text-[10px] text-zinc-400">{message.length}/35 chars</span>
                  </label>
                  <input
                    type="text"
                    maxLength={35}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="E.g., Happy Birthday Ayesha"
                    className="w-full p-3 rounded-xl border border-[#F8D7DA] bg-[#FFF8F2] focus:border-[#B76E79] focus:outline-none text-xs text-[#5C4D4D]' font-medium"
                  />
                </div>

                {/* Special Delivery Date */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-[#B76E79] uppercase tracking-widest flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#B76E79]" /> 4. Delivery/Pickup Date *
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    required
                    className="w-full p-3 rounded-xl border border-[#F8D7DA] bg-[#FFF8F2] focus:border-[#B76E79] focus:outline-none text-xs text-[#B76E79] font-bold"
                  />
                  <p className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Info className="w-3 h-3 text-[#B76E79]" /> Deliveries only around Gojra City areas. Freshly baked on mornings.
                  </p>
                </div>

                {/* Quantity Block & Live Price Calculation */}
                <div className="flex items-center justify-between border-t border-[#F8D7DA]/60 pt-5 mt-2">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Dynamic Total</span>
                    <span className="text-2xl font-serif font-black text-[#B76E79]">
                      Rs. {price.toLocaleString()}
                    </span>
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] overflow-hidden">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="p-2.5 text-[#B76E79]/80 hover:text-[#B76E79] hover:bg-[#F8D7DA]/20 transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3.5 text-xs text-[#5C4D4D] font-bold select-none">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="p-2.5 text-[#B76E79]/80 hover:text-[#B76E79] hover:bg-[#F8D7DA]/20 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* actions button stack */}
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <button
                    id="add-to-cart-action-btn"
                    onClick={handleAddToCart}
                    className="w-full py-3.5 px-4 bg-[#FFF8F2] border border-[#F8D7DA] hover:bg-[#F8D7DA]/25 text-[#B76E79] text-xs font-bold rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-97"
                  >
                    <ShoppingCart className="w-4 h-4" /> Add to Cart
                  </button>

                  <button
                    id="buy-now-action-btn"
                    onClick={handleBuyNow}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-[#B76E79] via-[#F4B6C2] to-[#B76E79] opacity-95 text-white text-xs font-black rounded-2xl shadow-lg hover:shadow-rose-450/25 shadow-rose-200/40 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-97"
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
