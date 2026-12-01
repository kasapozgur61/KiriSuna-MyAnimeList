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

  /* Yüklenen avatar/banner dosyasını yüksek çözünürlükte (HD/WebP) optimize eder */
  function compressImageFile(file, targetWidth, targetHeight, quality, options) {
    const opts = options || {};
    const coverCrop = Boolean(opts.coverCrop);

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
          const srcW = img.naturalWidth || img.width;
          const srcH = img.naturalHeight || img.height;

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          if (coverCrop && targetWidth && targetHeight) {
            /* Hedef en-boy oranına merkezden net kırpma (gereksiz büyütme yapmadan) */
            const targetRatio = targetWidth / targetHeight;
            const srcRatio = srcW / srcH;

            let cropW = srcW;
            let cropH = srcH;
            let offsetX = 0;
            let offsetY = 0;

            if (srcRatio > targetRatio) {
              cropW = Math.round(srcH * targetRatio);
              offsetX = Math.round((srcW - cropW) / 2);
            } else {
              cropH = Math.round(srcW / targetRatio);
              offsetY = Math.round((srcH - cropH) / 2);
            }

            const outW = Math.min(cropW, targetWidth);
            const outH = Math.round(outW / targetRatio);

            canvas.width = outW;
            canvas.height = outH;
            ctx.drawImage(img, offsetX, offsetY, cropW, cropH, 0, 0, outW, outH);
          } else {
            const ratio = Math.min(targetWidth / srcW, targetHeight / srcH, 1);
            canvas.width = Math.max(1, Math.round(srcW * ratio));
            canvas.height = Math.max(1, Math.round(srcH * ratio));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          }

          try {
            const q = quality || 0.92;
            const webpUrl = canvas.toDataURL('image/webp', q);
            if (webpUrl && webpUrl.startsWith('data:image/webp')) {
              resolve(webpUrl);
              return;
            }
            resolve(canvas.toDataURL('image/jpeg', q));
          } catch (err) {
            reject(new Error('Görsel dönüştürülemedi.'));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* Görseli sıkıştırmadan orijinal 4K / tam çözünürlükte okur */
  function readOriginalImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Lütfen geçerli bir görsel dosyası seçin.'));
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        reject(new Error('Görsel boyutu 25 MB sınırını aşıyor.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Görsel okunamadı.'));
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
  }

  /* Üst menüdeki kullanıcı durum alanını günceller */
  async function updateNavbarUser() {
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

    const media = await global.KiriSunaAuth.resolveUserMedia(user);
    clearElement(area);

    const pill = document.createElement('a');
    pill.href = 'profil.html';
    pill.className = 'nav-user-pill';
    pill.setAttribute('aria-label', user.displayName + ' profiline git');

    const avatar = document.createElement('img');
    avatar.className = 'nav-user-avatar';
    avatar.src = media.avatar || 'img/default-avatar.svg';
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
    readOriginalImageFile,
    updateNavbarUser
  };
})(window);
