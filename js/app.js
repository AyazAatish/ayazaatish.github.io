const STORAGE_KEY = 'ayaz_game_marketplace_v6';
const WISHLIST_KEY = 'ayaz_game_wishlist_v1';
const CART_KEY = 'ayaz_game_cart_v1';
const ANALYTICS_KEY = 'ayaz_store_analytics_v1';
const ADMIN_SESSION_KEY = 'ayaz_admin_session_v1';
const VISIT_SESSION_KEY = 'ayaz_visit_counted_v1';
const CURRENCY_KEY = 'ayaz_store_currency_v1';
const RECENT_KEY = 'ayaz_recent_accounts_v1';
const ORDERS_KEY = 'ayaz_order_history_v1';
const PROMO_CLOSED_KEY = 'ayaz_promo_closed_v1';
const ADMIN_PIN = '5513744';

const CURRENCY_RATES = {
  PKR: { symbol: 'Rs. ', rate: 1, suffix: ' PKR' },
  INR: { symbol: '₹', rate: 0.30, suffix: ' INR' },
  BDT: { symbol: '৳', rate: 0.43, suffix: ' BDT' },
  USDT: { symbol: '$', rate: 0.0036, suffix: ' USDT' }
};

function getTimezoneCurrency() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Karachi') return 'PKR';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
    if (tz === 'Asia/Dhaka') return 'BDT';
    if (tz) return 'USDT';
  } catch (e) {}
  return 'PKR';
}

function mapCountryToCurrency(countryCode) {
  const code = String(countryCode || '').toUpperCase();
  if (code === 'PK') return 'PKR';
  if (code === 'IN') return 'INR';
  if (code === 'BD') return 'BDT';
  return 'USDT';
}

let state = loadState();
let wishlist = loadArray(WISHLIST_KEY);
let cart = loadArray(CART_KEY);
let recentIds = loadArray(RECENT_KEY);
let orderHistory = loadArray(ORDERS_KEY);
let compareIds = [];
let appliedCartCoupon = null;
let analytics = loadAnalytics();
let currentCurrency = localStorage.getItem(CURRENCY_KEY) || getTimezoneCurrency();
let isAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
let currentView = 'hub'; // 'hub' | 'game' | 'all'
let selectedGameId = null;
let activeCategory = 'All';
let tempAccountImages = [];
let tempGameCover = '';
let tempCurrencyImage = '';
let tempProofImage = '';
let tempProfilePic = '';
let confirmCallback = null;
let lightboxImages = [];
let lightboxIndex = 0;
let lightboxTitle = '';

const IDB_NAME = 'ayaz_marketplace_db';
const IDB_STORE = 'store_state';

function openStateDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetState() {
  try {
    const db = await openStateDB();
    const getKey = (key) => new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    const current = await getKey(STORAGE_KEY);
    if (current) return current;
    // Fallback: recover older v5 data if present
    const legacyV5 = await getKey('ayaz_game_marketplace_v5');
    if (legacyV5) return legacyV5;
    return null;
  } catch (e) {
    return null;
  }
}

async function idbSetState(data) {
  const db = await openStateDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(data, STORAGE_KEY);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

function getDefaultCoupons() {
  return [
    { code: 'AYAZ10', type: 'percent', value: 10, minPkr: 0, active: true },
    { code: 'WELCOME500', type: 'flat', value: 500, minPkr: 3000, active: true }
  ];
}

function normalizeParsedState(parsed) {
  if (parsed && Array.isArray(parsed.games) && Array.isArray(parsed.accounts)) {
    const defaults = getDefaultState();
    return {
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      games: parsed.games,
      accounts: parsed.accounts,
      currencyPacks: Array.isArray(parsed.currencyPacks) ? parsed.currencyPacks : defaults.currencyPacks,
      proofs: Array.isArray(parsed.proofs) ? parsed.proofs : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : getDefaultCoupons()
    };
  }
  return null;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const norm = normalizeParsedState(JSON.parse(raw));
      if (norm) return norm;
    }
  } catch (e) {}
  return getDefaultState();
}

async function saveState() {
  let savedToIdb = false;
  try {
    await idbSetState(state);
    savedToIdb = true;
  } catch (e) {}

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Clear stale localStorage if over 5MB quota; IndexedDB holds unlimited images
    if (savedToIdb) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    } else {
      showToast('Could not save to browser storage — please export a JSON backup.', 'error');
    }
  }
  updateStorageMeter();
}

function loadArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveArray(key, arr) {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch (e) {}
}

function loadAnalytics() {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  return {
    globalVisits: 0,
    localVisits: 0,
    daily: {},
    gameClicks: {},
    accountViews: {},
    orderClicks: 0
  };
}

function saveAnalytics() {
  try {
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(analytics));
  } catch (e) {}
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function trackStoreVisit() {
  const today = getTodayKey();
  const alreadyCounted = sessionStorage.getItem(VISIT_SESSION_KEY) === '1';

  if (!alreadyCounted) {
    sessionStorage.setItem(VISIT_SESSION_KEY, '1');
    analytics.localVisits = (analytics.localVisits || 0) + 1;
    analytics.daily[today] = (analytics.daily[today] || 0) + 1;
    saveAnalytics();

    // Global visitor counter across all customers (owner-only display)
    try {
      const res = await fetch('https://api.counterapi.dev/v1/ayazaatish-marketplace-v1/visits/up');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.count === 'number') {
          analytics.globalVisits = data.count;
          saveAnalytics();
        }
      }
    } catch (e) {
      // Fallback silently to localVisits when offline
    }
  } else if (isAdmin) {
    // Refresh latest global count for admin without incrementing
    try {
      const res = await fetch('https://api.counterapi.dev/v1/ayazaatish-marketplace-v1/visits');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.count === 'number') {
          analytics.globalVisits = data.count;
          saveAnalytics();
        }
      }
    } catch (e) {}
  }

  updateAdminVisitBar();
}

function updateAdminVisitBar() {
  const totalEl = document.getElementById('adminTotalVisits');
  const todayEl = document.getElementById('adminTodayVisits');
  if (!totalEl || !todayEl) return;
  const total = Math.max(analytics.globalVisits || 0, analytics.localVisits || 0);
  const today = analytics.daily[getTodayKey()] || 0;
  totalEl.textContent = total.toLocaleString();
  todayEl.textContent = today.toLocaleString();
}

function sanitizeImageSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (s.startsWith('images/') || s.startsWith('data:image/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return '';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanPhoneDigits(phone) {
  return String(phone || '+923268878899').replace(/[^0-9]/g, '');
}

function getAccountPrice(acc, currency = currentCurrency) {
  if (!acc) return 0;
  const prices = acc.prices || {};
  const direct = currency === 'USDT' ? (prices.USDT ?? prices.USD) : prices[currency];
  if (Number(direct) > 0) {
    return Number(direct);
  }
  const basePkr = Number(acc.price) || Number(prices.PKR) || 0;
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.PKR;
  if (currency === 'PKR') return Math.round(basePkr);
  if (currency === 'USDT') return Number((basePkr * cfg.rate).toFixed(2));
  return Math.round(basePkr * cfg.rate);
}

function formatPrice(amount, includeSuffix = false, alreadyConverted = false) {
  const val = Number(amount) || 0;
  const cfg = CURRENCY_RATES[currentCurrency] || CURRENCY_RATES.PKR;
  const finalVal = alreadyConverted
    ? val
    : (currentCurrency === 'PKR' ? Math.round(val) : (currentCurrency === 'USDT' ? Number((val * cfg.rate).toFixed(2)) : Math.round(val * cfg.rate)));
  const isFloat = currentCurrency === 'USDT' && finalVal % 1 !== 0;
  const formatted = currentCurrency === 'PKR'
    ? Math.round(finalVal).toLocaleString('en-PK')
    : finalVal.toLocaleString('en-US', { minimumFractionDigits: isFloat ? 2 : 0, maximumFractionDigits: currentCurrency === 'USDT' ? 2 : 0 });
  return `${cfg.symbol}${formatted}${includeSuffix ? cfg.suffix : ''}`;
}

function formatAccountPrice(acc, includeSuffix = true) {
  return formatPrice(getAccountPrice(acc, currentCurrency), includeSuffix, true);
}

function buildWhatsappUrl(message) {
  const digits = cleanPhoneDigits(state.settings.whatsapp);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  const styles =
    type === 'error'
      ? 'bg-rose-600 text-white'
      : type === 'info'
        ? 'bg-slate-800 text-white'
        : 'bg-pink-600 text-white';
  el.className = `${styles} px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-xl animate-in pointer-events-auto flex items-center gap-2`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

function openConfirm(title, message, onConfirm) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = onConfirm;
  document.getElementById('confirmModal').classList.remove('hidden');
}

function compressImageFile(file, maxWidth = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function syncAdminUI() {
  document.body.classList.toggle('admin-mode', isAdmin);
  const adminBanner = document.getElementById('adminStatusBanner');
  if (adminBanner) {
    adminBanner.classList.toggle('hidden', !isAdmin);
  }
  if (isAdmin) updateAdminVisitBar();
}

function updateLiveStoreStatus() {
  const badge = document.getElementById('liveStatusBadge');
  const dot = document.getElementById('liveStatusDot');
  const text = document.getElementById('liveStatusText');
  if (!badge || !dot || !text) return;
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false }).format(new Date());
    const hour = parseInt(hourStr, 10);
    // Open 10:00 AM (10) to 2:00 AM (2) PKT
    const isOnline = hour >= 10 || hour < 2;
    if (isOnline) {
      badge.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold';
      dot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
      text.textContent = 'Online Now • Fast Replies';
    } else {
      badge.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold';
      dot.className = 'w-2 h-2 rounded-full bg-amber-500';
      text.textContent = 'Away • Opens 10 AM PKT';
    }
  } catch (e) {}
}

function syncPromoBanner() {
  const bar = document.getElementById('promoBanner');
  const txt = document.getElementById('promoBannerText');
  if (!bar || !txt) return;
  const msg = state.settings.promoText !== undefined
    ? String(state.settings.promoText).trim()
    : '🎉 Use code AYAZ10 for 10% OFF! Instant delivery • Google receipts included';
  if (!msg || sessionStorage.getItem(PROMO_CLOSED_KEY) === '1') {
    bar.classList.add('hidden');
  } else {
    txt.textContent = msg;
    bar.classList.remove('hidden');
  }
}

function syncBranding() {
  const title = state.settings.storeName || 'Ayaz Aatish Marketplace';
  const owner = state.settings.ownerName || 'Ayaz Aatish';
  const phone = state.settings.whatsapp || '+923268878899';
  const email = state.settings.email || 'ayazaatish.aa@gmail.com';
  const hours = state.settings.hours || '10:00 AM - 2:00 AM (PKT)';
  const address = state.settings.address || 'Peshawar, Khyber Pakhtunkhwa, Pakistan';
  const description = state.settings.description || 'Welcome! I\'m Ayaz Aatish, your trusted source for verified gaming accounts and in-game currencies. Shop Dream Cricket, HCR2, WCC3, WCC2, WCC4, RC20, and Sachin Saga Pro—including maxed IDs, coins, platinum, gems, and diamonds—with original email access, instant delivery, and safe handover.';
  const waLink = `https://wa.me/${cleanPhoneDigits(phone)}`;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setHref = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.href = val;
  };

  setTxt('storeTitleNav', title);
  setTxt('storeTitleFooter', title);
  setTxt('ownerNameNav', owner);
  setTxt('ownerNameFooter', owner);
  setTxt('heroOwnerName', owner);
  setTxt('footerWhatsappNumber', phone);
  setTxt('infoBusinessHours', hours);
  setTxt('infoContactEmail', email);
  setTxt('infoAddress', address);
  setTxt('footerAddress', address);
  setTxt('heroDescription', description);
  setHref('headerWhatsappLink', waLink);
  setHref('footerWhatsappLink', waLink);
  setHref('mNavWa', waLink);
  setHref('floatingWaBtn', waLink);
  updateLiveStoreStatus();
  syncPromoBanner();

  const avatar = document.getElementById('ownerAvatarNav');
  if (avatar) {
    avatar.src = state.settings.profilePic || 'images/profile/profile.jpg';
  }
}

function getAccountStock(acc) {
  if (!acc || acc.status === 'Sold') return 0;
  if (acc.stock === undefined || acc.stock === null || acc.stock === '') return 1;
  return Math.max(0, parseInt(acc.stock, 10) || 0);
}

function isAccountSoldOut(acc) {
  return !acc || acc.status === 'Sold' || getAccountStock(acc) <= 0;
}

function updateWishlistBadge() {
  wishlist = wishlist.filter(id => state.accounts.some(a => a.id === id));
  const badge = document.getElementById('wishlistCountBadge');
  if (!badge) return;
  badge.textContent = wishlist.length;
  badge.classList.toggle('hidden', wishlist.length === 0);
}

function updateCartBadge() {
  cart = cart.filter(id => state.accounts.some(a => a.id === id && !isAccountSoldOut(a)));
  saveArray(CART_KEY, cart);
  const badge = document.getElementById('cartCountBadge');
  if (!badge) return;
  badge.textContent = cart.length;
  badge.classList.toggle('hidden', cart.length === 0);
  const mBadge = document.getElementById('mNavCartBadge');
  if (mBadge) {
    mBadge.textContent = cart.length;
    mBadge.classList.toggle('hidden', cart.length === 0);
  }
}

function addToCart(accountId) {
  const acc = state.accounts.find(a => a.id === accountId);
  if (!acc) return;
  if (isAccountSoldOut(acc)) {
    showToast('This account is out of stock.', 'error');
    return;
  }
  if (cart.includes(accountId)) {
    openCartModal();
    return;
  }
  cart.push(accountId);
  updateCartBadge();
  showToast(`Added #${accountId} to Cart!`);
  if (currentView === 'hub') renderHub();
  else renderGameAccounts();
}

function removeFromCart(accountId) {
  cart = cart.filter(id => id !== accountId);
  updateCartBadge();
  if (!document.getElementById('cartModal').classList.contains('hidden')) {
    openCartModal();
  }
  if (currentView === 'hub') renderHub();
  else renderGameAccounts();
}

function updateStorageMeter() {
  const el = document.getElementById('storageUsageText');
  if (!el) return;
  try {
    const bytes = new Blob([JSON.stringify(state)]).size;
    const mb = bytes / (1024 * 1024);
    el.textContent = mb >= 1 ? `${mb.toFixed(2)} MB stored (IndexedDB)` : `${(bytes / 1024).toFixed(1)} KB stored`;
  } catch (e) {
    el.textContent = '';
  }
}

