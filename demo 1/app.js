const API_URL = "https://kitsu.io/api/edge/anime?page[limit]=20&sort=-averageRating";

// ---------- STATE ----------
let allAnime = [];      // data hasil normalisasi dari API Kitsu
let activeAura = "all"; // aura yang sedang aktif
let keyword = "";       // kata kunci pencarian (real-time)

// ---------- ELEMEN ----------
const grid = document.getElementById("grid");
const searchInput = document.getElementById("search");
const auraButtons = document.querySelectorAll("[data-aura]");
const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const emptyState = document.getElementById("empty-state");
const errorMessage = document.getElementById("error-message");
const retryBtn = document.getElementById("retry-btn");
const resultCount = document.getElementById("result-count");

// ---------- UTIL: escape teks dari API agar aman ditampilkan ----------
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// ---------- STATE: LOADING / ERROR / EMPTY ----------
function showLoading(show) {
  loadingState.classList.toggle("hidden", !show);
}

function showError(message) {
  errorMessage.textContent = message;
  errorState.classList.remove("hidden");
}

function hideError() {
  errorState.classList.add("hidden");
}

function updateCount(n) {
  resultCount.textContent =
    n === 0
      ? "Tidak ada judul yang cocok"
      : `${n} judul ditampilkan`;
}

const HIGH_ENERGY_WORDS =
  /\b(action|battle|fight|war|power|strong|adventure|hero|demon|devil|monster|attack|training|tournament|sports|chase|weapon|danger|evil|speed)\b/i;
const MELANCHOLY_WORDS =
  /\b(tragic|tragedy|sad|sadness|death|died|dead|dies|lost|loss|grief|sorrow|lonely|alone|depress|suffer|pain|cry|tears|hopeless|despair|memory|memories|past|goodbye|farewell|melancholy|mourning|regret)\b/i;

function matchAura(anime, aura) {
  switch (aura) {
    case "high-energy":
      return HIGH_ENERGY_WORDS.test(anime.synopsis);
    case "melancholy":
      return MELANCHOLY_WORDS.test(anime.synopsis);
    case "binge":
      return anime.episodes != null && anime.episodes <= 25;
    default:
      return true; // "all" → tampilkan semua
  }
}

// ---------- RENDER: template literal + array method filter/map/join ----------
function render() {
  const hasil = allAnime
    .filter((a) => a.title.toLowerCase().includes(keyword)) // Unified Search
    .filter((a) => matchAura(a, activeAura));               // Aura-Based Discovery

  updateCount(hasil.length);

  emptyState.classList.toggle("hidden", hasil.length !== 0);

  grid.innerHTML = hasil
    .map(
      (a) => `
      <article class="group min-w-0 overflow-hidden rounded-xl border border-ink/10 bg-white/75 transition hover:border-plum/40">
        <div class="relative">
          <img
            src="${escapeHtml(a.poster)}"
            alt="Poster ${escapeHtml(a.title)}"
            loading="lazy"
            class="aspect-[3/4] w-full object-cover transition duration-500 group-hover:scale-[1.02]">
          <span class="absolute right-2 top-2 rounded-md bg-cream/95 px-2 py-0.5 text-xs font-medium text-ink backdrop-blur">
            <span class="text-amber-600" aria-hidden="true">★</span> ${escapeHtml(a.score ?? "–")}
          </span>
        </div>
        <div class="p-4">
          <h3 class="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-ink transition group-hover:text-primary-deep">
            ${escapeHtml(a.title)}
          </h3>
          <div class="mt-3 flex items-center justify-between text-xs text-ink-muted">
            <span>${escapeHtml(a.episodes ?? "?")} episode</span>
            <span class="rounded-md border border-ink/10 bg-mint/60 px-2 py-0.5 text-ink/70">
              ${escapeHtml(a.type ?? "TV")}
            </span>
          </div>
        </div>
      </article>`
    )
    .join("");
}

// ---------- FETCH: ambil data + loading & error state ----------
async function loadAnime() {
  hideError();
  emptyState.classList.add("hidden");
  grid.innerHTML = "";
  showLoading(true);

  try {
    const res = await fetch(API_URL);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }

    const json = await res.json();

    if (!Array.isArray(json.data) || json.data.length === 0) {
      throw new Error("Data dari API kosong");
    }

    // Normalisasi respons JSON:API Kitsu -> objek flat yang dipakai render()
    allAnime = json.data.map((item) => {
      const at = item.attributes ?? {};
      return {
        id: item.id,
        title: at.canonicalTitle ?? "Tanpa judul",
        poster: at.posterImage?.medium ?? at.posterImage?.original ?? "",
        score: at.averageRating != null ? Math.round(at.averageRating) : null,
        episodes: at.episodeCount,
        type: at.subtype ?? "TV",
        synopsis: at.synopsis ?? "",
      };
    });

    showLoading(false);
    render();
  } catch (err) {
    showLoading(false);
    showError(`Gagal memuat data: ${err.message}. Periksa koneksi internetmu lalu coba lagi.`);
  }
}

// ---------- EVENT 1: input pencarian (real-time saat mengetik) ----------
searchInput.addEventListener("input", (e) => {
  keyword = e.target.value.trim().toLowerCase();
  render();
});

// ---------- EVENT 2: klik tombol Aura ----------
auraButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    activeAura = btn.dataset.aura;

    // update styling tombol aktif
    auraButtons.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("bg-ink", isActive);
      b.classList.toggle("text-cream", isActive);
      b.classList.toggle("border-ink", isActive);
      b.classList.toggle("bg-white/50", !isActive);
      b.classList.toggle("text-ink/65", !isActive);
      b.classList.toggle("border-ink/10", !isActive);
      b.classList.toggle("hover:border-ink/30", !isActive);
      b.classList.toggle("hover:text-ink", !isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });

    render();
  });
});

// ---------- EVENT 3: klik tombol "Coba lagi" ----------
retryBtn.addEventListener("click", loadAnime);

// ---------- MULAI ----------
loadAnime();
