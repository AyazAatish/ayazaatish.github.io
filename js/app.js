const STORAGE_KEY = "ayaz_pro_marketplace_v4";
let storeData = loadStoreData();
let currentGameId = null;
let pickedAccountImages = [];
let lightboxImages = [];
let lightboxIndex = 0;

function slugify(str) {
  return (str || "item")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
}

function loadStoreData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn("Storage read failed", e);
  }
  const cloned = JSON.parse(JSON.stringify(window.INITIAL_STORE_DATA));
  // Ensure unique uid for internal editing while preserving clean folder slug
  cloned.accounts.forEach((a, idx) => {
    if (!a.uid) a.uid = `${a.gameId}-${a.id}-${idx}`;
  });
  return cloned;
}

function persistStoreData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storeData));
  } catch (e) {
    alert("Phone browser cache full! Open Seller Studio -> Auto-Push to GitHub to save directly to your repository.");
  }
  renderAll();
}

function renderAll() {
  const s = storeData.settings;
  document.title = `${s.ownerName} | ${s.storeTitle}`;
  document.getElementById("store-title").textContent = s.storeTitle;
  document.getElementById("store-owner").textContent = s.ownerName;
  document.getElementById("footer-owner").textContent = s.ownerName;
  document.getElementById("store-avatar").src = s.profilePic || "images/profile.jpg";
  document.getElementById("hero-heading").textContent = s.heroHeading;
  document.getElementById("hero-subtitle").textContent = s.heroSubtitle;

  document.getElementById("stat-total-games").textContent = storeData.games.length;
  document.getElementById("stat-total-accounts").textContent = storeData.accounts.length;

  const cleanWa = (s.whatsappNumber || "923268878899").replace(/[^0-9]/g, "");
  document.getElementById("hero-wa-btn").href = `https://wa.me/${cleanWa}?text=${encodeURIComponent("Assalam-o-Alaikum " + s.ownerName + "! I want to inquire about game accounts.")}`;
  const footerWa = document.getElementById("footer-wa");
  footerWa.href = `https://wa.me/${cleanWa}`;
  footerWa.textContent = `+${cleanWa}`;

  renderGamesGrid();
  renderTrendingGrid();
  if (currentGameId) {
    renderGameDetail(currentGameId);
  }
}