function renderHub() {
  syncBranding();
  syncAdminUI();
  updateWishlistBadge();
  updateCartBadge();

  const searchEl = document.getElementById('globalSearchInput');
  const searchQ = searchEl ? searchEl.value.trim().toLowerCase() : '';

  const availAccounts = state.accounts.filter(a => !isAccountSoldOut(a));

  document.getElementById('statGamesCount').textContent = state.games.length;
  document.getElementById('statAccountsCount').textContent = availAccounts.length;

  const categories = ['All', ...new Set(state.games.map(g => g.category))];
  document.getElementById('categoryFilterRow').innerHTML = categories.map(cat => {
    const active = cat === activeCategory;
    return `<button type="button" data-cat="${escapeHtml(cat)}" class="px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
      active
        ? 'btn-pink-gradient text-white'
        : 'bg-white hover:bg-pink-50 text-slate-600 border border-pink-200'
    }">${escapeHtml(cat)}</button>`;
  }).join('');

  const filteredGames = state.games.filter(game => {
    const matchesCat = activeCategory === 'All' || game.category === activeCategory;
    if (!matchesCat) return false;
    if (!searchQ) return true;
    const gameMatch =
      game.name.toLowerCase().includes(searchQ) ||
      game.category.toLowerCase().includes(searchQ) ||
      (game.tagline || '').toLowerCase().includes(searchQ);
    const accMatch = state.accounts.some(a =>
      a.gameId === game.id && (
        a.id.toLowerCase().includes(searchQ) ||
        a.title.toLowerCase().includes(searchQ) ||
        a.rank.toLowerCase().includes(searchQ) ||
        (a.tags || []).some(t => t.toLowerCase().includes(searchQ))
      )
    );
    return gameMatch || accMatch;
  });

  const grid = document.getElementById('gamesGrid');
  const empty = document.getElementById('gamesEmptyState');

  if (!filteredGames.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    grid.innerHTML = filteredGames.map(game => {
      const gameAccs = state.accounts.filter(a => a.gameId === game.id);
      const availAccs = gameAccs.filter(a => !isAccountSoldOut(a));
      const minPrice = availAccs.length
        ? Math.min(...availAccs.map(a => getAccountPrice(a)))
        : (gameAccs.length ? Math.min(...gameAccs.map(a => getAccountPrice(a))) : 0);

      return `
        <article data-open-game="${escapeHtml(game.id)}" class="group cursor-pointer rounded-3xl bg-white border border-pink-100 overflow-hidden card-glow flex flex-col shadow-sm">
          <div class="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-pink-100 to-rose-50">
            <img src="${escapeHtml(normalizeGitHubMediaPath(game.cover))}" data-cover-fallback="${escapeHtml(game.name)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-slate-900/10 to-transparent"></div>
            <div class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md border border-pink-100 text-[11px] font-bold text-pink-600 shadow-sm">
              ${escapeHtml(game.category)}
            </div>
            <div class="absolute top-3 right-3 px-2.5 py-1 rounded-full ${availAccs.length ? 'bg-pink-500 text-white' : 'bg-slate-700/80 text-white'} text-[11px] font-extrabold shadow-sm">
              ${availAccs.length} Available
            </div>
            <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white/95 text-[11px] font-semibold">
              <span class="px-2 py-0.5 rounded-md bg-black/35 backdrop-blur-sm">${escapeHtml(game.platform || 'Android / iOS')}</span>
              <span>${gameAccs.length} Total ID${gameAccs.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <h2 class="text-lg sm:text-xl font-extrabold text-slate-800 group-hover:text-pink-600 transition-colors leading-snug">${escapeHtml(game.name)}</h2>
              <p class="text-xs sm:text-sm text-slate-500 mt-1.5 line-clamp-2">${escapeHtml(game.tagline || 'Verified accounts ready for safe transfer')}</p>
            </div>
            <div class="flex items-center justify-between pt-3.5 border-t border-pink-100">
              <div>
                <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Starting from</span>
                <span class="text-base font-extrabold text-slate-800">${gameAccs.length ? formatPrice(minPrice, true, true) : 'Coming Soon'}</span>
              </div>
              <span class="px-3.5 py-2 rounded-xl bg-pink-50 group-hover:bg-pink-500 group-hover:text-white text-pink-600 text-xs font-bold flex items-center gap-1.5 transition-colors">
                Browse IDs
                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
              </span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachImageFallbacks(grid);
  }

  renderFeaturedAccounts();
  renderCurrencyPacks();
  renderProofs();
  renderRecentlyViewed();
  if (window.lucide) lucide.createIcons();
}

function renderFeaturedAccounts() {
  const container = document.getElementById('featuredAccountsGrid');
  if (!container) return;
  const starred = state.accounts.filter(a => !isAccountSoldOut(a) && a.featured);
  const featured = starred.length ? starred : state.accounts.filter(a => !isAccountSoldOut(a)).slice(0, 4);
  if (!featured.length) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = featured.map(acc => renderAccountCardHtml(acc, true)).join('');
  attachImageFallbacks(container);
}

function normalizeGitHubMediaPath(src) {
  let s = String(src || '');
  if (!s || s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('http')) return s;
  s = s
    .replace('images/covers/hcr2/', 'images/covers/HCR2/')
    .replace('images/covers/wcc3/', 'images/covers/WCC3/')
    .replace('images/accounts/hcr2/', 'images/accounts/HCR2/')
    .replace('images/accounts/wcc3/', 'images/accounts/WCC3/');
  // Known GitHub covers are stored as cover.jpg inside HCR2, WCC3, dream-cricket
  s = s.replace(/^(images\/covers\/(?:HCR2|WCC3|dream-cricket)\/cover)\.svg$/i, '$1.jpg');
  return s;
}

function toggleGameFolderCase(src) {
  const s = String(src || '');
  if (s.includes('images/accounts/hcr2/')) return s.replace('images/accounts/hcr2/', 'images/accounts/HCR2/');
  if (s.includes('images/accounts/HCR2/')) return s.replace('images/accounts/HCR2/', 'images/accounts/hcr2/');
  if (s.includes('images/accounts/wcc3/')) return s.replace('images/accounts/wcc3/', 'images/accounts/WCC3/');
  if (s.includes('images/accounts/WCC3/')) return s.replace('images/accounts/WCC3/', 'images/accounts/wcc3/');
  if (s.includes('images/covers/hcr2/')) return s.replace('images/covers/hcr2/', 'images/covers/HCR2/');
  if (s.includes('images/covers/HCR2/')) return s.replace('images/covers/HCR2/', 'images/covers/hcr2/');
  if (s.includes('images/covers/wcc3/')) return s.replace('images/covers/wcc3/', 'images/covers/WCC3/');
  if (s.includes('images/covers/WCC3/')) return s.replace('images/covers/WCC3/', 'images/covers/wcc3/');
  return '';
}

function buildImageRetryCandidates(src, fallbackSrc) {
  const list = [];
  const pushUnique = (val) => {
    const v = String(val || '').trim();
    if (!v || list.includes(v)) return;
    list.push(v);
  };
  const expandCover = (p) => {
    if (!p || p.startsWith('data:') || p.startsWith('blob:')) {
      pushUnique(p);
      return;
    }
    const norm = normalizeGitHubMediaPath(p);
    pushUnique(norm);
    pushUnique(p);
    const altCase = toggleGameFolderCase(norm);
    if (altCase) pushUnique(altCase);
    const m = norm.match(/^(images\/covers\/([^/]+)\/cover)\.(jpg|jpeg|png|webp|svg)$/i);
    if (m) {
      const folder = m[2];
      const folders = [folder];
      if (folder.toLowerCase() === 'hcr2') folders.push('HCR2', 'hcr2');
      if (folder.toLowerCase() === 'wcc3') folders.push('WCC3', 'wcc3');
      if (folder.toLowerCase() === 'dream-cricket') folders.push('dream-cricket', 'Dream-Cricket');
      const exts = ['jpg', 'jpeg', 'png', 'webp', 'svg'];
      [...new Set(folders)].forEach(f => {
        exts.forEach(ext => pushUnique(`images/covers/${f}/cover.${ext}`));
      });
    }
  };
  expandCover(src);
  if (fallbackSrc) expandCover(fallbackSrc);
  return list;
}

function attachImageFallbacks(root) {
  if (!root) return;
  root.querySelectorAll('img[data-cover-fallback], img[data-fallback]').forEach(img => {
    if (img.dataset.fbBound === '1') return;
    img.dataset.fbBound = '1';
    const rawSrc = img.getAttribute('src') || '';
    const fb = (img.dataset.fallback || '').trim();
    const candidates = buildImageRetryCandidates(rawSrc, fb);
    img.dataset.fbCandidates = JSON.stringify(candidates);
    img.dataset.fbIdx = '0';

    img.addEventListener('error', () => {
      let cands = [];
      try { cands = JSON.parse(img.dataset.fbCandidates || '[]'); } catch (e) { cands = []; }
      let idx = Number(img.dataset.fbIdx || 0) + 1;
      const curRaw = img.getAttribute('src') || '';
      while (idx < cands.length && cands[idx] === curRaw) idx += 1;
      if (idx < cands.length) {
        img.dataset.fbIdx = String(idx);
        img.src = cands[idx];
      } else if (img.dataset.fbSvgDone !== '1') {
        img.dataset.fbSvgDone = '1';
        img.src = createFallbackSvgDataUri(img.dataset.coverFallback || img.alt || 'Game');
      }
    });
  });
}

function createFallbackSvgDataUri(label) {
  const safe = String(label || 'Game').slice(0, 24).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbcfe8"/><stop offset="100%" stop-color="#f43f5e"/></linearGradient></defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="34" font-weight="800">${safe}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function openHubView(updateHash = true) {
  currentView = 'hub';
  selectedGameId = null;
  if (updateHash && window.location.hash) {
    history.pushState(null, '', window.location.pathname + window.location.search);
  }
  document.title = `${state.settings.storeName || 'Game Accounts Marketplace'} — Dream Cricket, HCR2 & WCC3`;
  document.getElementById('gameAccountsView').classList.add('hidden');
  document.getElementById('gamesHubView').classList.remove('hidden');
  renderHub();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openGameView(gameId, updateHash = true) {
  const game = state.games.find(g => g.id === gameId);
  if (!game) {
    openHubView();
    return;
  }
  selectedGameId = gameId;
  currentView = 'game';
  if (updateHash) {
    window.location.hash = `game=${encodeURIComponent(gameId)}`;
  }
  document.title = `${game.name} Accounts — ${state.settings.storeName || 'Game Accounts Marketplace'}`;
  analytics.gameClicks[gameId] = (analytics.gameClicks[gameId] || 0) + 1;
  saveAnalytics();

  document.getElementById('gamesHubView').classList.add('hidden');
  document.getElementById('gameAccountsView').classList.remove('hidden');
  document.getElementById('accountSearchInput').value = '';
  document.getElementById('accountStatusFilter').value = 'all';
  document.getElementById('accountSortSelect').value = 'featured';
  renderGameAccounts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAllAccountsView(updateHash = true) {
  selectedGameId = null;
  currentView = 'all';
  if (updateHash) {
    window.location.hash = 'all';
  }
  document.title = `All Accounts — ${state.settings.storeName || 'Game Accounts Marketplace'}`;
  document.getElementById('gamesHubView').classList.add('hidden');
  document.getElementById('gameAccountsView').classList.remove('hidden');
  document.getElementById('accountSearchInput').value = '';
  document.getElementById('accountStatusFilter').value = 'all';
  document.getElementById('accountSortSelect').value = 'featured';
  renderGameAccounts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function getSaleInfo(acc) {
  const curPkr = Number(acc.price) || Number((acc.prices || {}).PKR) || 0;
  const oldPkr = Number(acc.oldPricePkr) || 0;
  if (oldPkr > curPkr && curPkr > 0) {
    const pct = Math.round(((oldPkr - curPkr) / oldPkr) * 100);
    return { onSale: true, oldPkr, pct };
  }
  return { onSale: false, oldPkr: 0, pct: 0 };
}

function buildAccountShareText(acc) {
  const game = state.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : 'Game Account';
  const tags = (acc.tags || []).map(t => `✅ ${t}`).join('\n');
  const link = `${window.location.origin}${window.location.pathname}#account=${encodeURIComponent(acc.id)}`;
  return `🔥 ${gameName} — ${acc.title}\n🆔 ID: #${acc.id} | ${acc.rank}\n💰 Price: ${formatAccountPrice(acc, true)}\n📦 Stock: ${getAccountStock(acc)}\n${tags ? '\n' + tags + '\n' : ''}\n📲 Order: ${state.settings.whatsapp || '+923268878899'}\n🔗 ${link}`;
}

function renderAccountCardHtml(acc, compact = false) {
  const game = state.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : 'Game Account';
  const fallbackCover = game ? game.cover : DEFAULT_COVERS.dc25;
  const pics = (acc.images && acc.images.length) ? acc.images : [fallbackCover];
  const stock = getAccountStock(acc);
  const isSold = isAccountSoldOut(acc);
  const isSaved = wishlist.includes(acc.id);
  const inCart = cart.includes(acc.id);
  const sale = getSaleInfo(acc);
  const waMsg = `Assalam o Alaikum! I want to buy ${gameName} — ${acc.title} (#${acc.id}) for ${formatAccountPrice(acc, true)}.`;
  const waUrl = buildWhatsappUrl(waMsg);

  if (compact) {
    return `
      <article class="rounded-3xl bg-white border border-pink-100 overflow-hidden card-glow flex flex-col justify-between shadow-sm">
        <div class="relative aspect-[16/10] bg-pink-50 cursor-pointer" data-view-account="${escapeHtml(acc.id)}">
          <img src="${escapeHtml(normalizeGitHubMediaPath(pics[0]))}" data-fallback="${escapeHtml(normalizeGitHubMediaPath(fallbackCover))}" loading="lazy" alt="${escapeHtml(acc.title)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent"></div>
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-pink-600 text-[10px] font-extrabold shadow-sm">${escapeHtml(gameName)}</span>
          <button type="button" data-toggle-wishlist="${escapeHtml(acc.id)}" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-sm hover:scale-110 transition-transform" title="Save to Wishlist">
            <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-pink-500 text-pink-500' : 'text-slate-500'}"></i>
          </button>
          <button type="button" data-copy-id="${escapeHtml(acc.id)}" title="Copy Account ID" class="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-md bg-black/55 hover:bg-pink-600 text-white font-mono text-[10px] font-bold transition-colors">#${escapeHtml(acc.id)}</button>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <h4 class="font-extrabold text-slate-800 text-sm sm:text-base line-clamp-2 leading-snug cursor-pointer hover:text-pink-600" data-view-account="${escapeHtml(acc.id)}">${escapeHtml(acc.title)}</h4>
            <div class="flex items-center justify-between gap-2 mt-1">
              <p class="text-xs text-slate-500 truncate">${escapeHtml(acc.rank)}</p>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${isSold ? 'bg-rose-100 text-rose-600' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">${isSold ? 'Out of Stock' : `Stock: ${stock}`}</span>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-pink-100">
            <div class="flex flex-col leading-tight">${sale.onSale ? `<span class="text-[10px] text-slate-400 line-through">${formatPrice(sale.oldPkr, false, false)}</span>` : ''}<span class="text-sm font-black text-pink-600">${formatAccountPrice(acc, true)}</span></div>
            <div class="flex items-center gap-1.5">
              ${!isSold ? `
                <button type="button" data-add-cart="${escapeHtml(acc.id)}" class="px-2.5 py-1.5 rounded-xl ${inCart ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-pink-500 hover:bg-pink-600 text-white'} text-[11px] font-bold transition-colors">
                  ${inCart ? 'In Cart' : '+ Cart'}
                </button>
              ` : ''}
              <button type="button" data-view-account="${escapeHtml(acc.id)}" class="px-2.5 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 text-[11px] font-bold transition-colors">
                View
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  return `
    <article class="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 card-glow flex flex-col justify-between space-y-4 shadow-sm">
      <div class="space-y-4">
        <div class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-md bg-pink-50 text-pink-600 font-mono text-[11px] font-bold border border-pink-100">#${escapeHtml(acc.id)}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${isSold ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}">${isSold ? 'Sold Out' : 'Available'}</span>
              <span class="px-2 py-0.5 rounded-md ${isSold ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'} text-[11px] font-bold">Stock: ${stock}</span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">${escapeHtml(acc.rank)}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-toggle-wishlist="${escapeHtml(acc.id)}" class="w-8 h-8 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-100 flex items-center justify-center transition-colors" title="Save to Wishlist">
                <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-pink-500 text-pink-500' : 'text-slate-500'}"></i>
              </button>
              <div class="flex flex-col items-end leading-tight">${sale.onSale ? `<div class="flex items-center gap-1 mb-0.5"><span class="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black">-${sale.pct}%</span><span class="text-[11px] text-slate-400 line-through">${formatPrice(sale.oldPkr, false, false)}</span></div>` : ''}<span class="px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-600 font-black text-sm sm:text-base inline-block whitespace-nowrap">${formatAccountPrice(acc, true)}</span></div>
            </div>
          </div>
          <div>
            <h3 data-view-account="${escapeHtml(acc.id)}" class="cursor-pointer text-lg sm:text-xl font-extrabold text-slate-800 hover:text-pink-600 transition-colors leading-snug">${escapeHtml(acc.title)}</h3>
            ${currentView === 'all' ? `<span class="text-xs font-semibold text-pink-500">${escapeHtml(gameName)}</span>` : ''}
          </div>
        </div>

        ${acc.description ? `<p class="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2">${escapeHtml(acc.description)}</p>` : ''}

        <!-- Highlights Grid -->
        <div class="grid grid-cols-2 gap-2 bg-pink-50/60 p-3.5 rounded-2xl border border-pink-100">
          ${(acc.tags || []).map(tag => `
            <div class="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
              <span class="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0"></span>
              <span class="truncate">${escapeHtml(tag)}</span>
            </div>
          `).join('')}
        </div>

        <!-- Cover Screenshot + Thumbnail Strip -->
        <div class="space-y-2">
          <button type="button" data-lightbox-acc="${escapeHtml(acc.id)}" data-lightbox-idx="0" class="relative w-full aspect-[16/9] rounded-2xl overflow-hidden border border-pink-100 hover:border-pink-400 bg-pink-50 group block focus:outline-none">
            <img src="${escapeHtml(pics[0])}" data-fallback="${escapeHtml(fallbackCover)}" loading="lazy" alt="${escapeHtml(acc.title)} Cover" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"></div>
            <div class="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              ${acc.pinned ? '<span class="px-2.5 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-black shadow">TOP</span>' : ''}
              ${acc.featured ? '<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black shadow">★ Featured</span>' : ''}
            </div>
            <span class="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold flex items-center gap-1">
              <i data-lucide="images" class="w-3 h-3"></i> ${pics.length} Pic${pics.length === 1 ? '' : 's'}
            </span>
          </button>
          ${pics.length > 1 ? `
            <div class="grid grid-cols-4 gap-2">
              ${pics.slice(1, 5).map((src, i) => `
                <button type="button" data-lightbox-acc="${escapeHtml(acc.id)}" data-lightbox-idx="${i + 1}" class="relative aspect-square rounded-xl overflow-hidden border border-pink-100 hover:border-pink-400 bg-pink-50 group focus:outline-none">
                  <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallbackCover)}" loading="lazy" alt="${escapeHtml(acc.title)} Pic ${i + 2}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Actions -->
      <div class="pt-3.5 border-t border-pink-100 flex flex-wrap items-center gap-2">
        <button type="button" data-add-cart="${escapeHtml(acc.id)}" ${isSold ? 'disabled' : ''} class="px-4 py-3 rounded-xl ${
          isSold
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
            : inCart
              ? 'bg-emerald-50 border border-emerald-300 text-emerald-700'
              : 'btn-pink-gradient text-white'
        } font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all">
          <i data-lucide="${inCart ? 'check' : 'shopping-bag'}" class="w-4 h-4"></i>
          ${isSold ? 'Sold Out' : inCart ? 'In Cart' : 'Add to Cart'}
        </button>
        <a href="${waUrl}" data-wa-order="${escapeHtml(acc.id)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-4 rounded-xl ${
          isSold ? 'bg-slate-200 text-slate-400 pointer-events-none' : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-green-500/20'
        } font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors">
          <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.281.5-.141.172-.297.391-.422.516-.141.141-.297.297-.125.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.688-.141.281.109 1.781.844 2.094 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z"/></svg>
          ${isSold ? 'Sold Out' : 'Order Now'}
        </a>
        <button type="button" data-view-account="${escapeHtml(acc.id)}" class="px-3.5 py-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 text-xs font-bold transition-colors">
          Details
        </button>
        <button type="button" data-toggle-compare="${escapeHtml(acc.id)}" title="Compare Side by Side" class="px-3 py-3 rounded-xl ${compareIds.includes(acc.id) ? 'bg-slate-800 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} text-xs font-bold transition-colors">
          <i data-lucide="scale" class="w-4 h-4"></i>
        </button>
        <button type="button" data-toggle-pinned="${escapeHtml(acc.id)}" title="${acc.pinned ? 'Unpin from Top' : 'Pin to Top'}" class="admin-only p-3 rounded-xl ${acc.pinned ? 'bg-pink-600 text-white' : 'bg-pink-50 hover:bg-pink-100 text-pink-600'} transition-colors">
          <i data-lucide="arrow-up-to-line" class="w-4 h-4"></i>
        </button>
        <button type="button" data-move-acc-up="${escapeHtml(acc.id)}" title="Move Up" class="admin-only p-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
          <i data-lucide="arrow-up" class="w-4 h-4"></i>
        </button>
        <button type="button" data-move-acc-down="${escapeHtml(acc.id)}" title="Move Down" class="admin-only p-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
          <i data-lucide="arrow-down" class="w-4 h-4"></i>
        </button>
        <button type="button" data-toggle-featured="${escapeHtml(acc.id)}" title="${acc.featured ? 'Unfeature from Home' : 'Feature on Home'}" class="admin-only p-3 rounded-xl ${acc.featured ? 'bg-amber-400 text-slate-900' : 'bg-amber-50 hover:bg-amber-100 text-amber-600'} transition-colors">
          <i data-lucide="star" class="w-4 h-4 ${acc.featured ? 'fill-slate-900' : ''}"></i>
        </button>
        <button type="button" data-toggle-sold="${escapeHtml(acc.id)}" title="Toggle Sold / Available" class="admin-only p-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-600 transition-colors">
          <i data-lucide="refresh-cw" class="w-4 h-4"></i>
        </button>
        <button type="button" data-edit-account="${escapeHtml(acc.id)}" title="Edit Account" class="admin-only p-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-slate-600 transition-colors">
          <i data-lucide="pencil" class="w-4 h-4"></i>
        </button>
        <button type="button" data-delete-account="${escapeHtml(acc.id)}" title="Delete Account" class="admin-only p-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </div>
    </article>
  `;
}

function renderGameAccounts() {
  syncAdminUI();
  const isAll = currentView === 'all';
  const game = isAll ? null : state.games.find(g => g.id === selectedGameId);
  if (!isAll && !game) {
    openHubView();
    return;
  }

  const editGameBtn = document.getElementById('editCurrentGameBtn');
  const deleteGameBtn = document.getElementById('deleteCurrentGameBtn');
  if (editGameBtn) editGameBtn.classList.toggle('hidden', isAll);
  if (deleteGameBtn) deleteGameBtn.classList.toggle('hidden', isAll);

  const gameAccs = isAll ? [...state.accounts] : state.accounts.filter(a => a.gameId === game.id);
  const availCount = gameAccs.filter(a => !isAccountSoldOut(a)).length;

  if (isAll) {
    document.getElementById('selectedGameBanner').innerHTML = `
      <div class="p-6 sm:p-8 hero-mesh">
        <div class="flex flex-wrap items-center gap-2 mb-2">
          <span class="px-3 py-1 rounded-full bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold">All Categories</span>
          <span class="px-3 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold">${availCount} Available • ${gameAccs.length} Total</span>
        </div>
        <h1 class="text-2xl sm:text-4xl font-black text-slate-800">All Store Accounts</h1>
        <p class="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">Browse every verified game account currently listed across all titles.</p>
      </div>
    `;
  } else {
    document.getElementById('selectedGameBanner').innerHTML = `
      <div class="relative h-44 sm:h-52">
        <img src="${escapeHtml(normalizeGitHubMediaPath(game.cover))}" data-cover-fallback="${escapeHtml(game.name)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover opacity-75" />
        <div class="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/15"></div>
        <div class="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end">
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="px-2.5 py-1 rounded-full bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold">${escapeHtml(game.category)}</span>
            <span class="px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold">${availCount} Available • ${gameAccs.length} Total</span>
          </div>
          <h1 class="text-2xl sm:text-4xl font-black text-slate-800">${escapeHtml(game.name)}</h1>
          <p class="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">${escapeHtml(game.tagline || '')}</p>
        </div>
      </div>
    `;
    attachImageFallbacks(document.getElementById('selectedGameBanner'));
  }

  const q = document.getElementById('accountSearchInput').value.trim().toLowerCase();
  const statusF = document.getElementById('accountStatusFilter').value;
  const priceFEl = document.getElementById('accountPriceFilter');
  const priceF = priceFEl ? priceFEl.value : 'all';
  const sortBy = document.getElementById('accountSortSelect').value;

  let list = gameAccs.filter(acc => {
    if (statusF === 'Available' && isAccountSoldOut(acc)) return false;
    if (statusF === 'Sold' && !isAccountSoldOut(acc)) return false;
    const pkrVal = Number(acc.price) || Number((acc.prices || {}).PKR) || 0;
    if (priceF === 'under5' && pkrVal >= 5000) return false;
    if (priceF === '5to15' && (pkrVal < 5000 || pkrVal > 15000)) return false;
    if (priceF === 'over15' && pkrVal <= 15000) return false;
    if (!q) return true;
    return (
      acc.id.toLowerCase().includes(q) ||
      acc.title.toLowerCase().includes(q) ||
      acc.rank.toLowerCase().includes(q) ||
      (acc.description || '').toLowerCase().includes(q) ||
      (acc.tags || []).some(t => t.toLowerCase().includes(q))
    );
  });

  if (sortBy === 'price-asc') {
    list.sort((a, b) => getAccountPrice(a) - getAccountPrice(b));
  } else if (sortBy === 'price-desc') {
    list.sort((a, b) => getAccountPrice(b) - getAccountPrice(a));
  } else {
    list.sort((a, b) => {
      const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;
      return (isAccountSoldOut(a) ? 1 : 0) - (isAccountSoldOut(b) ? 1 : 0);
    });
  }

  const grid = document.getElementById('accountsGrid');
  const empty = document.getElementById('accountsEmptyState');

  if (!list.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    grid.innerHTML = list.map(acc => renderAccountCardHtml(acc, false)).join('');
    attachImageFallbacks(grid);
  }
  renderGameCurrencyPacks(isAll ? null : game.id);
  if (window.lucide) lucide.createIcons();
}

function extractCurrencyTiers(description) {
  const lines = String(description || '').split('\n').map(l => l.trim()).filter(Boolean);
  const tiers = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('⚡') || /^\d[\d,]*\s*(gems?|coins?|diamonds?|platinum|uc)/i.test(line)) {
      const cleanLabel = line.replace(/^⚡\s*/, '').trim();
      let detail = '';
      if (i + 1 < lines.length && (lines[i + 1].includes('PKR') || lines[i + 1].includes('INR') || lines[i + 1].includes('BDT') || lines[i + 1].includes('USDT'))) {
        detail = lines[i + 1].trim();
      }
      tiers.push({
        label: cleanLabel,
        value: detail ? `${cleanLabel} (${detail})` : cleanLabel
      });
    }
  }
  return tiers.slice(0, 8);
}

function renderCurrencyPackCardHtml(pack) {
  const game = state.games.find(g => g.id === pack.gameId);
  const gameName = game ? game.name : 'Game Top-Up';
  const fallbackCover = game ? game.cover : (DEFAULT_COVERS['dream-cricket'] || '');
  const imgSrc = sanitizeImageSrc(pack.image) || fallbackCover;

  return `
    <article class="rounded-3xl bg-white border border-pink-100 overflow-hidden card-glow flex flex-col justify-between shadow-sm">
      <div>
        <button type="button" data-lightbox-currency="${escapeHtml(pack.id)}" class="relative w-full aspect-[16/10] bg-pink-50 overflow-hidden group block focus:outline-none">
          <img src="${escapeHtml(imgSrc)}" data-fallback="${escapeHtml(fallbackCover)}" alt="${escapeHtml(pack.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent"></div>
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-pink-600 text-[10px] font-extrabold shadow-sm">${escapeHtml(gameName)}</span>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-pink-500 text-white text-[10px] font-extrabold shadow-sm">Top-Up</span>
          <span class="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold flex items-center gap-1">
            <i data-lucide="zoom-in" class="w-3 h-3"></i> View Pic
          </span>
        </button>

        <div class="p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-pink-600 text-[11px] font-bold">${escapeHtml(pack.currencyType || 'In-Game Currency')}</span>
            ${Number(pack.startingPricePkr) > 0 ? `<span class="text-xs font-black text-slate-800">From ${formatPrice(pack.startingPricePkr, true, false)}</span>` : ''}
          </div>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">${escapeHtml(pack.title)}</h3>
          ${pack.badge ? `<div class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">${escapeHtml(pack.badge)}</div>` : ''}
          ${(() => {
            const tiers = extractCurrencyTiers(pack.description);
            if (!tiers.length) return '';
            return `<div class="space-y-1.5">
              <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Tap a Package to Order</div>
              <div class="flex flex-wrap gap-1.5">
                ${tiers.map(t => `<button type="button" data-order-currency="${escapeHtml(pack.id)}" data-tier-value="${escapeHtml(t.value)}" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-pink-500 hover:text-white border border-pink-200 text-[11px] font-bold text-pink-700 transition-colors shadow-sm">${escapeHtml(t.label)}</button>`).join('')}
              </div>
            </div>`;
          })()}
          <div class="bg-pink-50/50 border border-pink-100 rounded-2xl p-3.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-line max-h-64 overflow-y-auto">${escapeHtml(pack.description || '')}</div>
        </div>
      </div>

      <div class="px-5 pb-5 pt-2 flex flex-wrap items-center gap-2">
        <button type="button" data-order-currency="${escapeHtml(pack.id)}" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-green-500/20 transition-colors">
          <i data-lucide="gem" class="w-4 h-4"></i> Order for Your Account
        </button>
        <button type="button" data-edit-currency="${escapeHtml(pack.id)}" title="Edit Currency Pack" class="admin-only p-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-slate-600 transition-colors">
          <i data-lucide="pencil" class="w-4 h-4"></i>
        </button>
        <button type="button" data-delete-currency="${escapeHtml(pack.id)}" title="Delete Currency Pack" class="admin-only p-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </div>
    </article>
  `;
}

function renderCurrencyPacks() {
  const section = document.getElementById('currencyPacksSection');
  const grid = document.getElementById('currencyPacksGrid');
  if (!section || !grid) return;
  const packs = state.currencyPacks || [];
  if (!packs.length && !isAdmin) {
    section.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  if (!packs.length) {
    grid.innerHTML = '<div class="col-span-full text-center py-8 glass rounded-3xl text-xs text-slate-500">No currency packs yet. Click "Add Currency Pack" to create one.</div>';
    return;
  }
  grid.innerHTML = packs.map(p => renderCurrencyPackCardHtml(p)).join('');
  attachImageFallbacks(grid);
}

function renderGameCurrencyPacks(gameId) {
  const wrap = document.getElementById('gameCurrencyPacksWrap');
  const grid = document.getElementById('gameCurrencyPacksGrid');
  if (!wrap || !grid) return;
  const packs = (state.currencyPacks || []).filter(p => !gameId || p.gameId === gameId);
  if (!packs.length) {
    wrap.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  wrap.classList.remove('hidden');
  grid.innerHTML = packs.map(p => renderCurrencyPackCardHtml(p)).join('');
  attachImageFallbacks(grid);
}


function renderProofs() {
  const section = document.getElementById('proofsSection');
  const grid = document.getElementById('proofsGrid');
  if (!section || !grid) return;
  const proofs = state.proofs || [];
  if (!proofs.length && !isAdmin) {
    section.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  if (!proofs.length) {
    grid.innerHTML = '<div class="col-span-full text-center py-8 glass rounded-3xl text-xs text-slate-500">No delivery proofs yet. Tap <strong>Add Proof</strong> in Admin Mode to upload Google Payment receipts or handover screenshots.</div>';
    return;
  }
  grid.innerHTML = proofs.map((p, idx) => `
    <div class="group relative rounded-2xl bg-white border border-pink-100 overflow-hidden shadow-sm card-glow">
      <button type="button" data-lightbox-proof="${idx}" class="block w-full aspect-square bg-pink-50 overflow-hidden focus:outline-none">
        <img src="${escapeHtml(sanitizeImageSrc(p.image))}" loading="lazy" alt="${escapeHtml(p.caption || 'Delivery Proof')}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </button>
      <div class="p-2.5 flex items-center justify-between gap-2">
        <span class="text-[11px] font-bold text-slate-700 truncate">${escapeHtml(p.caption || 'Verified Delivery')}</span>
        <button type="button" data-delete-proof="${escapeHtml(p.id)}" title="Delete Proof" class="admin-only p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `).join('');
  attachImageFallbacks(grid);
}

function findValidCoupon(rawCode, subtotalPkr = 0) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, error: 'Enter a coupon code.' };
  const list = state.coupons || getDefaultCoupons();
  const c = list.find(x => String(x.code || '').toUpperCase() === code && x.active !== false);
  if (!c) return { valid: false, error: `Invalid or expired code "${code}".` };
  const minPkr = Number(c.minPkr) || 0;
  if (subtotalPkr > 0 && subtotalPkr < minPkr) {
    return { valid: false, error: `Minimum order Rs. ${minPkr.toLocaleString()} PKR required.` };
  }
  return { valid: true, coupon: c };
}

function calcCouponDiscount(coupon, amount, isConvertedToCurrentCurrency = true) {
  if (!coupon) return 0;
  if (coupon.type === 'percent') {
    const pct = Math.min(90, Math.max(1, Number(coupon.value) || 0));
    return Number(((amount * pct) / 100).toFixed(currentCurrency === 'USDT' ? 2 : 0));
  }
  // Flat PKR discount
  const pkrOff = Math.max(0, Number(coupon.value) || 0);
  if (!isConvertedToCurrentCurrency || currentCurrency === 'PKR') return pkrOff;
  const cfg = CURRENCY_RATES[currentCurrency] || CURRENCY_RATES.PKR;
  const converted = pkrOff * cfg.rate;
  return currentCurrency === 'USDT' ? Number(converted.toFixed(2)) : Math.round(converted);
}

function saveOrderRecord(record) {
  orderHistory.unshift(record);
  if (orderHistory.length > 20) orderHistory = orderHistory.slice(0, 20);
  saveArray(ORDERS_KEY, orderHistory);
}

function renderRecentlyViewed() {
  const section = document.getElementById('recentlyViewedSection');
  const grid = document.getElementById('recentlyViewedGrid');
  if (!section || !grid) return;
  const items = recentIds.map(id => state.accounts.find(a => a.id === id)).filter(Boolean).slice(0, 4);
  if (!items.length) {
    section.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  grid.innerHTML = items.map(acc => renderAccountCardHtml(acc, true)).join('');
  attachImageFallbacks(grid);
}

function updateCompareBar() {
  compareIds = compareIds.filter(id => state.accounts.some(a => a.id === id));
  const bar = document.getElementById('compareBar');
  const count = document.getElementById('compareBarCount');
  if (!bar || !count) return;
  count.textContent = compareIds.length;
  bar.classList.toggle('hidden', compareIds.length === 0);
}

function openCompareModal() {
  const body = document.getElementById('compareBody');
  const items = compareIds.map(id => state.accounts.find(a => a.id === id)).filter(Boolean);
  if (!items.length) {
    body.innerHTML = '<p class="text-sm text-slate-500 py-6 text-center">Tap the Compare button on up to 3 accounts to compare them side by side.</p>';
  } else {
    body.innerHTML = `
      <table class="w-full text-left border-collapse text-xs sm:text-sm min-w-[460px]">
        <thead>
          <tr class="border-b border-pink-200">
            <th class="p-2.5 text-slate-400 font-bold uppercase text-[11px]">Feature</th>
            ${items.map(a => `<th class="p-2.5 font-extrabold text-slate-800"><div class="flex items-center justify-between gap-2"><span>${escapeHtml(a.title)}</span><button type="button" data-toggle-compare="${escapeHtml(a.id)}" class="text-rose-500 text-xs font-black">×</button></div></th>`).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-pink-100">
          <tr>
            <td class="p-2.5 font-bold text-slate-500">ID</td>
            ${items.map(a => `<td class="p-2.5 font-mono text-pink-600 font-bold">#${escapeHtml(a.id)}</td>`).join('')}
          </tr>
          <tr>
            <td class="p-2.5 font-bold text-slate-500">Price</td>
            ${items.map(a => `<td class="p-2.5 font-black text-pink-600">${formatAccountPrice(a, true)}</td>`).join('')}
          </tr>
          <tr>
            <td class="p-2.5 font-bold text-slate-500">Rank / Level</td>
            ${items.map(a => `<td class="p-2.5 font-semibold text-slate-700">${escapeHtml(a.rank)}</td>`).join('')}
          </tr>
          <tr>
            <td class="p-2.5 font-bold text-slate-500">Stock</td>
            ${items.map(a => `<td class="p-2.5 font-bold ${isAccountSoldOut(a) ? 'text-rose-600' : 'text-emerald-600'}">${isAccountSoldOut(a) ? 'Sold Out' : getAccountStock(a)}</td>`).join('')}
          </tr>
          <tr>
            <td class="p-2.5 font-bold text-slate-500">Highlights</td>
            ${items.map(a => `<td class="p-2.5 text-xs text-slate-600">${(a.tags || []).map(t => `• ${escapeHtml(t)}`).join('<br>')}</td>`).join('')}
          </tr>
          <tr>
            <td class="p-2.5 font-bold text-slate-500">Action</td>
            ${items.map(a => `<td class="p-2.5"><button type="button" data-view-account="${escapeHtml(a.id)}" class="px-3 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-bold">View</button></td>`).join('')}
          </tr>
        </tbody>
      </table>
    `;
  }
  document.getElementById('compareModal').classList.remove('hidden');
}

function renderCouponsList() {
  const listEl = document.getElementById('couponsList');
  if (!listEl) return;
  const list = state.coupons || getDefaultCoupons();
  if (!list.length) {
    listEl.innerHTML = '<p class="text-xs text-slate-400 text-center py-4">No coupons yet. Add one above!</p>';
    return;
  }
  listEl.innerHTML = list.map(c => `
    <div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-white border border-pink-100">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span class="font-mono font-black text-sm text-pink-600">${escapeHtml(c.code)}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${c.active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}">${c.active !== false ? 'Active' : 'Paused'}</span>
        </div>
        <div class="text-[11px] text-slate-500 mt-0.5">${c.type === 'percent' ? `${c.value}% OFF` : `Rs. ${Number(c.value).toLocaleString()} PKR OFF`}${Number(c.minPkr) > 0 ? ` • Min Rs. ${Number(c.minPkr).toLocaleString()}` : ''}</div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" data-toggle-coupon="${escapeHtml(c.code)}" class="px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 text-[11px] font-bold">${c.active !== false ? 'Pause' : 'Enable'}</button>
        <button type="button" data-delete-coupon="${escapeHtml(c.code)}" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="Delete">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `).join('');
  if (window.lucide) lucide.createIcons();
}

function openAccountDetailModal(accountId) {
  const acc = state.accounts.find(a => a.id === accountId);
  if (!acc) return;

  // Track analytics & recently viewed
  analytics.accountViews[accountId] = (analytics.accountViews[accountId] || 0) + 1;
  saveAnalytics();
  recentIds = [accountId, ...recentIds.filter(id => id !== accountId)].slice(0, 8);
  saveArray(RECENT_KEY, recentIds);

  const game = state.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : 'Game Account';
  const fallbackCover = game ? game.cover : DEFAULT_COVERS.dc25;
  const pics = (acc.images && acc.images.length) ? acc.images : [fallbackCover];
  const stock = getAccountStock(acc);
  const isSold = isAccountSoldOut(acc);
  const inCart = cart.includes(acc.id);
  const waMsg = `Assalam o Alaikum! I want to buy ${gameName} — ${acc.title} (#${acc.id}) for ${formatAccountPrice(acc, true)}.`;

  const body = document.getElementById('accountDetailBody');
  body.innerHTML = `
    <div class="space-y-5">
      <div class="space-y-3 pr-8">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 text-xs font-bold">${escapeHtml(gameName)}</span>
            <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-xs font-bold">#${escapeHtml(acc.id)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${isSold ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}">${isSold ? 'Sold Out' : 'Available'}</span>
          </div>
          <div class="px-3.5 py-1.5 rounded-2xl bg-pink-50 border border-pink-200 text-pink-600 font-black text-base sm:text-xl whitespace-nowrap">
            ${formatAccountPrice(acc, true)}
          </div>
        </div>
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-800 leading-snug">${escapeHtml(acc.title)}</h2>
          <p class="text-xs font-semibold text-slate-500 mt-1">Rank / Level: <strong class="text-slate-700">${escapeHtml(acc.rank)}</strong> • Stock: <strong class="${isSold ? 'text-rose-600' : 'text-emerald-600'}">${isSold ? '0 (Out of Stock)' : stock}</strong></p>
        </div>
      </div>

      ${acc.description ? `<p class="text-sm text-slate-600 leading-relaxed bg-pink-50/40 p-4 rounded-2xl border border-pink-100">${escapeHtml(acc.description)}</p>` : ''}

      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Account Highlights</h4>
        <div class="flex flex-wrap gap-2">
          ${(acc.tags || []).map(t => `<span class="px-3 py-1.5 rounded-xl bg-white border border-pink-200 text-xs font-semibold text-slate-700">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>

      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Screenshots (${pics.length}) — Tap to Zoom</h4>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          ${pics.map((src, idx) => `
            <button type="button" data-lightbox-acc="${escapeHtml(acc.id)}" data-lightbox-idx="${idx}" class="relative aspect-square rounded-2xl overflow-hidden border border-pink-200 hover:border-pink-500 bg-pink-50 group">
              <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallbackCover)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform" />
            </button>
          `).join('')}
        </div>
      </div>

      <div class="pt-3 border-t border-pink-100 flex flex-wrap items-center gap-2.5">
        <button type="button" data-add-cart="${escapeHtml(acc.id)}" ${isSold ? 'disabled' : ''} class="px-5 py-3 rounded-xl ${
          isSold ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : inCart ? 'bg-emerald-50 border border-emerald-300 text-emerald-700' : 'btn-pink-gradient text-white'
        } font-extrabold text-sm flex items-center gap-2">
          <i data-lucide="${inCart ? 'check' : 'shopping-bag'}" class="w-4 h-4"></i>
          ${isSold ? 'Sold Out' : inCart ? 'In Cart' : 'Add to Cart'}
        </button>
        <a href="${buildWhatsappUrl(waMsg)}" data-wa-order="${escapeHtml(acc.id)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-5 rounded-xl ${
          isSold ? 'bg-slate-200 text-slate-400 pointer-events-none' : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-green-500/25'
        } font-extrabold text-sm flex items-center justify-center gap-2 transition-colors">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          ${isSold ? 'Sold Out' : 'Order on WhatsApp'}
        </a>
        <button type="button" data-copy-id="${escapeHtml(acc.id)}" class="px-3.5 py-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold flex items-center gap-1.5 transition-colors">
          <i data-lucide="copy" class="w-4 h-4"></i> Copy ID
        </button>
        <button type="button" data-copy-link="${escapeHtml(acc.id)}" class="px-3.5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors">
          <i data-lucide="link" class="w-4 h-4"></i> Copy Link
        </button>
        <button type="button" data-copy-post="${escapeHtml(acc.id)}" class="px-3.5 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors">
          <i data-lucide="share-2" class="w-4 h-4"></i> Post Text
        </button>
      </div>
    </div>
  `;
  attachImageFallbacks(body);
  document.getElementById('accountDetailModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openCartModal() {
  const container = document.getElementById('cartBody');
  const cartAccs = cart.map(id => state.accounts.find(a => a.id === id && !isAccountSoldOut(a))).filter(Boolean);

  if (!cartAccs.length) {
    container.innerHTML = `
      <div class="text-center py-10 space-y-2">
        <i data-lucide="shopping-bag" class="w-10 h-10 text-pink-300 mx-auto"></i>
        <p class="font-bold text-slate-700">Your order cart is empty</p>
        <p class="text-xs text-slate-500">Tap "Add to Cart" on any available account to place an order.</p>
      </div>
    `;
  } else {
    const subtotalAmount = cartAccs.reduce((sum, a) => sum + getAccountPrice(a), 0);
    const subtotalPkr = cartAccs.reduce((sum, a) => sum + (Number(a.price) || Number((a.prices || {}).PKR) || 0), 0);
    let validCoupon = null;
    if (appliedCartCoupon) {
      const check = findValidCoupon(appliedCartCoupon, subtotalPkr);
      if (check.valid) validCoupon = check.coupon;
      else appliedCartCoupon = null;
    }
    const discountAmount = validCoupon ? calcCouponDiscount(validCoupon, subtotalAmount, true) : 0;
    const totalAmount = Math.max(0, Number((subtotalAmount - discountAmount).toFixed(currentCurrency === 'USDT' ? 2 : 0)));
    container.innerHTML = `
      <div class="space-y-3 max-h-[38vh] overflow-y-auto pr-1">
        ${cartAccs.map(acc => {
          const game = state.games.find(g => g.id === acc.gameId);
          return `
            <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-pink-50/70 border border-pink-100">
              <div class="min-w-0">
                <span class="text-[10px] font-bold text-pink-600 uppercase">${escapeHtml(game ? game.name : '')} • #${escapeHtml(acc.id)}</span>
                <h4 class="font-bold text-sm text-slate-800 truncate">${escapeHtml(acc.title)}</h4>
                <span class="text-xs font-extrabold text-pink-600">${formatAccountPrice(acc, true)}</span>
              </div>
              <button type="button" data-remove-cart="${escapeHtml(acc.id)}" class="p-1.5 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100 shrink-0" title="Remove from cart">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          `;
        }).join('')}
      </div>

      <form id="cartOrderForm" class="mt-4 pt-4 border-t border-pink-100 space-y-3">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-1.5">
            ${(state.coupons || []).filter(c => c.active !== false).slice(0, 3).map(c => `<button type="button" data-quick-coupon="${escapeHtml(c.code)}" class="px-2 py-0.5 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-[10px] font-extrabold">Tap: ${escapeHtml(c.code)}</button>`).join('')}
          </div>
          <div class="flex gap-2">
            <input id="cartCouponInput" type="text" value="${escapeHtml(appliedCartCoupon || '')}" placeholder="Coupon code (e.g. AYAZ10)" class="flex-1 px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-extrabold uppercase text-slate-800 focus:outline-none focus:border-pink-500" />
            <button id="cartApplyCouponBtn" type="button" class="px-3.5 py-2 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold">Apply</button>
            ${appliedCartCoupon ? '<button id="cartRemoveCouponBtn" type="button" class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">×</button>' : ''}
          </div>
          ${validCoupon ? `<div class="text-[11px] font-bold text-emerald-600">✔ Coupon ${escapeHtml(validCoupon.code)} applied! You save ${formatPrice(discountAmount, true, true)}</div>` : ''}
        </div>
        <div class="bg-pink-50 px-4 py-3 rounded-2xl border border-pink-200 space-y-1">
          ${validCoupon ? `<div class="flex items-center justify-between text-xs text-slate-500"><span>Subtotal</span><span>${formatPrice(subtotalAmount, true, true)}</span></div><div class="flex items-center justify-between text-xs text-emerald-600 font-bold"><span>Discount (${escapeHtml(validCoupon.code)})</span><span>-${formatPrice(discountAmount, true, true)}</span></div>` : ''}
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-600">Total (${cartAccs.length} account${cartAccs.length > 1 ? 's' : ''})</span>
            <span class="text-lg font-black text-pink-600">${formatPrice(totalAmount, true, true)}</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Your Name</label>
            <input id="orderBuyerName" type="text" placeholder="e.g. Ali Khan" class="w-full px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs text-slate-800 focus:outline-none focus:border-pink-500" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Payment Method</label>
            <select id="orderPaymentMethod" class="w-full px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-pink-500">
              <option value="Easypaisa" ${currentCurrency === 'PKR' ? 'selected' : ''}>Easypaisa (PK)</option>
              <option value="JazzCash">JazzCash (PK)</option>
              <option value="SadaPay">SadaPay (PK)</option>
              <option value="NayaPay">NayaPay (PK)</option>
              <option value="Bank Transfer">Bank Transfer (PK)</option>
              <option value="PhonePe / GPay / Paytm" ${currentCurrency === 'INR' ? 'selected' : ''}>PhonePe / GPay / Paytm (IN)</option>
              <option value="bKash / Nagad" ${currentCurrency === 'BDT' ? 'selected' : ''}>bKash / Nagad (BD)</option>
              <option value="Binance USDT" ${currentCurrency === 'USDT' ? 'selected' : ''}>Binance USDT (Global)</option>
            </select>
          </div>
        </div>

        <div class="flex items-center gap-2 pt-1">
          <button type="submit" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-green-500/20">
            <i data-lucide="send" class="w-4 h-4"></i> Place Order on WhatsApp
          </button>
          <button type="button" id="copyCartOrderBtn" class="px-3.5 py-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold" title="Copy Order Summary">
            <i data-lucide="copy" class="w-4 h-4"></i>
          </button>
          <button type="button" id="clearCartBtn" class="px-3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">Clear</button>
        </div>
      </form>
    `;

    const buildOrderText = () => {
      const orderId = 'ORD-' + Math.floor(1000 + Math.random() * 9000);
      const buyer = document.getElementById('orderBuyerName').value.trim() || 'Customer';
      const method = document.getElementById('orderPaymentMethod').value;
      const lines = cartAccs.map((a, i) => `${i + 1}. #${a.id} — ${a.title} (${formatAccountPrice(a, true)})`).join('\n');
      const couponLine = validCoupon ? `\nCoupon: ${validCoupon.code} (-${formatPrice(discountAmount, true, true)})` : '';
      return `Assalam o Alaikum! New Order ${orderId}\nBuyer: ${buyer}\nPayment: ${method}${couponLine}\n\nAccounts:\n${lines}\n\nTotal: ${formatPrice(totalAmount, true, true)}`;
    };

    document.getElementById('cartApplyCouponBtn').addEventListener('click', () => {
      const code = document.getElementById('cartCouponInput').value.trim().toUpperCase();
      const check = findValidCoupon(code, subtotalPkr);
      if (check.valid) {
        appliedCartCoupon = check.coupon.code;
        showToast(`Coupon ${check.coupon.code} applied!`);
        openCartModal();
      } else {
        showToast(check.error, 'error');
      }
    });
    const rmCouponBtn = document.getElementById('cartRemoveCouponBtn');
    if (rmCouponBtn) {
      rmCouponBtn.addEventListener('click', () => {
        appliedCartCoupon = null;
        openCartModal();
      });
    }

    document.getElementById('cartOrderForm').addEventListener('submit', (e) => {
      e.preventDefault();
      analytics.orderClicks = (analytics.orderClicks || 0) + 1;
      saveAnalytics();
      saveOrderRecord({
        id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
        date: new Date().toLocaleDateString(),
        summary: `${cartAccs.length} Account(s): ${cartAccs.map(a => '#' + a.id).join(', ')}`,
        total: formatPrice(totalAmount, true, true)
      });
      window.open(buildWhatsappUrl(buildOrderText()), '_blank', 'noopener,noreferrer');
    });

    document.getElementById('copyCartOrderBtn').addEventListener('click', () => {
      navigator.clipboard?.writeText(buildOrderText());
      showToast('Order summary copied!');
    });
  }
  if (orderHistory.length) {
    container.innerHTML += `
      <div class="mt-4 pt-3 border-t border-pink-100 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Your Recent Orders</span>
          <button type="button" id="clearOrderHistoryBtn" class="text-[11px] font-bold text-slate-400 hover:text-rose-500">Clear</button>
        </div>
        <div class="space-y-1.5 max-h-32 overflow-y-auto pr-1">
          ${orderHistory.slice(0, 5).map(o => `<div class="flex items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-100 rounded-xl px-3 py-2"><div class="min-w-0 truncate"><strong class="text-slate-700">${escapeHtml(o.date)}</strong> • <span class="text-slate-500">${escapeHtml(o.summary)}</span></div><span class="font-extrabold text-pink-600 shrink-0">${escapeHtml(o.total)}</span></div>`).join('')}
        </div>
      </div>
    `;
  }
  document.getElementById('cartModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openWishlistModal() {
  const container = document.getElementById('wishlistBody');
  const savedAccs = state.accounts.filter(a => wishlist.includes(a.id));

  if (!savedAccs.length) {
    container.innerHTML = `
      <div class="text-center py-10 space-y-2">
        <i data-lucide="heart" class="w-10 h-10 text-pink-300 mx-auto"></i>
        <p class="font-bold text-slate-700">Your saved list is empty</p>
        <p class="text-xs text-slate-500">Tap the heart icon on any account to save it here.</p>
      </div>
    `;
  } else {
    const summaryLines = savedAccs.map(a => `• #${a.id} ${a.title} (${formatAccountPrice(a, true)})`).join('\n');
    const waAllUrl = buildWhatsappUrl(`Assalam o Alaikum! I am interested in these saved accounts:\n${summaryLines}`);
    container.innerHTML = `
      <div class="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
        ${savedAccs.map(acc => {
          const game = state.games.find(g => g.id === acc.gameId);
          return `
            <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-pink-50/70 border border-pink-100">
              <div class="min-w-0">
                <span class="text-[10px] font-bold text-pink-600 uppercase">${escapeHtml(game ? game.name : '')} • #${escapeHtml(acc.id)}</span>
                <h4 class="font-bold text-sm text-slate-800 truncate">${escapeHtml(acc.title)}</h4>
                <span class="text-xs font-extrabold text-pink-600">${formatAccountPrice(acc, true)}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-view-account="${escapeHtml(acc.id)}" class="px-2.5 py-1.5 rounded-lg bg-white border border-pink-200 text-xs font-bold text-slate-700 hover:bg-pink-50">View</button>
                <button type="button" data-toggle-wishlist="${escapeHtml(acc.id)}" class="p-1.5 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100" title="Remove">
                  <i data-lucide="x" class="w-4 h-4"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="pt-4 mt-4 border-t border-pink-100 flex items-center gap-2">
        <a href="${waAllUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-green-500/20">
          Inquire All on WhatsApp
        </a>
        <button type="button" id="clearWishlistBtn" class="px-3.5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">Clear</button>
      </div>
    `;
  }
  document.getElementById('wishlistModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openAnalyticsModal() {
  if (!isAdmin) return;
  const body = document.getElementById('analyticsBody');
  const totalGlobal = Math.max(analytics.globalVisits || 0, analytics.localVisits || 0);
  const todayVisits = analytics.daily[getTodayKey()] || 0;

  const topGames = Object.entries(analytics.gameClicks || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([gid, count]) => {
      const g = state.games.find(x => x.id === gid);
      return `<div class="flex items-center justify-between text-xs py-1.5 border-b border-pink-100 last:border-0"><span class="font-semibold text-slate-700">${escapeHtml(g ? g.name : gid)}</span><span class="font-extrabold text-pink-600">${count} views</span></div>`;
    }).join('') || '<p class="text-xs text-slate-400">No game clicks recorded yet.</p>';

  const topAccs = Object.entries(analytics.accountViews || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([aid, count]) => {
      const a = state.accounts.find(x => x.id === aid);
      return `<div class="flex items-center justify-between text-xs py-1.5 border-b border-pink-100 last:border-0"><span class="font-semibold text-slate-700">${escapeHtml(a ? a.title : aid)} (#${escapeHtml(aid)})</span><span class="font-extrabold text-pink-600">${count} views</span></div>`;
    }).join('') || '<p class="text-xs text-slate-400">No account detail views recorded yet.</p>';

  body.innerHTML = `
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-3">
        <div class="p-3.5 rounded-2xl bg-pink-50 border border-pink-100 text-center">
          <div class="text-2xl font-black text-pink-600">${totalGlobal.toLocaleString()}</div>
          <div class="text-[11px] font-bold text-slate-500 mt-0.5">Total Visits</div>
        </div>
        <div class="p-3.5 rounded-2xl bg-pink-50 border border-pink-100 text-center">
          <div class="text-2xl font-black text-slate-800">${todayVisits.toLocaleString()}</div>
          <div class="text-[11px] font-bold text-slate-500 mt-0.5">Today (Device)</div>
        </div>
        <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100 text-center">
          <div class="text-2xl font-black text-emerald-600">${(analytics.orderClicks || 0).toLocaleString()}</div>
          <div class="text-[11px] font-bold text-slate-500 mt-0.5">Order Clicks</div>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-white border border-pink-100 space-y-1">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">Most Visited Games</h4>
        ${topGames}
      </div>

      <div class="p-4 rounded-2xl bg-white border border-pink-100 space-y-1">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">Most Viewed Accounts</h4>
        ${topAccs}
      </div>

      <p class="text-[11px] text-slate-400">Only visible to you in Admin Mode. Global total counts visitors across all customers.</p>
    </div>
  `;
  document.getElementById('analyticsModal').classList.remove('hidden');
}

function openLightbox(accountId, startIndex) {
  const acc = state.accounts.find(a => a.id === accountId);
  if (!acc) return;
  const game = state.games.find(g => g.id === acc.gameId);
  lightboxImages = (acc.images && acc.images.length) ? acc.images : [game ? game.cover : ''];
  lightboxIndex = startIndex || 0;
  lightboxTitle = acc.title;
  updateLightboxView();
  document.getElementById('lightboxModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function updateLightboxView() {
  const imgEl = document.getElementById('lightboxImg');
  imgEl.dataset.lbRetried = '0';
  imgEl.onerror = () => {
    if (imgEl.dataset.lbRetried === '0') {
      const altCase = toggleGameFolderCase(imgEl.getAttribute('src') || imgEl.src);
      if (altCase) {
        imgEl.dataset.lbRetried = '1';
        imgEl.src = altCase;
      }
    }
  };
  imgEl.src = lightboxImages[lightboxIndex] || '';
  document.getElementById('lightboxCaption').textContent = lightboxTitle;
  document.getElementById('lightboxCounter').textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
}

function closeLightbox() {
  document.getElementById('lightboxModal').classList.add('hidden');
}

function renderAccountPicsPreview() {
  const toolbar = document.getElementById('accPicsToolbar');
  if (toolbar) toolbar.classList.toggle('hidden', tempAccountImages.length === 0);
  document.getElementById('accPicsPreview').innerHTML = tempAccountImages.map((src, idx) => `
    <div class="relative rounded-xl overflow-hidden border-2 ${idx === 0 ? 'border-pink-500 shadow-md' : 'border-pink-200'} aspect-square bg-white group">
      <img src="${escapeHtml(src)}" alt="Pic ${idx + 1}" class="w-full h-full object-cover" />
      ${idx === 0
        ? '<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-pink-600 text-white text-[9px] font-black tracking-wide">COVER</span>'
        : `<button type="button" data-set-cover-pic="${idx}" title="Set as Cover" class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/65 hover:bg-pink-600 text-white text-[9px] font-bold">★ Cover</button>`
      }
      <button type="button" data-remove-temp-pic="${idx}" title="Remove" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center text-xs hover:bg-rose-600">×</button>
      <div class="absolute bottom-1 left-1 right-1 flex justify-between pointer-events-auto">
        ${idx > 0 ? `<button type="button" data-move-pic-left="${idx}" class="px-1.5 py-0.5 rounded bg-black/65 hover:bg-pink-600 text-white text-[10px] font-bold">←</button>` : '<span></span>'}
        ${idx < tempAccountImages.length - 1 ? `<button type="button" data-move-pic-right="${idx}" class="px-1.5 py-0.5 rounded bg-black/65 hover:bg-pink-600 text-white text-[10px] font-bold">→</button>` : '<span></span>'}
      </div>
    </div>
  `).join('');
}

function openAccountForm(accountId = null, presetGameId = null) {
  const select = document.getElementById('accGameSelect');
  select.innerHTML = state.games.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join('');

  if (accountId) {
    const acc = state.accounts.find(a => a.id === accountId);
    if (!acc) return;
    document.getElementById('accountFormTitle').textContent = `Edit Account #${acc.id}`;
    document.getElementById('accEditId').value = acc.id;
    select.value = acc.gameId;
    document.getElementById('accTitleInput').value = acc.title;
    const p = acc.prices || {};
    document.getElementById('accPricePkrInput').value = p.PKR ?? acc.price ?? '';
    document.getElementById('accOldPricePkrInput').value = acc.oldPricePkr || '';
    document.getElementById('accPriceInrInput').value = p.INR || '';
    document.getElementById('accPriceBdtInput').value = p.BDT || '';
    document.getElementById('accPriceUsdInput').value = p.USDT ?? p.USD ?? '';
    document.getElementById('accRankInput').value = acc.rank;
    document.getElementById('accStockInput').value = getAccountStock(acc);
    document.getElementById('accStatusInput').value = acc.status || 'Available';
    document.getElementById('accFeaturedInput').checked = Boolean(acc.featured);
    document.getElementById('accPinnedInput').checked = Boolean(acc.pinned);
    document.getElementById('accDescInput').value = acc.description || '';
    document.getElementById('accTagsInput').value = (acc.tags || []).join(', ');
    tempAccountImages = [...(acc.images || [])];
  } else {
    document.getElementById('accountFormTitle').textContent = 'Add New Account';
    document.getElementById('accEditId').value = '';
    document.getElementById('accountForm').reset();
    document.getElementById('accOldPricePkrInput').value = '';
    document.getElementById('accStockInput').value = 1;
    document.getElementById('accFeaturedInput').checked = false;
    document.getElementById('accPinnedInput').checked = false;
    if (presetGameId) select.value = presetGameId;
    tempAccountImages = [];
  }

  renderAccountPicsPreview();
  document.getElementById('accountFormModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openGameForm(gameId = null) {
  if (gameId) {
    const g = state.games.find(x => x.id === gameId);
    if (!g) return;
    document.getElementById('gameFormTitle').textContent = `Edit ${g.name}`;
    document.getElementById('gameEditId').value = g.id;
    document.getElementById('gameNameInput').value = g.name;
    document.getElementById('gameCategoryInput').value = g.category;
    document.getElementById('gamePlatformInput').value = g.platform || '';
    document.getElementById('gameTaglineInput').value = g.tagline || '';
    tempGameCover = g.cover;
    document.getElementById('gameCoverPreviewImg').src = g.cover;
    document.getElementById('gameCoverPreviewWrap').classList.remove('hidden');
  } else {
    document.getElementById('gameFormTitle').textContent = 'Add New Game';
    document.getElementById('gameEditId').value = '';
    document.getElementById('gameForm').reset();
    tempGameCover = '';
    document.getElementById('gameCoverPreviewWrap').classList.add('hidden');
  }
  document.getElementById('gameFormModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}


function openCurrencyForm(packId = null, presetGameId = null) {
  const select = document.getElementById('currGameSelect');
  select.innerHTML = state.games.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join('');

  if (packId) {
    const pack = (state.currencyPacks || []).find(p => p.id === packId);
    if (!pack) return;
    document.getElementById('currencyFormTitle').textContent = 'Edit Currency Pack';
    document.getElementById('currEditId').value = pack.id;
    select.value = pack.gameId;
    document.getElementById('currTitleInput').value = pack.title || '';
    document.getElementById('currTypeInput').value = pack.currencyType || '';
    document.getElementById('currPricePkrInput').value = pack.startingPricePkr ?? 0;
    document.getElementById('currBadgeInput').value = pack.badge || '';
    document.getElementById('currDescInput').value = pack.description || '';
    tempCurrencyImage = pack.image || '';
    if (tempCurrencyImage) {
      document.getElementById('currImagePreviewImg').src = tempCurrencyImage;
      document.getElementById('currImagePreviewWrap').classList.remove('hidden');
    } else {
      document.getElementById('currImagePreviewWrap').classList.add('hidden');
    }
  } else {
    document.getElementById('currencyFormTitle').textContent = 'Add Currency / Top-Up Pack';
    document.getElementById('currEditId').value = '';
    document.getElementById('currencyForm').reset();
    if (presetGameId) select.value = presetGameId;
    tempCurrencyImage = '';
    document.getElementById('currImagePreviewWrap').classList.add('hidden');
  }

  document.getElementById('currencyFormModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openCurrencyOrderModal(packId, presetTier = '') {
  const pack = (state.currencyPacks || []).find(p => p.id === packId);
  if (!pack) return;
  const game = state.games.find(g => g.id === pack.gameId);
  document.getElementById('currOrderPackId').value = pack.id;
  document.getElementById('currOrderGameBadge').textContent = `${game ? game.name : 'Game'} • ${pack.currencyType || 'Top-Up'}`;
  document.getElementById('currOrderPackTitle').textContent = pack.title;
  document.getElementById('currOrderTierInput').value = presetTier || '';
  document.getElementById('currOrderAccountInput').value = '';
  document.getElementById('currOrderBuyerName').value = '';
  document.getElementById('currOrderCouponInput').value = '';
  const cFb = document.getElementById('currCouponFeedback'); if (cFb) cFb.classList.add('hidden');

  const pmSelect = document.getElementById('currOrderPaymentMethod');
  if (currentCurrency === 'INR') pmSelect.value = 'PhonePe / GPay / Paytm';
  else if (currentCurrency === 'BDT') pmSelect.value = 'bKash / Nagad';
  else if (currentCurrency === 'USDT') pmSelect.value = 'Binance USDT';
  else pmSelect.value = 'Easypaisa';

  document.getElementById('currencyOrderModal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function setAdminMode(enabled) {
  isAdmin = enabled;
  if (enabled) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    trackStoreVisit();
  } else {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  }
  syncAdminUI();
  if (currentView === 'hub') renderHub();
  else renderGameAccounts();
}

document.addEventListener('DOMContentLoaded', () => {
  const avatar = document.getElementById('ownerAvatarNav');
  const avatarFallback = 'https://ui-avatars.com/api/?name=Ayaz+Aatish&background=ec4899&color=fff&bold=true';
  if (avatar) {
    avatar.addEventListener('error', () => {
      if (avatar.src !== avatarFallback) avatar.src = avatarFallback;
    });
  }
  const previewAvatar = document.getElementById('settingProfilePreview');
  if (previewAvatar) {
    previewAvatar.addEventListener('error', () => {
      if (previewAvatar.src !== avatarFallback) previewAvatar.src = avatarFallback;
    });
  }

  const currencyEl = document.getElementById('currencySelect');
  if (currencyEl) {
    if (!CURRENCY_RATES[currentCurrency]) currentCurrency = 'PKR';
    currencyEl.value = currentCurrency;
    currencyEl.addEventListener('change', (e) => {
      currentCurrency = e.target.value;
      localStorage.setItem(CURRENCY_KEY, currentCurrency);
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
    });

    if (!localStorage.getItem(CURRENCY_KEY)) {
      fetch('https://api.country.is/')
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data && data.country && !localStorage.getItem(CURRENCY_KEY)) {
            const detected = mapCountryToCurrency(data.country);
            if (detected !== currentCurrency) {
              currentCurrency = detected;
              currencyEl.value = currentCurrency;
              if (currentView === 'hub') renderHub();
              else renderGameAccounts();
            }
          }
        })
        .catch(() => {});
    }
  }

  trackStoreVisit();
  const handleHashRoute = () => {
    const hash = window.location.hash || '';
    if (hash === '#all') {
      openAllAccountsView(false);
    } else if (hash.startsWith('#game=')) {
      const gid = decodeURIComponent(hash.slice(6));
      openGameView(gid, false);
    } else if (hash.startsWith('#account=')) {
      const aid = decodeURIComponent(hash.slice(9));
      openHubView(false);
      setTimeout(() => openAccountDetailModal(aid), 120);
    } else {
      openHubView(false);
    }
  };
  window.addEventListener('hashchange', handleHashRoute);
  handleHashRoute();
  idbGetState().then(saved => {
    const norm = normalizeParsedState(saved);
    if (norm) {
      state = norm;
      handleHashRoute();
    }
  });

  document.getElementById('brandHomeBtn').addEventListener('click', () => openHubView(true));
  document.getElementById('backToGamesBtn').addEventListener('click', () => openHubView(true));
  document.getElementById('viewAllAccountsBtn').addEventListener('click', () => openAllAccountsView(true));
  document.getElementById('heroBrowseGamesBtn').addEventListener('click', () => {
    document.getElementById('gamesCatalogSection').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('globalSearchInput').addEventListener('input', renderHub);
  document.getElementById('accountSearchInput').addEventListener('input', renderGameAccounts);
  document.getElementById('accountStatusFilter').addEventListener('change', renderGameAccounts);
  document.getElementById('accountPriceFilter').addEventListener('change', renderGameAccounts);
  document.getElementById('accountSortSelect').addEventListener('change', renderGameAccounts);

  document.getElementById('closePromoBannerBtn').addEventListener('click', () => {
    sessionStorage.setItem(PROMO_CLOSED_KEY, '1');
    document.getElementById('promoBanner').classList.add('hidden');
  });
  document.getElementById('openCouponsBtn').addEventListener('click', () => {
    renderCouponsList();
    document.getElementById('couponsModal').classList.remove('hidden');
  });
  document.getElementById('couponForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!Array.isArray(state.coupons)) state.coupons = getDefaultCoupons();
    const code = document.getElementById('couponCodeInput').value.trim().toUpperCase().replace(/\s+/g, '');
    const type = document.getElementById('couponTypeInput').value;
    const value = Math.max(1, Number(document.getElementById('couponValueInput').value) || 0);
    const minPkr = Math.max(0, Number(document.getElementById('couponMinInput').value) || 0);
    if (!code) return;
    const existing = state.coupons.findIndex(c => String(c.code).toUpperCase() === code);
    if (existing !== -1) state.coupons[existing] = { code, type, value, minPkr, active: true };
    else state.coupons.unshift({ code, type, value, minPkr, active: true });
    saveState();
    document.getElementById('couponForm').reset();
    renderCouponsList();
    showToast(`Coupon ${code} saved!`);
  });
  document.getElementById('openCustomReqBtn').addEventListener('click', () => {
    const sel = document.getElementById('reqGameSelect');
    sel.innerHTML = state.games.map(g => `<option value="${escapeHtml(g.name)}">${escapeHtml(g.name)}</option>`).join('') + '<option value="Other Game">Other Game</option>';
    document.getElementById('customRequestForm').reset();
    document.getElementById('customRequestModal').classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  });
  document.getElementById('customRequestForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const g = document.getElementById('reqGameSelect').value;
    const b = document.getElementById('reqBudgetInput').value.trim();
    const d = document.getElementById('reqDetailsInput').value.trim();
    const pm = document.getElementById('reqPaymentInput').value;
    const msg = `Assalam o Alaikum! Custom Account Request:\n\nGame: ${g}\nBudget: ${b}\nRequirements: ${d}\nPayment Method: ${pm}`;
    window.open(buildWhatsappUrl(msg), '_blank', 'noopener,noreferrer');
    document.getElementById('customRequestModal').classList.add('hidden');
  });
  document.getElementById('shareStoreBtn').addEventListener('click', async () => {
    const shareData = { title: state.settings.storeName || 'Game Accounts Marketplace', text: 'Check out verified gaming accounts & top-ups!', url: window.location.origin + window.location.pathname };
    if (navigator.share) {
      try { await navigator.share(shareData); return; } catch (e) {}
    }
    navigator.clipboard?.writeText(shareData.url);
    showToast('Store link copied!');
  });
  document.getElementById('clearRecentBtn').addEventListener('click', () => {
    recentIds = [];
    saveArray(RECENT_KEY, recentIds);
    renderRecentlyViewed();
  });
  document.getElementById('openCompareBtn').addEventListener('click', openCompareModal);
  document.getElementById('clearCompareBtn').addEventListener('click', () => {
    compareIds = [];
    updateCompareBar();
    if (currentView === 'hub') renderHub();
    else renderGameAccounts();
  });
  document.getElementById('currApplyCouponBtn').addEventListener('click', () => {
    const code = document.getElementById('currOrderCouponInput').value.trim().toUpperCase();
    const fb = document.getElementById('currCouponFeedback');
    const check = findValidCoupon(code, 0);
    fb.classList.remove('hidden');
    if (check.valid) {
      fb.className = 'text-[11px] font-bold mt-1 text-emerald-600';
      fb.textContent = `✔ Valid! ${check.coupon.type === 'percent' ? check.coupon.value + '% OFF' : 'Rs. ' + check.coupon.value + ' PKR OFF'}`;
    } else {
      fb.className = 'text-[11px] font-bold mt-1 text-rose-600';
      fb.textContent = check.error;
    }
  });
  document.getElementById('openWishlistBtn').addEventListener('click', openWishlistModal);
  document.getElementById('openCartBtn').addEventListener('click', openCartModal);
  document.getElementById('openAnalyticsBtn').addEventListener('click', openAnalyticsModal);
  document.getElementById('mNavHome').addEventListener('click', () => openHubView(true));
  document.getElementById('mNavTopups').addEventListener('click', () => {
    if (currentView !== 'hub') openHubView(true);
    setTimeout(() => {
      const el = document.getElementById('currencyPacksSection');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  });
  document.getElementById('mNavAll').addEventListener('click', () => openAllAccountsView(true));
  document.getElementById('mNavCart').addEventListener('click', openCartModal);
  document.getElementById('addProofBtn').addEventListener('click', () => {
    tempProofImage = '';
    document.getElementById('proofForm').reset();
    document.getElementById('proofPreviewWrap').classList.add('hidden');
    document.getElementById('proofFormModal').classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  });

  document.getElementById('addGameBtnHero').addEventListener('click', () => openGameForm(null));
  document.getElementById('addAccountQuickBtn').addEventListener('click', () => openAccountForm(null, state.games[0]?.id));
  document.getElementById('addCurrencyQuickBtn').addEventListener('click', () => openCurrencyForm(null, state.games[0]?.id));
  document.getElementById('addCurrencySectionBtn').addEventListener('click', () => openCurrencyForm(null, state.games[0]?.id));
  document.getElementById('addAccountInGameBtn').addEventListener('click', () => openAccountForm(null, selectedGameId || state.games[0]?.id));
  document.getElementById('addCurrencyInGameBtn').addEventListener('click', () => openCurrencyForm(null, selectedGameId || state.games[0]?.id));
  document.getElementById('emptyAddAccountBtn').addEventListener('click', () => openAccountForm(null, selectedGameId || state.games[0]?.id));
  document.getElementById('editCurrentGameBtn').addEventListener('click', () => openGameForm(selectedGameId));

  document.getElementById('deleteCurrentGameBtn').addEventListener('click', () => {
    const g = state.games.find(x => x.id === selectedGameId);
    if (!g) return;
    openConfirm('Delete Game', `Delete "${g.name}" and all of its listed accounts?`, () => {
      state.games = state.games.filter(x => x.id !== g.id);
      state.accounts = state.accounts.filter(a => a.gameId !== g.id);
      saveState();
      openHubView();
      showToast(`${g.name} deleted`);
    });
  });

  // Hidden Admin Login Modal (Owner only)
  const openAdminLogin = () => {
    if (isAdmin) {
      document.getElementById('openSettingsBtn').click();
      return;
    }
    document.getElementById('adminPinInput').value = '';
    document.getElementById('adminPinError').classList.add('hidden');
    document.getElementById('adminLoginModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('adminPinInput').focus(), 80);
  };

  document.getElementById('secretAdminTrigger').addEventListener('click', openAdminLogin);
  let avatarTapCount = 0;
  let avatarTapTimer = null;
  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    avatarTapCount++;
    clearTimeout(avatarTapTimer);
    if (avatarTapCount >= 5) {
      avatarTapCount = 0;
      openAdminLogin();
    } else {
      avatarTapTimer = setTimeout(() => { avatarTapCount = 0; }, 1200);
    }
  });
  let lbTouchStartX = 0;
  const lbModalEl = document.getElementById('lightboxModal');
  lbModalEl.addEventListener('touchstart', (e) => {
    lbTouchStartX = e.changedTouches[0]?.screenX || 0;
  }, { passive: true });
  lbModalEl.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.screenX || 0) - lbTouchStartX;
    if (Math.abs(dx) > 45 && lightboxImages.length > 1) {
      if (dx < 0) document.getElementById('lightboxNextBtn').click();
      else document.getElementById('lightboxPrevBtn').click();
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      openAdminLogin();
    }
  });
  if (new URLSearchParams(window.location.search).get('admin') === '1' && !isAdmin) {
    openAdminLogin();
  }
  document.getElementById('logoutAdminBtn').addEventListener('click', () => {
    setAdminMode(false);
    showToast('Admin mode locked', 'info');
  });

  document.getElementById('adminLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const pin = document.getElementById('adminPinInput').value.trim();
    if (pin === ADMIN_PIN) {
      document.getElementById('adminLoginModal').classList.add('hidden');
      setAdminMode(true);
      showToast('Admin Mode Activated!');
    } else {
      document.getElementById('adminPinError').classList.remove('hidden');
    }
  });

  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    document.getElementById('settingStoreName').value = state.settings.storeName;
    document.getElementById('settingOwnerName').value = state.settings.ownerName;
    document.getElementById('settingWhatsapp').value = state.settings.whatsapp;
    document.getElementById('settingEmail').value = state.settings.email || '';
    document.getElementById('settingHours').value = state.settings.hours || '';
    document.getElementById('settingAddress').value = state.settings.address || 'Peshawar, Khyber Pakhtunkhwa, Pakistan';
    document.getElementById('settingDescription').value = state.settings.description || '';
    document.getElementById('settingPromoText').value = state.settings.promoText !== undefined ? state.settings.promoText : '🎉 Use code AYAZ10 for 10% OFF! Instant delivery • Google receipts included';
    tempProfilePic = state.settings.profilePic || 'images/profile/profile.jpg';
    document.getElementById('settingProfilePreview').src = tempProfilePic;
    updateStorageMeter();
    document.getElementById('settingsModal').classList.remove('hidden');
  });

  document.getElementById('exportDataJsBtn').addEventListener('click', () => {
    const coversMap = {};
    state.games.forEach(g => { coversMap[g.id] = g.cover; });
    const content = `const DEFAULT_COVERS = ${JSON.stringify(coversMap, null, 2)};\n\nfunction getDefaultState() {\n  return ${JSON.stringify(state, null, 2)};\n}\n`;
    const blob = new Blob([content], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.js';
    a.click();
    URL.revokeObjectURL(url);
    showToast('data.js downloaded! Replace js/data.js in your folder.');
  });

  document.getElementById('exportBackupBtn').addEventListener('click', () => {
    const jsonStr = JSON.stringify(state);
    const embeddedCount = (jsonStr.match(/data:image\//g) || []).length;
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayaz-marketplace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Backup saved! (${embeddedCount} embedded pic${embeddedCount === 1 ? '' : 's'})`);
  });

  document.getElementById('importBackupInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const norm = normalizeParsedState(parsed);
        if (norm) {
          state = norm;
          saveState();
          document.getElementById('settingsModal').classList.add('hidden');
          openHubView();
          showToast('Store backup restored!');
        } else {
          showToast('Invalid backup file format.', 'error');
        }
      } catch (err) {
        showToast('Could not parse JSON backup.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Lightbox controls
  document.getElementById('lightboxCloseBtn').addEventListener('click', closeLightbox);
  document.getElementById('lightboxPrevBtn').addEventListener('click', () => {
    lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
    updateLightboxView();
  });
  document.getElementById('lightboxNextBtn').addEventListener('click', () => {
    lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
    updateLightboxView();
  });
  document.addEventListener('keydown', (e) => {
    if (document.getElementById('lightboxModal').classList.contains('hidden')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') document.getElementById('lightboxPrevBtn').click();
    if (e.key === 'ArrowRight') document.getElementById('lightboxNextBtn').click();
  });

  // Global delegated click handlers
  document.body.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) {
      activeCategory = catBtn.dataset.cat;
      renderHub();
      return;
    }

    const addCartBtn = e.target.closest('[data-add-cart]');
    if (addCartBtn) {
      e.stopPropagation();
      addToCart(addCartBtn.dataset.addCart);
      return;
    }

    const rmCartBtn = e.target.closest('[data-remove-cart]');
    if (rmCartBtn) {
      removeFromCart(rmCartBtn.dataset.removeCart);
      return;
    }

    if (e.target.id === 'clearCartBtn') {
      cart = [];
      updateCartBadge();
      openCartModal();
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
      return;
    }

    const waOrderLink = e.target.closest('[data-wa-order]');
    if (waOrderLink) {
      analytics.orderClicks = (analytics.orderClicks || 0) + 1;
      saveAnalytics();
      return;
    }

    const wishBtn = e.target.closest('[data-toggle-wishlist]');
    if (wishBtn) {
      e.stopPropagation();
      const accId = wishBtn.dataset.toggleWishlist;
      if (wishlist.includes(accId)) {
        wishlist = wishlist.filter(id => id !== accId);
        showToast('Removed from saved list', 'info');
      } else {
        wishlist.push(accId);
        showToast('Saved to wishlist!');
      }
      saveArray(WISHLIST_KEY, wishlist);
      updateWishlistBadge();
      if (!document.getElementById('wishlistModal').classList.contains('hidden')) {
        openWishlistModal();
      }
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
      return;
    }

    if (e.target.id === 'clearWishlistBtn') {
      wishlist = [];
      saveArray(WISHLIST_KEY, wishlist);
      updateWishlistBadge();
      openWishlistModal();
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
      return;
    }

    if (e.target.id === 'clearOrderHistoryBtn') {
      orderHistory = [];
      saveArray(ORDERS_KEY, orderHistory);
      openCartModal();
      return;
    }

    const cmpBtn = e.target.closest('[data-toggle-compare]');
    if (cmpBtn) {
      e.stopPropagation();
      const cid = cmpBtn.dataset.toggleCompare;
      if (compareIds.includes(cid)) {
        compareIds = compareIds.filter(x => x !== cid);
      } else if (compareIds.length >= 3) {
        showToast('You can compare up to 3 accounts at once.', 'info');
      } else {
        compareIds.push(cid);
        showToast('Added to Compare!');
      }
      updateCompareBar();
      if (!document.getElementById('compareModal').classList.contains('hidden')) openCompareModal();
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
      return;
    }

    const toggleCouponBtn = e.target.closest('[data-toggle-coupon]');
    if (toggleCouponBtn) {
      const code = toggleCouponBtn.dataset.toggleCoupon;
      const c = (state.coupons || []).find(x => x.code === code);
      if (c) {
        c.active = c.active === false;
        saveState();
        renderCouponsList();
      }
      return;
    }

    const delCouponBtn = e.target.closest('[data-delete-coupon]');
    if (delCouponBtn) {
      const code = delCouponBtn.dataset.deleteCoupon;
      state.coupons = (state.coupons || []).filter(x => x.code !== code);
      saveState();
      renderCouponsList();
      showToast(`Coupon ${code} removed`);
      return;
    }

    const copyLinkBtn = e.target.closest('[data-copy-link]');
    if (copyLinkBtn) {
      const aid = copyLinkBtn.dataset.copyLink;
      const link = `${window.location.origin}${window.location.pathname}#account=${encodeURIComponent(aid)}`;
      navigator.clipboard?.writeText(link);
      showToast('Direct account link copied!');
      return;
    }

    const copyPostBtn = e.target.closest('[data-copy-post]');
    if (copyPostBtn) {
      const acc = state.accounts.find(a => a.id === copyPostBtn.dataset.copyPost);
      if (acc) {
        navigator.clipboard?.writeText(buildAccountShareText(acc));
        showToast('Formatted post copied for WhatsApp/FB!');
      }
      return;
    }

    const lbProofBtn = e.target.closest('[data-lightbox-proof]');
    if (lbProofBtn) {
      const proofs = state.proofs || [];
      if (proofs.length) {
        lightboxImages = proofs.map(p => sanitizeImageSrc(p.image)).filter(Boolean);
        lightboxIndex = Math.min(Number(lbProofBtn.dataset.lightboxProof) || 0, Math.max(0, lightboxImages.length - 1));
        lightboxTitle = proofs[lightboxIndex]?.caption || 'Delivery Proof';
        updateLightboxView();
        document.getElementById('lightboxModal').classList.remove('hidden');
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    const delProofBtn = e.target.closest('[data-delete-proof]');
    if (delProofBtn) {
      const pid = delProofBtn.dataset.deleteProof;
      openConfirm('Delete Proof', 'Remove this delivery proof screenshot?', () => {
        state.proofs = (state.proofs || []).filter(p => p.id !== pid);
        saveState();
        renderProofs();
        if (window.lucide) lucide.createIcons();
        showToast('Proof deleted');
      });
      return;
    }

    const copyBtn = e.target.closest('[data-copy-id]');
    if (copyBtn) {
      navigator.clipboard?.writeText(`#${copyBtn.dataset.copyId}`);
      showToast(`Copied #${copyBtn.dataset.copyId}`);
      return;
    }

    const viewAccBtn = e.target.closest('[data-view-account]');
    if (viewAccBtn) {
      document.getElementById('wishlistModal').classList.add('hidden');
      openAccountDetailModal(viewAccBtn.dataset.viewAccount);
      return;
    }

    const gameCard = e.target.closest('[data-open-game]');
    if (gameCard) {
      openGameView(gameCard.dataset.openGame);
      return;
    }

    const lbBtn = e.target.closest('[data-lightbox-acc]');
    if (lbBtn) {
      openLightbox(lbBtn.dataset.lightboxAcc, Number(lbBtn.dataset.lightboxIdx) || 0);
      return;
    }

    const toggleSoldBtn = e.target.closest('[data-toggle-sold]');
    if (toggleSoldBtn) {
      const acc = state.accounts.find(a => a.id === toggleSoldBtn.dataset.toggleSold);
      if (acc) {
        if (isAccountSoldOut(acc)) {
          acc.status = 'Available';
          acc.stock = Math.max(1, parseInt(acc.stock, 10) || 1);
        } else {
          acc.status = 'Sold';
          acc.stock = 0;
        }
        saveState();
        updateCartBadge();
        renderGameAccounts();
        showToast(`Marked as ${acc.status}`);
      }
      return;
    }

    const editAccBtn = e.target.closest('[data-edit-account]');
    if (editAccBtn) {
      openAccountForm(editAccBtn.dataset.editAccount);
      return;
    }

    const delAccBtn = e.target.closest('[data-delete-account]');
    if (delAccBtn) {
      const accId = delAccBtn.dataset.deleteAccount;
      openConfirm('Delete Account', `Remove account #${accId} from your store?`, () => {
        state.accounts = state.accounts.filter(a => a.id !== accId);
        saveState();
        updateCartBadge();
        renderGameAccounts();
        showToast('Account deleted');
      });
      return;
    }

    const togglePinBtn = e.target.closest('[data-toggle-pinned]');
    if (togglePinBtn) {
      const acc = state.accounts.find(a => a.id === togglePinBtn.dataset.togglePinned);
      if (acc) {
        acc.pinned = !acc.pinned;
        saveState();
        renderGameAccounts();
        showToast(acc.pinned ? 'Pinned to Top!' : 'Unpinned from Top', 'info');
      }
      return;
    }

    const moveAccUpBtn = e.target.closest('[data-move-acc-up]');
    if (moveAccUpBtn) {
      const id = moveAccUpBtn.dataset.moveAccUp;
      const idx = state.accounts.findIndex(a => a.id === id);
      if (idx > 0) {
        // Swap with previous account of the same game (or any if in All view)
        let prevIdx = idx - 1;
        if (currentView === 'game') {
          while (prevIdx >= 0 && state.accounts[prevIdx].gameId !== selectedGameId) prevIdx--;
        }
        if (prevIdx >= 0) {
          [state.accounts[prevIdx], state.accounts[idx]] = [state.accounts[idx], state.accounts[prevIdx]];
          saveState();
          renderGameAccounts();
        }
      }
      return;
    }

    const moveAccDownBtn = e.target.closest('[data-move-acc-down]');
    if (moveAccDownBtn) {
      const id = moveAccDownBtn.dataset.moveAccDown;
      const idx = state.accounts.findIndex(a => a.id === id);
      if (idx !== -1 && idx < state.accounts.length - 1) {
        let nextIdx = idx + 1;
        if (currentView === 'game') {
          while (nextIdx < state.accounts.length && state.accounts[nextIdx].gameId !== selectedGameId) nextIdx++;
        }
        if (nextIdx < state.accounts.length) {
          [state.accounts[idx], state.accounts[nextIdx]] = [state.accounts[nextIdx], state.accounts[idx]];
          saveState();
          renderGameAccounts();
        }
      }
      return;
    }

    const toggleFeatBtn = e.target.closest('[data-toggle-featured]');
    if (toggleFeatBtn) {
      const acc = state.accounts.find(a => a.id === toggleFeatBtn.dataset.toggleFeatured);
      if (acc) {
        acc.featured = !acc.featured;
        saveState();
        renderGameAccounts();
        showToast(acc.featured ? 'Featured on Home Page!' : 'Removed from Featured', 'info');
      }
      return;
    }

    const setCoverBtn = e.target.closest('[data-set-cover-pic]');
    if (setCoverBtn) {
      const idx = Number(setCoverBtn.dataset.setCoverPic);
      if (idx > 0 && idx < tempAccountImages.length) {
        const [picked] = tempAccountImages.splice(idx, 1);
        tempAccountImages.unshift(picked);
        renderAccountPicsPreview();
        showToast('Cover picture updated!');
      }
      return;
    }

    const moveLeftBtn = e.target.closest('[data-move-pic-left]');
    if (moveLeftBtn) {
      const idx = Number(moveLeftBtn.dataset.movePicLeft);
      if (idx > 0 && idx < tempAccountImages.length) {
        [tempAccountImages[idx - 1], tempAccountImages[idx]] = [tempAccountImages[idx], tempAccountImages[idx - 1]];
        renderAccountPicsPreview();
      }
      return;
    }

    const moveRightBtn = e.target.closest('[data-move-pic-right]');
    if (moveRightBtn) {
      const idx = Number(moveRightBtn.dataset.movePicRight);
      if (idx >= 0 && idx < tempAccountImages.length - 1) {
        [tempAccountImages[idx], tempAccountImages[idx + 1]] = [tempAccountImages[idx + 1], tempAccountImages[idx]];
        renderAccountPicsPreview();
      }
      return;
    }

    const removePicBtn = e.target.closest('[data-remove-temp-pic]');
    if (removePicBtn) {
      tempAccountImages.splice(Number(removePicBtn.dataset.removeTempPic), 1);
      renderAccountPicsPreview();
      return;
    }

    const orderCurrBtn = e.target.closest('[data-order-currency]');
    if (orderCurrBtn) {
      openCurrencyOrderModal(orderCurrBtn.dataset.orderCurrency, orderCurrBtn.dataset.tierValue || '');
      return;
    }

    const editCurrBtn = e.target.closest('[data-edit-currency]');
    if (editCurrBtn) {
      openCurrencyForm(editCurrBtn.dataset.editCurrency);
      return;
    }

    const delCurrBtn = e.target.closest('[data-delete-currency]');
    if (delCurrBtn) {
      const packId = delCurrBtn.dataset.deleteCurrency;
      openConfirm('Delete Currency Pack', 'Remove this currency price list from your store?', () => {
        state.currencyPacks = (state.currencyPacks || []).filter(p => p.id !== packId);
        saveState();
        if (currentView === 'hub') renderHub();
        else renderGameAccounts();
        showToast('Currency pack deleted');
      });
      return;
    }

    const lbCurrBtn = e.target.closest('[data-lightbox-currency]');
    if (lbCurrBtn) {
      const pack = (state.currencyPacks || []).find(p => p.id === lbCurrBtn.dataset.lightboxCurrency);
      if (pack) {
        const game = state.games.find(g => g.id === pack.gameId);
        const src = sanitizeImageSrc(pack.image) || (game ? game.cover : '');
        if (src) {
          lightboxImages = [src];
          lightboxIndex = 0;
          lightboxTitle = pack.title || 'Currency Price List';
          updateLightboxView();
          document.getElementById('lightboxModal').classList.remove('hidden');
          if (window.lucide) lucide.createIcons();
        }
      }
      return;
    }

    const closeModalBtn = e.target.closest('[data-close-modal]');
    if (closeModalBtn) {
      document.getElementById(closeModalBtn.dataset.closeModal).classList.add('hidden');
    }
  });

  document.getElementById('reversePicsOrderBtn').addEventListener('click', () => {
    if (tempAccountImages.length > 1) {
      tempAccountImages.reverse();
      renderAccountPicsPreview();
      showToast('Image order reversed!');
    }
  });

  document.getElementById('clearAllPicsBtn').addEventListener('click', () => {
    tempAccountImages = [];
    renderAccountPicsPreview();
    showToast('Cleared selected images', 'info');
  });

  document.getElementById('accPicsInput').addEventListener('change', async (e) => {
    let files = Array.from(e.target.files || []);
    if (!files.length) return;
    // Android Photo Picker often returns multi-selected files in reverse order
    if (files.length > 1 && /Android/i.test(navigator.userAgent)) {
      files = files.reverse();
    }
    for (const file of files) {
      try {
        const dataUrl = await compressImageFile(file);
        tempAccountImages.push(dataUrl);
      } catch (err) {
        showToast('Could not read one of the selected images.', 'error');
      }
    }
    renderAccountPicsPreview();
    e.target.value = '';
    showToast(`${files.length} screenshot(s) added!`);
  });

  document.getElementById('gameCoverInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      tempGameCover = await compressImageFile(file, 1000, 0.8);
      document.getElementById('gameCoverPreviewImg').src = tempGameCover;
      document.getElementById('gameCoverPreviewWrap').classList.remove('hidden');
      showToast('Cover image loaded!');
    } catch (err) {
      showToast('Failed to load cover image.', 'error');
    }
    e.target.value = '';
  });

  document.getElementById('accountForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('accEditId').value;
    const gameId = document.getElementById('accGameSelect').value;
    const game = state.games.find(g => g.id === gameId);
    const title = document.getElementById('accTitleInput').value.trim();
    const price = Number(document.getElementById('accPricePkrInput').value) || 0;
    const oldPricePkr = Math.max(0, Number(document.getElementById('accOldPricePkrInput').value) || 0);
    const priceInr = Number(document.getElementById('accPriceInrInput').value) || 0;
    const priceBdt = Number(document.getElementById('accPriceBdtInput').value) || 0;
    const priceUsdt = Number(document.getElementById('accPriceUsdInput').value) || 0;
    const prices = {
      PKR: price,
      ...(priceInr > 0 ? { INR: priceInr } : {}),
      ...(priceBdt > 0 ? { BDT: priceBdt } : {}),
      ...(priceUsdt > 0 ? { USDT: priceUsdt } : {})
    };
    const rank = document.getElementById('accRankInput').value.trim();
    const rawStock = Math.max(0, parseInt(document.getElementById('accStockInput').value, 10) || 0);
    let status = document.getElementById('accStatusInput').value;
    const stock = status === 'Sold' ? 0 : rawStock;
    if (stock === 0) status = 'Sold';
    const featured = document.getElementById('accFeaturedInput').checked;
    const pinned = document.getElementById('accPinnedInput').checked;
    const description = document.getElementById('accDescInput').value.trim();
    const tags = document.getElementById('accTagsInput').value.split(',').map(s => s.trim()).filter(Boolean);
    const images = tempAccountImages.length ? [...tempAccountImages] : [game ? game.cover : DEFAULT_COVERS.dc25];

    if (editId) {
      const idx = state.accounts.findIndex(a => a.id === editId);
      if (idx !== -1) {
        state.accounts[idx] = { ...state.accounts[idx], gameId, title, price, oldPricePkr, prices, stock, rank, status, featured, pinned, description, tags, images };
      }
      showToast('Account updated!');
    } else {
      const prefix = gameId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ACC';
      const newId = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      state.accounts.unshift({ id: newId, gameId, title, price, oldPricePkr, prices, stock, rank, status, featured, pinned, description, tags, images });
      showToast('New account added!');
    }

    saveState();
    document.getElementById('accountFormModal').classList.add('hidden');
    if (currentView === 'game' && selectedGameId === gameId) renderGameAccounts();
    else if (currentView === 'all') renderGameAccounts();
    else openGameView(gameId);
  });

  document.getElementById('gameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('gameEditId').value;
    const name = document.getElementById('gameNameInput').value.trim();
    const category = document.getElementById('gameCategoryInput').value;
    const platform = document.getElementById('gamePlatformInput').value.trim() || 'Android / iOS';
    const tagline = document.getElementById('gameTaglineInput').value.trim();
    const cover = tempGameCover || DEFAULT_COVERS.dc25;

    if (editId) {
      const idx = state.games.findIndex(g => g.id === editId);
      if (idx !== -1) {
        state.games[idx] = { ...state.games[idx], name, category, platform, tagline, cover };
      }
      showToast('Game updated!');
    } else {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';
      const uniqueId = state.games.some(g => g.id === slug) ? `${slug}-${Date.now().toString().slice(-4)}` : slug;
      state.games.push({ id: uniqueId, name, category, platform, tagline, cover });
      showToast(`${name} added!`);
    }

    saveState();
    document.getElementById('gameFormModal').classList.add('hidden');
    if (currentView === 'game' || currentView === 'all') renderGameAccounts();
    else renderHub();
  });

  document.getElementById('proofImageInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      tempProofImage = await compressImageFile(file, 900, 0.8);
      document.getElementById('proofPreviewImg').src = tempProofImage;
      document.getElementById('proofPreviewWrap').classList.remove('hidden');
      showToast('Proof screenshot loaded!');
    } catch (err) {
      showToast('Failed to load proof screenshot.', 'error');
    }
    e.target.value = '';
  });

  document.getElementById('proofForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!tempProofImage) {
      showToast('Please choose a proof screenshot first.', 'error');
      return;
    }
    if (!Array.isArray(state.proofs)) state.proofs = [];
    const caption = document.getElementById('proofCaptionInput').value.trim() || 'Verified Delivery';
    state.proofs.unshift({
      id: 'PRF-' + Date.now().toString().slice(-6),
      image: tempProofImage,
      caption
    });
    saveState();
    document.getElementById('proofFormModal').classList.add('hidden');
    renderProofs();
    if (window.lucide) lucide.createIcons();
    showToast('Delivery proof added!');
  });

  document.getElementById('currImageInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      tempCurrencyImage = await compressImageFile(file, 1000, 0.82);
      document.getElementById('currImagePreviewImg').src = tempCurrencyImage;
      document.getElementById('currImagePreviewWrap').classList.remove('hidden');
      showToast('Currency image loaded!');
    } catch (err) {
      showToast('Failed to load currency image.', 'error');
    }
    e.target.value = '';
  });

  document.getElementById('currencyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!Array.isArray(state.currencyPacks)) state.currencyPacks = [];
    const editId = document.getElementById('currEditId').value;
    const gameId = document.getElementById('currGameSelect').value;
    const game = state.games.find(g => g.id === gameId);
    const title = document.getElementById('currTitleInput').value.trim();
    const currencyType = document.getElementById('currTypeInput').value.trim();
    const startingPricePkr = Math.max(0, Number(document.getElementById('currPricePkrInput').value) || 0);
    const badge = document.getElementById('currBadgeInput').value.trim();
    const description = document.getElementById('currDescInput').value.trim();
    const image = tempCurrencyImage || (game ? game.cover : (DEFAULT_COVERS['dream-cricket'] || ''));

    if (editId) {
      const idx = state.currencyPacks.findIndex(p => p.id === editId);
      if (idx !== -1) {
        state.currencyPacks[idx] = { ...state.currencyPacks[idx], gameId, title, currencyType, startingPricePkr, badge, description, image };
      }
      showToast('Currency pack updated!');
    } else {
      const prefix = gameId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CURR';
      const newId = `CURR-${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      state.currencyPacks.unshift({ id: newId, gameId, title, currencyType, startingPricePkr, badge, description, image });
      showToast('Currency pack added!');
    }

    saveState();
    document.getElementById('currencyFormModal').classList.add('hidden');
    if (currentView === 'hub') renderHub();
    else renderGameAccounts();
  });

  document.getElementById('currencyOrderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const packId = document.getElementById('currOrderPackId').value;
    const pack = (state.currencyPacks || []).find(p => p.id === packId);
    if (!pack) return;
    const game = state.games.find(g => g.id === pack.gameId);
    const tier = document.getElementById('currOrderTierInput').value.trim();
    const accountId = document.getElementById('currOrderAccountInput').value.trim();
    const buyer = document.getElementById('currOrderBuyerName').value.trim() || 'Customer';
    const payment = document.getElementById('currOrderPaymentMethod').value;

    analytics.orderClicks = (analytics.orderClicks || 0) + 1;
    saveAnalytics();

    const rawCoupon = document.getElementById('currOrderCouponInput').value.trim().toUpperCase();
    const cCheck = rawCoupon ? findValidCoupon(rawCoupon, 0) : { valid: false };
    const couponLine = cCheck.valid ? `\nCoupon Code: ${cCheck.coupon.code} (${cCheck.coupon.type === 'percent' ? cCheck.coupon.value + '% OFF' : 'Rs. ' + cCheck.coupon.value + ' PKR OFF'})` : '';
    saveOrderRecord({
      id: 'TOP-' + Math.floor(1000 + Math.random() * 9000),
      date: new Date().toLocaleDateString(),
      summary: `Top-Up: ${tier || pack.currencyType}`,
      total: cCheck.valid ? `Coupon ${cCheck.coupon.code}` : 'Top-Up'
    });
    const msg = `Assalam o Alaikum! I want to order In-Game Currency Top-Up for my own account:\n\nGame: ${game ? game.name : pack.gameId}\nPack: ${pack.title}\nPackage Wanted: ${tier}\nMy Game ID / Email: ${accountId}\nBuyer Name: ${buyer}\nPayment Method: ${payment}${couponLine}`;
    window.open(buildWhatsappUrl(msg), '_blank', 'noopener,noreferrer');
    document.getElementById('currencyOrderModal').classList.add('hidden');
  });

  document.getElementById('settingProfileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      tempProfilePic = await compressImageFile(file, 400, 0.85);
      document.getElementById('settingProfilePreview').src = tempProfilePic;
      showToast('Profile photo loaded!');
    } catch (err) {
      showToast('Failed to load profile photo.', 'error');
    }
    e.target.value = '';
  });

  document.getElementById('resetProfilePicBtn').addEventListener('click', () => {
    tempProfilePic = 'images/profile/profile.jpg';
    document.getElementById('settingProfilePreview').src = tempProfilePic;
    showToast('Profile photo reset to default', 'info');
  });

  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings.storeName = document.getElementById('settingStoreName').value.trim() || 'Ayaz Aatish Marketplace';
    state.settings.ownerName = document.getElementById('settingOwnerName').value.trim() || 'Ayaz Aatish';
    state.settings.whatsapp = document.getElementById('settingWhatsapp').value.trim() || '+923268878899';
    state.settings.email = document.getElementById('settingEmail').value.trim() || 'ayazaatish.aa@gmail.com';
    state.settings.hours = document.getElementById('settingHours').value.trim() || '10:00 AM - 2:00 AM (PKT)';
    state.settings.address = document.getElementById('settingAddress').value.trim() || 'Peshawar, Khyber Pakhtunkhwa, Pakistan';
    state.settings.description = document.getElementById('settingDescription').value.trim() || state.settings.description;
    state.settings.promoText = document.getElementById('settingPromoText').value.trim();
    state.settings.profilePic = tempProfilePic || 'images/profile/profile.jpg';
    saveState();
    syncBranding();
    if (currentView === 'game' || currentView === 'all') renderGameAccounts();
    document.getElementById('settingsModal').classList.add('hidden');
    showToast('Store settings saved!');
  });

  document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
    openConfirm('Reset Store Data', 'Restore all default games and accounts? Any unsaved custom edits will be replaced.', () => {
      state = getDefaultState();
      saveState();
      document.getElementById('settingsModal').classList.add('hidden');
      openHubView();
      showToast('Store reset to defaults');
    });
  });

  document.getElementById('confirmCancelBtn').addEventListener('click', () => {
    document.getElementById('confirmModal').classList.add('hidden');
    confirmCallback = null;
  });

  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    document.getElementById('confirmModal').classList.add('hidden');
    if (typeof confirmCallback === 'function') confirmCallback();
    confirmCallback = null;
  });
});


// === v12: Buyer Reviews, Search Jump, Copy ID & Back-to-Top ===
const REVIEWS_KEY = 'ayaz_marketplace_reviews_v1';
const DEFAULT_REVIEWS = [
  { id: 'rev-1', name: 'Usman K.', game: 'Dream Cricket 26', rating: 5, text: 'Fast delivery on WhatsApp! Account details received right after Easypaisa payment and everything matched the screenshots.', date: 'Verified Buyer' },
  { id: 'rev-2', name: 'Bilal A.', game: 'Hill Climb Racing 2', rating: 5, text: 'Trusted seller. Bought HCR2 account with 14000+ garage power — smooth transfer and zero issues.', date: 'Verified Buyer' },
  { id: 'rev-3', name: 'Arjun M.', game: 'Dream Cricket Gems', rating: 5, text: 'Best prices for gems top-up. Paid via G Pay and got my order quickly with receipt.', date: 'Verified Buyer' }
];

function loadReviews() {
  try {
    const raw = localStorage.getItem(REVIEWS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (e) {}
  return DEFAULT_REVIEWS.slice();
}

let buyerReviews = loadReviews();

function saveReviews() {
  try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(buyerReviews)); } catch (e) {}
}

function renderReviews() {
  const grid = document.getElementById('reviewsGrid');
  if (!grid) return;
  const avgEl = document.getElementById('reviewsAvgBadge');
  if (avgEl && buyerReviews.length) {
    const avg = (buyerReviews.reduce((s, r) => s + Number(r.rating || 5), 0) / buyerReviews.length).toFixed(1);
    avgEl.textContent = `${avg} ★ Rating (${buyerReviews.length})`;
  }
  grid.innerHTML = buyerReviews.map(r => {
    const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating || 5))));
    return `
      <article class="rounded-3xl bg-white border border-pink-100 p-5 shadow-sm flex flex-col justify-between gap-3">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-amber-400 text-sm tracking-wide font-bold">${stars}</span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">${escapeHtml(r.date || 'Verified Buyer')}</span>
          </div>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">“${escapeHtml(r.text)}”</p>
        </div>
        <div class="flex items-center justify-between pt-2.5 border-t border-pink-50">
          <div>
            <div class="text-xs font-extrabold text-slate-800">${escapeHtml(r.name)}</div>
            <div class="text-[10px] font-semibold text-pink-600">${escapeHtml(r.game || 'Game Account')}</div>
          </div>
          ${isAdmin ? `<button type="button" data-delete-review="${escapeHtml(r.id)}" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="Delete Review"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
        </div>
      </article>
    `;
  }).join('');
  if (window.lucide) lucide.createIcons();
}

