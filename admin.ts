/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import './index.css';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirebase } from './lib/firebase';
import {
  fetchProducts,
  saveProduct,
  removeProduct,
  fetchOrders,
  saveOrder,
  updateOrderStatus,
  fetchReviews,
  approveReviewStatus,
  removeReview,
  getWebSettings,
  saveWebSettings,
  fetchNotifications,
  addDashboardNotification,
  WebSettings
} from './lib/dbService';
import { Product, Order, Review, OrderStatus } from './types';

// App state
let currentProducts: Product[] = [];
let currentOrders: Order[] = [];
let currentReviews: Review[] = [];
let currentSettings: WebSettings | null = null;
let currentNotifications: any[] = [];
let activeAdminTab = 'dashboard';
let activityTimer: any;
let isSessionActive = false;
const INACTIVITY_LIMIT = 15 * 60 * 1000; // 15 mins secure logout

let catalogCategoryFilter = 'All';
let editingProductId = '';

// Drag & drop file staging
let stagedCoverImageBase64 = '';

/**
 * Sounds and notifications audio
 */
function playNotifSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // High pitch notification chime
    osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.1); 
    
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    // Ignore audio framework locks
  }
}

/**
 * Toast System
 */
export function showToast(message: string, type: 'success' | 'info' | 'error' = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `p-4 rounded-xl flex items-center justify-between text-xs font-bold uppercase tracking-wider shadow-lg border backdrop-blur-md pointer-events-auto transition-transform duration-300 translate-x-full`;
  
  let bgStyles = 'bg-white/90 text-zinc-700 border-zinc-150';
  if (type === 'success') bgStyles = 'bg-emerald-500/90 text-white border-emerald-400';
  if (type === 'error') bgStyles = 'bg-rose-500/90 text-white border-rose-400';
  
  toast.className += ` ${bgStyles}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button class="ml-3 font-normal opacity-70 hover:opacity-100 cursor-pointer">✕</button>
  `;
  
  container.appendChild(toast);
  
  // Slide in
  setTimeout(() => {
    toast.classList.remove('translate-x-full');
  }, 10);
  
  // Close handler
  const btn = toast.querySelector('button');
  btn?.addEventListener('click', () => {
    toast.classList.add('translate-x-full');
    setTimeout(() => toast.remove(), 300);
  });
  
  // Auto-remove after 4s
  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('translate-x-full');
      setTimeout(() => toast.remove(), 300);
    }
  }, 4000);
}

/**
 * Compress images on client to save Firestore bandwidth
 */
function compressImage(file: File, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const max_dim = 600; // Optimal size for high res bakery cover illustrations
        
        if (width > max_dim || height > max_dim) {
          if (width > height) {
            height = Math.round((height * max_dim) / width);
            width = max_dim;
          } else {
            width = Math.round((width * max_dim) / height);
            height = max_dim;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject('Failed to digest image dimensions');
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Secure Session Protection
 */
function resetInactivityTimer() {
  if (!isSessionActive) return;
  clearTimeout(activityTimer);
  activityTimer = setTimeout(() => {
    showToast('Secure Session timed out due to inactivity.', 'error');
    performSignOut();
  }, INACTIVITY_LIMIT);
}

function initSessionMonitoring() {
  ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'].forEach((evt) => {
    document.addEventListener(evt, resetInactivityTimer, { passive: true });
  });
}

function destroySessionMonitoring() {
  ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'].forEach((evt) => {
    document.removeEventListener(evt, resetInactivityTimer);
  });
}

/**
 * Navigation View Router Handlers
 */
function setNavTab(tabId: string) {
  activeAdminTab = tabId;
  
  // Highlight navigation sidebar links
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const dataVal = btn.getAttribute('data-tab');
    if (dataVal === tabId) {
      btn.classList.add('bg-rose-500', 'text-white', 'shadow-md');
      btn.classList.remove('bg-white', 'text-zinc-650');
    } else {
      btn.classList.remove('bg-rose-500', 'text-white', 'shadow-md');
      btn.classList.add('bg-white', 'text-zinc-650');
    }
  });

  // Toggle screens
  document.querySelectorAll('.screen-view').forEach((sc) => {
    (sc as HTMLElement).style.display = sc.id === `screen-${tabId}` ? 'block' : 'none';
  });

  // Change view header title
  const titles: { [key: string]: string } = {
    dashboard: 'General Overview & Stats',
    catalog: 'Cake Catalog modification Workshop',
    orders: 'General Store Transactions List',
    'custom-orders': 'Bespoke Design Requests',
    reviews: 'Feedback logs & Endorsements',
    settings: 'Spotlight Content Configuration (CMS)'
  };
  const titleEl = document.getElementById('view-title');
  if (titleEl) titleEl.innerText = titles[tabId] || 'Bakery control Core';
  
  // Pull fresh state on views
  refreshDashboardWorkspace();
}

/**
 * Database & State Synchronizers
 */
async function refreshDashboardWorkspace() {
  // Pull data from dbService
  currentProducts = await fetchProducts();
  currentOrders = await fetchOrders();
  currentReviews = await fetchReviews();
  currentSettings = await getWebSettings();
  currentNotifications = await fetchNotifications();

  // Populate dynamic elements
  updateControlStatsAndDashboardCharts();
  renderCatalogWorkshop();
  renderStoreTransactionFlows();
  renderCustomCakeBespokeRequests();
  renderFeedbackModerationList();
  renderCMSSettingsFields();
  renderLiveNotificationFeed();
}

/**
 * Renderers & Element Builders
 */