function renderGamesGrid() {
  const grid = document.getElementById("games-grid");
  grid.innerHTML = storeData.games.map(game => {
    const count = storeData.accounts.filter(a => a.gameId === game.id).length;
    return `
      <div onclick="openGame('${game.id}')" class="game-card cursor-pointer group relative overflow-hidden rounded-[24px] bg-[#0c1222] border border-white/10 hover:border-emerald-400/60 shadow-xl">
        <div class="relative h-52 overflow-hidden bg-slate-950">
          <img src="${game.cover}" alt="${game.name}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
          <div class="absolute inset-0 bg-gradient-to-t from-[#0c1222] via-[#0c1222]/30 to-transparent"></div>
          <span class="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-xs font-extrabold bg-black/70 text-emerald-300 border border-emerald-400/30 backdrop-blur-md">
            ${game.badge || "🎮 Game"}
          </span>
          <span class="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-lg">
            ${count} ${count === 1 ? "Account" : "Accounts"}
          </span>
        </div>
        <div class="p-5 flex items-center justify-between gap-3">
          <div>
            <h4 class="font-display text-xl font-extrabold text-white group-hover:text-emerald-400 transition">${game.name}</h4>
            <p class="text-xs text-slate-400 line-clamp-1 mt-0.5">${game.tagline || "Tap to view available accounts"}</p>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 flex items-center justify-center font-black text-lg transition shrink-0">
            &rarr;
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function buildAccountCardHtml(acc) {
  const game = storeData.games.find(g => g.id === acc.gameId);
  const gameName = game ? game.name : "Game";
  const cleanWa = (storeData.settings.whatsappNumber || "923268878899").replace(/[^0-9]/g, "");
  const waMsg = encodeURIComponent(`Assalam-o-Alaikum! I want to buy: ${acc.title} (${gameName}) - Price: ${acc.price}`);
  const imgs = acc.images && acc.images.length ? acc.images : [game ? game.cover : "images/covers/dream-cricket-25.jpg"];

  const highlightsHtml = (acc.highlights || []).map(h => `
    <div class="flex items-center justify-between bg-white/[0.03] px-3 py-2 rounded-xl border border-white/[0.07] text-xs">
      <span class="text-slate-300"><span class="mr-1.5">${h.emoji || "⭐"}</span>${h.label}</span>
      <span class="font-extrabold text-emerald-400">${h.value}</span>
    </div>
  `).join("");

  const imgsJson = JSON.stringify(imgs).replace(/"/g, "&quot;");
  const imagesHtml = imgs.map((src, idx) => `
    <div onclick="openLightbox(${imgsJson}, ${idx}, '${acc.title.replace(/'/g, "\'")} - Photo ${idx + 1}')" class="relative aspect-square rounded-xl overflow-hidden border border-white/10 hover:border-emerald-400 cursor-pointer group bg-slate-950">
      <img src="${src}" onerror="this.src='${game ? game.cover : "images/covers/dream-cricket-25.jpg"}'" alt="Screenshot ${idx + 1}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
      <div class="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition flex items-center justify-center">
        <span class="opacity-0 group-hover:opacity-100 text-[10px] font-extrabold bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-full transition">ZOOM</span>
      </div>
    </div>
  `).join("");

  return `
    <article class="rounded-[26px] bg-[#0c1222] border border-white/10 hover:border-emerald-500/40 p-5 flex flex-col justify-between gap-4 shadow-xl transition">
      <div class="space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${gameName}</span>
              ${acc.trending ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">🔥 Trending</span>` : ""}
            </div>
            <h4 class="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">${acc.title}</h4>
          </div>
          <div class="px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-amber-400/20 to-yellow-400/10 border border-amber-400/40 text-amber-300 font-display font-black text-base sm:text-lg shrink-0">
            ${acc.price}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          ${highlightsHtml}
        </div>

        <div class="grid grid-cols-4 gap-2">
          ${imagesHtml}
        </div>
      </div>

      <a href="https://wa.me/${cleanWa}?text=${waMsg}" target="_blank" class="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 font-extrabold text-sm text-center shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2">
        <span>💬</span> Order via WhatsApp
      </a>
    </article>
  `;
}

function renderTrendingGrid() {
  const trending = storeData.accounts.filter(a => a.trending);
  const section = document.getElementById("trending-section");
  const grid = document.getElementById("trending-grid");
  if (!trending.length) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  grid.innerHTML = trending.map(buildAccountCardHtml).join("");
}

function openGame(gameId) {
  currentGameId = gameId;
  document.getElementById("home-view").classList.add("hidden");
  document.getElementById("game-view").classList.remove("hidden");
  renderGameDetail(gameId);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showHome() {
  currentGameId = null;
  document.getElementById("game-view").classList.add("hidden");
  document.getElementById("home-view").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderGameDetail(gameId) {
  const game = storeData.games.find(g => g.id === gameId);
  if (!game) return showHome();
  const accounts = storeData.accounts.filter(a => a.gameId === gameId);

  document.getElementById("game-detail-banner").innerHTML = `
    <div class="relative h-52 sm:h-64">
      <img src="${game.cover}" alt="${game.name}" class="w-full h-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/60 to-transparent"></div>
      <div class="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-400 text-slate-950">${game.badge || "🎮 Game"}</span>
          <h2 class="font-display text-2xl sm:text-4xl font-black text-white mt-2">${game.name}</h2>
          <p class="text-xs sm:text-sm text-slate-300">${game.tagline || ""}</p>
        </div>
        <div class="px-4 py-2 rounded-2xl bg-black/80 border border-emerald-400/40 text-emerald-300 font-extrabold text-xs sm:text-sm backdrop-blur-md">
          ${accounts.length} ${accounts.length === 1 ? "Account" : "Accounts"} Available
        </div>
      </div>
    </div>
  `;

  const list = document.getElementById("game-accounts-list");
  if (!accounts.length) {
    list.innerHTML = `
      <div class="col-span-full text-center py-14 rounded-3xl bg-[#0c1222] border border-white/10 space-y-3">
        <p class="text-lg font-bold text-slate-300">No accounts listed for ${game.name} yet.</p>
        <button onclick="openAdminModal('add-account')" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm">➕ Add First Account</button>
      </div>
    `;
    return;
  }
  list.innerHTML = accounts.map(buildAccountCardHtml).join("");
}

/* ==================== LIGHTBOX ==================== */
function openLightbox(imgs, index, caption) {
  lightboxImages = imgs;
  lightboxIndex = index;
  document.getElementById("lightbox-img").src = lightboxImages[lightboxIndex];
  document.getElementById("lightbox-caption").textContent = `${caption} (${lightboxIndex + 1}/${lightboxImages.length})`;
  document.getElementById("lightbox").classList.remove("hidden");
}

function closeLightbox() {
  document.getElementById("lightbox").classList.add("hidden");
}

function nextLightboxImg() {
  if (!lightboxImages.length) return;
  lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
  document.getElementById("lightbox-img").src = lightboxImages[lightboxIndex];
  document.getElementById("lightbox-caption").textContent = `Photo ${lightboxIndex + 1} of ${lightboxImages.length}`;
}

function prevLightboxImg() {
  if (!lightboxImages.length) return;
  lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
  document.getElementById("lightbox-img").src = lightboxImages[lightboxIndex];
  document.getElementById("lightbox-caption").textContent = `Photo ${lightboxIndex + 1} of ${lightboxImages.length}`;
}

/* ==================== SELLER STUDIO ==================== */
function openAdminModal(defaultTab = "add-account") {
  populateAdminSelects();
  renderManageLists();
  loadHomeSettingsForm();
  document.getElementById("gh-token").value = localStorage.getItem("ayaz_gh_token") || "";
  switchAdminTab(defaultTab);
  document.getElementById("admin-modal").classList.remove("hidden");
}

function closeAdminModal() {
  document.getElementById("admin-modal").classList.add("hidden");
}

function switchAdminTab(tabName) {
  document.querySelectorAll(".admin-panel").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".admin-tab").forEach(t => {
    t.classList.remove("text-emerald-400", "border-b-2", "border-emerald-400");
    t.classList.add("text-slate-400");
  });
  document.getElementById(`panel-${tabName}`).classList.remove("hidden");
  const activeTab = document.getElementById(`tab-${tabName}`);
  activeTab.classList.remove("text-slate-400");
  activeTab.classList.add("text-emerald-400", "border-b-2", "border-emerald-400");
}

function populateAdminSelects() {
  const sel = document.getElementById("acc-game-select");
  sel.innerHTML = storeData.games.map(g => `<option value="${g.id}" ${g.id === currentGameId ? "selected" : ""}>${g.name}</option>`).join("");
}

function compressImageFile(file, maxWidth = 960, quality = 0.8) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleAccountImagesPicked(event) {
  const files = Array.from(event.target.files).slice(0, 8);
  for (const f of files) {
    if (pickedAccountImages.length >= 8) break;
    const dataUrl = await compressImageFile(f);
    pickedAccountImages.push(dataUrl);
  }
  renderPickedImagesPreview();
}

function renderPickedImagesPreview() {
  const box = document.getElementById("picked-images-preview");
  box.innerHTML = pickedAccountImages.map((src, i) => `
    <div class="relative aspect-square rounded-xl overflow-hidden border border-white/15">
      <img src="${src}" class="w-full h-full object-cover" />
      <button onclick="removePickedImage(${i})" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center">&times;</button>
    </div>
  `).join("");
}

function removePickedImage(idx) {
  pickedAccountImages.splice(idx, 1);
  renderPickedImagesPreview();
}

function saveAccountFromForm() {
  const editUid = document.getElementById("edit-account-id").value;
  const gameId = document.getElementById("acc-game-select").value;
  const title = document.getElementById("acc-title").value.trim();
  const price = document.getElementById("acc-price").value.trim();
  const trending = document.getElementById("acc-trending").checked;
  const rawLines = document.getElementById("acc-highlights").value.trim().split("
").filter(Boolean);

  if (!title || !price) {
    alert("Please enter both Account Title and Price.");
    return;
  }

  const highlights = rawLines.map(line => {
    const parts = line.split("|").map(s => s.trim());
    if (parts.length >= 3) return { emoji: parts[0], label: parts[1], value: parts[2] };
    if (parts.length === 2) return { emoji: "⭐", label: parts[0], value: parts[1] };
    return { emoji: "⭐", label: "Feature", value: parts[0] };
  });

  if (editUid) {
    const idx = storeData.accounts.findIndex(a => a.uid === editUid);
    if (idx !== -1) {
      storeData.accounts[idx] = {
        ...storeData.accounts[idx],
        gameId,
        title,
        price,
        trending,
        highlights: highlights.length ? highlights : storeData.accounts[idx].highlights,
        images: pickedAccountImages.length ? [...pickedAccountImages] : storeData.accounts[idx].images
      };
    }
  } else {
    const game = storeData.games.find(g => g.id === gameId);
    const sameGameCount = storeData.accounts.filter(a => a.gameId === gameId).length;
    const cleanFolder = `account-${sameGameCount + 1}`;
    storeData.accounts.unshift({
      uid: `${gameId}-${Date.now()}`,
      id: cleanFolder,
      gameId,
      title,
      price,
      trending,
      highlights: highlights.length ? highlights : [{ emoji: "✅", label: "Status", value: "Verified Account" }],
      images: pickedAccountImages.length ? [...pickedAccountImages] : [game ? game.cover : "images/covers/dream-cricket-25.jpg"]
    });
  }

  resetAccountForm();
  persistStoreData();
  renderManageLists();
  alert("Saved! Now open 'Auto-Push to GitHub' tab and tap 'Publish Updates to GitHub' to create folders & update live site.");
}

function resetAccountForm() {
  document.getElementById("edit-account-id").value = "";
  document.getElementById("acc-title").value = "";
  document.getElementById("acc-price").value = "";
  document.getElementById("acc-highlights").value = "";
  document.getElementById("acc-trending").checked = true;
  pickedAccountImages = [];
  renderPickedImagesPreview();
}

function editAccount(uid) {
  const acc = storeData.accounts.find(a => a.uid === uid);
  if (!acc) return;
  document.getElementById("edit-account-id").value = acc.uid;
  document.getElementById("acc-game-select").value = acc.gameId;
  document.getElementById("acc-title").value = acc.title;
  document.getElementById("acc-price").value = acc.price;
  document.getElementById("acc-trending").checked = !!acc.trending;
  document.getElementById("acc-highlights").value = (acc.highlights || []).map(h => `${h.emoji} | ${h.label} | ${h.value}`).join("
");
  pickedAccountImages = [...(acc.images || [])];
  renderPickedImagesPreview();
  switchAdminTab("add-account");
}

function deleteAccount(uid) {
  if (!confirm("Delete this account listing?")) return;
  storeData.accounts = storeData.accounts.filter(a => a.uid !== uid);
  persistStoreData();
  renderManageLists();
}

function toggleTrending(uid) {
  const acc = storeData.accounts.find(a => a.uid === uid);
  if (acc) {
    acc.trending = !acc.trending;
    persistStoreData();
    renderManageLists();
  }
}

function addNewGamePrompt() {
  const name = prompt("Enter new Game Name (e.g. PUBG Mobile):");
  if (!name || !name.trim()) return;
  const tagline = prompt("Enter short tagline (e.g. Conqueror & Glacier M416 Accounts):") || "Verified Pro Accounts";
  const id = slugify(name);
  if (storeData.games.some(g => g.id === id)) {
    alert("A game with that ID already exists.");
    return;
  }
  storeData.games.push({
    id,
    name: name.trim(),
    tagline: tagline.trim(),
    cover: "images/covers/dream-cricket-25.jpg",
    badge: "🎮 Featured"
  });
  persistStoreData();
  populateAdminSelects();
  renderManageLists();
}

async function handleGameCoverPicked(event, gameId) {
  const file = event.target.files[0];
  if (!file) return;
  const dataUrl = await compressImageFile(file, 960, 0.85);
  const game = storeData.games.find(g => g.id === gameId);
  if (game) {
    game.cover = dataUrl;
    persistStoreData();
    renderManageLists();
  }
}

function updateGameMeta(gameId, field, value) {
  const game = storeData.games.find(g => g.id === gameId);
  if (game) {
    game[field] = value;
    persistStoreData();
  }
}

function renderManageLists() {
  const gamesBox = document.getElementById("manage-games-list");
  gamesBox.innerHTML = storeData.games.map(g => `
    <div class="p-3 rounded-2xl bg-slate-950 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div class="flex items-center gap-3 w-full sm:w-auto">
        <img src="${g.cover}" class="w-16 h-12 rounded-xl object-cover border border-white/15 shrink-0" />
        <div class="space-y-1 flex-1">
          <input type="text" value="${g.name}" onchange="updateGameMeta('${g.id}', 'name', this.value)" class="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-bold text-white w-full" />
          <input type="text" value="${g.tagline || ''}" onchange="updateGameMeta('${g.id}', 'tagline', this.value)" class="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 w-full" />
        </div>
      </div>
      <label class="cursor-pointer px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-extrabold text-emerald-400 shrink-0">
        🖼️ Change Cover
        <input type="file" accept="image/*" class="hidden" onchange="handleGameCoverPicked(event, '${g.id}')" />
      </label>
    </div>
  `).join("");

  const accBox = document.getElementById("manage-accounts-list");
  accBox.innerHTML = storeData.accounts.map(a => {
    const g = storeData.games.find(x => x.id === a.gameId);
    return `
      <div class="p-3 rounded-2xl bg-slate-950 border border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-xs font-extrabold text-white">${a.title}</div>
          <div class="text-[11px] text-slate-400">${g ? g.name : a.gameId} (${a.id}) &bull; <span class="text-amber-300 font-bold">${a.price}</span></div>
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="toggleTrending('${a.uid}')" class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${a.trending ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-400'}">🔥 Trending</button>
          <button onclick="editAccount('${a.uid}')" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">Edit</button>
          <button onclick="deleteAccount('${a.uid}')" class="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-400 text-[11px] font-bold">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function loadHomeSettingsForm() {
  const s = storeData.settings;
  document.getElementById("set-store-title").value = s.storeTitle;
  document.getElementById("set-owner-name").value = s.ownerName;
  document.getElementById("set-whatsapp").value = s.whatsappNumber;
  document.getElementById("set-hero-heading").value = s.heroHeading;
  document.getElementById("set-hero-subtitle").value = s.heroSubtitle;
}

async function handleProfilePicPicked(event) {
  const file = event.target.files[0];
  if (!file) return;
  storeData.settings.profilePic = await compressImageFile(file, 450, 0.88);
  persistStoreData();
}

function saveHomeSettings() {
  storeData.settings.storeTitle = document.getElementById("set-store-title").value.trim() || "Game Accounts Marketplace";
  storeData.settings.ownerName = document.getElementById("set-owner-name").value.trim() || "Ayaz Aatish";
  storeData.settings.whatsappNumber = document.getElementById("set-whatsapp").value.trim() || "923268878899";
  storeData.settings.heroHeading = document.getElementById("set-hero-heading").value.trim();
  storeData.settings.heroSubtitle = document.getElementById("set-hero-subtitle").value.trim();
  persistStoreData();
  alert("Home & Profile saved! Tap 'Publish Updates to GitHub' to push live.");
}

/* ==================== GIT TREES API SINGLE-COMMIT ATOMIC PUBLISHER ==================== */
function generateDataJsContent(dataObj) {
  return "window.INITIAL_STORE_DATA = " + JSON.stringify(dataObj, null, 2) + ";
";
}

async function urlToBase64(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function ghApi(owner, repo, token, endpoint, method = "GET", body = null) {
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2026-03-10",
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : null
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API Error (${res.status}) on ${endpoint}`);
  }
  return res.json();
}

async function deployFullSiteToGitHub(includeCoreFiles = false) {
  const owner = document.getElementById("gh-owner").value.trim();
  const repo = document.getElementById("gh-repo").value.trim();
  const branch = document.getElementById("gh-branch").value.trim() || "main";
  const token = document.getElementById("gh-token").value.trim();
  const logBox = document.getElementById("gh-status-log");
  const btn1 = document.getElementById("gh-publish-btn");
  const btn2 = document.getElementById("gh-full-deploy-btn");

  if (!token) {
    alert("Please paste your GitHub Personal Access Token first.");
    return;
  }
  localStorage.setItem("ayaz_gh_token", token);

  logBox.classList.remove("hidden");
  logBox.textContent = "⏳ Connecting to GitHub Git Trees API...
";
  btn1.disabled = true;
  btn2.disabled = true;

  try {
    const publishCopy = JSON.parse(JSON.stringify(storeData));
    const filesToCommit = []; // { path, contentBase64 }

    // 1. Profile image if changed
    if (publishCopy.settings.profilePic && publishCopy.settings.profilePic.startsWith("data:image")) {
      filesToCommit.push({
        path: "images/profile.jpg",
        contentBase64: publishCopy.settings.profilePic.split(",")[1]
      });
      publishCopy.settings.profilePic = "images/profile.jpg";
    }

    // 2. Game covers if changed (saved neatly inside images/<game-slug>/cover.jpg)
    for (const game of publishCopy.games) {
      const gameSlug = slugify(game.name || game.id);
      if (game.cover && game.cover.startsWith("data:image")) {
        const cleanCoverPath = `images/${gameSlug}/cover.jpg`;
        filesToCommit.push({
          path: cleanCoverPath,
          contentBase64: game.cover.split(",")[1]
        });
        game.cover = cleanCoverPath;
      }
    }

    // 3. Account images -> automatically organized into images/<game-name>/<account-1>/photo-1.jpg !
    const gameAccountCounters = {};
    for (const acc of publishCopy.accounts) {
      const game = publishCopy.games.find(g => g.id === acc.gameId);
      const gameSlug = slugify(game ? game.name : acc.gameId);
      gameAccountCounters[gameSlug] = (gameAccountCounters[gameSlug] || 0) + 1;
      const accFolder = acc.id && acc.id.startsWith("account-") ? acc.id : `account-${gameAccountCounters[gameSlug]}`;
      acc.id = accFolder;

      for (let i = 0; i < acc.images.length; i++) {
        const img = acc.images[i];
        if (img.startsWith("data:image")) {
          const structuredPath = `images/${gameSlug}/${accFolder}/photo-${i + 1}.jpg`;
          filesToCommit.push({
            path: structuredPath,
            contentBase64: img.split(",")[1]
          });
          acc.images[i] = structuredPath;
        }
      }
    }

    // 4. Always include updated js/data.js
    const dataJsText = generateDataJsContent(publishCopy);
    filesToCommit.push({
      path: "js/data.js",
      contentBase64: btoa(unescape(encodeURIComponent(dataJsText)))
    });

    // 5. If Full Install requested, bundle index.html, css/styles.css, js/app.js, and existing cover assets too
    if (includeCoreFiles) {
      logBox.textContent += "📦 Bundling index.html, css/styles.css, and js/app.js...
";
      const coreAssets = ["index.html", "css/styles.css", "js/app.js"];
      for (const assetPath of coreAssets) {
        const b64 = await urlToBase64(assetPath);
        filesToCommit.push({ path: assetPath, contentBase64: b64 });
      }
    }

    logBox.textContent += `📤 Uploading ${filesToCommit.length} file(s) & creating folders in one commit...
`;

    // Get latest commit SHA on branch
    const refData = await ghApi(owner, repo, token, `/git/ref/heads/${branch}`);
    const latestCommitSha = refData.object.sha;
    const commitData = await ghApi(owner, repo, token, `/git/commits/${latestCommitSha}`);
    const baseTreeSha = commitData.tree.sha;

    // Create blobs for every file
    const treeItems = [];
    for (const f of filesToCommit) {
      logBox.textContent += `   • Preparing ${f.path}
`;
      const blobRes = await ghApi(owner, repo, token, `/git/blobs`, "POST", {
        content: f.contentBase64,
        encoding: "base64"
      });
      treeItems.push({
        path: f.path,
        mode: "100644",
        type: "blob",
        sha: blobRes.sha
      });
    }

    // Create new Git Tree (automatically creates all nested folders!)
    const newTree = await ghApi(owner, repo, token, `/git/trees`, "POST", {
      base_tree: baseTreeSha,
      tree: treeItems
    });

    // Create single atomic commit
    const newCommit = await ghApi(owner, repo, token, `/git/commits`, "POST", {
      message: includeCoreFiles ? "Deploy full Game Accounts Marketplace" : "Update game accounts & images from mobile studio",
      tree: newTree.sha,
      parents: [latestCommitSha]
    });

    // Move branch pointer to new commit
    await ghApi(owner, repo, token, `/git/refs/heads/${branch}`, "PATCH", {
      sha: newCommit.sha
    });

    storeData = publishCopy;
    persistStoreData();
    logBox.textContent += `
✅ DONE! Created all folders & pushed ${filesToCommit.length} files in 1 commit!
🌐 Live at: https://${owner.toLowerCase()}.github.io (updates in ~60 sec)`;
  } catch (err) {
    logBox.textContent += `
❌ Error: ${err.message}`;
  } finally {
    btn1.disabled = false;
    btn2.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", renderAll);
