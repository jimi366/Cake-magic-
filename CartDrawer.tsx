/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, Radio, CreditCard, ChevronRight, MessageSquare, AlertCircle, Phone, Heart, CheckCircle2 } from 'lucide-react';
import { CartItem, Order, OrderStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQty: (id: string, qty: number) => void;
  onCheckout: (order: Order) => void;
  adminWhatsApp: string;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onUpdateQty,
  onCheckout,
  adminWhatsApp,
  showToast
}: CartDrawerProps) {
  // Checkout States
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'JazzCash' | 'Easypaisa' | 'Cash on Delivery' | 'Bank Transfer'>('Cash on Delivery');
  const [txId, setTxId] = useState('');
  
  // Completed Order receipt state
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const deliveryCharges = 150; // standard flat delivery Gojra city delivery
  const total = subtotal > 0 ? subtotal + deliveryCharges : 0;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !address) {
      showToast('Kindly fill out all required credentials.', 'error');
      return;
    }

    if (paymentMethod !== 'Cash on Delivery' && !txId) {
      showToast('Please insert your transaction ID for verification.', 'info');
      return;
    }

    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const orderId = `CM-KK-${randomNum}`;

    const orderData: Order = {
      id: orderId,
      customerName: name,
      phone: phone.replace(/[^0-9]/g, ''),
      whatsapp: (whatsapp || phone).replace(/[^0-9]/g, ''),
      homeAddress: address,
      deliveryAddress: address,
      eventType: 'Catalog Cart Order',
      flavor: cartItems.map(i => `${i.name} (${i.flavor})`).join(', '),
      weight: cartItems.reduce((acc, item) => acc + item.weight, 0),
      budget: total,
      deliveryDate: cartItems[0]?.deliveryDate || '',
      messageOnCake: cartItems.map(i => i.messageOnCake).filter(Boolean).join(', ') || 'None',
      notes: `Cart Checkout: ${cartItems.length} cakes purchased.`,
      status: OrderStatus.PENDING,
      paymentMethod,
      transactionId: txId,
      items: cartItems,
      total,
      referenceImages: [],
      createdAt: new Date().toISOString()
    };

    onCheckout(orderData);
    setCreatedOrder(orderData);
    showToast('Your order has been registered in the Gojra master base!', 'success');
  };

  const triggerWhatsAppReceipt = () => {
    if (!createdOrder) return;

    const details = createdOrder.items?.map((item, idx) => {
      return `${idx + 1}. *${item.name}*
   - 👅 Flavor: ${item.flavor}
   - ⚖️ Weight: ${item.weight} Lbs
   - ✍️ Cake Writing: ${item.messageOnCake || 'None'}
   - 📅 Date: ${item.deliveryDate}
   - Qty: ${item.quantity} | Rs. ${(item.price * item.quantity).toLocaleString()}`;
    }).join('\n');

    const cleanNum = adminWhatsApp.replace(/[^0-9]/g, '');
    const msgText = 
`🛍️ *NEW FLAVOR ORDER PLACED BY CUSTOMER* 🛍️
-----------------------------------
*Order ID:* ${createdOrder.id}
*Customer:* ${createdOrder.customerName}
*Phone:* ${createdOrder.phone}
*WhatsApp:* ${createdOrder.whatsapp}
*Address:* ${createdOrder.homeAddress}

*Cakes Ordered:*
${details}

-----------------------------------
*Delivery Charges:* Rs. 150
*Grand Total:* Rs. ${createdOrder.total.toLocaleString()}
*Payment:* ${createdOrder.paymentMethod} ${createdOrder.transactionId ? `(TxID: ${createdOrder.transactionId})` : ''}
-----------------------------------
📍 _Operational Area: Gojra City Service_
🎨 _Management Panel Track: ${window.location.origin}/?track=${createdOrder.id}_
-----------------------------------
🌟 _Successfully booked at Cake Magic by KK Website_`;

    const encodedMsg = encodeURIComponent(msgText);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanNum}&text=${encodedMsg}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleCloseSuccess = () => {
    setCreatedOrder(null);
    setIsCheckingOut(false);
    setName('');
    setPhone('');
    setWhatsapp('');
    setAddress('');
    setPaymentMethod('Cash on Delivery');
    setTxId('');
    onClose();
  };

  const paymentGuideMap = {
    'JazzCash': 'Send to JazzCash Mobile: 0301-9020955 (Account: KK Cake Magic)',
    'Easypaisa': 'Send to Easypaisa Mobile: 0301-9020955 (Account: KK Bakery Studio)',
    'Bank Transfer': 'HBL Gojra Bazar Branch • A/C No: 1294002930221 (Title: KK Magic Cakes)',
    'Cash on Delivery': 'Pay directly in cash to our delivery executive upon receiving fresh cake.'
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="cart-drawer-overlay" className="fixed inset-0 z-55 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
          />

          {/* Slide-out Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="w-screen max-w-md bg-white shadow-2xl border-l border-[#F8D7DA] flex flex-col h-full text-[#5C4D4D]"
            >
              {/* Header */}
              <div className="p-6 border-b border-[#F8D7DA] flex items-center justify-between bg-[#FFF8F2]">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] rounded-xl text-white">
                    <ShoppingBag className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-black text-[#B76E79]">Your Cake Cart</h3>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{cartItems.length} Treats Confirmed</p>
                  </div>
                </div>
                <button
                  id="close-cart-btn"
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-[#F8D7DA]/40 hover:text-[#B76E79] transition-colors cursor-pointer text-[#B76E79]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Core Panels Wrapper */}
              <div className="flex-1 overflow-y-auto p-6 focus:outline-none scrollbar-thin">
                {createdOrder ? (
                  /* Success Screen Overlay inside the drawer */
                  <div id="checkout-success-inside-drawer" className="h-full flex flex-col items-center justify-center text-center gap-5">
                    <div className="p-4 bg-emerald-50 rounded-full text-emerald-500">
                      <CheckCircle2 className="w-12 h-12" />
                    </div>
                    <div>
                      <h4 className="font-serif text-xl font-black text-[#B76E79]">Order Filed Successfully!</h4>
                      <p className="text-zinc-500 text-xs mt-1 leading-relaxed">
                        Order Code is: <span className="font-bold text-[#B76E79] block tracking-wide text-sm mt-1">{createdOrder.id}</span>
                      </p>
                    </div>

                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-[11px] text-emerald-700/95 leading-relaxed text-left flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <strong>Confirm on WhatsApp to start frosting!</strong>
                        <p className="mt-0.5">We will process your cake specifications right away once we receive your confirmation directly on WhatsApp.</p>
                      </div>
                    </div>

                    <button
                      id="drawer-whatsapp-btn"
                      onClick={triggerWhatsAppReceipt}
                      className="w-full py-3.5 bg-[#B76E79] hover:bg-[#B76E79]/90 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      Confirm Order on WhatsApp
                    </button>
                    <button
                      id="drawer-success-close-btn"
                      onClick={handleCloseSuccess}
                      className="text-xs text-zinc-450 hover:text-rose-500 transition-colors py-1 cursor-pointer"
                    >
                      Return to Home
                    </button>
                  </div>
                ) : !isCheckingOut ? (
                  /* Main Cart List Area */
                  cartItems.length === 0 ? (
                    <div id="empty-cart-display" className="h-full flex flex-col items-center justify-center text-center gap-4 text-zinc-400">
                      <div className="p-5 bg-[#FFF8F2] border border-[#F8D7DA] rounded-full text-[#B76E79]">
                        <ShoppingBag className="w-10 h-10" />
                      </div>
                      <div>
                        <h4 className="font-serif text-base font-bold text-[#5C4D4D]">Cart is empty!</h4>
                        <p className="text-[11px] mt-1 text-zinc-400 max-w-xs">Our master bakers in KK studio Gojra are waiting. Choose any beautiful cake to start customizing today!</p>
                      </div>
                    </div>
                  ) : (
                    <div id="cart-items-list" className="space-y-4">
                      {cartItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#FFF8F2] border border-[#F8D7DA] transition-shadow hover:shadow-xs"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-[#5C4D4D] truncate">{item.name}</h4>
                            <div className="text-[10px] text-zinc-500 space-y-0.5 mt-1 font-medium">
                              <p className="truncate">👅 Flavor: {item.flavor}</p>
                              <p>⚖️ Weight: {item.weight} Lb{item.weight > 1 ? 's' : ''}</p>
                              {item.messageOnCake && <p className="truncate text-[#B76E79]">✍️ Writing: "{item.messageOnCake}"</p>}
                              <p className="text-[9px] text-[#B76E79] font-bold">📅 Date: {item.deliveryDate}</p>
                            </div>
                          </div>
                          
                          <div className="flex flex-col items-end gap-3 justify-between h-full">
                            <button
                              id={`remove-item-${item.id}`}
                              onClick={() => onRemoveItem(item.id)}
                              className="text-zinc-400 hover:text-[#B76E79] p-1 rounded-md transition-colors cursor-pointer"
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            
                            <div className="flex items-center gap-2 border border-[#F8D7DA] rounded-lg bg-white overflow-hidden text-[11px] font-bold">
                              <button
                                onClick={() => item.quantity > 1 && onUpdateQty(item.id, item.quantity - 1)}
                                className="px-1.5 py-0.5 text-zinc-500 hover:text-[#B76E79]"
                              >
                                -
                              </button>
                              <span className="px-1 text-[#5C4D4D]">{item.quantity}</span>
                              <button
                                onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                                className="px-1.5 py-0.5 text-zinc-500 hover:text-[#B76E79]"
                              >
                                +
                              </button>
                            </div>

                            <span className="text-xs font-serif font-black text-[#B76E79]">
                              Rs. {(item.price * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  /* Checkout Credentials Form */
                  <form id="checkout-credentials-form" onSubmit={handlePlaceOrder} className="space-y-4">
                    <div className="text-center pb-2">
                      <h4 className="font-serif text-lg font-black text-[#B76E79]">Address & Payments</h4>
                      <p className="text-[11px] text-zinc-400">Complete checkout. Order is only valid for Gojra area deliveries.</p>
                    </div>

                    <div className="space-y-3.5">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Shafqat Mahmood"
                          className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Phone *</label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="03011234567"
                            className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D]"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">WhatsApp</label>
                          <input
                            type="tel"
                            value={whatsapp}
                            onChange={(e) => setWhatsapp(e.target.value)}
                            placeholder="03011234567"
                            className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Full Delivery Address *</label>
                        <textarea
                          required
                          rows={2}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Your street/house details, landmarks in Gojra city"
                          className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D] resize-none"
                        />
                      </div>

                      {/* Payment Methods */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Payment Method *</label>
                        <div className="space-y-1.5">
                          {(['Cash on Delivery', 'JazzCash', 'Easypaisa', 'Bank Transfer'] as const).map((method) => (
                            <label
                              key={method}
                              className={`flex items-center justify-between p-3 border rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                                paymentMethod === method
                                  ? 'bg-[#FFF8F2] border-[#B76E79] text-[#B76E79]'
                                  : 'border-[#F8D7DA] hover:border-[#B76E79] bg-[#FFF8F2]/40'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <Radio className={`w-3.5 h-3.5 ${paymentMethod === method ? 'text-[#B76E79] fill-[#B76E79]' : 'text-zinc-350'}`} />
                                {method}
                              </span>
                              {method !== 'Cash on Delivery' && (
                                <span className="bg-amber-400/20 text-[#A58239] text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Prepaid</span>
                              )}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Payment Instructions Alert Banner */}
                      <div className="p-3.5 rounded-xl border border-[#F8D7DA] bg-[#FFF8F2] text-xs text-[#5C4D4D] leading-relaxed flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-[#B76E79] shrink-0 mt-0.5" />
                        <div>
                          <strong>Transfer Instruction:</strong>
                          <p className="text-[10px] mt-0.5 font-sans text-stone-600">{paymentGuideMap[paymentMethod]}</p>
                        </div>
                      </div>

                      {/* Transaction ID input for prepaid transfers */}
                      {paymentMethod !== 'Cash on Delivery' && (
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Transaction ID / TxID *</label>
                          <input
                            type="text"
                            required
                            value={txId}
                            onChange={(e) => setTxId(e.target.value)}
                            placeholder="E.g., 20392095039"
                            className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D] font-bold"
                          />
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full py-4 mt-3 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] text-white font-black uppercase text-xs tracking-wider rounded-2xl shadow-lg transition-transform active:scale-98 cursor-pointer hover:shadow-xl"
                    >
                      File Final Order
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setIsCheckingOut(false)}
                      className="w-full text-center py-1 text-xs text-zinc-500 hover:text-[#B76E79] transition-colors bg-transparent border-0 cursor-pointer"
                    >
                      Back to Cart Items
                    </button>
                  </form>
                )}
              </div>

              {/* Footer pricing controls */}
              {cartItems.length > 0 && !createdOrder && (
                <div className="p-6 border-t border-[#F8D7DA] bg-[#FFF8F2]">
                  <div className="space-y-2 mb-4 text-xs font-medium">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Cart Subtotal:</span>
                      <strong className="text-[#5C4D4D]">Rs. {subtotal.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Gojra Safe Delivery:</span>
                      <strong className="text-zinc-500">Rs. {deliveryCharges.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between border-t border-[#F8D7DA]/60 pt-2 text-sm font-bold">
                      <span className="font-serif">Grand Total:</span>
                      <strong className="font-serif text-[#B76E79] text-base">Rs. {total.toLocaleString()}</strong>
                    </div>
                  </div>

                  {!isCheckingOut && (
                    <button
                      id="proceed-checkout-btn"
                      onClick={() => setIsCheckingOut(true)}
                      className="w-full py-3.5 bg-gradient-to-r from-[#B76E79] via-[#F4B6C2] to-[#B76E79] hover:opacity-95 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-[0_10px_35px_rgba(183,110,121,0.15)] flex items-center justify-center gap-1.5 cursor-pointer hover:scale-101 active:scale-99 transition-all"
                    >
                      Checkout specifications <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
