/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Star, Eye, ShoppingCart, Heart, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { motion } from 'motion/react';

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  onQuickView: (product: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
}

export default function ProductCard({
  product,
  onQuickView,
  isWishlisted,
  onToggleWishlist
}: ProductCardProps) {
  return (
    <motion.div
      id={`product-card-${product.id}`}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="group bg-surface-lowest rounded-2xl p-4 overflow-hidden shadow-[0_8px_30px_rgba(138,72,83,0.03)] hover:shadow-[0_15px_40px_rgba(138,72,83,0.1)] transition-all duration-300 border-2 border-[#B76E79]/15 hover:border-primary flex flex-col h-full relative"
    >
      {/* Badges / Wishlist Overlay */}
      <div className="absolute top-6 left-6 z-10 flex flex-col gap-2">
        <span className="bg-primary/90 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-sm backdrop-blur-sm tracking-widest uppercase">
          {product.category}
        </span>
        {product.rating === 5 && (
          <span className="bg-[#B76E79]/15 text-[#8a4853] text-[10px] font-bold px-3 py-1.5 rounded-full shadow-sm backdrop-blur-sm tracking-widest uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-primary" /> Royal
          </span>
        )}
      </div>

      <button
        id={`toggle-wishlist-${product.id}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleWishlist(product);
        }}
        className={`absolute top-6 right-6 z-10 p-2.5 rounded-full backdrop-blur-md shadow-sm transition-all outline-none border cursor-pointer ${
          isWishlisted
            ? 'bg-primary text-white border-primary hover:bg-primary/90'
            : 'bg-[#ffffff]/90 text-primary hover:text-primary/80 border-rose-100/40'
        }`}
      >
        <Heart className="w-4.5 h-4.5 fill-current" />
      </button>

      {/* Image Wrap */}
      <div className="relative overflow-hidden aspect-[4/3] rounded-xl bg-rose-50/20">
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
          loading="lazy"
        />
        {/* Hover overlay with button */}
        <div className="absolute inset-0 bg-primary/10 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-350 flex items-center justify-center gap-3">
          <button
            id={`quick-view-btn-${product.id}`}
            onClick={() => onQuickView(product)}
            className="p-3 bg-[#ffffff]/95 hover:bg-rose-50/80 rounded-full text-primary shadow-lg cursor-pointer transform scale-90 group-hover:scale-100 transition-all duration-300"
            title="Premium Customize & Order"
          >
            <Eye className="w-5 h-5 text-primary" />
          </button>
        </div>
      </div>

      {/* product Info */}
      <div className="p-4 flex flex-col flex-grow">
        <div className="flex items-center gap-1.5 mb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-3.5 h-3.5 ${
                i < Math.floor(product.rating)
                  ? 'text-rose-gold fill-rose-gold'
                  : 'text-zinc-200 fill-zinc-200'
              }`}
            />
          ))}
          <span className="text-xs text-zinc-500 font-semibold ml-1">
            {product.rating}
          </span>
        </div>

        <h3 className="font-serif text-base font-bold text-[#1d1d03] mb-1 line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>

        <p className="text-xs text-on-surface-variant line-clamp-2 mb-4 leading-relaxed flex-grow">
          {product.description}
        </p>

        {/* Pricing & CTA */}
        <div className="flex flex-col gap-3 pt-3 border-t border-rose-100/40 mt-auto">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Starting Price
            </span>
            <span className="text-base font-serif font-black text-primary">
              Rs. {product.price.toLocaleString()}
            </span>
          </div>
          <button
            id={`card-add-btn-${product.id}`}
            onClick={() => onQuickView(product)}
            className="w-full py-2.5 bg-gradient-to-r from-primary to-rose-gold text-white hover:opacity-95 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm hover:shadow-md hover:scale-101 active:scale-99"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Customize & Buy
          </button>
        </div>
      </div>
    </motion.div>
  );
}
