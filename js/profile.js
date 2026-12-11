/* ==========================================================================
   KiriSuna-MyAnimeList | Profil, Giriş/Kayıt ve Kişisel Liste Kontrolcüsü
   Benzersiz kullanıcı adı doğrulaması, avatar/banner yükleme ve liste yönetimi.
   ========================================================================== */

(function () {
  'use strict';

  let activeGroupFilter = 'all';
  let listSearchQuery = '';
  let pendingAvatarData = '';
  let pendingBannerData = '';

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message || '';
    if (input) input.classList.toggle('is-invalid', Boolean(message));
  }

  function setFeedback(elId, message, type) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = message || '';
    el.className = 'form-feedback' + (type ? ' is-' + type : '');
  }

  function isSafeHttpUrl(value) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (err) {
      return false;
    }
  }

  /* Giriş / Kayıt Sekme Geçişi */
  function initAuthTabs() {
    const tabLogin = document.getElementById('tabLogin');
    const tabRegister = document.getElementById('tabRegister');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    if (!tabLogin || !tabRegister || !loginForm || !registerForm) return;

    function switchTab(mode) {
      const isLogin = mode === 'login';
      tabLogin.classList.toggle('active', isLogin);
      tabRegister.classList.toggle('active', !isLogin);
      tabLogin.setAttribute('aria-selected', String(isLogin));
      tabRegister.setAttribute('aria-selected', String(!isLogin));
      loginForm.hidden = !isLogin;
      registerForm.hidden = isLogin;
      setFeedback('loginFeedback', '');
      setFeedback('registerFeedback', '');
    }

    tabLogin.addEventListener('click', () => switchTab('login'));
    tabRegister.addEventListener('click', () => switchTab('register'));
  }

  /* Giriş ve Kayıt Form İşlemleri */
  function initAuthForms() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const regUsernameInput = document.getElementById('regUsername');
    const regUsernameStatus = document.getElementById('regUsernameStatus');

    if (regUsernameInput && regUsernameStatus) {
      regUsernameInput.addEventListener('input', () => {
        const val = regUsernameInput.value.trim();
        setFieldError('regUsername', 'regUsernameError', '');

        if (!val) {
          regUsernameStatus.textContent = '3-20 karakter, harf, rakam veya alt çizgi (_)';
          regUsernameStatus.className = 'field-hint';
          return;
        }
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(val)) {
          regUsernameStatus.textContent = 'Geçersiz biçim: 3-20 karakter (harf, rakam, _)';
          regUsernameStatus.className = 'field-hint is-taken';
          return;
        }
        if (window.KiriSunaAuth.isUsernameTaken(val)) {
          regUsernameStatus.textContent = 'Bu kullanıcı adı başka biri tarafından kullanılıyor.';
          regUsernameStatus.className = 'field-hint is-taken';
        } else {
          regUsernameStatus.textContent = 'Bu kullanıcı adı müsait!';
          regUsernameStatus.className = 'field-hint is-available';
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFeedback('loginFeedback', '');

        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        let isValid = true;

        if (username.length < 3) {
          setFieldError('loginUsername', 'loginUsernameError', 'Kullanıcı adı en az 3 karakter olmalıdır.');
          isValid = false;
        } else {
          setFieldError('loginUsername', 'loginUsernameError', '');
        }

        if (password.length < 6) {
          setFieldError('loginPassword', 'loginPasswordError', 'Şifre en az 6 karakter olmalıdır.');
          isValid = false;
        } else {
          setFieldError('loginPassword', 'loginPasswordError', '');
        }

        if (!isValid) return;

        const result = await window.KiriSunaAuth.loginUser(username, password);
        if (!result.ok) {
          setFeedback('loginFeedback', result.error, 'error');
          return;
        }

        loginForm.reset();
        window.KiriSunaUI.updateNavbarUser();
        window.KiriSunaUI.showToast('Hoş geldin, ' + result.user.displayName + '!', 'success');
        renderPageView();
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFeedback('registerFeedback', '');

        const username = document.getElementById('regUsername').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const passwordConfirm = document.getElementById('regPasswordConfirm').value;
        let isValid = true;

        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          setFieldError(
            'regUsername',
            'regUsernameError',
            'Kullanıcı adı 3-20 karakter olmalı; yalnızca harf, rakam ve _ içerebilir.'
          );
          isValid = false;
        } else if (window.KiriSunaAuth.isUsernameTaken(username)) {
          setFieldError(
            'regUsername',
            'regUsernameError',
            'Bu kullanıcı adı zaten alınmış. Farklı bir kullanıcı adı seçin.'
          );
          isValid = false;
        } else {
          setFieldError('regUsername', 'regUsernameError', '');
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFieldError('regEmail', 'regEmailError', 'Lütfen geçerli bir e-posta adresi girin.');
          isValid = false;
        } else {
          setFieldError('regEmail', 'regEmailError', '');
        }

        if (password.length < 6) {
          setFieldError('regPassword', 'regPasswordError', 'Şifre en az 6 karakter olmalıdır.');
          isValid = false;
        } else {
          setFieldError('regPassword', 'regPasswordError', '');
        }

        if (password !== passwordConfirm) {
          setFieldError('regPasswordConfirm', 'regPasswordConfirmError', 'Şifreler birbiriyle eşleşmiyor.');
          isValid = false;
        } else {
          setFieldError('regPasswordConfirm', 'regPasswordConfirmError', '');
        }

        if (!isValid) return;

        const result = await window.KiriSunaAuth.registerUser({ username, email, password });
        if (!result.ok) {
          if (result.field === 'username') {
            setFieldError('regUsername', 'regUsernameError', result.error);
          } else {
            setFeedback('registerFeedback', result.error, 'error');
          }
          return;
        }

        registerForm.reset();
        window.KiriSunaUI.updateNavbarUser();
        window.KiriSunaUI.showToast('Hesabınız oluşturuldu! Profilinize hoş geldiniz.', 'success');
        renderPageView();
      });
    }
  }

  /* Profil Üst Bilgisi ve İstatistikleri Çiz */
  async function renderProfileHeader(user) {
    const bannerImg = document.getElementById('profileBannerImg');
    const avatarImg = document.getElementById('profileAvatarImg');
    const displayNameEl = document.getElementById('profileDisplayName');
    const handleEl = document.getElementById('profileHandle');
    const bioEl = document.getElementById('profileBio');

    const media = await window.KiriSunaAuth.resolveUserMedia(user);

    if (bannerImg) {
      bannerImg.src = media.banner || 'img/default-banner.svg';
      bannerImg.alt = user.displayName + ' profil banner görseli';
    }
    if (avatarImg) {
      avatarImg.src = media.avatar || 'img/default-avatar.svg';
      avatarImg.alt = user.displayName + ' profil fotoğrafı';
    }
    if (displayNameEl) displayNameEl.textContent = user.displayName;
    if (handleEl) handleEl.textContent = '@' + user.username;
    if (bioEl) bioEl.textContent = user.bio || 'Henüz biyografi eklenmedi.';

    /* Düzenleme formu alanlarını doldur */
    const editName = document.getElementById('editDisplayName');
    const editBio = document.getElementById('editBio');
    const avatarUrl = document.getElementById('avatarUrlInput');
    const bannerUrl = document.getElementById('bannerUrlInput');

    if (editName) editName.value = user.displayName || '';
    if (editBio) editBio.value = user.bio || '';
    if (avatarUrl) {
      avatarUrl.value = user.avatar && user.avatar.startsWith('http') ? user.avatar : '';
    }
    if (bannerUrl) {
      bannerUrl.value = user.banner && user.banner.startsWith('http') ? user.banner : '';
    }
  }

  function renderProfileStats(allItems) {
    const total = allItems.length;
    const watched = allItems.filter((item) => item.status === 'izledim').length;
    const watching = allItems.filter((item) => item.status === 'izliyorum').length;
    const planned = allItems.filter((item) => item.status === 'planliyorum').length;

    const elTotal = document.getElementById('statTotal');
    const elWatched = document.getElementById('statWatched');
    const elWatching = document.getElementById('statWatching');
    const elPlanned = document.getElementById('statPlanned');

    if (elTotal) elTotal.textContent = String(total);
    if (elWatched) elWatched.textContent = String(watched);
    if (elWatching) elWatching.textContent = String(watching);
    if (elPlanned) elPlanned.textContent = String(planned);
  }

  /* Kullanıcının Kişisel Anime Listesini Oluştur (createElement + textContent) */
  function renderUserAnimeList() {
    const grid = document.getElementById('userAnimeGrid');
    const emptyBox = document.getElementById('profileListEmpty');
    if (!grid || !emptyBox) return;

    const allItems = window.KiriSunaAuth.getUserAnimeArray();
    renderProfileStats(allItems);

    const filtered = allItems.filter((item) => {
      const matchesGroup = activeGroupFilter === 'all' || item.status === activeGroupFilter;
      const matchesSearch =
        !listSearchQuery ||
        item.title.toLowerCase().includes(listSearchQuery.toLowerCase());
      return matchesGroup && matchesSearch;
    });

    window.KiriSunaUI.clearElement(grid);
    window.KiriSunaUI.clearElement(emptyBox);

    if (!filtered.length) {
      const message = allItems.length
        ? 'Bu grupta veya arama kriterinde kayıtlı anime bulunmuyor.'
        : 'Listenizde henüz anime yok. Tüm Animeler sayfasından beğendiklerinizi ekleyin!';
      window.KiriSunaUI.renderEmpty(emptyBox, message, 'animeler.html', 'Animeleri Keşfet');
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'user-anime-card';

      const poster = document.createElement('img');
      poster.className = 'user-anime-poster';
      poster.src = entry.image || 'img/poster-placeholder.svg';
      poster.alt = entry.title + ' afişi';
      poster.addEventListener('error', () => {
        poster.src = 'img/poster-placeholder.svg';
      });

      const info = document.createElement('div');
      info.className = 'user-anime-info';

      const title = document.createElement('h3');
      title.className = 'user-anime-title';
      title.textContent = entry.title;

      const meta = document.createElement('div');
      meta.className = 'anime-card-meta';
      const metaParts = [entry.type || 'TV'];
      if (entry.year) metaParts.push(String(entry.year));
      if (entry.score) metaParts.push('MAL ★ ' + Number(entry.score).toFixed(2));
      meta.textContent = metaParts.join(' • ');

      /* Grup Değiştirme ve Kaldırma Satırı */
      const controls = document.createElement('div');
      controls.className = 'user-anime-controls';

      const statusSelect = document.createElement('select');
      statusSelect.className = 'quick-list-select';
      statusSelect.setAttribute('aria-label', entry.title + ' grup durumu');

      Object.keys(window.KiriSunaAuth.STATUS_LABELS).forEach((key) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = window.KiriSunaAuth.STATUS_LABELS[key];
        statusSelect.appendChild(opt);
      });
      statusSelect.value = entry.status;

      statusSelect.addEventListener('change', () => {
        const res = window.KiriSunaAuth.updateAnimeEntry(entry.mal_id, {
          status: statusSelect.value
        });
        if (res.ok) {
          window.KiriSunaUI.showToast(
            '"' + entry.title + '" → ' + window.KiriSunaAuth.STATUS_LABELS[statusSelect.value],
            'success'
          );
          renderUserAnimeList();
        }
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-danger btn-sm';
      removeBtn.textContent = 'Kaldır';
      removeBtn.addEventListener('click', () => {
        const res = window.KiriSunaAuth.removeAnimeFromList(entry.mal_id);
        if (res.ok) {
          window.KiriSunaUI.showToast('"' + entry.title + '" listenizden silindi.');
          renderUserAnimeList();
        }
      });

      controls.appendChild(statusSelect);
      controls.appendChild(removeBtn);

      /* Bölüm ve Kişisel Puan Satırı */
      const progress = document.createElement('div');
      progress.className = 'user-anime-progress';

      const epLabel = document.createElement('label');
      epLabel.textContent = 'Bölüm: ';

      const epInput = document.createElement('input');
      epInput.type = 'number';
      epInput.min = '0';
      if (entry.episodes > 0) epInput.max = String(entry.episodes);
      epInput.value = String(entry.watchedEpisodes || 0);
      epInput.className = 'mini-input';
      epInput.setAttribute('aria-label', entry.title + ' izlenen bölüm sayısı');
      epInput.addEventListener('change', () => {
        window.KiriSunaAuth.updateAnimeEntry(entry.mal_id, {
          watchedEpisodes: epInput.value
        });
        window.KiriSunaUI.showToast('Bölüm ilerlemesi güncellendi.', 'success');
      });

      const epTotal = document.createElement('span');
      epTotal.textContent = ' / ' + (entry.episodes > 0 ? entry.episodes : '?');

      epLabel.appendChild(epInput);
      epLabel.appendChild(epTotal);

      const scoreLabel = document.createElement('label');
      scoreLabel.textContent = 'Puanım: ';

      const scoreSelect = document.createElement('select');
      scoreSelect.className = 'mini-input';
      scoreSelect.setAttribute('aria-label', entry.title + ' kişisel puanım');

      const emptyScoreOpt = document.createElement('option');
      emptyScoreOpt.value = '';
      emptyScoreOpt.textContent = '-';
      scoreSelect.appendChild(emptyScoreOpt);

      for (let s = 10; s >= 1; s -= 1) {
        const opt = document.createElement('option');
        opt.value = String(s);
        opt.textContent = String(s);
        scoreSelect.appendChild(opt);
      }
      scoreSelect.value = entry.userScore || '';

      scoreSelect.addEventListener('change', () => {
        window.KiriSunaAuth.updateAnimeEntry(entry.mal_id, {
          userScore: scoreSelect.value
        });
        window.KiriSunaUI.showToast('Kişisel puanınız kaydedildi.', 'success');
      });

      scoreLabel.appendChild(scoreSelect);

      progress.appendChild(epLabel);
      progress.appendChild(scoreLabel);

      info.appendChild(title);
      info.appendChild(meta);
      info.appendChild(controls);
      info.appendChild(progress);

      card.appendChild(poster);
      card.appendChild(info);
      fragment.appendChild(card);
    });

    grid.appendChild(fragment);
  }

  /* Profil Düzenleme, Fotoğraf/Banner Yükleme ve Çıkış Olayları */
  function initProfileControls() {
    const toggleEditBtn = document.getElementById('toggleEditProfileBtn');
    const cancelEditBtn = document.getElementById('cancelEditProfileBtn');
    const editPanel = document.getElementById('profileEditPanel');
    const editForm = document.getElementById('profileEditForm');
    const logoutBtn = document.getElementById('logoutBtn');
    const resetMediaBtn = document.getElementById('resetMediaBtn');

    const avatarFileInput = document.getElementById('avatarFileInput');
    const bannerFileInput = document.getElementById('bannerFileInput');
    const avatarImg = document.getElementById('profileAvatarImg');
    const bannerImg = document.getElementById('profileBannerImg');

    if (toggleEditBtn && editPanel) {
      toggleEditBtn.addEventListener('click', () => {
        editPanel.hidden = !editPanel.hidden;
      });
    }

    if (cancelEditBtn && editPanel) {
      cancelEditBtn.addEventListener('click', () => {
        pendingAvatarData = '';
        pendingBannerData = '';
        setFieldError('editDisplayName', 'editDisplayNameError', '');
        setFieldError('avatarUrlInput', 'avatarUrlError', '');
        setFieldError('bannerUrlInput', 'bannerUrlError', '');
        editPanel.hidden = true;
        const user = window.KiriSunaAuth.getCurrentUser();
        if (user) renderProfileHeader(user);
      });
    }

    if (avatarFileInput) {
      avatarFileInput.addEventListener('change', async () => {
        const file = avatarFileInput.files && avatarFileInput.files[0];
        if (!file) return;
        try {
          pendingAvatarData = await window.KiriSunaUI.readOriginalImageFile(file);
          if (avatarImg) avatarImg.src = pendingAvatarData;
          window.KiriSunaUI.showToast('Profil fotoğrafı orijinal kalitede yüklendi. Kaydetmeyi unutmayın.');
        } catch (err) {
          window.KiriSunaUI.showToast(err.message, 'error');
        }
      });
    }

    if (bannerFileInput) {
      bannerFileInput.addEventListener('change', async () => {
        const file = bannerFileInput.files && bannerFileInput.files[0];
        if (!file) return;
        try {
          pendingBannerData = await window.KiriSunaUI.readOriginalImageFile(file);
          if (bannerImg) bannerImg.src = pendingBannerData;
          window.KiriSunaUI.showToast('Banner 4K / orijinal kalitede önizlendi. Kaydetmeyi unutmayın.');
        } catch (err) {
          window.KiriSunaUI.showToast(err.message, 'error');
        }
      });
    }

    if (resetMediaBtn) {
      resetMediaBtn.addEventListener('click', () => {
        pendingAvatarData = 'img/default-avatar.svg';
        pendingBannerData = 'img/default-banner.svg';
        const avatarUrl = document.getElementById('avatarUrlInput');
        const bannerUrl = document.getElementById('bannerUrlInput');
        if (avatarUrl) avatarUrl.value = '';
        if (bannerUrl) bannerUrl.value = '';
        if (avatarImg) avatarImg.src = pendingAvatarData;
        if (bannerImg) bannerImg.src = pendingBannerData;
        window.KiriSunaUI.showToast('Varsayılan görseller seçildi. Kaydet butonuna basın.');
      });
    }

    if (editForm) {
      editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const currentUser = window.KiriSunaAuth.getCurrentUser();
        if (!currentUser) return;

        const displayName = document.getElementById('editDisplayName').value.trim();
        const bio = document.getElementById('editBio').value.trim();
        const avatarUrl = document.getElementById('avatarUrlInput').value.trim();
        const bannerUrl = document.getElementById('bannerUrlInput').value.trim();

        let isEditValid = true;
        if (!displayName) {
          setFieldError('editDisplayName', 'editDisplayNameError', 'Görünen ad boş bırakılamaz.');
          isEditValid = false;
        } else {
          setFieldError('editDisplayName', 'editDisplayNameError', '');
        }

        if (!pendingAvatarData && avatarUrl && !isSafeHttpUrl(avatarUrl)) {
          setFieldError('avatarUrlInput', 'avatarUrlError', 'Geçerli bir http:// veya https:// görsel adresi girin.');
          isEditValid = false;
        } else {
          setFieldError('avatarUrlInput', 'avatarUrlError', '');
        }

        if (!pendingBannerData && bannerUrl && !isSafeHttpUrl(bannerUrl)) {
          setFieldError('bannerUrlInput', 'bannerUrlError', 'Geçerli bir http:// veya https:// görsel adresi girin.');
          isEditValid = false;
        } else {
          setFieldError('bannerUrlInput', 'bannerUrlError', '');
        }

        if (!isEditValid) return;

        const updates = { displayName, bio };

        if (pendingAvatarData) {
          if (pendingAvatarData.startsWith('data:image/')) {
            try {
              await window.KiriSunaAuth.saveUserMedia(currentUser.username, 'avatar', pendingAvatarData);
              updates.avatar = 'idb:avatar';
            } catch (err) {
              updates.avatar = pendingAvatarData;
            }
          } else {
            await window.KiriSunaAuth.deleteUserMedia(currentUser.username, 'avatar');
            updates.avatar = pendingAvatarData;
          }
        } else if (avatarUrl) {
          await window.KiriSunaAuth.deleteUserMedia(currentUser.username, 'avatar');
          updates.avatar = avatarUrl;
        }

        if (pendingBannerData) {
          if (pendingBannerData.startsWith('data:image/')) {
            try {
              await window.KiriSunaAuth.saveUserMedia(currentUser.username, 'banner', pendingBannerData);
              updates.banner = 'idb:banner';
            } catch (err) {
              updates.banner = pendingBannerData;
            }
          } else {
            await window.KiriSunaAuth.deleteUserMedia(currentUser.username, 'banner');
            updates.banner = pendingBannerData;
          }
        } else if (bannerUrl) {
          await window.KiriSunaAuth.deleteUserMedia(currentUser.username, 'banner');
          updates.banner = bannerUrl;
        }

        const res = window.KiriSunaAuth.updateProfile(updates);
        if (!res.ok) {
          window.KiriSunaUI.showToast(res.error, 'error');
          return;
        }

        pendingAvatarData = '';
        pendingBannerData = '';
        if (avatarFileInput) avatarFileInput.value = '';
        if (bannerFileInput) bannerFileInput.value = '';
        if (editPanel) editPanel.hidden = true;

        await renderProfileHeader(res.user);
        await window.KiriSunaUI.updateNavbarUser();
        window.KiriSunaUI.showToast('Profiliniz orijinal 4K kalitede güncellendi!', 'success');
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        window.KiriSunaAuth.logoutUser();
        window.KiriSunaUI.updateNavbarUser();
        window.KiriSunaUI.showToast('Oturumunuz kapatıldı.');
        renderPageView();
      });
    }

    /* Liste Sekmeleri ve Arama */
    const tabsWrap = document.getElementById('listTabs');
    if (tabsWrap) {
      const tabs = tabsWrap.querySelectorAll('.list-tab');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          activeGroupFilter = tab.dataset.group || 'all';
          tabs.forEach((t) => {
            const isActive = t === tab;
            t.classList.toggle('active', isActive);
            t.setAttribute('aria-selected', String(isActive));
          });
          renderUserAnimeList();
        });
      });
    }

    const searchInput = document.getElementById('profileListSearch');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        listSearchQuery = searchInput.value.trim();
        renderUserAnimeList();
      });
    }
  }

  function renderPageView() {
    const authSection = document.getElementById('authSection');
    const profileSection = document.getElementById('profileSection');
    const user = window.KiriSunaAuth.getCurrentUser();

    if (!user) {
      if (authSection) authSection.hidden = false;
      if (profileSection) profileSection.hidden = true;
      return;
    }

    if (authSection) authSection.hidden = true;
    if (profileSection) profileSection.hidden = false;

    renderProfileHeader(user);
    renderUserAnimeList();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAuthTabs();
    initAuthForms();
    initProfileControls();
    renderPageView();
  });
})();
