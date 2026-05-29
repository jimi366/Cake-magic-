/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Plus, Package, ClipboardList, CheckSquare, Trash2, KeyRound, ExternalLink, Settings, Sparkles, Filter, CheckCircle2, ChevronRight, X, User, Lock, Eye, EyeOff, HelpCircle, Info } from 'lucide-react';
import { Product, Order, Review, OrderStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AdminPanelProps {
  products: Product[];
  orders: Order[];
  reviews: Review[];
  onAddProduct: (prod: Product) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onApproveReview: (id: string) => void;
  onDeleteReview: (id: string) => void;
  onDeleteProduct: (id: string) => void;
  isAdminLoggedIn: boolean;
  onSetIsAdminLoggedIn: (val: boolean) => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function AdminPanel({
  products,
  orders,
  reviews,
  onAddProduct,
  onUpdateOrderStatus,
  onApproveReview,
  onDeleteReview,
  onDeleteProduct,
  isAdminLoggedIn,
  onSetIsAdminLoggedIn,
  showToast
}: AdminPanelProps) {
  // Login State
  const [username, setUsername] = useState('chef_kk');
  const [passcode, setPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  
  // Tab states: 'orders' | 'products' | 'reviews'
  const [activeAdminTab, setActiveAdminTab] = useState<'orders' | 'products' | 'reviews'>('orders');

  // Add Product Form states
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdImage, setNewProdImage] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Classic');
  const [newProdFlavors, setNewProdFlavors] = useState('Classic Chocolate, Milky Buttercream, Salted Caramel');
  const [newProdWeights, setNewProdWeights] = useState('1.5, 2, 3, 4');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      showToast('Username credentials are required.', 'error');
      return;
    }
    if (!passcode.trim()) {
      showToast('Passcode credentials are required.', 'error');
      return;
    }

    setIsAuthenticating(true);
    setTimeout(() => {
      setIsAuthenticating(false);
      const isPasscodeValid = passcode.trim() === 'GojraCakeMagic' || passcode.trim() === '1234';
      if (isPasscodeValid) {
        onSetIsAdminLoggedIn(true);
        showToast(`Welcome back, Chef ${username}! Loaded the custom bakery dashboard.`, 'success');
      } else {
        showToast('Inaccurate credentials. Hint: click the passcode helper!', 'error');
      }
    }, 850);
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName || !newProdPrice || !newProdDesc || !newProdImage) {
      showToast('All fields are key to registering a cake.', 'error');
      return;
    }

    const flavorsArray = newProdFlavors.split(',').map(f => f.trim()).filter(Boolean);
    const weightsArray = newProdWeights.split(',').map(w => Number(w.trim())).filter(w => !isNaN(w));

    const newProduct: Product = {
      id: `p-${Math.random().toString(36).substr(2, 9)}`,
      name: newProdName,
      price: Number(newProdPrice),
      description: newProdDesc,
      image: newProdImage,
      category: newProdCategory,
      rating: 4.9, // starting standard chef rating
      flavors: flavorsArray.length > 0 ? flavorsArray : ['Vanilla Buttercream', 'Premium Cocoa Fudge'],
      weights: weightsArray.length > 0 ? weightsArray : [1.5, 2, 3]
    };

    onAddProduct(newProduct);
    showToast(`Registered "${newProdName}" catalog code on main storefront!`, 'success');

    // Reset fields
    setNewProdName('');
    setNewProdPrice('');
    setNewProdDesc('');
    setNewProdImage('');
  };

  // Convert files of newly added products to base64
  const handleProductImageProcess = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        setNewProdImage(reader.result as string);
        showToast('Dynamic cake photography processed successfully.', 'success');
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  if (!isAdminLoggedIn) {
    return (
      <div id="admin-login-overlay" className="max-w-md mx-auto p-8 rounded-3xl bg-white border border-[#F8D7DA] shadow-[0_15px_40px_rgba(183,110,121,0.06)] flex flex-col items-center text-center gap-6">
        <div className="relative">
          <div className="p-4.5 bg-[#FFF8F2] border border-[#F8D7DA] rounded-full text-[#B76E79] shadow-inner">
            <KeyRound className="w-8 h-8 animate-pulse" />
          </div>
          <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] text-white p-1 rounded-full border border-white shadow">
            <Shield className="w-3.5 h-3.5" />
          </div>
        </div>
        
        <div>
          <h3 className="font-serif text-xl font-bold text-[#5C4D4D]">Chef Administration Portal</h3>
          <p className="text-[11px] text-[#B76E79] mt-2 font-medium tracking-wide uppercase">KK Bakery Gojra Studio</p>
          <p className="text-xs text-zinc-400 mt-2 max-w-xs mx-auto leading-relaxed">Chef KK and partners use this dashboard to update catalogs, adjust prices, edit tracking, and moderate user feedback.</p>
        </div>

        <form onSubmit={handleLogin} className="w-full space-y-4">
          {/* Username Input */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] font-bold uppercase text-[#B76E79] tracking-wider flex items-center gap-1">
              <User className="w-3 h-3" /> Admin ID / Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="E.g., chef_kk"
              className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] w-full font-bold text-[#5C4D4D]"
            />
          </div>

          {/* Passcode Input */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] font-bold uppercase text-[#B76E79] tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> Passcode Credentials</span>
              <button
                type="button"
                onClick={() => setShowHint(!showHint)}
                className="text-zinc-400 hover:text-[#B76E79] transition-colors cursor-pointer flex items-center gap-0.5 normal-case font-normal"
              >
                <HelpCircle className="w-3 h-3" /> Get Hint
              </button>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••"
                className="p-3 pr-10 text-xs font-bold tracking-widest border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] w-full text-[#5C4D4D]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#B76E79] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Helper Passcode Hint Box */}
          <AnimatePresence>
            {showHint && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-3 bg-amber-500/10 border border-amber-400/25 rounded-xl text-left text-[11px] text-[#8C6D34] leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 text-[#8C6D34] mt-0.5" />
                  <div>
                    <strong>Emergency Access Key:</strong>
                    <p className="font-mono mt-1 text-xs">Password: <span className="font-extrabold select-all">1234</span> or <span className="font-extrabold select-all">GojraCakeMagic</span></p>
                    <p className="text-[10px] text-stone-500 mt-1">Both keys are validated for Chef KK testing on development domains.</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Authenticating Action Button */}
          <button
            type="submit"
            disabled={isAuthenticating}
            className="w-full py-3.5 bg-gradient-to-r from-[#B76E79] via-[#F4B6C2] to-[#B76E79] text-xs text-white uppercase tracking-wider font-extrabold rounded-xl shadow-lg hover:shadow-[#B76E79]/25 transition-all cursor-pointer flex items-center justify-center gap-2 hover:scale-101 active:scale-99 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isAuthenticating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying Chef Credentials...
              </>
            ) : (
              <>
                <Shield className="w-4 h-4" /> Authenticate Portal
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-8 bg-[#FFF8F2]/60 border border-rose-100 rounded-3xl p-6 md:p-8">
      {/* Header Panel */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6 border-rose-100/50">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-500 text-white rounded-2xl">
            <Shield className="w-5.5 h-5.5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-rose-500">Secure Cloud Access</span>
            <h3 className="font-serif text-2xl font-black">KK Cake Magic Studio Core</h3>
          </div>
        </div>

        {/* Dashboard Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveAdminTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer transition-all ${
              activeAdminTab === 'orders'
                ? 'bg-rose-500 text-white shadow-md'
                : 'bg-white shadow-sm border border-zinc-150'
            }`}
          >
            <ClipboardList className="w-4 h-4 inline-block mr-1" /> Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveAdminTab('products')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer transition-all ${
              activeAdminTab === 'products'
                ? 'bg-[#C5A059] text-white shadow-md'
                : 'bg-white shadow-sm border border-zinc-150'
            }`}
          >
            <Package className="w-4 h-4 inline-block mr-1" /> Cake Catalog ({products.length})
          </button>
          <button
            onClick={() => setActiveAdminTab('reviews')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer transition-all ${
              activeAdminTab === 'reviews'
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-white shadow-sm border border-zinc-150'
            }`}
          >
            <CheckSquare className="w-4 h-4 inline-block mr-1" /> Feedback ({reviews.length})
          </button>
          <button
            onClick={() => {
              onSetIsAdminLoggedIn(false);
              setPasscode('');
              showToast('Admin logged out securely.', 'info');
            }}
            className="p-2 border rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer ml-2 text-zinc-400 border-zinc-150"
            title="Log Out Access"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* CORE SCREENS PANEL */}
      <div id="admin-workbench" className="min-h-[400px]">
        {activeAdminTab === 'orders' && (
          /* ORDERS MANAGEMENT SCREEN */
          <div id="admin-orders-tab" className="space-y-4">
            <h4 className="text-sm font-serif font-black underline decoration-[#C5A059] decoration-2">Customer Order Flow Sheet</h4>
            {orders.length === 0 ? (
              <div className="p-16 text-center border-2 border-dashed rounded-3xl text-zinc-400">
                Awaiting first customer transaction on Gojra domain. Give it a test run!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orders.map((or) => (
                  <div
                    key={or.id}
                    className="p-5 bg-white border border-rose-100/50 rounded-3xl space-y-4 flex flex-col justify-between shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-[#FFF8F2]/50 p-2.5 rounded-xl border border-rose-100/30">
                        <div>
                          <span className="font-mono text-xs font-black text-rose-500 uppercase">{or.id}</span>
                          <span className="text-[9px] text-zinc-400 block mt-0.5">{new Date(or.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs font-bold text-rose-600">Rs. {or.total.toLocaleString()}</span>
                          <span className="text-[9px] uppercase font-bold px-2 py-0.5 bg-rose-50 text-rose-650 rounded-full border border-rose-100/50">
                            {or.paymentMethod}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs space-y-1 text-zinc-650">
                        <p>👤 <strong>Customer:</strong> {or.customerName}</p>
                        <p>📞 <strong>Phone:</strong> {or.phone} | WA: {or.whatsapp}</p>
                        <p>👅 <strong>Flavors requested:</strong> {or.flavor}</p>
                        <p>⚖️ <strong>Sized Weight:</strong> {or.weight} Lbs</p>
                        {or.messageOnCake && (
                          <p className="text-rose-500 font-bold">✍️ <strong>On Cake:</strong> "{or.messageOnCake}"</p>
                        )}
                        <p className="text-amber-550 font-bold">📅 <strong>Delivery Date:</strong> {or.deliveryDate}</p>
                        <p className="line-clamp-2">📍 <strong>Delivery Path:</strong> {or.deliveryAddress}</p>
                        {or.notes && <p className="italic text-zinc-400">📝 Notes: "{or.notes}"</p>}
                        {or.transactionId && <p className="font-mono text-[10px] text-zinc-500 bg-emerald-500/10 px-2 py-0.5 rounded-md mt-1 w-max">💰 Paid (TxID: {or.transactionId})</p>}
                      </div>

                      {or.referenceImages && or.referenceImages.length > 0 && (
                        <div>
                          <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5">References attached:</p>
                          <div className="flex gap-2">
                            {or.referenceImages.map((img, i) => (
                              <img
                                key={i}
                                src={img}
                                alt="ref"
                                className="w-10 h-10 object-cover rounded-md border"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* STATUS SHIFTERS TIMELINE ACTIONS */}
                    <div className="pt-4 border-t border-rose-100/50 flex flex-wrap items-center justify-between gap-2 mt-auto">
                      <span className="text-[10px] uppercase font-bold text-zinc-400">Modify Status:</span>
                      <select
                        value={or.status}
                        onChange={(e) => onUpdateOrderStatus(or.id, e.target.value as OrderStatus)}
                        className="p-2 text-xs bg-[#FFF8F1] border border-rose-100/50 rounded-xl font-bold text-zinc-700 focus:outline-none"
                      >
                        {Object.values(OrderStatus).map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeAdminTab === 'products' && (
          /* CAKE CATALOG MODIFICATION SCREEN */
          <div id="admin-catalog-tab" className="space-y-6">
            <h4 className="text-sm font-serif font-black underline decoration-[#C5A059] decoration-2">Cake Catalog Workshop</h4>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Product Creator Widget */}
              <div className="lg:col-span-5 bg-white border border-rose-100/50 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C5A059]">Dynamic Bakery Catalog</span>
                <h5 className="font-serif text-lg font-bold leading-none">Register New Cake Masterpiece</h5>
                
                <form onSubmit={handleAddProductSubmit} className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold uppercase text-zinc-405">Cake Name *</label>
                    <input
                      type="text"
                      required
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Gold Flakes Red Velvet Cream"
                      className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/50 focus:outline-none focus:border-rose-455 text-zinc-750"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-bold uppercase text-zinc-405">Price (PKR) *</label>
                      <input
                        type="number"
                        required
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(e.target.value)}
                        placeholder="E.g., 2500"
                        className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/50 focus:outline-none focus:border-rose-455 text-zinc-750"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-bold uppercase text-zinc-405">Category</label>
                      <select
                        value={newProdCategory}
                        onChange={(e) => setNewProdCategory(e.target.value)}
                        className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/50 focus:outline-none text-zinc-755"
                      >
                        <option>Classic</option>
                        <option>Wedding</option>
                        <option>Chocolate</option>
                        <option>Bento</option>
                        <option>Traditional</option>
                        <option>Birthday</option>
                        <option>Anniversary</option>
                        <option>Kids</option>
                        <option>Customized</option>
                        <option>Cupcakes</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold uppercase text-zinc-405">Cake Description *</label>
                    <textarea
                      required
                      rows={2}
                      value={newProdDesc}
                      onChange={(e) => setNewProdDesc(e.target.value)}
                      placeholder="Moist layers of premium organic sponge infused in vanilla cream..."
                      className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/50 focus:outline-none focus:border-rose-455 resize-none text-zinc-750"
                    />
                  </div>

                  {/* Flavors available with comma splits */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold uppercase text-zinc-405">Flavors (comma separated)</label>
                    <input
                      type="text"
                      value={newProdFlavors}
                      onChange={(e) => setNewProdFlavors(e.target.value)}
                      className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/55 focus:outline-none text-zinc-750"
                    />
                  </div>

                  {/* Weights available with comma splits */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-bold uppercase text-zinc-405">Available Weights (lbs)</label>
                    <input
                      type="text"
                      value={newProdWeights}
                      onChange={(e) => setNewProdWeights(e.target.value)}
                      className="p-3 text-xs border border-rose-100 rounded-xl bg-[#FFF8F2]/55 focus:outline-none font-sans font-bold text-zinc-750"
                    />
                  </div>

                  {/* Multi-source photographic upload */}
                  <div className="flex flex-col gap-1 pt-1">
                    <label className="text-[9px] font-bold uppercase text-zinc-405">Product Cover Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProductImageProcess}
                      className="text-xs text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-rose-50 file:text-rose-700 cursor-pointer"
                    />
                    
                    {newProdImage && (
                      <div className="relative aspect-video rounded-xl overflow-hidden border mt-2">
                        <img src={newProdImage} alt="Preview catalog visual" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setNewProdImage('')}
                          className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded-full text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 mt-2 bg-gradient-to-r from-[#C5A059] to-[#AD8438] hover:opacity-95 text-xs text-white font-black uppercase tracking-wider rounded-xl cursor-pointer"
                  >
                    Add Product to storefront
                  </button>
                </form>
              </div>

              {/* Listing current catalog & delete support */}
              <div className="lg:col-span-7 space-y-3">
                <span className="text-[10px] font-bold uppercase text-zinc-405">Registered Products Count ({products.length})</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 bg-white border border-rose-100/50 rounded-2xl flex gap-3.5 items-center relative group shadow-sm hover:border-[#C5A059]/40"
                    >
                      <img src={p.image} alt={p.name} className="w-16 h-16 object-cover rounded-xl shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-serif font-black truncate">{p.name}</h4>
                        <span className="text-[10px] uppercase font-bold text-rose-500 mt-1 block">Rs. {p.price.toLocaleString()}</span>
                        <span className="text-[9px] text-zinc-400 block truncate mt-1">Flavors: {p.flavors.join(', ')}</span>
                      </div>
                      
                      <button
                        id={`delete-product-${p.id}`}
                        onClick={() => {
                          if (confirm(`Do you really want to delete cake: ${p.name}?`)) {
                            onDeleteProduct(p.id);
                            showToast(`Deleted ${p.name} successfully.`, 'info');
                          }
                        }}
                        className="p-2 text-zinc-400 hover:text-rose-600 transition-colors cursor-pointer block ml-auto self-start"
                        title="Delete dynamic catalog product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {activeAdminTab === 'reviews' && (
          /* REVIEWS MODERATION PANEL */
          <div id="admin-reviews-tab" className="space-y-4">
            <h4 className="text-sm font-serif font-black underline decoration-[#C5A059] decoration-2">Feedback and Comment Logs</h4>
            
            {reviews.length === 0 ? (
              <div className="text-center p-16 border rounded-3xl text-zinc-400">
                Awaiting first customer feedback comments inside Gojra directory.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-5 rounded-3xl border ${
                      rev.approved
                        ? 'bg-white border-rose-100/40'
                        : 'bg-amber-450/5 border-amber-450/20'
                    } flex flex-col justify-between gap-4`}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <strong className="text-xs font-black block">{rev.name}</strong>
                          <span className="text-[9px] text-zinc-400 font-mono">{rev.date}</span>
                        </div>
                        <span className="text-xs font-bold text-amber-550 flex items-center gap-1">
                          ★ {rev.rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-650 italic mt-3 leading-relaxed">
                        "{rev.comment}"
                      </p>
                      
                      {rev.image && (
                        <div className="relative aspect-video rounded-xl overflow-hidden mt-3 max-h-24">
                          <img src={rev.image} alt="Review upload proof" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t flex justify-between items-center mt-auto gap-2">
                      <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${rev.approved ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-[#846830]'}`}>
                        {rev.approved ? 'Live on site' : 'Moderated Pending'}
                      </span>
                      
                      <div className="flex gap-2">
                        {!rev.approved && (
                          <button
                            onClick={() => {
                              onApproveReview(rev.id);
                              showToast('Feedback approved and live!', 'success');
                            }}
                            className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-emerald-100"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          id={`delete-review-${rev.id}`}
                          onClick={() => {
                            if (confirm('Verify: terminate this comment trace?')) {
                              onDeleteReview(rev.id);
                              showToast('Review removed from master logs.', 'info');
                            }
                          }}
                          className="p-1 px-2.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer text-xs flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
