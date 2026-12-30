// Navbar toggle + validasi form untuk landing page

document.addEventListener("DOMContentLoaded", () => {
  // 1. Navbar toggle (mobile)
  const menuBtn = document.getElementById("menu-btn");
  const navMenu = document.getElementById("nav-menu");

  if (menuBtn && navMenu) {
    menuBtn.addEventListener("click", () => {
      const isHidden = navMenu.classList.toggle("hidden");
      menuBtn.setAttribute("aria-expanded", String(!isHidden));
    });
  }

  // 2. Validasi form kontak
  const form = document.getElementById("contact-form");
  if (!form) return;

  const inputNama = document.getElementById("input-nama");
  const inputEmail = document.getElementById("input-email");
  const errorNama = document.getElementById("error-nama");
  const errorEmail = document.getElementById("error-email");
  const formSuccess = document.getElementById("form-success");

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showError(inputEl, errorEl, message) {
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
    inputEl.classList.remove("border-line");
    inputEl.classList.add("border-red-500");
  }

  function clearError(inputEl, errorEl) {
    errorEl.textContent = "";
    errorEl.classList.add("hidden");
    inputEl.classList.remove("border-red-500");
    inputEl.classList.add("border-line");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let valid = true;

    const nama = inputNama.value.trim();
    const email = inputEmail.value.trim();

    // Validasi nama: wajib, minimal 3 karakter
    if (nama === "") {
      showError(inputNama, errorNama, "Nama wajib diisi.");
      valid = false;
    } else if (nama.length < 3) {
      showError(inputNama, errorNama, "Nama minimal 3 karakter.");
      valid = false;
    } else {
      clearError(inputNama, errorNama);
    }

    // Validasi email: wajib + format
    if (email === "") {
      showError(inputEmail, errorEmail, "Email wajib diisi.");
      valid = false;
    } else if (!emailPattern.test(email)) {
      showError(inputEmail, errorEmail, "Format email tidak valid (contoh: nama@email.com).");
      valid = false;
    } else {
      clearError(inputEmail, errorEmail);
    }

    if (!valid) {
      formSuccess.classList.add("hidden");
      return;
    }

    formSuccess.textContent = `Terima kasih, ${nama}! Pesan kamu berhasil dikirim.`;
    formSuccess.classList.remove("hidden");
    form.reset();
  });

  // Hapus pesan error saat user mengetik ulang
  inputNama.addEventListener("input", () => clearError(inputNama, errorNama));
  inputEmail.addEventListener("input", () => clearError(inputEmail, errorEmail));
});