function updateGlobalSearchJump() {
  const input = document.getElementById('globalSearchInput');
  const wrap = document.getElementById('globalSearchJumpWrap');
  const text = document.getElementById('globalSearchJumpText');
  if (!input || !wrap || !text) return;
  const q = input.value.trim();
  if (!q) {
    wrap.classList.add('hidden');
    return;
  }
  const ql = q.toLowerCase();
  const matches = state.accounts.filter(a =>
    (a.id || '').toLowerCase().includes(ql) ||
    (a.title || '').toLowerCase().includes(ql) ||
    (a.rank || '').toLowerCase().includes(ql) ||
    (a.description || '').toLowerCase().includes(ql) ||
    (a.tags || []).some(t => String(t).toLowerCase().includes(ql))
  );
  text.textContent = `Found ${matches.length} account${matches.length === 1 ? '' : 's'} matching "${q}"`;
  wrap.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const copyBtn = e.target.closest('[data-copy-id]');
  if (copyBtn) {
    e.stopPropagation();
    const id = copyBtn.getAttribute('data-copy-id');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('#' + id).then(() => showToast(`Copied #${id}!`)).catch(() => showToast('#' + id));
    } else {
      showToast(`Account ID: #${id}`);
    }
    return;
  }
  const delRev = e.target.closest('[data-delete-review]');
  if (delRev && isAdmin) {
    const id = delRev.getAttribute('data-delete-review');
    buyerReviews = buyerReviews.filter(r => r.id !== id);
    saveReviews();
    renderReviews();
    showToast('Review deleted.');
  }
});