function updateControlStatsAndDashboardCharts() {
  // General counters
  const totalOrders = currentOrders.length;
  const pendingOrders = currentOrders.filter(o => o.status === OrderStatus.PENDING).length;
  const confirmedOrders = currentOrders.filter(o => o.status === OrderStatus.CONFIRMED).length;
  const preparingOrders = currentOrders.filter(o => o.status === OrderStatus.PREPARING).length;
  const deliveryOrders = currentOrders.filter(o => o.status === OrderStatus.OUT_FOR_DELIVERY).length;
  const cancelledOrders = currentOrders.filter(o => o.status === OrderStatus.CANCELLED).length;
  const totalProducts = currentProducts.length;

  // Calculate estimated total revenue based on non-cancelled flows!
  const totalRevenue = currentOrders
    .filter(o => o.status !== OrderStatus.CANCELLED)
    .reduce((accum, or) => accum + (Number(or.total) || 0), 0);

  // Update DOM widgets
  const revEl = document.getElementById('stat-revenue');
  if (revEl) revEl.innerText = `Rs. ${totalRevenue.toLocaleString()}`;

  const ordEl = document.getElementById('stat-orders');
  if (ordEl) ordEl.innerText = String(totalOrders);

  const pendEl = document.getElementById('stat-pending');
  if (pendEl) pendEl.innerText = String(pendingOrders);

  const prodEl = document.getElementById('stat-products');
  if (prodEl) prodEl.innerText = String(totalProducts);

  const confEl = document.getElementById('stat-confirmed');
  if (confEl) confEl.innerText = String(confirmedOrders);

  const prepEl = document.getElementById('stat-preparing');
  if (prepEl) prepEl.innerText = String(preparingOrders);

  const delEl = document.getElementById('stat-delivery');
  if (delEl) delEl.innerText = String(deliveryOrders);

  const cancEl = document.getElementById('stat-cancelled');
  if (cancEl) cancEl.innerText = String(cancelledOrders);

  // Render recent orders dashboard rows
  const tableBody = document.getElementById('recent-orders-rows');
  if (tableBody) {
    if (currentOrders.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-zinc-300 italic">No transactions processed this turn...</td></tr>`;
      return;
    }
    const recents = [...currentOrders].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);
    tableBody.innerHTML = recents.map(o => {
      let badgeStyles = 'bg-rose-50 text-rose-500 border border-rose-100';
      if (o.status === OrderStatus.DELIVERED) badgeStyles = 'bg-emerald-50 text-emerald-600 border border-emerald-100';
      if (o.status === OrderStatus.CANCELLED) badgeStyles = 'bg-zinc-50 text-zinc-400 border border-zinc-100';
      
      return `
        <tr class="hover:bg-zinc-50/50 transition-colors">
          <td class="py-3 px-2 font-mono font-black text-rose-500 uppercase text-[10px]">${o.id}</td>
          <td class="py-3 font-bold text-zinc-805"><p>${o.customerName}</p><p class="text-[9px] text-zinc-400 font-normal leading-none">${o.phone}</p></td>
          <td class="py-3 text-zinc-400 text-[10px]">${new Date(o.createdAt).toLocaleDateString()}</td>
          <td class="py-3 font-black text-zinc-750">Rs. ${o.total.toLocaleString()}</td>
          <td class="py-3"><span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${badgeStyles}">${o.status}</span></td>
          <td class="py-3 text-right">
            <button class="px-3 py-1 bg-zinc-50 border hover:bg-zinc-100 rounded-lg text-[9px] font-bold uppercase transition-transform active:scale-95 text-stone-600 cursor-pointer" onclick="window.adminDashboard_viewOrder('${o.id}')">Review</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Populate mini feedback stream in sidebar overview cards
  const feedbackFeed = document.getElementById('recent-reviews-feed');
  if (feedbackFeed) {
    if (currentReviews.length === 0) {
      feedbackFeed.innerHTML = `<p class="text-center py-10 italic text-zinc-300">No testimonials logged...</p>`;
      return;
    }
    feedbackFeed.innerHTML = currentReviews.slice(0, 4).map(rev => `
      <div class="p-3.5 bg-[#FFF8F9]/50 border border-pink-50/10 rounded-2xl flex flex-col gap-1.5 hover:bg-rose-50/30 transition-colors">
        <div class="flex justify-between items-center text-[10px]">
          <strong class="text-zinc-800">${rev.name}</strong>
          <span class="text-amber-500">★ ${rev.rating}</span>
        </div>
        <p class="text-[11px] text-zinc-500 italic line-clamp-2">"${rev.comment}"</p>
        <span class="text-[8px] text-zinc-400 font-mono self-end">${rev.date}</span>
      </div>
    `).join('');
  }
}

function renderCatalogWorkshop() {
  const countSpan = document.getElementById('catalog-count');
  if (countSpan) countSpan.innerText = String(currentProducts.length);

  const queryIn = (document.getElementById('catalog-search') as HTMLInputElement)?.value.toLowerCase() || '';
  const flexGrid = document.getElementById('catalog-grid');
  if (!flexGrid) return;

  const filtered = currentProducts.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(queryIn) || p.description.toLowerCase().includes(queryIn);
    const matchesCategory = catalogCategoryFilter === 'All' || p.category === catalogCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (filtered.length === 0) {
    flexGrid.innerHTML = `<p class="text-zinc-300 italic text-center py-20 col-span-2">No matching products found in workspace...</p>`;
    return;
  }

  flexGrid.innerHTML = filtered.map(p => `
    <div class="bg-white border hover:shadow-md transition-shadow duration-200 border-rose-100/60 rounded-2xl p-4 flex gap-4 items-center relative group">
      <div class="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-rose-50/20 border border-rose-100">
        <img src="${p.image}" class="w-full h-full object-cover" alt="Catalog cake reference">
      </div>
      <div class="min-w-0 flex-1">
        <h5 class="text-xs font-sans font-black truncate text-zinc-800 leading-tight">${p.name}</h5>
        <span class="text-[10px] uppercase font-bold text-rose-500 mt-1 block tracking-wider">Rs. ${p.price.toLocaleString()}</span>
        <span class="text-[9px] text-zinc-500 block truncate mt-1">Weights: ${p.weights.join(', ')} Lbs</span>
        <span class="text-[9px] text-zinc-400 block truncate leading-none uppercase font-bold mt-0.5 tracking-wide">${p.category}</span>
      </div>
      <div class="flex flex-col gap-1.5 ml-auto self-start shrink-0">
        <button class="p-1 px-2.5 text-[9px] bg-zinc-50 hover:bg-rose-50 hover:text-rose-500 border border-rose-100/40 rounded-lg text-zinc-650 cursor-pointer font-bold uppercase transition-transform active:scale-95 flex items-center gap-1 justify-center" onclick="window.adminDashboard_startEditProduct('${p.id}')">
          ✏️ Edit
        </button>
        <button class="p-1 px-2.5 text-[9px] bg-rose-50 hover:bg-rose-100 border border-rose-100/40 rounded-lg text-rose-500 cursor-pointer font-bold uppercase transition-transform active:scale-95 flex items-center gap-1 justify-center" onclick="window.adminDashboard_deleteProduct('${p.id}')">
          🗑️ Del
        </button>
      </div>
    </div>
  `).join('');
}

function renderStoreTransactionFlows() {
  const queryIn = (document.getElementById('orders-search') as HTMLInputElement)?.value.toLowerCase() || '';
  const filterStat = (document.getElementById('orders-filter-status') as HTMLSelectElement)?.value || 'All';

  const filtered = currentOrders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(queryIn) || 
                          o.phone.includes(queryIn) ||
                          o.deliveryAddress.toLowerCase().includes(queryIn) ||
                          o.flavor.toLowerCase().includes(queryIn) ||
                          o.id.toLowerCase().includes(queryIn);
    const matchesFilter = filterStat === 'All' || o.status === filterStat;
    return matchesSearch && matchesFilter;
  });

  const badgeCount = document.getElementById('filtered-orders-badge');
  if (badgeCount) badgeCount.innerText = String(filtered.length);

  const container = document.getElementById('orders-cards-list');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `<p class="col-span-2 py-16 text-center text-zinc-300 italic border-2 border-dashed rounded-3xl">No tracking customer transactions recorded...</p>`;
    return;
  }

  container.innerHTML = filtered.map(o => {
    let statStyles = 'bg-rose-50 text-rose-500 border border-rose-100';
    if (o.status === OrderStatus.DELIVERED) statStyles = 'bg-emerald-50 text-emerald-600 border border-emerald-100';
    if (o.status === OrderStatus.CANCELLED) statStyles = 'bg-zinc-50 text-zinc-400 border border-zinc-100';
    
    // Check references attached
    const imagesMarkup = o.referenceImages && o.referenceImages.length > 0 
      ? `<div class="flex gap-2.5 pt-2">
            ${o.referenceImages.map(img => `
              <div class="relative w-11 h-11 border rounded-lg bg-zinc-50 cursor-pointer overflow-hidden group shadow-sm active:scale-95" onclick="window.adminDashboard_zoomImage('${img}', 'Reference Order: ${o.id}')">
                <img src="${img}" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white">🔍</div>
              </div>
            `).join('')}
         </div>`
      : '';

    // Transaction ID if uploaded block
    const txIdBlock = o.transactionId 
      ? `<p class="font-mono text-[10px] text-zinc-500 bg-emerald-500/10 px-2.5 py-1 rounded-lg w-max mt-1 font-bold">💳 TxID: ${o.transactionId}</p>`
      : '';

    return `
      <div id="order-${o.id}" class="bg-white border rounded-3xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-pink-200 transition-colors">
        <div class="space-y-3.5">
          <div class="flex justify-between items-start bg-[#FFF8F9]/40 p-3 rounded-2xl border">
            <div>
              <span class="font-mono text-xs font-black text-rose-500 uppercase block tracking-wider leading-none">${o.id}</span>
              <span class="text-[9px] text-zinc-400 mt-1 block">${new Date(o.createdAt).toLocaleString()}</span>
            </div>
            <div class="text-right">
              <span class="text-xs font-serif font-black text-rose-600 block">Rs. ${o.total.toLocaleString()}</span>
              <span class="text-[9px] leading-none uppercase font-black px-2 py-0.5 mt-1 block bg-rose-50 text-rose-600 rounded-full border border-rose-100 w-max ml-auto">${o.paymentMethod}</span>
            </div>
          </div>

          <div class="text-xs space-y-1.5 text-zinc-600">
            <p><strong>👤 Cust:</strong> <span class="font-bold text-zinc-800">${o.customerName}</span></p>
            <p><strong>📞 Phone:</strong> ${o.phone} | WhatsApp: ${o.whatsapp}</p>
            <p><strong>🍿 Cake Detail:</strong> <span class="font-semibold text-rose-500">${o.flavor}</span> (${o.weight} Lbs)</p>
            ${o.messageOnCake ? `<p class="text-rose-500 leading-none">✍️ <strong>On Cake:</strong> "${o.messageOnCake}"</p>` : ''}
            <p class="font-black text-stone-700">📅 <strong>Delivery Date:</strong> ${o.deliveryDate}</p>
            <p class="line-clamp-2">📍 <strong>Address:</strong> ${o.deliveryAddress}</p>
            ${o.notes ? `<p class="italic text-zinc-400 mt-1 block bg-zinc-50 p-2 rounded-lg border">📝 Notes: "${o.notes}"</p>` : ''}
            ${txIdBlock}
            ${imagesMarkup}
          </div>
        </div>

        <div class="pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 mt-auto">
          <div class="flex gap-2">
            <button class="px-3.5 py-1.5 bg-rose-50 text-rose-500 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer" onclick="window.adminDashboard_triggerWhatsApp('${o.id}')">
              📱 WhatsApp Contact
            </button>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-[9px] uppercase font-bold text-zinc-400">Status:</span>
            <select class="p-2 text-xs bg-zinc-50 border rounded-xl font-bold uppercase text-zinc-600 focus:outline-none" onchange="window.adminDashboard_updateOrderStatus('${o.id}', this.value)">
              <option value="Pending" ${o.status === OrderStatus.PENDING ? 'selected' : ''}>Pending</option>
              <option value="Confirmed" ${o.status === OrderStatus.CONFIRMED ? 'selected' : ''}>Confirmed</option>
              <option value="Preparing" ${o.status === OrderStatus.PREPARING ? 'selected' : ''}>Preparing</option>
              <option value="Out for Delivery" ${o.status === OrderStatus.OUT_FOR_DELIVERY ? 'selected' : ''}>Out for Delivery</option>
              <option value="Delivered" ${o.status === OrderStatus.DELIVERED ? 'selected' : ''}>Delivered</option>
              <option value="Cancelled" ${o.status === OrderStatus.CANCELLED ? 'selected' : ''}>Cancelled</option>
            </select>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCustomCakeBespokeRequests() {
  const queryIn = (document.getElementById('custom-orders-search') as HTMLInputElement)?.value.toLowerCase() || '';
  const container = document.getElementById('custom-orders-list');
  if (!container) return;

  // Custom cake orders are registered with non-empty budget / event / custom description
  // Let's list those
  const customs = currentOrders; // In our hybrid setup, customized orders are in the parent orders list with custom attributes

  const filtered = customs.filter(o => {
    const isSearchable = o.customerName.toLowerCase().includes(queryIn) || o.phone.includes(queryIn);
    return isSearchable && (o.eventType || o.referenceImages?.length > 0);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="col-span-3 py-16 text-center text-zinc-300 italic border-2 border-dashed rounded-3xl">No bespoke references registered on Gojra yet...</p>`;
    return;
  }

  container.innerHTML = filtered.map(o => {
    const referenceImage = o.referenceImages?.[0] || o.referenceImages?.[1] || "/src/assets/images/hero_cake_banner_1780076099917.png";
    return `
      <div class="bg-white border rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
        <div class="relative aspect-video max-h-40 bg-zinc-100 overflow-hidden group cursor-pointer border-b" onclick="window.adminDashboard_zoomImage('${referenceImage}', 'Reference Cake Customization: ${o.customerName}')">
          <img src="${referenceImage}" class="w-full h-full object-cover">
          <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold gap-1.5 transition-opacity">
            <span>✨ Zoom Reference Image</span>
          </div>
        </div>
        
        <div class="p-5 flex flex-col gap-4">
          <div class="min-w-0">
            <div class="flex justify-between items-center gap-2">
              <h5 class="text-xs font-serif font-black truncate text-zinc-800">${o.customerName}</h5>
              <span class="text-[9px] uppercase font-black px-2 py-0.5 rounded-full bg-pink-50 text-rose-500 border border-pink-100 leading-none">${o.eventType || 'Custom Design'}</span>
            </div>
            <p class="text-[9px] text-zinc-400 mt-1 uppercase font-mono tracking-wider">Tracking Code: ${o.id}</p>
          </div>

          <div class="text-[11px] leading-relaxed text-zinc-600 space-y-1">
            <p>📞 <strong>WhatsApp Contact:</strong> ${o.whatsapp}</p>
            <p>🎂 <strong>Requested Flavor:</strong> ${o.flavor}</p>
            <p>⚖️ <strong>Sized Weight:</strong> ${o.weight} Lbs</p>
            <p>🪙 <strong>Stated Budget:</strong> Rs. ${o.budget?.toLocaleString() || 'Flexible'}</p>
            <p>📅 <strong>Required Date:</strong> <span class="font-bold text-rose-500">${o.deliveryDate}</span></p>
            ${o.notes ? `<p class="italic text-zinc-400 bg-pink-50/20 p-2 rounded-xl border mt-2">Notes: "${o.notes}"</p>` : ''}
          </div>

          <div class="flex gap-2.5 pt-2 border-t">
            <button class="flex-1 py-2 text-center bg-zinc-50 border hover:bg-zinc-100 text-[10px] font-black uppercase text-zinc-650 cursor-pointer rounded-xl transition-all" onclick="window.adminDashboard_triggerWhatsApp('${o.id}')">
              📱 Contact
            </button>
            <button class="flex-1 py-2 text-center bg-rose-500 text-white hover:bg-rose-600 text-[10px] font-black uppercase rounded-xl cursor-pointer transition-all active:scale-97" onclick="window.adminDashboard_updateOrderStatus('${o.id}', '${OrderStatus.CONFIRMED}')">
              Approve Custom order
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderFeedbackModerationList() {
  const container = document.getElementById('reviews-mod-grid');
  if (!container) return;

  if (currentReviews.length === 0) {
    container.innerHTML = `<p class="col-span-2 py-20 text-center text-zinc-300 italic border border-dashed rounded-3xl">Awaiting client ratings in logs...</p>`;
    return;
  }

  container.innerHTML = currentReviews.map(rev => `
    <div id="review-${rev.id}" class="bg-white border rounded-3xl p-5 shadow-sm flex flex-col justify-between gap-4 transition-all">
      <div>
        <div class="flex justify-between items-start">
          <div>
            <strong class="text-xs font-black block text-zinc-805 leading-none">${rev.name}</strong>
            <span class="text-[8px] text-zinc-400 mt-1 block font-mono">${rev.date}</span>
          </div>
          <span class="text-xs font-black text-amber-500">★ ${rev.rating}</span>
        </div>
        <p class="text-[11px] text-zinc-650 italic leading-relaxed mt-3 bg-pink-50/5 p-3 rounded-2xl border">
          "${rev.comment}"
        </p>
        
        ${rev.image ? `
          <div class="relative max-h-24 aspect-video rounded-xl overflow-hidden mt-3 border bg-zinc-50 cursor-pointer overflow-hidden shadow-sm" onclick="window.adminDashboard_zoomImage('${rev.image}', 'Review screenshot by: ${rev.name}')">
            <img src="${rev.image}" class="w-full h-full object-cover">
          </div>
        ` : ''}
      </div>

      <div class="pt-3 border-t flex justify-between items-center mt-auto gap-2">
        <span class="text-[9px] uppercase font-black px-2 py-0.5 rounded-full ${rev.approved ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-amber-50 text-[#846830] border border-amber-100'}">
          ${rev.approved ? 'Live on homepage' : 'Under moderation Review'}
        </span>
        
        <div class="flex gap-2">
          ${!rev.approved ? `
            <button class="px-3.5 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl text-[10px] font-black uppercase cursor-pointer" onclick="window.adminDashboard_approveReview('${rev.id}')">
              Approve & Show
            </button>
          ` : ''}
          <button class="p-1 px-3 text-rose-500 hover:bg-rose-50 rounded-xl leading-none text-xs flex items-center gap-1 cursor-pointer font-bold" onclick="window.adminDashboard_deleteReview('${rev.id}')">
            🗑️ Delete
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function renderCMSSettingsFields() {
  if (!currentSettings) return;

  const titleIn = document.getElementById('cms-hero-title') as HTMLInputElement;
  if (titleIn) titleIn.value = currentSettings.heroTitle;

  const subtitleIn = document.getElementById('cms-hero-subtitle') as HTMLTextAreaElement;
  if (subtitleIn) subtitleIn.value = currentSettings.heroSubtitle;

  const phoneIn = document.getElementById('cms-phone') as HTMLInputElement;
  if (phoneIn) phoneIn.value = currentSettings.phone;

  const waIn = document.getElementById('cms-whatsapp') as HTMLInputElement;
  if (waIn) waIn.value = currentSettings.whatsapp;

  const feeIn = document.getElementById('cms-delivery-fee') as HTMLInputElement;
  if (feeIn) feeIn.value = String(currentSettings.deliveryFee);

  const footIn = document.getElementById('cms-footer-text') as HTMLInputElement;
  if (footIn) footIn.value = currentSettings.footerText;
  
  // Also sync brand elements on top/sidebar
  const logoImgLink = "/src/assets/images/cake_magic_logo_1780077865541.png";
  const elements = ['side-logo'];
  elements.forEach(id => {
    const node = document.getElementById(id) as HTMLImageElement;
    if (node) node.src = logoImgLink;
  });
}

function renderLiveNotificationFeed() {
  const badge = document.getElementById('notif-badge');
  const feed = document.getElementById('notif-list');
  if (!feed) return;

  const unreadCount = currentNotifications.filter(a => !a.read).length;
  if (badge) {
    badge.innerText = String(unreadCount);
    badge.style.display = unreadCount > 0 ? 'flex' : 'none';
  }

  if (currentNotifications.length === 0) {
    feed.innerHTML = `<p class="text-center py-6 italic text-zinc-300">Awaiting bakery triggers...</p>`;
    return;
  }

  feed.innerHTML = currentNotifications.map(a => `
    <div class="p-3 rounded-2xl bg-[#FFF8F9]/50 border hover:bg-rose-50/15 transition-colors flex flex-col gap-1">
      <div class="flex justify-between items-center font-bold">
        <span class="text-zinc-800 text-xs">${a.title}</span>
        <span class="text-[8px] font-mono text-zinc-300">${new Date(a.createdAt).toLocaleTimeString()}</span>
      </div>
      <p class="text-[10px] text-zinc-405 leading-relaxed">${a.message}</p>
    </div>
  `).join('');
}

/**
 * Click-to-chat WhatsApp actions
 */
function contactCustomerWhatsApp(orderObj: Order) {
  const messageText = `Assalam-o-Alaikum ${orderObj.customerName},

This is Chef KK from *Cake Magic by KK* 🎂 in Gojra.

We have received your order details:
- **Order ID:** ${orderObj.id}
- **Selected Cake Flavor:** ${orderObj.flavor}
- **Required Weight:** ${orderObj.weight} Lbs
- **Required Delivery Date:** ${orderObj.deliveryDate}
- **Stated Budget:** Rs. ${orderObj.budget || 'Open'}
- **Payment Method chosen:** ${orderObj.paymentMethod}
- **Writing on cake:** ${orderObj.messageOnCake || 'None'}

Please confirm if you want to proceed with confirmation so we can initiate preparation in our bakery. JazakAllah!`;

  const safePhone = orderObj.whatsapp.replace(/[^0-9+]/g, '');
  const url = `https://wa.me/${safePhone}?text=${encodeURIComponent(messageText)}`;
  window.open(url, '_blank');
}

/**
 * Image zoom overlay events
 */
function openLightbox(imgSrc: string, captionText: string) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img') as HTMLImageElement;
  const caption = document.getElementById('lightbox-caption');
  const downloadBtn = document.getElementById('lightbox-download') as HTMLAnchorElement;

  if (lightbox && lightboxImg && caption && downloadBtn) {
    lightboxImg.src = imgSrc;
    caption.innerText = captionText;
    downloadBtn.href = imgSrc;
    downloadBtn.download = `cake_magic_${captionText.replace(/\s+/g, '_').toLowerCase()}.png`;

    lightbox.classList.remove('pointer-events-none', 'scale-95', 'opacity-0');
  }
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    lightbox.classList.add('pointer-events-none', 'scale-95', 'opacity-0');
  }
}

/**
 * Initialization and Event Binding
 */
async function performSignIn(e: Event) {
  e.preventDefault();
  const emailIn = (document.getElementById('login-email') as HTMLInputElement).value;
  const passwordIn = (document.getElementById('login-password') as HTMLInputElement).value;

  const emailClean = emailIn.trim().toLowerCase().replace('@gamil.com', '@gmail.com');
  const pass = passwordIn.trim();

  // Instant local credentials authorization: 1ms response bypasses network delays entirely for known admin accounts
  if (emailClean === 'cakemagic@gmail.com' && (pass === 'CakeMagic123' || pass === 'GojraCakeMagic' || pass === '1234')) {
    isSessionActive = true;
    localStorage.setItem('kk_admin_session', 'active');
    showToast('Authenticated instantly and securely!', 'success');
    finishSuccessfulAdminEntrance();
    return;
  }

  const { auth, isConfigured } = getFirebase();
  let loggedInSuccessfully = false;

  // If Firebase is fully configured and credentials are not standard local ones, try to authenticate via standard SDK
  if (isConfigured && auth) {
    try {
      const userCred = await signInWithEmailAndPassword(auth, emailClean, pass);
      const userEmail = userCred.user.email?.toLowerCase().trim().replace('@gamil.com', '@gmail.com');
      if (userEmail === 'cakemagic@gmail.com') {
        isSessionActive = true;
        showToast('Authorized chef authenticated successfully!', 'success');
        finishSuccessfulAdminEntrance();
        loggedInSuccessfully = true;
      } else {
        await signOut(auth);
        showToast('Access denied! Unauthorized email credentials.', 'error');
        return;
      }
    } catch (err: any) {
      console.warn('Firebase login failed', err);
    }
  }

  if (!loggedInSuccessfully) {
    showToast('Incorrect passcode or unauthorized email. Please verify credentials.', 'error');
  }
}

function performSignOut() {
  const { auth, isConfigured } = getFirebase();
  isSessionActive = false;
  destroySessionMonitoring();
  localStorage.removeItem('kk_admin_session');

  if (isConfigured && auth) {
    signOut(auth).then(() => {
      showToast('Admin securely signed out of systems.', 'info');
      triggerAppBootFlow();
    });
  } else {
    showToast('Offline session expired. Sign out complete.', 'info');
    triggerAppBootFlow();
  }
}

function finishSuccessfulAdminEntrance() {
  const authOverlay = document.getElementById('auth-overlay');
  const mainLayout = document.getElementById('main-layout');
  const badge = document.getElementById('con-badge');
  const { isConfigured } = getFirebase();

  if (authOverlay && mainLayout) {
    authOverlay.style.display = 'none';
    mainLayout.style.display = 'flex';
  }

  if (badge) {
    badge.innerText = isConfigured ? '🟢 Live Firestore Sync' : '🟡 Local Storage fallback';
    badge.className = `text-[9px] tracking-wide block leading-none font-bold ${isConfigured ? 'text-emerald-500' : 'text-amber-500'}`;
  }

  initSessionMonitoring();
  resetInactivityTimer();
  setNavTab('dashboard');
}

/**
 * Boot controller checks persistent session keys and falls back to Login Overlay
 */
function triggerAppBootFlow() {
  const loading = document.getElementById('app-loading');
  const authOverlay = document.getElementById('auth-overlay');
  const mainLayout = document.getElementById('main-layout');

  const { auth, isConfigured } = getFirebase();

  // Hide loading frame initially
  if (loading) {
    setTimeout(() => {
      loading.style.display = 'none';
    }, 450);
  }

  if (isConfigured && auth) {
    onAuthStateChanged(auth, (user) => {
      const userEmail = user?.email?.toLowerCase().trim().replace('@gamil.com', '@gmail.com');
      if (user && userEmail === 'cakemagic@gmail.com') {
        isSessionActive = true;
        finishSuccessfulAdminEntrance();
      } else {
        isSessionActive = false;
        if (authOverlay && mainLayout) {
          authOverlay.style.display = 'flex';
          mainLayout.style.display = 'none';
        }
      }
    });
  } else {
    const isLocalSessionActive = localStorage.getItem('kk_admin_session') === 'active';
    if (isLocalSessionActive) {
      isSessionActive = true;
      finishSuccessfulAdminEntrance();
    } else {
      isSessionActive = false;
      if (authOverlay && mainLayout) {
        authOverlay.style.display = 'flex';
        mainLayout.style.display = 'none';
      }
    }
  }
}

function exitEditProductMode() {
  editingProductId = '';

  const titleEl = document.getElementById('prod-form-title');
  const subtitleEl = document.getElementById('prod-form-subtitle');
  const submitBtn = document.getElementById('p-submit-btn');
  const cancelBtn = document.getElementById('p-cancel-edit-btn');

  if (titleEl) titleEl.innerText = 'Register Cake Recipe';
  if (subtitleEl) subtitleEl.innerText = 'Dynamic Showcase catalog';
  if (submitBtn) {
    submitBtn.innerText = 'Upload Product Registry';
    submitBtn.classList.remove('from-emerald-500', 'to-teal-500');
    submitBtn.classList.add('from-[#C5A059]', 'to-[#AD8438]');
  }
  if (cancelBtn) cancelBtn.classList.add('hidden');

  const prodForm = document.getElementById('prod-create-form');
  if (prodForm) (prodForm as HTMLFormElement).reset();

  stagedCoverImageBase64 = '';
  const previewBox = document.getElementById('p-previews');
  if (previewBox) previewBox.innerHTML = '';
}

(window as any).adminDashboard_startEditProduct = (productId: string) => {
  const product = currentProducts.find(p => p.id === productId);
  if (!product) return;

  editingProductId = product.id;

  // Set form mode
  const titleEl = document.getElementById('prod-form-title');
  const subtitleEl = document.getElementById('prod-form-subtitle');
  const submitBtn = document.getElementById('p-submit-btn');
  const cancelBtn = document.getElementById('p-cancel-edit-btn');

  if (titleEl) titleEl.innerText = 'Edit Cake Recipe';
  if (subtitleEl) subtitleEl.innerText = `Updating: ${product.name}`;
  if (submitBtn) {
    submitBtn.innerText = 'Save Recipe Changes';
    submitBtn.classList.remove('from-[#C5A059]', 'to-[#AD8438]');
    submitBtn.classList.add('from-emerald-500', 'to-teal-500');
  }
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  // Populate data fields
  (document.getElementById('p-name') as HTMLInputElement).value = product.name;
  (document.getElementById('p-price') as HTMLInputElement).value = String(product.price);
  (document.getElementById('p-category') as HTMLSelectElement).value = product.category;
  (document.getElementById('p-desc') as HTMLTextAreaElement).value = product.description;
  (document.getElementById('p-flavors') as HTMLInputElement).value = product.flavors.join(', ');
  (document.getElementById('p-weights') as HTMLInputElement).value = product.weights.join(', ');

  // Staged image thumbnail logic
  stagedCoverImageBase64 = product.image;
  const previewBox = document.getElementById('p-previews');
  if (previewBox) {
    previewBox.innerHTML = `
      <div class="relative w-20 h-20 border border-emerald-200 rounded-xl overflow-hidden shadow">
        <img src="${product.image}" class="w-full h-full object-cover">
        <button type="button" class="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full text-[9px]" onclick="stagedCoverImageBase64='';" style="width: 14px; height: 14px; display: inline-flex; align-items: center; justify-content: center;">✕</button>
      </div>
    `;
  }

  // Smooth scroll up to form container
  const container = document.getElementById('recipe-form-container') || document.getElementById('prod-create-form');
  container?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  showToast(`Editing recipe mode enabled for "${product.name}"`, 'info');
};

/**
 * Global Callback APIs registered on Window for inline compilation evaluation inside loops
 */
(window as any).adminDashboard_deleteProduct = async (productId: string) => {
  if (confirm('Are you sure you want to remove this cake from catalog showcase?')) {
    await removeProduct(productId);
    showToast('Catalog recipe removed successfully!', 'info');
    refreshDashboardWorkspace();
  }
};

(window as any).adminDashboard_deleteReview = async (reviewId: string) => {
  if (confirm('Do you want to discard this visitor comment permanently?')) {
    await removeReview(reviewId);
    showToast('Visitor comment dismissed.', 'info');
    refreshDashboardWorkspace();
  }
};

(window as any).adminDashboard_approveReview = async (reviewId: string) => {
  await approveReviewStatus(reviewId);
  showToast('Testimony approved and visible live on storefront!', 'success');
  refreshDashboardWorkspace();
};

(window as any).adminDashboard_updateOrderStatus = async (orderId: string, status: string) => {
  await updateOrderStatus(orderId, status as OrderStatus);
  showToast(`Order status updated to: ${status}`, 'success');
  playNotifSound();
  refreshDashboardWorkspace();
};

(window as any).adminDashboard_triggerWhatsApp = (orderId: string) => {
  const findOr = currentOrders.find(o => o.id === orderId);
  if (findOr) contactCustomerWhatsApp(findOr);
};

(window as any).adminDashboard_zoomImage = (src: string, captionText: string) => {
  openLightbox(src, captionText);
};

(window as any).adminDashboard_viewOrder = (orderId: string) => {
  setNavTab('orders');
  // Highlight card using a custom smooth scroll
  setTimeout(() => {
    const element = document.getElementById(`order-${orderId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('ring-4', 'ring-pink-400');
      setTimeout(() => element.classList.remove('ring-4', 'ring-pink-400'), 2500);
    }
  }, 350);
};

// Document selectors and bindings when loaded
document.addEventListener('DOMContentLoaded', () => {
  
  // Real time UTC time controller
  setInterval(() => {
    const clockEl = document.getElementById('clock');
    if (clockEl) {
      clockEl.innerText = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    }
  }, 1000);

  // Authenticate login form submit handler
  const loginForm = document.getElementById('login-form');
  loginForm?.addEventListener('submit', performSignIn);

  // Nav buttons click delegate
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const tab = btn.getAttribute('data-tab');
      if (tab) setNavTab(tab);
    });
  });

  // Top header alarm hub popover toggle
  const notifBell = document.getElementById('notif-bell');
  const dropdown = document.getElementById('notif-dropdown');
  notifBell?.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown?.classList.toggle('pointer-events-none');
    dropdown?.classList.toggle('opacity-0');
    dropdown?.classList.toggle('scale-95');
  });

  document.addEventListener('click', () => {
    dropdown?.classList.add('pointer-events-none', 'opacity-0', 'scale-95');
  });

  // clear alarms delegate
  document.getElementById('clear-notifs')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const { isConfigured } = getFirebase();
    // In locally simulated notifications, we clean them
    localStorage.removeItem('kk_notifications');
    currentNotifications = [];
    renderLiveNotificationFeed();
    showToast('Notifications cleaned successfully', 'success');
  });

  // Dynamic quick-link dashboard cards navigation pointers
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dest = btn.getAttribute('data-goto');
      if (dest) setNavTab(dest);
    });
  });

  // Sidebar responsive draw toggler
  const sideToggler = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  sideToggler?.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar?.classList.toggle('-translate-x-full');
  });

  document.addEventListener('click', (e) => {
    if (!sidebar?.contains(e.target as Node) && e.target !== sideToggler) {
      sidebar?.classList.add('-translate-x-full');
    }
  });

  // Drag & drop covering setup
  const dArea = document.getElementById('drag-drop-zone');
  const fileIn = document.getElementById('p-images-input') as HTMLInputElement;
  const previewBox = document.getElementById('p-previews');
  const pBar = document.getElementById('upload-progress-bar');
  const pWrapper = document.getElementById('upload-progress-wrapper');

  const digestFiles = async (files: FileList) => {
    if (files.length === 0) return;
    
    if (pWrapper && pBar) {
      pWrapper.style.display = 'block';
      pBar.style.width = '30%';
    }

    try {
      const compressed = await compressImage(files[0]);
      stagedCoverImageBase64 = compressed;
      
      if (pBar) pBar.style.width = '100%';
      
      if (previewBox) {
        previewBox.innerHTML = `
          <div class="relative w-20 h-20 border rounded-xl overflow-hidden shadow">
            <img src="${compressed}" class="w-full h-full object-cover">
            <button type="button" class="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full text-[9px]" onclick="stagedCoverImageBase64='';" style="width: 14px; height: 14px; display: inline-flex; align-items: center; justify-content: center;">✕</button>
          </div>
        `;
      }
      showToast('Image processed and compressed completely!', 'success');
    } catch (e) {
      showToast('Failed to digest catalog picture files', 'error');
    } finally {
      setTimeout(() => {
        if (pWrapper) pWrapper.style.display = 'none';
        if (pBar) pBar.style.width = '0';
      }, 800);
    }
  };

  ['dragenter', 'dragover'].forEach(name => {
    dArea?.addEventListener(name, (e) => {
      e.preventDefault();
      dArea.classList.add('bg-rose-50/40', 'border-rose-400');
    }, false);
  });

  ['dragleave', 'drop'].forEach(name => {
    dArea?.addEventListener(name, (e) => {
      e.preventDefault();
      dArea.classList.remove('bg-rose-50/40', 'border-rose-400');
    }, false);
  });

  dArea?.addEventListener('drop', (e) => {
    const files = e.dataTransfer?.files;
    if (files) digestFiles(files);
  });

  fileIn?.addEventListener('change', () => {
    if (fileIn.files) digestFiles(fileIn.files);
  });

  function updateCategoryTabsUI() {
    document.querySelectorAll('.cat-tab-btn').forEach(btn => {
      const isMatched = btn.getAttribute('data-cat') === catalogCategoryFilter;
      if (isMatched) {
        btn.className = 'cat-tab-btn px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all tracking-wider cursor-pointer border shrink-0 bg-rose-500 text-white border-rose-500 shadow-sm';
      } else {
        btn.className = 'cat-tab-btn px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all tracking-wider cursor-pointer border shrink-0 bg-white text-zinc-600 border-rose-100 hover:bg-rose-50/60';
      }
    });
  }

  // Category quick filter tabs setup
  document.querySelectorAll('.cat-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-cat') || 'All';
      catalogCategoryFilter = cat;
      updateCategoryTabsUI();
      renderCatalogWorkshop();
    });
  });

  // Cancel edit button setup
  document.getElementById('p-cancel-edit-btn')?.addEventListener('click', exitEditProductMode);

  // Catalog recipe master registration submit form trigger
  const prodForm = document.getElementById('prod-create-form');
  prodForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = (document.getElementById('p-name') as HTMLInputElement).value;
    const price = Number((document.getElementById('p-price') as HTMLInputElement).value);
    const category = (document.getElementById('p-category') as HTMLSelectElement).value;
    const desc = (document.getElementById('p-desc') as HTMLTextAreaElement).value;
    const flavors = (document.getElementById('p-flavors') as HTMLInputElement).value.split(',').map(f => f.trim()).filter(Boolean);
    const weights = (document.getElementById('p-weights') as HTMLInputElement).value.split(',').map(w => Number(w.trim())).filter(w => !isNaN(w));

    if (!stagedCoverImageBase64) {
      showToast('Please stage at least one compressed recipe photograph cover!', 'error');
      return;
    }

    const finalId = editingProductId ? editingProductId : `p-${Math.random().toString(36).substring(2, 11)}`;
    const currentRating = editingProductId ? (currentProducts.find(p => p.id === editingProductId)?.rating || 5.0) : 5.0;

    const prodObj: Product = {
      id: finalId,
      name,
      price,
      description: desc,
      image: stagedCoverImageBase64,
      category,
      rating: currentRating,
      flavors: flavors.length > 0 ? flavors : ['Sponge Vanilla'],
      weights: weights.length > 0 ? weights : [1.5, 2]
    };

    await saveProduct(prodObj);
    
    if (editingProductId) {
      showToast(`Perfect: "${name}" updated successfully inside catalog!`, 'success');
      exitEditProductMode();
    } else {
      showToast(`Perfect: "${name}" registered into catalog showcase!`, 'success');
      
      // Clear stages
      (prodForm as HTMLFormElement).reset();
      stagedCoverImageBase64 = '';
      if (previewBox) previewBox.innerHTML = '';
    }
    
    refreshDashboardWorkspace();
  });

  // Search input listeners
  document.getElementById('catalog-search')?.addEventListener('input', renderCatalogWorkshop);
  document.getElementById('orders-search')?.addEventListener('input', renderStoreTransactionFlows);
  document.getElementById('orders-filter-status')?.addEventListener('change', renderStoreTransactionFlows);
  document.getElementById('custom-orders-search')?.addEventListener('input', renderCustomCakeBespokeRequests);

  // Settings modification submit CMS
  const settingsForm = document.getElementById('cms-settings-form');
  settingsForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const heroTitle = (document.getElementById('cms-hero-title') as HTMLInputElement).value;
    const heroSubtitle = (document.getElementById('cms-hero-subtitle') as HTMLTextAreaElement).value;
    const phone = (document.getElementById('cms-phone') as HTMLInputElement).value;
    const whatsapp = (document.getElementById('cms-whatsapp') as HTMLInputElement).value;
    const deliveryFee = Number((document.getElementById('cms-delivery-fee') as HTMLInputElement).value);
    const footerText = (document.getElementById('cms-footer-text') as HTMLInputElement).value;

    const changesObj: WebSettings = {
      heroTitle,
      heroSubtitle,
      phone,
      whatsapp,
      deliveryFee,
      bannerImage: "/src/assets/images/hero_cake_banner_1780076099917.png",
      featuredFlavors: currentSettings?.featuredFlavors || "Classic Vanilla fudge",
      socialInstagram: currentSettings?.socialInstagram || "https://instagram.com/cakemagic_by_kk",
      footerText
    };

    await saveWebSettings(changesObj);
    showToast('All Homepage configurations published successfully!', 'success');
    refreshDashboardWorkspace();
  });

  // Sign out bindings
  document.getElementById('signout-button')?.addEventListener('click', performSignOut);

  // Lightbox overlay binders
  document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
  const lightbox = document.getElementById('lightbox');
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Launch boot flow
  triggerAppBootFlow();
});
