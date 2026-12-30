// Ambil dan tampilkan data dari Public API (JSONPlaceholder Posts)
const API_URL = "https://jsonplaceholder.typicode.com/posts?_limit=6";

document.addEventListener("DOMContentLoaded", () => {
  const loadingEl = document.getElementById("loading");
  const errorEl = document.getElementById("error");
  const errorMessageEl = document.getElementById("error-message");
  const gridEl = document.getElementById("data-grid");
  const retryBtn = document.getElementById("retry-btn");
  const menuBtn = document.getElementById("menu-btn");
const navMenu = document.getElementById("nav-menu");

  // Navbar toggle (sama seperti landing page, untuk mobile)
  if (menuBtn && navMenu) {
    menuBtn.addEventListener("click", () => {
      const isHidden = navMenu.classList.toggle("hidden");
      menuBtn.setAttribute("aria-expanded", String(!isHidden));
    });
  }

  // Escape HTML agar aman saat render data API
  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function setState({ loading, error, errorMessage = "" }) {
    loadingEl.classList.toggle("hidden", !loading);
    errorEl.classList.toggle("hidden", !error);
    if (error && errorMessageEl) errorMessageEl.textContent = errorMessage;
    if (loading || error) gridEl.innerHTML = "";
  }

  function renderPosts(posts) {
    gridEl.innerHTML = posts
      .map(
        (post, index) => `
      <article class="overflow-hidden rounded-md border border-line bg-surface shadow-sm flex flex-col">
        <div class="p-6 flex flex-col flex-1">
          <p class="text-sm font-semibold text-accent mb-2">Artikel ${escapeHtml(String(index + 1).padStart(2, "0"))} • User ${escapeHtml(post.userId)}</p>
          <h3 class="text-lg font-bold mb-2 capitalize">${escapeHtml(post.title)}</h3>
          <p class="text-muted leading-relaxed mb-4">${escapeHtml(post.body)}</p>
          <p class="text-sm text-muted mt-auto">ID: ${escapeHtml(post.id)}</p>
        </div>
      </article>`
      )
      .join("");
  }

  async function fetchPosts() {
    setState({ loading: true, error: false });
    try {
      const response = await fetch(API_URL, { method: "GET" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} - ${response.statusText}`);
      }
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Data kosong dari server.");
      }
      setState({ loading: false, error: false });
      renderPosts(data);
    } catch (err) {
      setState({
        loading: false,
        error: true,
        errorMessage: `Periksa koneksi internet kamu lalu coba lagi. (${err.message})`,
      });
    }
  }

  if (retryBtn) retryBtn.addEventListener("click", fetchPosts);

  fetchPosts();
});