document.addEventListener('DOMContentLoaded', () => {
  renderReviews();

  const gs = document.getElementById('globalSearchInput');
  if (gs) gs.addEventListener('input', updateGlobalSearchJump);

  const gsJump = document.getElementById('globalSearchJumpBtn');
  if (gsJump && gs) {
    gsJump.addEventListener('click', () => {
      const q = gs.value.trim();
      openGameView('__ALL__');
      const accSearch = document.getElementById('accountSearchInput');
      if (accSearch) {
        accSearch.value = q;
        renderGameDetail();
      }
    });
  }

  const openRevBtn = document.getElementById('openReviewModalBtn');
  const revModal = document.getElementById('reviewModal');
  if (openRevBtn && revModal) {
    openRevBtn.addEventListener('click', () => {
      revModal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
  }

  const revForm = document.getElementById('reviewForm');
  if (revForm) {
    revForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('reviewNameInput').value.trim();
      const game = document.getElementById('reviewGameInput').value.trim() || 'Game Account';
      const rating = Number(document.getElementById('reviewRatingInput').value || 5);
      const text = document.getElementById('reviewTextInput').value.trim();
      if (!name || !text) return;
      buyerReviews.unshift({ id: 'rev-' + Date.now(), name, game, rating, text, date: 'New Review' });
      saveReviews();
      renderReviews();
      revForm.reset();
      if (revModal) revModal.classList.add('hidden');
      showToast('Thank you for your review!');
      const waMsg = `Assalam o Alaikum! New Store Review:
Name: ${name}
Game: ${game}
Rating: ${rating}/5
Review: ${text}`;
      window.open(buildWhatsappUrl(waMsg), '_blank', 'noopener,noreferrer');
    });
  }

  const topBtn = document.getElementById('backToTopBtn');
  if (topBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 450) topBtn.classList.remove('hidden');
      else topBtn.classList.add('hidden');
    }, { passive: true });
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
});


