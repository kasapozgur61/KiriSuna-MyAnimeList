/* ==========================================================================
   KiriSuna-MyAnimeList | Ortak Arayüz Yardımcıları ve Mobil Menü Yönetimi
   Tüm DOM güncellemeleri güvenli şekilde createElement ve textContent ile yapılır.
   ========================================================================== */

(function (global) {
  'use strict';

  function clearElement(element) {
    if (!element) return;
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast-' + type : '');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function renderLoading(container, message) {
    if (!container) return;
    clearElement(container);

    const wrap = document.createElement('div');
    wrap.className = 'loading-state';

    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const text = document.createElement('p');
    text.textContent = message || 'Veriler yükleniyor...';

    wrap.appendChild(spinner);
    wrap.appendChild(text);
    container.appendChild(wrap);
  }

  function renderError(container, message, onRetry) {
    if (!container) return;
    clearElement(container);

    const wrap = document.createElement('div');
    wrap.className = 'error-state';

    const text = document.createElement('p');
    text.textContent = message || 'Veriler alınırken bir hata oluştu.';
    wrap.appendChild(text);

    if (typeof onRetry === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = 'Tekrar Dene';
      btn.addEventListener('click', onRetry);
      wrap.appendChild(btn);
    }

    container.appendChild(wrap);
  }

  function renderEmpty(container, message, ctaHref, ctaLabel) {
    if (!container) return;
    clearElement(container);

    const wrap = document.createElement('div');
    wrap.className = 'empty-state';

    const text = document.createElement('p');
    text.textContent = message || 'Gösterilecek içerik bulunamadı.';
    wrap.appendChild(text);

    if (ctaHref && ctaLabel) {
      const link = document.createElement('a');
      link.href = ctaHref;
      link.className = 'btn btn-primary btn-sm';
      link.textContent = ctaLabel;
      wrap.appendChild(link);
    }

    container.appendChild(wrap);
  }

  /* Yüklenen avatar/banner dosyasını localStorage için optimize eder */
  function compressImageFile(file, maxWidth, maxHeight, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Lütfen geçerli bir görsel dosyası seçin.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Görsel okunamadı.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Görsel işlenemedi.'));
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          try {
            const dataUrl = canvas.toDataURL('image/jpeg', quality || 0.82);
            resolve(dataUrl);
          } catch (err) {
            reject(new Error('Görsel dönüştürülemedi.'));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* Üst menüdeki kullanıcı durum alanını günceller */
  function updateNavbarUser() {
    const area = document.getElementById('navUserArea');
    if (!area || !global.KiriSunaAuth) return;

    clearElement(area);
    const user = global.KiriSunaAuth.getCurrentUser();

    if (!user) {
      const loginLink = document.createElement('a');
      loginLink.href = 'profil.html';
      loginLink.className = 'btn btn-primary btn-sm';
      loginLink.textContent = 'Giriş Yap / Kayıt Ol';
      area.appendChild(loginLink);
      return;
    }

    const pill = document.createElement('a');
    pill.href = 'profil.html';
    pill.className = 'nav-user-pill';
    pill.setAttribute('aria-label', user.displayName + ' profiline git');

    const avatar = document.createElement('img');
    avatar.className = 'nav-user-avatar';
    avatar.src = user.avatar || 'img/default-avatar.svg';
    avatar.alt = user.displayName + ' profil fotoğrafı';
    avatar.addEventListener('error', () => {
      avatar.src = 'img/default-avatar.svg';
    });

    const nameSpan = document.createElement('span');
    nameSpan.className = 'nav-user-name';
    nameSpan.textContent = user.displayName;

    pill.appendChild(avatar);
    pill.appendChild(nameSpan);
    area.appendChild(pill);
  }

  /* Mobilde açılıp kapanan gezinme menüsü */
  function initMobileMenu() {
    const toggleBtn = document.getElementById('navToggle');
    const mainNav = document.getElementById('mainNav');
    if (!toggleBtn || !mainNav) return;

    function closeMenu() {
      mainNav.classList.remove('is-open');
      toggleBtn.classList.remove('is-active');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }

    toggleBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      toggleBtn.classList.toggle('is-active', isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    const navLinks = mainNav.querySelectorAll('a');
    navLinks.forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mainNav.classList.contains('is-open')) {
        closeMenu();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    updateNavbarUser();
  });

  global.KiriSunaUI = {
    clearElement,
    showToast,
    renderLoading,
    renderError,
    renderEmpty,
    compressImageFile,
    updateNavbarUser
  };
})(window);
