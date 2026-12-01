/* ==========================================================================
   KiriSuna-MyAnimeList | Kullanıcı Hesap, Oturum ve Liste Veri Katmanı
   localStorage tabanlı benzersiz kullanıcı adı kontrolü ve profil ayrımı.
   ========================================================================== */

(function (global) {
  'use strict';

  const USERS_STORAGE_KEY = 'kirisuna_users_v1';
  const SESSION_STORAGE_KEY = 'kirisuna_session_v1';
  const MEDIA_DB_NAME = 'kirisuna_media_db_v1';
  const MEDIA_STORE_NAME = 'userMedia';

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB desteklenmiyor.'));
        return;
      }
      const req = global.indexedDB.open(MEDIA_DB_NAME, 1);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
          db.createObjectStore(MEDIA_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Medya veritabanı açılamadı.'));
    });
  }

  async function saveUserMedia(username, mediaType, dataUrl) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      store.put(dataUrl, username + '::' + mediaType);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Görsel kaydedilemedi.'));
    });
  }

  async function loadUserMedia(username, mediaType) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
        const store = tx.objectStore(MEDIA_STORE_NAME);
        const req = store.get(username + '::' + mediaType);
        req.onsuccess = () => resolve(req.result || '');
        req.onerror = () => resolve('');
      });
    } catch (err) {
      return '';
    }
  }

  async function deleteUserMedia(username, mediaType) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
        tx.objectStore(MEDIA_STORE_NAME).delete(username + '::' + mediaType);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (err) {
      return false;
    }
  }

  async function resolveUserMedia(user) {
    if (!user) {
      return {
        avatar: 'img/default-avatar.svg',
        banner: 'img/default-banner.svg'
      };
    }

    let avatar = user.avatar || 'img/default-avatar.svg';
    let banner = user.banner || 'img/default-banner.svg';

    if (avatar === 'idb:avatar') {
      const storedAvatar = await loadUserMedia(user.username, 'avatar');
      avatar = storedAvatar || 'img/default-avatar.svg';
    }
    if (banner === 'idb:banner') {
      const storedBanner = await loadUserMedia(user.username, 'banner');
      banner = storedBanner || 'img/default-banner.svg';
    }

    return { avatar, banner };
  }

  const STATUS_LABELS = {
    izledim: 'İzledim',
    izliyorum: 'İzlemeye Devam Ediyorum',
    planliyorum: 'İzlemeyi Planlıyorum'
  };

  function normalizeUsername(username) {
    return String(username || '').trim().toLowerCase();
  }

  function loadAllUsers() {
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function saveAllUsers(usersMap) {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usersMap));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: 'Tarayıcı depolama alanı dolu. Daha küçük boyutlu bir görsel seçmeyi deneyin.'
      };
    }
  }

  /* Şifre özetleme (Web Crypto SHA-256 + file:// yedek özetleyici) */
  async function hashPassword(plainText) {
    const salted = 'kirisuna_salt_2026::' + String(plainText);
    if (global.crypto && global.crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(salted);
        const hashBuffer = await global.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (err) {
        // Yedek fonksiyona düş
      }
    }
    let hash = 5381;
    for (let i = 0; i < salted.length; i += 1) {
      hash = ((hash << 5) + hash) ^ salted.charCodeAt(i);
    }
    return 'fb_' + (hash >>> 0).toString(16);
  }

  function isUsernameTaken(username) {
    const normalized = normalizeUsername(username);
    if (!normalized) return false;
    const users = loadAllUsers();
    return Object.prototype.hasOwnProperty.call(users, normalized);
  }

  async function registerUser({ username, email, password }) {
    const trimmedName = String(username || '').trim();
    const normalized = normalizeUsername(trimmedName);

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmedName)) {
      return {
        ok: false,
        field: 'username',
        error: 'Kullanıcı adı 3-20 karakter olmalı; yalnızca harf, rakam ve _ içerebilir.'
      };
    }

    const users = loadAllUsers();
    if (Object.prototype.hasOwnProperty.call(users, normalized)) {
      return {
        ok: false,
        field: 'username',
        error: 'Bu kullanıcı adı başka bir kullanıcı tarafından alınmış.'
      };
    }

    const passwordHash = await hashPassword(password);
    users[normalized] = {
      username: normalized,
      displayName: trimmedName,
      email: String(email || '').trim(),
      passwordHash,
      bio: 'KiriSuna MAL üzerinde anime listemi oluşturuyorum.',
      avatar: 'img/default-avatar.svg',
      banner: 'img/default-banner.svg',
      createdAt: new Date().toISOString(),
      animeList: {}
    };

    const saved = saveAllUsers(users);
    if (!saved.ok) {
      return { ok: false, error: saved.error };
    }

    localStorage.setItem(SESSION_STORAGE_KEY, normalized);
    return { ok: true, user: users[normalized] };
  }

  async function loginUser(username, password) {
    const normalized = normalizeUsername(username);
    const users = loadAllUsers();
    const user = users[normalized];

    if (!user) {
      return { ok: false, error: 'Kullanıcı adı veya şifre hatalı.' };
    }

    const passwordHash = await hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return { ok: false, error: 'Kullanıcı adı veya şifre hatalı.' };
    }

    localStorage.setItem(SESSION_STORAGE_KEY, normalized);
    return { ok: true, user };
  }

  function logoutUser() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  function getCurrentUsername() {
    return localStorage.getItem(SESSION_STORAGE_KEY) || '';
  }

  function getCurrentUser() {
    const active = getCurrentUsername();
    if (!active) return null;
    const users = loadAllUsers();
    return users[active] || null;
  }

  function updateProfile(updates) {
    const active = getCurrentUsername();
    if (!active) return { ok: false, error: 'Önce giriş yapmalısınız.' };

    const users = loadAllUsers();
    const user = users[active];
    if (!user) return { ok: false, error: 'Kullanıcı bulunamadı.' };

    if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
      user.displayName = updates.displayName.trim().slice(0, 32);
    }
    if (typeof updates.bio === 'string') {
      user.bio = updates.bio.trim().slice(0, 160);
    }
    if (typeof updates.avatar === 'string' && updates.avatar.trim()) {
      user.avatar = updates.avatar.trim();
    }
    if (typeof updates.banner === 'string' && updates.banner.trim()) {
      user.banner = updates.banner.trim();
    }

    const saved = saveAllUsers(users);
    if (!saved.ok) return saved;
    return { ok: true, user };
  }

  function setAnimeStatus(animeObj, statusGroup) {
    const active = getCurrentUsername();
    if (!active) {
      return { ok: false, requiresAuth: true, error: 'Listeye eklemek için önce giriş yapmalısınız.' };
    }

    const users = loadAllUsers();
    const user = users[active];
    if (!user) return { ok: false, error: 'Oturum bulunamadı.' };

    if (!user.animeList || typeof user.animeList !== 'object') {
      user.animeList = {};
    }

    const idKey = String(animeObj.mal_id);

    if (!statusGroup) {
      delete user.animeList[idKey];
      const saved = saveAllUsers(users);
      return saved.ok ? { ok: true, removed: true } : saved;
    }

    if (!Object.prototype.hasOwnProperty.call(STATUS_LABELS, statusGroup)) {
      return { ok: false, error: 'Geçersiz liste grubu.' };
    }

    const existing = user.animeList[idKey];
    const totalEpisodes = Number(animeObj.episodes) || (existing ? existing.episodes : 0);
    let watchedEpisodes = existing ? Number(existing.watchedEpisodes) || 0 : 0;
    if (statusGroup === 'izledim' && totalEpisodes > 0) {
      watchedEpisodes = totalEpisodes;
    }

    user.animeList[idKey] = {
      mal_id: animeObj.mal_id,
      title: animeObj.title || (existing ? existing.title : 'İsimsiz Anime'),
      image: animeObj.image || (existing ? existing.image : 'img/poster-placeholder.svg'),
      episodes: totalEpisodes,
      score: animeObj.score ?? (existing ? existing.score : null),
      type: animeObj.type || (existing ? existing.type : 'TV'),
      year: animeObj.year || (existing ? existing.year : ''),
      status: statusGroup,
      watchedEpisodes,
      userScore: existing ? existing.userScore : '',
      updatedAt: new Date().toISOString()
    };

    const saved = saveAllUsers(users);
    if (!saved.ok) return saved;
    return { ok: true, entry: user.animeList[idKey] };
  }

  function updateAnimeEntry(malId, patch) {
    const active = getCurrentUsername();
    if (!active) return { ok: false, error: 'Giriş gerekli.' };

    const users = loadAllUsers();
    const user = users[active];
    if (!user || !user.animeList || !user.animeList[String(malId)]) {
      return { ok: false, error: 'Kayıt bulunamadı.' };
    }

    const entry = user.animeList[String(malId)];
    if (patch.status && Object.prototype.hasOwnProperty.call(STATUS_LABELS, patch.status)) {
      entry.status = patch.status;
      if (patch.status === 'izledim' && entry.episodes > 0) {
        entry.watchedEpisodes = entry.episodes;
      }
    }
    if (patch.watchedEpisodes !== undefined) {
      const parsed = Math.max(0, parseInt(patch.watchedEpisodes, 10) || 0);
      entry.watchedEpisodes = entry.episodes > 0 ? Math.min(parsed, entry.episodes) : parsed;
    }
    if (patch.userScore !== undefined) {
      entry.userScore = String(patch.userScore);
    }
    entry.updatedAt = new Date().toISOString();

    const saved = saveAllUsers(users);
    return saved.ok ? { ok: true, entry } : saved;
  }

  function removeAnimeFromList(malId) {
    return setAnimeStatus({ mal_id: malId }, '');
  }

  function getAnimeStatus(malId) {
    const user = getCurrentUser();
    if (!user || !user.animeList) return '';
    const entry = user.animeList[String(malId)];
    return entry ? entry.status : '';
  }

  function getUserAnimeArray() {
    const user = getCurrentUser();
    if (!user || !user.animeList) return [];
    return Object.values(user.animeList).sort((a, b) => {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }

  global.KiriSunaAuth = {
    STATUS_LABELS,
    isUsernameTaken,
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    updateProfile,
    saveUserMedia,
    loadUserMedia,
    deleteUserMedia,
    resolveUserMedia,
    setAnimeStatus,
    updateAnimeEntry,
    removeAnimeFromList,
    getAnimeStatus,
    getUserAnimeArray
  };
})(window);