// === v13: Daraz / Temu / Amazon Style Flash Deals, Order Tracker & Vault Console ===
const VAULT_API_KEY = 'ayaz_vault_api_url_v1';
const ORDER_STATUSES_KEY = 'ayaz_order_statuses_v1';

function getVaultApiUrl() {
  try { return (localStorage.getItem(VAULT_API_KEY) || '').trim(); } catch (e) { return ''; }
}

function loadOrderMeta() {
  try { return JSON.parse(localStorage.getItem(ORDER_STATUSES_KEY) || '{}') || {}; } catch (e) { return {}; }
}

function saveOrderMeta(meta) {
  try { localStorage.setItem(ORDER_STATUSES_KEY, JSON.stringify(meta)); } catch (e) {}
}

let currentProofPreviewDataUrl = '';
let activeTrackedOrderId = '';

function startFlashCountdown() {
  const el = document.getElementById('flashCountdown');
  if (!el) return;
  const getEndTime = () => {
    const now = new Date();
    const next = new Date(now);
    next.setHours(Math.ceil((now.getHours() + 0.01) / 6) * 6, 0, 0, 0);
    if (next <= now) next.setHours(next.getHours() + 6);
    return next.getTime();
  };
  let target = getEndTime();
  const tick = () => {
    let diff = Math.max(0, target - Date.now());
    if (diff === 0) target = getEndTime();
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    el.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };
  tick();
  setInterval(tick, 1000);
}

