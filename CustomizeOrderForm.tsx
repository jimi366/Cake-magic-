/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, X, Send, Sparkles, CheckCircle2, MessageSquare, AlertCircle, RefreshCw } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface CustomizeOrderFormProps {
  onSaveOrder: (order: Order) => void;
  adminWhatsApp: string;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function CustomizeOrderForm({
  onSaveOrder,
  adminWhatsApp,
  showToast
}: CustomizeOrderFormProps) {
  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [eventType, setEventType] = useState('Birthday');
  const [flavor, setFlavor] = useState('Choco-Fudge Luxe');
  const [weight, setWeight] = useState(2);
  const [budget, setBudget] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [messageOnCake, setMessageOnCake] = useState('');
  const [notes, setNotes] = useState('');

  // Upload States
  const [images, setImages] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status for submission result
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);

  // Format Pakistan WhatsApp Number (e.g. starting with +92 or 03)
  const cleanPhoneInput = (val: string) => {
    return val.replace(/[^0-9]/g, '');
  };

  // Convert files to Base64
  const handleFileProcess = (files: FileList) => {
    const validFiles = Array.from(files).filter(file => {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showToast(`Image ${file.name} is too large. Max size is 5MB.`, 'error');
        return false;
      }
      // Check type
      if (!file.type.startsWith('image/')) {
        showToast(`File ${file.name} is not an image.`, 'error');
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setUploading(true);
    setUploadProgress(10);

    const promises = validFiles.map(file => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
    });

    // Simulate progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 15;
      });
    }, 150);

    Promise.all(promises)
      .then(results => {
        clearInterval(progressInterval);
        setUploadProgress(100);
        setTimeout(() => {
          setImages(prev => [...prev, ...results]);
          setUploading(false);
          setUploadProgress(0);
          showToast(`Successfully uploaded ${results.length} reference cake images.`, 'success');
        }, 300);
      })
      .catch(err => {
        clearInterval(progressInterval);
        setUploading(false);
        showToast('Failed to parse uploaded images. Try again.', 'error');
      });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFileProcess(e.dataTransfer.files);
    }
  };

  const handleBrowseFiles = () => {
    fileInputRef.current?.click();
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    showToast('Reference image removed.', 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !phone || !deliveryDate || !homeAddress) {
      showToast('Kindly fill all required fields.', 'error');
      return;
    }

    // Generate Gojra Track ID
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const trackingId = `CM-KK-${randomNum}`;

    const newOrder: Order = {
      id: trackingId,
      customerName: name,
      phone: cleanPhoneInput(phone),
      whatsapp: cleanPhoneInput(whatsapp || phone),
      homeAddress,
      deliveryAddress: deliveryAddress || homeAddress,
      eventType,
      flavor,
      weight,
      budget: Number(budget) || 3000,
      deliveryDate,
      messageOnCake,
      notes,
      referenceImages: images,
      status: OrderStatus.PENDING,
      paymentMethod: 'Cash on Delivery',
      total: Number(budget) || 3000,
      createdAt: new Date().toISOString()
    };

    onSaveOrder(newOrder);
    setSubmittedOrder(newOrder);

    // Dynamic WhatsApp Notification API Integration triggers
    showToast('Your custom order has been submitted successfully!', 'success');
  };

  const triggerWhatsAppRedirect = () => {
    if (!submittedOrder) return;

    const eventIcon = submittedOrder.eventType === 'Wedding' ? '💍' : '🎂';
    const cleanNum = adminWhatsApp.replace(/[^0-9]/g, '');

    const messageText = 
`🍰 *NEW CUSTOM CAKE ORDER RECEIVED* 🍰
----------------------------------
*Order ID:* ${submittedOrder.id}
*Customer:* ${submittedOrder.customerName}
*Phone:* ${submittedOrder.phone}
*WhatsApp:* ${submittedOrder.whatsapp}

*Cake Specs:*
- ${eventIcon} *Event:* ${submittedOrder.eventType}
- 👅 *Flavor:* ${submittedOrder.flavor}
- ⚖️ *Weight:* ${submittedOrder.weight} Lbs
- 💰 *Budget:* Rs. ${submittedOrder.budget.toLocaleString()}
- 📅 *Delivery Date:* ${submittedOrder.deliveryDate}
- ✍️ *Cake Message:* "${submittedOrder.messageOnCake || 'None'}"

*Address:*
- 📍 ${submittedOrder.deliveryAddress}

*Notes:*
- ${submittedOrder.notes || 'None'}

----------------------------------
📸 _Reference pictures are uploaded to the customer tracking page._
📌 *Track Link:* ${window.location.origin}/?track=${submittedOrder.id}
----------------------------------
🌟 _Order received from Cake Magic by KK Website_`;

    const encodedMessage = encodeURIComponent(messageText);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanNum}&text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleResetForm = () => {
    setName('');
    setPhone('');
    setWhatsapp('');
    setHomeAddress('');
    setDeliveryAddress('');
    setEventType('Birthday');
    setFlavor('Choco-Fudge Luxe');
    setWeight(2);
    setBudget('');
    setDeliveryDate('');
    setMessageOnCake('');
    setNotes('');
    setImages([]);
    setSubmittedOrder(null);
  };

  // Pakistani Cities Limit notification
  return (
    <div className="w-full max-w-3xl mx-auto rounded-3xl overflow-hidden bg-white border border-[#F8D7DA] shadow-[0_20px_50px_rgba(183,110,121,0.03)] p-6 sm:p-8 relative">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#B76E79] via-[#F4B6C2] to-[#B76E79]" />

      <AnimatePresence mode="wait">
        {!submittedOrder ? (
          <motion.form
            id="builder-form"
            key="customizer-form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex flex-col gap-6"
          >
            {/* Limit Banner */}
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/20 text-[#A58239] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider">Exclusive Gojra City Order Service</h4>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  Cake Magic by KK operates exclusively inside <strong>Gojra City, Pakistan</strong> boundaries (and close nearby villages). We deliver pure, fresh luxury right to your doorstep.
                </p>
              </div>
            </div>

            <div className="text-center">
              <h3 className="font-serif text-2xl font-black text-[#B76E79]">Design Your Custom Cake</h3>
              <p className="text-xs text-zinc-500 mt-1">Provide details of your dream cake. Any flavor, design, or custom budget accepted.</p>
            </div>

            {/* Step 1: Personal credentials */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your complete name"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="E.g., 03001234567"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">WhatsApp Number</label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="For instant design discussions"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>
            </div>

            {/* Step 2: Custom Addresses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Billing/Home Address *</label>
                <textarea
                  required
                  rows={2}
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                  placeholder="Street No, Area details in Gojra"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none resize-none text-[#5C4D4D]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Delivery Address (Optional)</label>
                <textarea
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Event venue or different address"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none resize-none text-[#5C4D4D]"
                />
              </div>
            </div>

            {/* Step 3: Cake details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Event Type</label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                >
                  <option>Birthday</option>
                  <option>Wedding</option>
                  <option>Anniversary</option>
                  <option>Baby Shower</option>
                  <option>Bridal Shower</option>
                  <option>Other Custom Party</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Cake Flavor</label>
                <select
                  value={flavor}
                  onChange={(e) => setFlavor(e.target.value)}
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                >
                  <option>Choco-Fudge Luxe</option>
                  <option>Belgium Dark Truffle</option>
                  <option>Red Velvet Deluxe</option>
                  <option>Vanilla Salted Caramel</option>
                  <option>Milky Butterscotch</option>
                  <option>Mango Delight (Seasonal)</option>
                  <option>Saffron Pistachio Almond</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Cake Weight (Lbs) *</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Budget limit (PKR) *</label>
                <input
                  type="number"
                  required
                  min={800}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="PKR E.g., 3000"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>
            </div>

            {/* Step 4: Special requirements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Needed Delivery Date *</label>
                <input
                  type="date"
                  required
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                  className="w-full p-3 text-xs text-rose-600 font-bold bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Message written on Cake</label>
                <input
                  type="text"
                  value={messageOnCake}
                  onChange={(e) => setMessageOnCake(e.target.value)}
                  placeholder="Written message (E.g., Happy 5th Birthday Zain)"
                  className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none text-[#5C4D4D]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest">Additional Notes & Design Brief</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="List special requests: specific fondant toppers, frosting colors, less sugar, etc."
                className="w-full p-3 text-xs bg-[#FFF8F2] border border-[#F8D7DA] rounded-xl focus:border-[#B76E79] focus:outline-none resize-none text-[#5C4D4D]"
              />
            </div>

            {/* Drag & Drop File Upload */}
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-bold text-[#B76E79] uppercase tracking-widest flex justify-between">
                <span>Upload Reference Cake Images</span>
                <span className="text-zinc-400 font-normal">Max 5MB each, up to 4 files</span>
              </label>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-3xl p-6 sm:p-8 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-[#B76E79] bg-[#FFF8F2] scale-99'
                    : 'border-[#F8D7DA] hover:border-[#B76E79] bg-[#FFF8F2]/40'
                }`}
                onClick={handleBrowseFiles}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  accept="image/*"
                  onChange={(e) => e.target.files && handleFileProcess(e.target.files)}
                  className="hidden"
                />

                <div className="flex flex-col items-center gap-3">
                  <div className="p-3 bg-[#FFF8F2] rounded-2xl text-[#B76E79]">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#5C4D4D]">
                      Drag & Drop your inspiration images here
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-1">
                      Or click to <span className="text-[#B76E79] font-bold decoration-[#B76E79] underline">browse computer files</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              {uploading && (
                <div className="w-full bg-[#FFF8F2] h-2 rounded-full overflow-hidden mt-1 border border-[#F8D7DA]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="h-full bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] rounded-full"
                  />
                </div>
              )}

              {/* Upload Previews */}
              {images.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 mt-2 pr-1">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-[#F8D7DA] group">
                      <img src={img} alt="reference" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(idx);
                        }}
                        className="absolute top-1 right-1 p-1 bg-[#B76E79]/90 hover:bg-rose-600 rounded-full text-white transition-colors cursor-pointer"
                        title="Remove Image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submitting Button */}
            <button
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-[#B76E79] via-[#F4B6C2] to-[#B76E79] text-xs text-white font-black uppercase tracking-widest rounded-2xl shadow-[0_10px_30px_rgba(183,110,121,0.15)] transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 hover:scale-101 active:scale-99"
            >
              <Sparkles className="w-4 h-4" /> Save Specifications & Continue
            </button>
          </motion.form>
        ) : (
          <motion.div
            id="success-checkout-screen"
            key="success-container"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="text-center py-8 flex flex-col items-center gap-6"
          >
            <div className="p-4 bg-[#FFF8F2] border border-[#F8D7DA] rounded-full text-[#B76E79]">
              <CheckCircle2 className="w-12 h-12" />
            </div>

            <div>
              <h3 className="font-serif text-2xl font-black text-[#B76E79]">Specifications Saved Successfully!</h3>
              <p className="text-zinc-500 text-xs mt-1.5 max-w-lg mx-auto leading-relaxed">
                Your custom cake layout has been logged in our systems with temporary tracking code:
                <strong className="block text-sm text-[#B76E79] mt-1 tracking-wider uppercase">{submittedOrder.id}</strong>
              </p>
            </div>

            <div className="w-full max-w-sm rounded-2xl border border-[#F8D7DA] p-5 bg-[#FFF8F2] text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-[#F8D7DA]/60 pb-2 mb-2"><span className="text-zinc-400 font-bold uppercase">Specs Summary:</span><span className="font-bold text-[#B76E79]">{submittedOrder.eventType} Cake</span></div>
              <div className="flex justify-between"><span>Flavor:</span><strong className="text-[#5C4D4D]">{submittedOrder.flavor}</strong></div>
              <div className="flex justify-between"><span>Size/Weight:</span><strong className="text-[#5C4D4D]">{submittedOrder.weight} Lbs</strong></div>
              <div className="flex justify-between"><span>Sought Budget:</span><strong className="text-[#5C4D4D]">Rs. {submittedOrder.budget.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>Delivery Date:</span><strong className="text-[#5C4D4D]">{submittedOrder.deliveryDate}</strong></div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/20 text-[#8C6D34] max-w-lg text-[11px] leading-relaxed flex items-start gap-3">
              <MessageSquare className="w-5 h-5 shrink-0" />
              <div>
                <strong>Final Confirmation Step Required</strong>
                <p className="mt-0.5">
                  To secure your baking spot, please click the confirmation button below. This instantly formats all details and forwards them directly to Chef KK via WhatsApp!
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
              <button
                id="whatsapp-confirm-btn"
                onClick={triggerWhatsAppRedirect}
                className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider rounded-2xl shadow-lg hover:shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-97"
              >
                Send Specs to WhatsApp
              </button>
              <button
                id="reset-builder-btn"
                onClick={handleResetForm}
                className="py-4 px-6 bg-[#FFF8F2] border border-[#F8D7DA] hover:bg-[#F8D7DA]/25 text-[#B76E79] text-xs font-bold rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Design Another
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
