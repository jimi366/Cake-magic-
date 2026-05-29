/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Loader2, Sparkles, CheckCircle2, Clock, Truck, Gift, XCircle, PhoneCall, HelpCircle, MessageCircle } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface OrderTrackerProps {
  orders: Order[];
  adminWhatsApp: string;
  initialTrackingId?: string; // If passed from URL query
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function OrderTracker({
  orders,
  adminWhatsApp,
  initialTrackingId,
  showToast
}: OrderTrackerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedOrders, setSearchedOrders] = useState<Order[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [focusedOrder, setFocusedOrder] = useState<Order | null>(null);

  // If a tracking ID is provided from another page or query
  useEffect(() => {
    if (initialTrackingId) {
      setSearchQuery(initialTrackingId);
      const matched = orders.filter(
        o => o.id.toLowerCase() === initialTrackingId.toLowerCase() || o.phone === initialTrackingId
      );
      setSearchedOrders(matched);
      if (matched.length > 0) {
        setFocusedOrder(matched[0]);
      }
      setHasSearched(true);
    }
  }, [initialTrackingId, orders]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuery = searchQuery.trim().toLowerCase();
    if (!cleanQuery) {
      showToast('Kindly fill-in a valid search code or contact phone number', 'info');
      return;
    }

    const matched = orders.filter(
      o => o.id.toLowerCase() === cleanQuery || o.phone === cleanQuery || o.whatsapp === cleanQuery
    );

    setSearchedOrders(matched);
    setHasSearched(true);

    if (matched.length > 0) {
      setFocusedOrder(matched[0]);
      showToast(`Found ${matched.length} orders registered!`, 'success');
    } else {
      setFocusedOrder(null);
      showToast('No record found inside Gojra cake base. Confirm spelling.', 'error');
    }
  };

  const stepsList = [
    { label: OrderStatus.PENDING, icon: Clock, desc: 'Awaiting baker confirmation' },
    { label: OrderStatus.CONFIRMED, icon: CheckCircle2, desc: 'Specs approved & scheduled' },
    { label: OrderStatus.PREPARING, icon: Sparkles, desc: 'Mixing, baking, and frosting' },
    { label: OrderStatus.OUT_FOR_DELIVERY, icon: Truck, desc: 'Fresh on-the-road in Gojra' },
    { label: OrderStatus.DELIVERED, icon: Gift, desc: 'Happy celebration!' }
  ];

  const getStepIndex = (status: OrderStatus) => {
    if (status === OrderStatus.CANCELLED) return -1;
    switch (status) {
      case OrderStatus.PENDING: return 0;
      case OrderStatus.CONFIRMED: return 1;
      case OrderStatus.PREPARING: return 2;
      case OrderStatus.OUT_FOR_DELIVERY: return 3;
      case OrderStatus.DELIVERED: return 4;
      default: return 0;
    }
  };

  const getStatusBadgeStyle = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING:
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case OrderStatus.CONFIRMED:
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case OrderStatus.PREPARING:
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case OrderStatus.OUT_FOR_DELIVERY:
        return 'bg-rose-100 text-rose-705 border-rose-200';
      case OrderStatus.DELIVERED:
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case OrderStatus.CANCELLED:
        return 'bg-zinc-100 text-zinc-500 border-zinc-200';
    }
  };

  const triggerWhatsAppSupport = (orderId: string) => {
    const cleanNum = adminWhatsApp.replace(/[^0-9]/g, '');
    const message = encodeURIComponent(`Asalam-o-Alaikum, I would like to inquire about the status of my custom cake order ID: ${orderId}. Kindly provide progress update.`);
    window.open(`https://api.whatsapp.com/send?phone=${cleanNum}&text=${message}`, '_blank');
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-8">
      {/* Search Header Container */}
      <div className="text-center">
        <h3 className="font-serif text-2xl font-black text-rose-500">Track Your Cake Order</h3>
        <p className="text-xs text-zinc-500 mt-1">Check progress, view specs, and contact baking studios instantly.</p>

        {/* Search Input Widget */}
        <form onSubmit={handleSearch} className="max-w-md mx-auto flex gap-2 mt-5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Order ID (e.g. CM-KK-3914) or Phone Number"
            className="flex-1 p-3.5 text-xs bg-white border border-rose-100/60 rounded-2xl focus:border-rose-450 focus:outline-none focus:ring-1 focus:ring-rose-200 text-zinc-800"
          />
          <button
            type="submit"
            className="px-5 bg-gradient-to-r from-rose-500 to-rose-450 text-white rounded-2xl shadow-md hover:opacity-95 active:scale-97 cursor-pointer transition-transform"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      <AnimatePresence mode="wait">
        {hasSearched && (
          <motion.div
            key="results-layout"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-12 gap-6"
          >
            {/* List of matched records */}
            <div className="md:col-span-4 space-y-3">
              <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Matches Found ({searchedOrders.length})</h4>
              {searchedOrders.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-rose-150 rounded-2xl text-zinc-400">
                  No orders matched this criterion.
                </div>
              ) : (
                searchedOrders.map((order) => (
                  <button
                    key={order.id}
                    onClick={() => setFocusedOrder(order)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col gap-1.5 cursor-pointer ${
                      focusedOrder?.id === order.id
                        ? 'bg-rose-50/50 border-rose-400'
                        : 'bg-white border-rose-50 hover:border-rose-250'
                    }`}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className="font-mono text-xs font-black text-rose-500 tracking-wide uppercase">{order.id}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeStyle(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 space-y-0.5 font-medium">
                      <p className="truncate">👤 Name: {order.customerName}</p>
                      <p>🍰 Event: {order.eventType}</p>
                      <p className="text-[10px] font-bold text-[#A58239]">📅 Date: {order.deliveryDate}</p>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Selected focused tracker details panel */}
            <div className="md:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-rose-50/60 shadow-[0_15px_40px_rgba(244,63,94,0.02)]">
              {focusedOrder ? (
                <div id="tracker-details-render" className="space-y-6">
                  {/* Status header banner */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rose-100/50 pb-5">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400">Selected Order Details</span>
                      <h4 className="font-serif text-xl font-bold mt-0.5">{focusedOrder.customerName}'s Spec Sheet</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase text-zinc-405 font-mono">CODE: {focusedOrder.id}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs font-bold px-3.5 py-1 rounded-full border ${getStatusBadgeStyle(focusedOrder.status)}`}>
                          {focusedOrder.status}
                        </span>
                      </div>
                    </div>
                                   {/* Core specifications detail box */}
                  <div className="grid grid-cols-2 gap-4 text-xs font-medium border-b border-rose-100/50 pb-5">
                    <div>
                      <p className="text-zinc-400 uppercase text-[9px] font-bold">Preferred Flavor</p>
                      <strong className="text-zinc-800 block mt-0.5 truncate">{focusedOrder.flavor}</strong>
                    </div>
                    <div>
                      <p className="text-zinc-400 uppercase text-[9px] font-bold">Cake Weight</p>
                      <strong className="text-zinc-800 block mt-0.5">{focusedOrder.weight} Lbs (Double Layers)</strong>
                    </div>
                    <div>
                      <p className="text-zinc-400 uppercase text-[9px] font-bold">Delivery Date</p>
                      <strong className="text-rose-500 block mt-0.5 font-bold">{focusedOrder.deliveryDate}</strong>
                    </div>
                    <div>
                      <p className="text-zinc-400 uppercase text-[9px] font-bold">Message on Cake</p>
                      <strong className="text-zinc-800 block mt-0.5 italic truncate">"{focusedOrder.messageOnCake || 'None'}"</strong>
                    </div>
                    <div className="col-span-2">
                      <p className="text-zinc-400 uppercase text-[9px] font-bold">Delivery Location (Gojra)</p>
                      <strong className="text-zinc-700 block mt-0.5 leading-relaxed">{focusedOrder.deliveryAddress}</strong>
                    </div>
                  </div>   </div>

                  {/* Reference Image Thumbnails */}
                  {focusedOrder.referenceImages && focusedOrder.referenceImages.length > 0 && (
                    <div className="border-b border-rose-100/50 pb-5">
                      <p className="text-zinc-400 uppercase text-[9px] font-bold mb-2">My Uploaded References</p>
                      <div className="flex gap-2.5 overflow-x-auto pr-1 py-1">
                        {focusedOrder.referenceImages.map((img, idx) => (
                          <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border shrink-0 bg-zinc-50">
                            <img src={img} alt="reference upload" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Multi Step Progress Timeline Bar */}
                  {focusedOrder.status === OrderStatus.CANCELLED ? (
                     <div className="p-4 rounded-2xl bg-zinc-100 border text-zinc-500 flex items-center gap-3">
                       <XCircle className="w-5 h-5 shrink-0" />
                       <div>
                         <strong className="text-xs">Order Cancelled</strong>
                         <p className="text-[10px] mt-0.5">This transaction has been terminated. Chat with KK bakery for refunding or new bookings.</p>
                       </div>
                     </div>
                  ) : (
                    <div id="step-timeline-container" className="py-2">
                      <p className="text-zinc-400 uppercase text-[9px] font-bold mb-6">Fulfillment Timeline</p>
                      <div className="relative">
                        {/* Connecting Line */}
                        <div className="absolute left-[17px] top-4 bottom-4 w-0.5 bg-zinc-100 md:left-4 md:right-4 md:h-1 md:w-auto md:top-[18px] md:bottom-auto" />
                        <div
                          className="absolute left-[17px] top-4 w-0.5 bg-gradient-to-b from-rose-500 to-rose-400 transition-all duration-500 md:left-4 md:top-[18px] md:h-1 md:w-auto md:bg-gradient-to-r"
                          style={{
                            height: `${Math.max(0, getStepIndex(focusedOrder.status) * 22)}%`,
                            width: window.innerWidth >= 768 ? `${getStepIndex(focusedOrder.status) * 25}%` : 'auto'
                          }}
                        />

                        {/* Steps Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-3 relative z-10">
                          {stepsList.map((step, idx) => {
                            const stepIdx = getStepIndex(focusedOrder.status);
                            const isActive = idx <= stepIdx;
                            const isCurrent = idx === stepIdx;
                            const StepIcon = step.icon;

                            return (
                              <div key={idx} className="flex md:flex-col items-center gap-3 md:text-center">
                                {/* Ball Icon indicator */}
                                <div
                                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                                    isCurrent
                                      ? 'bg-rose-500 text-white ring-4 ring-rose-200 scale-110'
                                      : isActive
                                      ? 'bg-rose-200 text-rose-600'
                                      : 'bg-zinc-100 text-zinc-400'
                                  }`}
                                >
                                  <StepIcon className="w-4 h-4" />
                                </div>
                                <div className="space-y-0.5">
                                  <h5 className={`text-[11px] font-bold tracking-wide ${isActive ? 'text-zinc-800' : 'text-zinc-400'}`}>
                                    {step.label}
                                  </h5>
                                  <p className="text-[10px] text-zinc-400 leading-normal max-w-[120px] mx-auto hidden md:block">
                                    {step.desc}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* WhatsApp Support Actions */}
                  <div className="pt-4 border-t border-rose-50/50 flex items-center justify-between gap-4 flex-wrap">
                    <p className="text-[10px] text-zinc-400 flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> Need to modify message writing or address?
                    </p>
                    <button
                      id={`chat-order-btn-${focusedOrder.id}`}
                      onClick={() => triggerWhatsAppSupport(focusedOrder.id)}
                      className="px-4 py-2 bg-emerald-50 text-emerald-600 border border-emerald-250 hover:bg-emerald-100 flex items-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" /> Instant Chat with Baker
                    </button>
                  </div>
                </div>
              ) : (
                <div id="no-search-focused" className="h-full flex flex-col items-center justify-center text-center py-10 gap-3 text-zinc-400">
                  <div className="p-4 bg-zinc-50 rounded-full text-zinc-350">
                    <Search className="w-10 h-10" />
                  </div>
                  <div>
                    <h4 className="font-serif text-sm font-bold text-zinc-700">Select an order details block</h4>
                    <p className="text-[10px] text-zinc-400 max-w-xs mt-1">If search matches multiple custom recipes filed under your Gojra phone details, they will list on the left.</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