function renderFlashDeals() {
  const section = document.getElementById('flashDealsSection');
  const grid = document.getElementById('flashDealsGrid');
  if (!section || !grid) return;
  const avail = state.accounts.filter(a => !isAccountSoldOut(a));
  const onSale = avail.filter(a => getSaleInfo(a).onSale);
  const picks = (onSale.length ? onSale : avail).slice(0, 3);
  if (!picks.length) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  grid.innerHTML = picks.map(acc => {
    const game = state.games.find(g => g.id === acc.gameId);
    const gName = game ? game.name : 'Game';
    const fbCover = game ? game.cover : '';
    const pic = (acc.images && acc.images.length) ? acc.images[0] : fbCover;
    const sale = getSaleInfo(acc);
    const stock = getAccountStock(acc);
    return `
      <article data-view-account="${escapeHtml(acc.id)}" class="cursor-pointer rounded-2xl bg-white text-slate-800 p-3 flex items-center gap-3 shadow-md hover:shadow-xl transition-all hover:-translate-y-0.5">
        <div class="relative w-20 h-20 rounded-xl overflow-hidden bg-pink-50 shrink-0">
          <img src="${escapeHtml(normalizeGitHubMediaPath(pic))}" data-fallback="${escapeHtml(normalizeGitHubMediaPath(fbCover))}" loading="lazy" alt="${escapeHtml(acc.title)}" class="w-full h-full object-cover" />
          ${sale.onSale ? `<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">-${sale.pct}%</span>` : '<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black">HOT</span>'}
        </div>
        <div class="min-w-0 flex-1 space-y-1">
          <div class="text-[10px] font-bold text-pink-600 truncate">${escapeHtml(gName)} • #${escapeHtml(acc.id)}</div>
          <h3 class="text-xs sm:text-sm font-extrabold text-slate-800 line-clamp-1">${escapeHtml(acc.title)}</h3>
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-black text-rose-600">${formatAccountPrice(acc, true)}</span>
            <span class="px-2 py-0.5 rounded-full bg-pink-50 text-pink-700 text-[10px] font-bold">Left: ${stock}</span>
          </div>
        </div>
      </article>
    `;
  }).join('');
  attachImageFallbacks(grid);
}

function getOrderStageIndex(status) {
  if (status === 'delivered') return 3;
  if (status === 'approved') return 2;
  if (status === 'proof_sent') return 1;
  return 0;
}

function renderTrackOrderResult(orderIdRaw) {
  const wrap = document.getElementById('trackOrderResult');
  if (!wrap) return;
  const orderId = String(orderIdRaw || '').trim().toUpperCase();
  const metaAll = loadOrderMeta();
  const rec = (typeof orderHistory !== 'undefined' ? orderHistory : []).find(o => String(o.orderId || o.id || '').toUpperCase() === orderId);
  const meta = metaAll[orderId] || {};

  if (!orderId) {
    const recent = (typeof orderHistory !== 'undefined' ? orderHistory : []).slice(0, 4);
    wrap.innerHTML = recent.length
      ? `<div class="space-y-1.5"><div class="text-[11px] font-bold text-slate-500">Your Recent Orders on this device:</div><div class="flex flex-wrap gap-1.5">${recent.map(o => {
          const oid = String(o.orderId || o.id || '');
          return `<button type="button" data-pick-track="${escapeHtml(oid)}" class="px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-[11px] font-mono font-bold">${escapeHtml(oid)}</button>`;
        }).join('')}</div></div>`
      : '<div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500 text-center">Place an order from the Cart or enter your Order ID above to track delivery.</div>';
    return;
  }

  activeTrackedOrderId = orderId;
  const status = meta.status || (rec ? 'placed' : 'proof_sent');
  const stageIdx = getOrderStageIndex(status);
  const steps = ['Order Placed', 'Proof Sent', 'Confirming', 'Delivered'];
  const statusLabel = status === 'delivered' ? 'Delivered' : status === 'approved' ? 'Approved — Ready to Deliver' : status === 'proof_sent' ? 'Waiting for Seller Confirmation' : 'Awaiting Payment Screenshot';
  const vaultUrl = getVaultApiUrl();

  wrap.innerHTML = `
    <div class="rounded-2xl bg-white border border-pink-200 p-4 space-y-3 shadow-sm">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-xs font-black text-slate-800">${escapeHtml(orderId)}</span>
        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold ${status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : status === 'approved' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'}">${statusLabel}</span>
      </div>
      <div class="grid grid-cols-4 gap-1.5 pt-1">
        ${steps.map((lbl, i) => `
          <div class="flex flex-col items-center text-center gap-1">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${i <= stageIdx ? 'bg-pink-500 text-white' : 'bg-slate-100 text-slate-400'}">${i <= stageIdx ? '✓' : i + 1}</div>
            <span class="text-[9px] font-bold ${i <= stageIdx ? 'text-pink-600' : 'text-slate-400'} leading-tight">${lbl}</span>
          </div>
        `).join('')}
      </div>
      <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 space-y-1">
        <div class="font-extrabold text-slate-800 flex items-center gap-1.5"><i data-lucide="lock" class="w-3.5 h-3.5 text-pink-500"></i> Private WhatsApp Delivery</div>
        ${status === 'delivered'
          ? `<p class="text-emerald-700 font-semibold">${vaultUrl ? 'Payment verified! Check your WhatsApp chat with Ayaz Aatish for private delivery.' : 'Seller marked this order Delivered — check your WhatsApp chat with Ayaz Aatish for your Gmail & password.'}</p>`
          : `<p>Once Ayaz Aatish confirms your payment screenshot on WhatsApp, your account details will be sent privately.</p>`}
      </div>
    </div>
  `;
  if (window.lucide) lucide.createIcons();
}

function renderAdminOrdersConsole() {
  const listEl = document.getElementById('adminOrdersList');
  const urlInput = document.getElementById('vaultApiUrlInput');
  const statusEl = document.getElementById('vaultApiStatus');
  if (urlInput) urlInput.value = getVaultApiUrl();
  if (statusEl) {
    statusEl.textContent = getVaultApiUrl()
      ? '✔ Vault API URL saved on this device.'
      : 'Safe WhatsApp delivery active.';
  }
  if (!listEl) return;
  const metaAll = loadOrderMeta();
  const orders = (typeof orderHistory !== 'undefined' ? orderHistory : []);
  if (!orders.length) {
    listEl.innerHTML = '<div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500 text-center">No orders stored on this device yet.</div>';
    return;
  }
  listEl.innerHTML = orders.map(o => {
    const oid = String(o.orderId || o.id || 'ORD');
    const st = (metaAll[oid] && metaAll[oid].status) || 'placed';
    return `
      <div class="rounded-2xl bg-white border border-pink-100 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5 min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-black text-slate-800">${escapeHtml(oid)}</span>
            <span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${st === 'delivered' ? 'bg-emerald-100 text-emerald-700' : st === 'approved' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'}">${escapeHtml(st.replace('_', ' '))}</span>
          </div>
          <div class="text-[11px] text-slate-600 truncate">${escapeHtml(o.buyer || 'Customer')} • ${escapeHtml(o.method || '')} • ${escapeHtml(o.total || '')}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-admin-order-status="approved" data-order-id="${escapeHtml(oid)}" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-[10px] font-bold">Approve</button>
          <button type="button" data-admin-order-status="delivered" data-order-id="${escapeHtml(oid)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold">Deliver</button>
        </div>
      </div>
    `;
  }).join('');
}

document.addEventListener('click', (e) => {
  const pickTrack = e.target.closest('[data-pick-track]');
  if (pickTrack) {
    const oid = pickTrack.getAttribute('data-pick-track');
    const inp = document.getElementById('trackOrderInput');
    if (inp) inp.value = oid;
    renderTrackOrderResult(oid);
    return;
  }
  const stBtn = e.target.closest('[data-admin-order-status]');
  if (stBtn && isAdmin) {
    const oid = stBtn.getAttribute('data-order-id');
    const st = stBtn.getAttribute('data-admin-order-status');
    const metaAll = loadOrderMeta();
    metaAll[oid] = { ...(metaAll[oid] || {}), status: st, updatedAt: Date.now() };
    saveOrderMeta(metaAll);
    renderAdminOrdersConsole();
    showToast(`Order ${oid} marked ${st}!`);
  }
});

document.addEventListener('DOMContentLoaded', () => {
  startFlashCountdown();
  renderFlashDeals();

  const openTrack = document.getElementById('openTrackOrderBtn');
  const trackModal = document.getElementById('trackOrderModal');
  if (openTrack && trackModal) {
    openTrack.addEventListener('click', () => {
      renderTrackOrderResult('');
      trackModal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
  }

  const lookupBtn = document.getElementById('trackOrderLookupBtn');
  if (lookupBtn) {
    lookupBtn.addEventListener('click', () => {
      const oid = document.getElementById('trackOrderInput').value.trim();
      renderTrackOrderResult(oid);
    });
  }

  const proofInput = document.getElementById('proofOrderFileInput');
  if (proofInput) {
    proofInput.addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        currentProofPreviewDataUrl = String(reader.result || '');
        const img = document.getElementById('proofOrderPreviewImg');
        const wrap = document.getElementById('proofOrderPreviewWrap');
        if (img) img.src = currentProofPreviewDataUrl;
        if (wrap) wrap.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    });
  }

  const notifyWaBtn = document.getElementById('submitProofWaBtn');
  if (notifyWaBtn) {
    notifyWaBtn.addEventListener('click', () => {
      const oid = (document.getElementById('trackOrderInput').value.trim() || activeTrackedOrderId || 'NEW-ORDER').toUpperCase();
      const metaAll = loadOrderMeta();
      metaAll[oid] = { ...(metaAll[oid] || {}), status: 'proof_sent', updatedAt: Date.now() };
      saveOrderMeta(metaAll);
      renderTrackOrderResult(oid);
      const msg = `Assalam o Alaikum! Payment proof ready for verification.
Order ID: ${oid}
I have uploaded my payment screenshot — I am attaching it below now for fast confirmation and Gmail/password delivery.`;
      window.open(buildWhatsappUrl(msg), '_blank', 'noopener,noreferrer');
      showToast('Opening WhatsApp — attach your screenshot to send!');
    });
  }

  const openAdminOrders = document.getElementById('openAdminOrdersBtn');
  const adminOrdersModal = document.getElementById('adminOrdersModal');
  if (openAdminOrders && adminOrdersModal) {
    openAdminOrders.addEventListener('click', () => {
      if (!isAdmin) return;
      renderAdminOrdersConsole();
      adminOrdersModal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
  }

  const saveVaultBtn = document.getElementById('saveVaultApiBtn');
  if (saveVaultBtn) {
    saveVaultBtn.addEventListener('click', () => {
      const val = document.getElementById('vaultApiUrlInput').value.trim();
      try { localStorage.setItem(VAULT_API_KEY, val); } catch (e) {}
      renderAdminOrdersConsole();
      showToast('Vault API URL saved!');
    });
  }

  const clearAdminOrdersBtn = document.getElementById('clearAdminOrdersBtn');
  if (clearAdminOrdersBtn) {
    clearAdminOrdersBtn.addEventListener('click', () => {
      if (typeof orderHistory !== 'undefined') orderHistory = [];
      try { localStorage.removeItem(ORDERS_KEY); } catch (e) {}
      saveOrderMeta({});
      renderAdminOrdersConsole();
      showToast('Order queue cleared.');
    });
  }
});


// === v14: Budget Chips, Grid/List View Toggle, Quick Coupon Tap & Payments Modal ===
let currentViewMode = 'grid';

document.addEventListener('click', (e) => {
  const qc = e.target.closest('[data-quick-coupon]');
  if (qc) {
    const code = qc.getAttribute('data-quick-coupon');
    const inp = document.getElementById('cartCouponInput');
    const btn = document.getElementById('cartApplyCouponBtn');
    if (inp && btn) {
      inp.value = code;
      btn.click();
    }
    return;
  }
  const bc = e.target.closest('[data-budget-chip]');
  if (bc) {
    const mode = bc.getAttribute('data-budget-chip');
    document.querySelectorAll('.budget-chip').forEach(el => {
      el.classList.remove('bg-pink-500', 'text-white');
      el.classList.add('bg-white', 'border', 'border-pink-200', 'text-slate-600');
    });
    bc.classList.add('bg-pink-500', 'text-white');
    bc.classList.remove('bg-white', 'border', 'border-pink-200', 'text-slate-600');
    const pf = document.getElementById('accountPriceFilter');
    if (pf) {
      if (mode === 'all') pf.value = 'all';
      else if (mode === 'under5k') pf.value = '0-5000';
      else if (mode === '5k15k') pf.value = '5000-15000';
      else if (mode === '15kplus') pf.value = '15000-999999';
      renderGameDetail();
    }
    return;
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const openPay = document.getElementById('openPaymentsBtn');
  const payModal = document.getElementById('paymentInfoModal');
  if (openPay && payModal) {
    openPay.addEventListener('click', () => {
      payModal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
  }

  const gridBtn = document.getElementById('viewModeGridBtn');
  const listBtn = document.getElementById('viewModeListBtn');
  const applyViewMode = (mode) => {
    currentViewMode = mode;
    const grid = document.getElementById('accountsGrid');
    if (grid) {
      if (mode === 'list') {
        grid.classList.remove('md:grid-cols-2', 'xl:grid-cols-3');
        grid.classList.add('grid-cols-1');
      } else {
        grid.classList.add('md:grid-cols-2', 'xl:grid-cols-3');
      }
    }
    if (gridBtn && listBtn) {
      gridBtn.className = mode === 'grid' ? 'px-2.5 py-1 rounded-lg bg-pink-500 text-white text-[11px] font-bold' : 'px-2.5 py-1 rounded-lg text-slate-500 hover:bg-pink-50 text-[11px] font-bold';
      listBtn.className = mode === 'list' ? 'px-2.5 py-1 rounded-lg bg-pink-500 text-white text-[11px] font-bold' : 'px-2.5 py-1 rounded-lg text-slate-500 hover:bg-pink-50 text-[11px] font-bold';
    }
  };
  if (gridBtn) gridBtn.addEventListener('click', () => applyViewMode('grid'));
  if (listBtn) listBtn.addEventListener('click', () => applyViewMode('list'));
});
