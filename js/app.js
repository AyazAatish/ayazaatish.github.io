const STORAGE_KEY = 'ayaz_game_marketplace_v3';
const WISHLIST_KEY = 'ayaz_game_wishlist_v1';
const ADMIN_SESSION_KEY = 'ayaz_admin_session_v1';
const ADMIN_PIN = '5513744';

let state = loadState();
let wishlist = loadWishlist();
let isAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
let currentView = 'hub'; // 'hub' | 'game' | 'all'
let selectedGameId = null;
let activeCategory = 'All';
let tempAccountImages = [];
let tempGameCover = '';
let tempProfilePic = '';
let confirmCallback = null;
let lightboxImages = [];
let lightboxIndex = 0;
let lightboxTitle = '';

function loadState() {
  try {
    // Migrate from v1 if present
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('ayaz_game_marketplace_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.games) && Array.isArray(parsed.accounts)) {
        const defaults = getDefaultState();
        return {
          settings: { ...defaults.settings, ...(parsed.settings || {}) },
          games: parsed.games,
          accounts: parsed.accounts
        };
      }
    }
  } catch (e) {}
  return getDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateStorageMeter();
  } catch (e) {
    showToast('Storage almost full — use fewer or smaller images, or export a backup.', 'error');
  }
}

function loadWishlist() {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveWishlist() {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  } catch (e) {}
  updateWishlistBadge();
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

function formatPrice(num) {
  const n = Number(num) || 0;
  return 'Rs. ' + n.toLocaleString('en-PK');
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
}

function syncBranding() {
  const title = state.settings.storeName || 'Ayaz Aatish Marketplace';
  const owner = state.settings.ownerName || 'Ayaz Aatish';
  const phone = state.settings.whatsapp || '+923268878899';
  const email = state.settings.email || 'ayazaatish.aa@gmail.com';
  const hours = state.settings.hours || '10:00 AM - 2:00 AM (PKT)';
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
  setHref('headerWhatsappLink', waLink);
  setHref('footerWhatsappLink', waLink);

  const avatar = document.getElementById('ownerAvatarNav');
  if (avatar) {
    avatar.src = state.settings.profilePic || 'images/profile/profile.jpg';
  }
}

function updateWishlistBadge() {
  // Prune IDs that no longer exist
  wishlist = wishlist.filter(id => state.accounts.some(a => a.id === id));
  const badge = document.getElementById('wishlistCountBadge');
  if (!badge) return;
  badge.textContent = wishlist.length;
  badge.classList.toggle('hidden', wishlist.length === 0);
}

function updateStorageMeter() {
  const el = document.getElementById('storageUsageText');
  if (!el) return;
  try {
    const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
    const kb = (bytes / 1024).toFixed(1);
    el.textContent = `${kb} KB used in browser storage`;
  } catch (e) {
    el.textContent = '';
  }
}

function renderHub() {
  syncBranding();
  syncAdminUI();
  updateWishlistBadge();

  const searchEl = document.getElementById('globalSearchInput');
  const searchQ = searchEl ? searchEl.value.trim().toLowerCase() : '';

  const availAccounts = state.accounts.filter(a => a.status === 'Available');
  const soldAccounts = state.accounts.filter(a => a.status === 'Sold');

  document.getElementById('statGamesCount').textContent = state.games.length;
  document.getElementById('statAccountsCount').textContent = availAccounts.length;
  document.getElementById('statSoldCount').textContent = soldAccounts.length;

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
      const availAccs = gameAccs.filter(a => a.status === 'Available');
      const minPrice = availAccs.length
        ? Math.min(...availAccs.map(a => Number(a.price) || 0))
        : (gameAccs.length ? Math.min(...gameAccs.map(a => Number(a.price) || 0)) : 0);

      return `
        <article data-open-game="${escapeHtml(game.id)}" class="group cursor-pointer rounded-3xl bg-white border border-pink-100 overflow-hidden card-glow flex flex-col shadow-sm">
          <div class="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-pink-100 to-rose-50">
            <img src="${escapeHtml(game.cover)}" data-cover-fallback="${escapeHtml(game.name)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
                <span class="text-base font-extrabold text-slate-800">${gameAccs.length ? formatPrice(minPrice) + ' <span class="text-xs font-semibold text-pink-500">PKR</span>' : 'Coming Soon'}</span>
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
  if (window.lucide) lucide.createIcons();
}

function renderFeaturedAccounts() {
  const container = document.getElementById('featuredAccountsGrid');
  if (!container) return;
  const featured = state.accounts.filter(a => a.status === 'Available').slice(0, 4);
  if (!featured.length) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = featured.map(acc => renderAccountCardHtml(acc, true)).join('');
  attachImageFallbacks(container);
}

function attachImageFallbacks(root) {
  root.querySelectorAll('img[data-cover-fallback], img[data-fallback]').forEach(img => {
    img.addEventListener('error', () => {
      if (img.dataset.fallback && img.src !== img.dataset.fallback) {
        img.src = img.dataset.fallback;
      } else {
        img.src = createFallbackSvgDataUri(img.dataset.coverFallback || img.alt || 'Game');
      }
    }, { once: true });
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

function openHubView() {
  currentView = 'hub';
  selectedGameId = null;
  document.getElementById('gameAccountsView').classList.add('hidden');
  document.getElementById('gamesHubView').classList.remove('hidden');
  renderHub();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openGameView(gameId) {
  selectedGameId = gameId;
  currentView = 'game';
  document.getElementById('gamesHubView').classList.add('hidden');
  document.getElementById('gameAccountsView').classList.remove('hidden');
  document.getElementById('accountSearchInput').value = '';
  document.getElementById('accountStatusFilter').value = 'all';
  document.getElementById('accountSortSelect').value = 'featured';
  renderGameAccounts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAllAccountsView() {
  selectedGameId = null;
  currentView = 'all';
  document.getElementById('gamesHubView').classList.add('hidden');
  document.getElementById('gameAccountsView').classList.remove('hidden');
  document.getElementById('accountSearchInput').value = '';
  document.getElementById('accountStatusFilter').value = 'all';
  document.getElementById('accountSortSelect').value = 'featured';
  renderGameAccounts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAccountCardHtml(acc, compact = false) {
  const game = state.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : 'Game Account';
  const fallbackCover = game ? game.cover : DEFAULT_COVERS.dc25;
  const pics = (acc.images && acc.images.length) ? acc.images : [fallbackCover];
  const isSold = acc.status === 'Sold';
  const isSaved = wishlist.includes(acc.id);
  const waMsg = `Assalam o Alaikum! I want to buy ${gameName} — ${acc.title} (#${acc.id}) for ${formatPrice(acc.price)} PKR.`;
  const waUrl = buildWhatsappUrl(waMsg);

  if (compact) {
    return `
      <article class="rounded-3xl bg-white border border-pink-100 overflow-hidden card-glow flex flex-col justify-between shadow-sm">
        <div class="relative aspect-[16/10] bg-pink-50 cursor-pointer" data-view-account="${escapeHtml(acc.id)}">
          <img src="${escapeHtml(pics[0])}" data-fallback="${escapeHtml(fallbackCover)}" alt="${escapeHtml(acc.title)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent"></div>
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-pink-600 text-[10px] font-extrabold shadow-sm">${escapeHtml(gameName)}</span>
          <button type="button" data-toggle-wishlist="${escapeHtml(acc.id)}" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-sm hover:scale-110 transition-transform" title="Save to Wishlist">
            <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-pink-500 text-pink-500' : 'text-slate-500'}"></i>
          </button>
          <span class="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-md bg-black/50 text-white font-mono text-[10px] font-bold">#${escapeHtml(acc.id)}</span>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <h4 class="font-extrabold text-slate-800 text-sm sm:text-base line-clamp-1 cursor-pointer hover:text-pink-600" data-view-account="${escapeHtml(acc.id)}">${escapeHtml(acc.title)}</h4>
            <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(acc.rank)}</p>
          </div>
          <div class="flex items-center justify-between pt-2.5 border-t border-pink-100">
            <span class="text-sm sm:text-base font-black text-pink-600">${formatPrice(acc.price)} <span class="text-[10px] font-bold">PKR</span></span>
            <button type="button" data-view-account="${escapeHtml(acc.id)}" class="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-500 hover:text-white text-pink-600 text-xs font-bold transition-colors">
              View
            </button>
          </div>
        </div>
      </article>
    `;
  }

  return `
    <article class="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 card-glow flex flex-col justify-between space-y-4 shadow-sm">
      <div class="space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span class="px-2 py-0.5 rounded-md bg-pink-50 text-pink-600 font-mono text-[11px] font-bold border border-pink-100">#${escapeHtml(acc.id)}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${isSold ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}">${escapeHtml(acc.status)}</span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">${escapeHtml(acc.rank)}</span>
            </div>
            <h3 data-view-account="${escapeHtml(acc.id)}" class="cursor-pointer text-lg sm:text-xl font-extrabold text-slate-800 hover:text-pink-600 transition-colors">${escapeHtml(acc.title)}</h3>
            ${currentView === 'all' ? `<span class="text-xs font-semibold text-pink-500">${escapeHtml(gameName)}</span>` : ''}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" data-toggle-wishlist="${escapeHtml(acc.id)}" class="w-9 h-9 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-100 flex items-center justify-center transition-colors" title="Save to Wishlist">
              <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-pink-500 text-pink-500' : 'text-slate-500'}"></i>
            </button>
            <span class="px-3.5 py-1.5 rounded-full bg-pink-50 border border-pink-200 text-pink-600 font-black text-base inline-block">
              ${formatPrice(acc.price)} <span class="text-xs font-bold">PKR</span>
            </span>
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

        <!-- Screenshot Grid (up to 8 thumbnails) -->
        <div class="grid grid-cols-4 gap-2">
          ${pics.slice(0, 8).map((src, idx) => `
            <button type="button" data-lightbox-acc="${escapeHtml(acc.id)}" data-lightbox-idx="${idx}" class="relative aspect-square rounded-xl overflow-hidden border border-pink-100 hover:border-pink-400 bg-pink-50 group focus:outline-none">
              <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallbackCover)}" alt="${escapeHtml(acc.title)} Pic ${idx + 1}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              <span class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <i data-lucide="zoom-in" class="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity"></i>
              </span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Actions -->
      <div class="pt-3.5 border-t border-pink-100 flex flex-wrap items-center gap-2">
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-4 rounded-xl ${
          isSold ? 'bg-slate-200 text-slate-400 pointer-events-none' : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-green-500/20'
        } font-extrabold text-sm flex items-center justify-center gap-2 transition-colors">
          <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.281.5-.141.172-.297.391-.422.516-.141.141-.297.297-.125.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.688-.141.281.109 1.781.844 2.094 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z"/></svg>
          ${isSold ? 'Sold Out' : 'Order via WhatsApp'}
        </a>
        <button type="button" data-view-account="${escapeHtml(acc.id)}" class="px-3.5 py-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-600 text-xs font-bold transition-colors">
          Details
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
  const availCount = gameAccs.filter(a => a.status === 'Available').length;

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
        <img src="${escapeHtml(game.cover)}" data-cover-fallback="${escapeHtml(game.name)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover opacity-75" />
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
  const sortBy = document.getElementById('accountSortSelect').value;

  let list = gameAccs.filter(acc => {
    if (statusF !== 'all' && acc.status !== statusF) return false;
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
    list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (sortBy === 'price-desc') {
    list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  } else {
    // Available first
    list.sort((a, b) => (a.status === 'Available' ? 0 : 1) - (b.status === 'Available' ? 0 : 1));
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
  if (window.lucide) lucide.createIcons();
}

function openAccountDetailModal(accountId) {
  const acc = state.accounts.find(a => a.id === accountId);
  if (!acc) return;
  const game = state.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : 'Game Account';
  const fallbackCover = game ? game.cover : DEFAULT_COVERS.dc25;
  const pics = (acc.images && acc.images.length) ? acc.images : [fallbackCover];
  const isSold = acc.status === 'Sold';
  const waMsg = `Assalam o Alaikum! I want to buy ${gameName} — ${acc.title} (#${acc.id}) for ${formatPrice(acc.price)} PKR.`;

  const body = document.getElementById('accountDetailBody');
  body.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-1.5">
            <span class="px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 text-xs font-bold">${escapeHtml(gameName)}</span>
            <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-xs font-bold">#${escapeHtml(acc.id)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${isSold ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}">${escapeHtml(acc.status)}</span>
          </div>
          <h2 class="text-2xl font-black text-slate-800">${escapeHtml(acc.title)}</h2>
          <p class="text-xs font-semibold text-slate-500 mt-1">Rank / Level: <strong class="text-slate-700">${escapeHtml(acc.rank)}</strong></p>
        </div>
        <div class="text-right">
          <div class="px-4 py-2 rounded-2xl bg-pink-50 border border-pink-200 text-pink-600 font-black text-xl">
            ${formatPrice(acc.price)} <span class="text-xs font-bold">PKR</span>
          </div>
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
        <a href="${buildWhatsappUrl(waMsg)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-5 rounded-xl ${
          isSold ? 'bg-slate-200 text-slate-400 pointer-events-none' : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-green-500/25'
        } font-extrabold text-sm flex items-center justify-center gap-2 transition-colors">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          ${isSold ? 'Sold Out' : 'Buy on WhatsApp'}
        </a>
        <button type="button" data-copy-id="${escapeHtml(acc.id)}" class="px-4 py-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold flex items-center gap-1.5 transition-colors">
          <i data-lucide="copy" class="w-4 h-4"></i> Copy ID
        </button>
      </div>
    </div>
  `;
  attachImageFallbacks(body);
  document.getElementById('accountDetailModal').classList.remove('hidden');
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
    const summaryLines = savedAccs.map(a => `• #${a.id} ${a.title} (${formatPrice(a.price)} PKR)`).join('\n');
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
                <span class="text-xs font-extrabold text-pink-600">${formatPrice(acc.price)} PKR</span>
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
  imgEl.src = lightboxImages[lightboxIndex] || '';
  document.getElementById('lightboxCaption').textContent = lightboxTitle;
  document.getElementById('lightboxCounter').textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
}

function closeLightbox() {
  document.getElementById('lightboxModal').classList.add('hidden');
}

function renderAccountPicsPreview() {
  document.getElementById('accPicsPreview').innerHTML = tempAccountImages.map((src, idx) => `
    <div class="relative rounded-xl overflow-hidden border border-pink-200 aspect-square bg-white">
      <img src="${escapeHtml(src)}" alt="Pic ${idx + 1}" class="w-full h-full object-cover" />
      <button type="button" data-remove-temp-pic="${idx}" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center text-xs hover:bg-rose-600">×</button>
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
    document.getElementById('accPriceInput').value = acc.price;
    document.getElementById('accRankInput').value = acc.rank;
    document.getElementById('accStatusInput').value = acc.status || 'Available';
    document.getElementById('accDescInput').value = acc.description || '';
    document.getElementById('accTagsInput').value = (acc.tags || []).join(', ');
    tempAccountImages = [...(acc.images || [])];
  } else {
    document.getElementById('accountFormTitle').textContent = 'Add New Account';
    document.getElementById('accEditId').value = '';
    document.getElementById('accountForm').reset();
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

function setAdminMode(enabled) {
  isAdmin = enabled;
  if (enabled) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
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

  renderHub();

  document.getElementById('brandHomeBtn').addEventListener('click', openHubView);
  document.getElementById('backToGamesBtn').addEventListener('click', openHubView);
  document.getElementById('viewAllAccountsBtn').addEventListener('click', openAllAccountsView);
  document.getElementById('heroBrowseGamesBtn').addEventListener('click', () => {
    document.getElementById('gamesCatalogSection').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('globalSearchInput').addEventListener('input', renderHub);
  document.getElementById('accountSearchInput').addEventListener('input', renderGameAccounts);
  document.getElementById('accountStatusFilter').addEventListener('change', renderGameAccounts);
  document.getElementById('accountSortSelect').addEventListener('change', renderGameAccounts);

  document.getElementById('openWishlistBtn').addEventListener('click', openWishlistModal);

  document.getElementById('addGameBtnHero').addEventListener('click', () => openGameForm(null));
  document.getElementById('addAccountQuickBtn').addEventListener('click', () => openAccountForm(null, state.games[0]?.id));
  document.getElementById('addAccountInGameBtn').addEventListener('click', () => openAccountForm(null, selectedGameId || state.games[0]?.id));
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

  // Admin Login Modal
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
    tempProfilePic = state.settings.profilePic || 'images/profile/profile.jpg';
    document.getElementById('settingProfilePreview').src = tempProfilePic;
    updateStorageMeter();
    document.getElementById('settingsModal').classList.remove('hidden');
  });

  // Export & Import JSON Backup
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
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayaz-marketplace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded!');
  });

  document.getElementById('importBackupInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed && Array.isArray(parsed.games) && Array.isArray(parsed.accounts)) {
          state = parsed;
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
      saveWishlist();
      if (!document.getElementById('wishlistModal').classList.contains('hidden')) {
        openWishlistModal();
      }
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
      return;
    }

    if (e.target.id === 'clearWishlistBtn') {
      wishlist = [];
      saveWishlist();
      openWishlistModal();
      if (currentView === 'hub') renderHub();
      else renderGameAccounts();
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
        acc.status = acc.status === 'Sold' ? 'Available' : 'Sold';
        saveState();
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
        renderGameAccounts();
        showToast('Account deleted');
      });
      return;
    }

    const removePicBtn = e.target.closest('[data-remove-temp-pic]');
    if (removePicBtn) {
      tempAccountImages.splice(Number(removePicBtn.dataset.removeTempPic), 1);
      renderAccountPicsPreview();
      return;
    }

    const closeModalBtn = e.target.closest('[data-close-modal]');
    if (closeModalBtn) {
      document.getElementById(closeModalBtn.dataset.closeModal).classList.add('hidden');
    }
  });

  document.getElementById('accPicsInput').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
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
    const price = Number(document.getElementById('accPriceInput').value) || 0;
    const rank = document.getElementById('accRankInput').value.trim();
    const status = document.getElementById('accStatusInput').value;
    const description = document.getElementById('accDescInput').value.trim();
    const tags = document.getElementById('accTagsInput').value.split(',').map(s => s.trim()).filter(Boolean);
    const images = tempAccountImages.length ? [...tempAccountImages] : [game ? game.cover : DEFAULT_COVERS.dc25];

    if (editId) {
      const idx = state.accounts.findIndex(a => a.id === editId);
      if (idx !== -1) {
        state.accounts[idx] = { ...state.accounts[idx], gameId, title, price, rank, status, description, tags, images };
      }
      showToast('Account updated!');
    } else {
      const prefix = gameId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ACC';
      const newId = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      state.accounts.unshift({ id: newId, gameId, title, price, rank, status, description, tags, images });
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
