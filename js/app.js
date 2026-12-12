const STORAGE_KEY = 'ayaz_game_marketplace_v1';

let state = loadState();
let currentView = 'hub';
let selectedGameId = null;
let activeCategory = 'All';
let tempAccountImages = [];
let tempGameCover = '';
let confirmCallback = null;
let lightboxImages = [];
let lightboxIndex = 0;
let lightboxTitle = '';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.games) && Array.isArray(parsed.accounts)) {
        return parsed;
      }
    }
  } catch (e) {}
  return getDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('Storage almost full — use fewer or smaller images.', 'error');
  }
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
  return 'Rs. ' + n.toLocaleString('en-PK') + ' PKR';
}

function buildWhatsappUrl(message) {
  const digits = cleanPhoneDigits(state.settings.whatsapp);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  const bg = type === 'error' ? 'bg-crimson text-white' : 'bg-pinkBrand text-white';
  el.className = `${bg} px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xl animate-in pointer-events-auto`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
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

function syncBranding() {
  const title = state.settings.storeName || 'Ayaz Aatish Marketplace';
  const owner = state.settings.ownerName || 'Ayaz Aatish';
  const phone = state.settings.whatsapp || '+923268878899';
  const waLink = `https://wa.me/${cleanPhoneDigits(phone)}`;

  document.getElementById('storeTitleNav').textContent = title;
  document.getElementById('storeTitleFooter').textContent = title;
  document.getElementById('ownerNameNav').textContent = owner;
  document.getElementById('ownerNameFooter').textContent = owner;
  document.getElementById('headerWhatsappText').textContent = phone;
  document.getElementById('footerWhatsappNumber').textContent = phone;
  document.getElementById('headerWhatsappLink').href = waLink;
  document.getElementById('footerWhatsappLink').href = waLink;
}

function renderHub() {
  syncBranding();
  const searchQ = document.getElementById('globalSearchInput').value.trim().toLowerCase();

  document.getElementById('statGamesCount').textContent = state.games.length;
  document.getElementById('statAccountsCount').textContent = state.accounts.length;

  const categories = ['All', ...new Set(state.games.map(g => g.category))];
  document.getElementById('categoryFilterRow').innerHTML = categories.map(cat => {
    const active = cat === activeCategory;
    return `<button type="button" data-cat="${escapeHtml(cat)}" class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
      active
        ? 'bg-pinkBrand text-white shadow-md shadow-pink-500/20'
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
        a.title.toLowerCase().includes(searchQ) ||
        a.rank.toLowerCase().includes(searchQ) ||
        a.tags.some(t => t.toLowerCase().includes(searchQ))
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
          <div class="relative aspect-[4/3] overflow-hidden bg-pink-50">
            <img src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <div class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-md border border-pink-100 text-[11px] font-bold text-pinkBrand">
              ${escapeHtml(game.category)}
            </div>
            <div class="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-pinkBrand text-white text-[11px] font-extrabold shadow">
              ${availAccs.length} Account${availAccs.length === 1 ? '' : 's'}
            </div>
          </div>
          <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-xl font-extrabold text-darkText group-hover:text-pinkBrand transition-colors">${escapeHtml(game.name)}</h2>
                <span class="text-[11px] text-slate-400 font-medium">${escapeHtml(game.platform || 'Mobile / PC')}</span>
              </div>
              <p class="text-xs sm:text-sm text-slate-500 mt-1">${escapeHtml(game.tagline || 'Verified accounts ready for transfer')}</p>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-pink-100">
              <div>
                <span class="text-[11px] text-slate-400 block">Starting from</span>
                <span class="text-base font-black text-darkText">${gameAccs.length ? formatPrice(minPrice) : 'No IDs yet'}</span>
              </div>
              <span class="px-3.5 py-2 rounded-xl bg-pink-50 group-hover:bg-pinkBrand group-hover:text-white text-pinkBrand text-xs font-bold flex items-center gap-1.5 transition-colors">
                Open Accounts
                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
              </span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }
  if (window.lucide) lucide.createIcons();
}

function openGameView(gameId) {
  selectedGameId = gameId;
  currentView = 'game';
  document.getElementById('gamesHubView').classList.add('hidden');
  document.getElementById('gameAccountsView').classList.remove('hidden');
  document.getElementById('accountSearchInput').value = '';
  renderGameAccounts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openHubView() {
  currentView = 'hub';
  selectedGameId = null;
  document.getElementById('gameAccountsView').classList.add('hidden');
  document.getElementById('gamesHubView').classList.remove('hidden');
  renderHub();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderGameAccounts() {
  const game = state.games.find(g => g.id === selectedGameId);
  if (!game) {
    openHubView();
    return;
  }

  const gameAccs = state.accounts.filter(a => a.gameId === game.id);
  const availCount = gameAccs.filter(a => a.status === 'Available').length;

  document.getElementById('selectedGameBanner').innerHTML = `
    <div class="relative h-44 sm:h-52">
      <img src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.name)}" class="w-full h-full object-cover opacity-60" />
      <div class="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent"></div>
      <div class="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end">
        <div class="flex flex-wrap items-center gap-2 mb-2">
          <span class="px-2.5 py-1 rounded-lg bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold">${escapeHtml(game.category)}</span>
          <span class="px-2.5 py-1 rounded-lg bg-green-100 border border-green-200 text-green-700 text-xs font-bold">${availCount} Available • ${gameAccs.length} Total</span>
        </div>
        <h1 class="text-2xl sm:text-4xl font-black text-darkText">${escapeHtml(game.name)} Accounts</h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">${escapeHtml(game.tagline || '')}</p>
      </div>
    </div>
  `;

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
      acc.tags.some(t => t.toLowerCase().includes(q))
    );
  });

  if (sortBy === 'price-asc') {
    list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (sortBy === 'price-desc') {
    list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  }

  const grid = document.getElementById('accountsGrid');
  const empty = document.getElementById('accountsEmptyState');

  if (!list.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    grid.innerHTML = list.map(acc => {
      const pics = (acc.images && acc.images.length) ? acc.images : [game.cover];
      const isSold = acc.status === 'Sold';
      const waMsg = `Assalam o Alaikum! I want to buy ${game.name} (${acc.title}) - ${formatPrice(acc.price)}`;
      const waUrl = buildWhatsappUrl(waMsg);

      return `
        <article class="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 card-glow flex flex-col justify-between space-y-4 shadow-sm">
          <div class="space-y-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-2 mb-1">
                  <span class="px-2 py-0.5 rounded-md bg-pink-50 text-pink-600 font-mono text-[11px] font-bold">#${escapeHtml(acc.id)}</span>
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold ${isSold ? 'bg-crimson text-white' : 'bg-green-500 text-white'}">${escapeHtml(acc.status)}</span>
                </div>
                <h3 class="text-lg sm:text-xl font-extrabold text-darkText">${escapeHtml(acc.title)}</h3>
              </div>
              <div class="text-right">
                <span class="px-3.5 py-1.5 rounded-full bg-pink-50 border border-pink-200 text-pinkBrand font-black text-base sm:text-lg inline-block">
                  ${formatPrice(acc.price)}
                </span>
              </div>
            </div>

            <!-- Highlights Grid -->
            <div class="grid grid-cols-2 gap-2 bg-pink-50/50 p-3.5 rounded-2xl border border-pink-100">
              ${(acc.tags || []).map(tag => `
                <div class="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                  <span class="w-1.5 h-1.5 rounded-full bg-pinkBrand shrink-0"></span>
                  <span>${escapeHtml(tag)}</span>
                </div>
              `).join('')}
            </div>

            <!-- 8-Pic Thumbnail Grid -->
            <div class="grid grid-cols-4 gap-2">
              ${pics.map((src, idx) => `
                <button type="button" data-lightbox-acc="${escapeHtml(acc.id)}" data-lightbox-idx="${idx}" class="relative aspect-square rounded-xl overflow-hidden border border-pink-100 hover:border-pinkBrand bg-pink-50 group focus:outline-none">
                  <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(game.cover)}" alt="${escapeHtml(acc.title)} Pic ${idx + 1}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity">View</span>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Actions -->
          <div class="pt-3 border-t border-pink-100 flex items-center gap-2">
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-4 rounded-xl ${
              isSold ? 'bg-slate-200 text-slate-400 pointer-events-none' : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg shadow-green-500/20'
            } font-extrabold text-sm flex items-center justify-center gap-2 transition-colors">
              <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.281.5-.141.172-.297.391-.422.516-.141.141-.297.297-.125.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.688-.141.281.109 1.781.844 2.094 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z"/></svg>
              ${isSold ? 'Sold Out' : 'Order via WhatsApp'}
            </a>
            <button type="button" data-edit-account="${escapeHtml(acc.id)}" title="Edit Account" class="hidden admin-only p-3 rounded-xl bg-pink-50 hover:bg-pink-100 text-slate-600 transition-colors">
              <i data-lucide="pencil" class="w-4 h-4"></i>
            </button>
            <button type="button" data-delete-account="${escapeHtml(acc.id)}" title="Delete Account" class="hidden admin-only p-3 rounded-xl bg-crimson/10 hover:bg-crimson/20 text-crimson transition-colors">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('img[data-fallback]').forEach(img => {
      img.addEventListener('error', () => {
        if (img.dataset.fallback && img.src !== img.dataset.fallback) {
          img.src = img.dataset.fallback;
        }
      }, { once: true });
    });
  }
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
      <button type="button" data-remove-temp-pic="${idx}" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center text-xs hover:bg-crimson">×</button>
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
    document.getElementById('accTagsInput').value = (acc.tags || []).join(', ');
    tempAccountImages = [...(acc.images || [])];
  } else {
    document.getElementById('accountFormTitle').textContent = 'Add New Account (Pick Pics)';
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

document.addEventListener('DOMContentLoaded', () => {
  // Fallback for owner avatar if profile.jpg is not present yet
  const avatar = document.getElementById('ownerAvatarNav');
  avatar.addEventListener('error', () => {
    avatar.src = 'https://ui-avatars.com/api/?name=Ayaz+Aatish&background=ec4899&color=fff';
  }, { once: true });

  renderHub();

  document.getElementById('brandHomeBtn').addEventListener('click', openHubView);
  document.getElementById('backToGamesBtn').addEventListener('click', openHubView);

  document.getElementById('globalSearchInput').addEventListener('input', renderHub);
  document.getElementById('accountSearchInput').addEventListener('input', renderGameAccounts);
  document.getElementById('accountStatusFilter').addEventListener('change', renderGameAccounts);
  document.getElementById('accountSortSelect').addEventListener('change', renderGameAccounts);

  document.getElementById('addGameBtnHero').addEventListener('click', () => openGameForm(null));
  document.getElementById('addAccountQuickBtn').addEventListener('click', () => openAccountForm(null, state.games[0]?.id));
  document.getElementById('addAccountInGameBtn').addEventListener('click', () => openAccountForm(null, selectedGameId));
  document.getElementById('emptyAddAccountBtn').addEventListener('click', () => openAccountForm(null, selectedGameId));
  document.getElementById('editCurrentGameBtn').addEventListener('click', () => openGameForm(selectedGameId));

  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    document.getElementById('settingStoreName').value = state.settings.storeName;
    document.getElementById('settingOwnerName').value = state.settings.ownerName;
    document.getElementById('settingWhatsapp').value = state.settings.whatsapp;
    document.getElementById('settingsModal').classList.remove('hidden');
  });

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

  document.body.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) {
      activeCategory = catBtn.dataset.cat;
      renderHub();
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
    showToast(`${files.length} pic(s) loaded from storage!`);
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
    const tags = document.getElementById('accTagsInput').value.split(',').map(s => s.trim()).filter(Boolean);
    const images = tempAccountImages.length ? [...tempAccountImages] : [game ? game.cover : DEFAULT_COVERS.dc25];

    if (editId) {
      const idx = state.accounts.findIndex(a => a.id === editId);
      if (idx !== -1) {
        state.accounts[idx] = { ...state.accounts[idx], gameId, title, price, rank, status, tags, images };
      }
      showToast('Account updated!');
    } else {
      const prefix = gameId.toUpperCase().slice(0, 4);
      const newId = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      state.accounts.unshift({ id: newId, gameId, title, price, rank, status, tags, images });
      showToast('New account added!');
    }

    saveState();
    document.getElementById('accountFormModal').classList.add('hidden');
    if (currentView === 'game' && selectedGameId === gameId) renderGameAccounts();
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
    if (currentView === 'game') renderGameAccounts();
    else renderHub();
  });

  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings.storeName = document.getElementById('settingStoreName').value.trim() || 'Ayaz Aatish Marketplace';
    state.settings.ownerName = document.getElementById('settingOwnerName').value.trim() || 'Ayaz Aatish';
    state.settings.whatsapp = document.getElementById('settingWhatsapp').value.trim() || '+923268878899';
    saveState();
    syncBranding();
    if (currentView === 'game') renderGameAccounts();
    document.getElementById('settingsModal').classList.add('hidden');
    showToast('Store settings saved!');
  });

  document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
    openConfirm('Reset Store Data', 'Restore all default games and accounts?', () => {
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