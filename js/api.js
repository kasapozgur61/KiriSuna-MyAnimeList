/* ==========================================================================
   KiriSuna-MyAnimeList | Jikan API v4 (MyAnimeList) İstemcisi ve Kart Üretici
   fetch + async/await ile canlı veri çekme, önbellekleme ve detay modalı.
   ========================================================================== */

(function (global) {
  'use strict';

  const API_BASE = 'https://api.jikan.moe/v4';
  const CACHE_PREFIX = 'kirisuna_api_cache_v1::';
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 dakika

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function readCache(url) {
    try {
      const raw = sessionStorage.getItem(CACHE_PREFIX + url);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
        sessionStorage.removeItem(CACHE_PREFIX + url);
        return null;
      }
      return parsed.payload;
    } catch (err) {
      return null;
    }
  }

  function writeCache(url, payload) {
    try {
      sessionStorage.setItem(
        CACHE_PREFIX + url,
        JSON.stringify({ savedAt: Date.now(), payload })
      );
    } catch (err) {
      // sessionStorage doluysa sessizce geç
    }
  }

  async function fetchJson(endpoint, attempt) {
    const retryCount = attempt || 0;
    const url = API_BASE + endpoint;
    const cached = readCache(url);
    if (cached) return cached;

    const response = await fetch(url);

    if (response.status === 429 && retryCount < 2) {
      await delay(1100 * (retryCount + 1));
      return fetchJson(endpoint, retryCount + 1);
    }

    if (!response.ok) {
      throw new Error('API isteği başarısız oldu (HTTP ' + response.status + ').');
    }

    const data = await response.json();
    writeCache(url, data);
    return data;
  }

  function normalizeAnime(raw) {
    const images = raw.images || {};
    const webp = images.webp || {};
    const jpg = images.jpg || {};
    const image =
      webp.large_image_url ||
      jpg.large_image_url ||
      webp.image_url ||
      jpg.image_url ||
      'img/poster-placeholder.svg';

    const year =
      raw.year ||
      (raw.aired && raw.aired.prop && raw.aired.prop.from && raw.aired.prop.from.year) ||
      '';

    return {
      mal_id: raw.mal_id,
      title: raw.title || 'İsimsiz Anime',
      title_japanese: raw.title_japanese || '',
      image,
      episodes: raw.episodes || 0,
      score: raw.score || null,
      type: raw.type || 'TV',
      status: raw.status || '',
      year,
      synopsis: raw.synopsis || 'Bu anime için özet bilgisi bulunmuyor.',
      genres: Array.isArray(raw.genres) ? raw.genres.map((g) => g.name) : [],
      studios: Array.isArray(raw.studios) ? raw.studios.map((s) => s.name) : [],
      url: raw.url || ''
    };
  }

  async function getSeasonNow(limit) {
    const data = await fetchJson('/seasons/now?sfw=true&limit=' + (limit || 8));
    return (data.data || []).map(normalizeAnime);
  }

  async function getTopAnime(limit) {
    const data = await fetchJson('/top/anime?sfw=true&limit=' + (limit || 8));
    return (data.data || []).map(normalizeAnime);
  }

  async function getSeasonUpcoming(limit) {
    const data = await fetchJson('/seasons/upcoming?sfw=true&limit=' + (limit || 8));
    return (data.data || []).map(normalizeAnime);
  }

  async function searchAnime(params) {
    const query = new URLSearchParams();
    query.set('sfw', 'true');
    query.set('limit', String(params.limit || 20));
    query.set('page', String(params.page || 1));

    if (params.q && params.q.trim()) {
      query.set('q', params.q.trim());
    }
    if (params.status) {
      query.set('status', params.status);
    }
    if (params.type) {
      query.set('type', params.type);
    }
    if (params.genres) {
      query.set('genres', params.genres);
    }
    if (params.order_by) {
      query.set('order_by', params.order_by);
      query.set('sort', params.order_by === 'popularity' ? 'asc' : 'desc');
    }

    const data = await fetchJson('/anime?' + query.toString());
    return {
      items: (data.data || []).map(normalizeAnime),
      pagination: data.pagination || {
        current_page: params.page || 1,
        has_next_page: false,
        last_visible_page: 1,
        items: { total: 0 }
      }
    };
  }

  function translateAirStatus(statusText) {
    const map = {
      'Currently Airing': 'Şu An Yayında',
      'Finished Airing': 'Tamamlandı',
      'Not yet aired': 'Yakında Çıkacak'
    };
    return map[statusText] || statusText || 'Bilinmiyor';
  }

  /* Anime Kartı Oluşturucu (document.createElement + textContent) */
  function createAnimeCard(anime, onListChanged) {
    const card = document.createElement('article');
    card.className = 'anime-card';
    card.dataset.malId = String(anime.mal_id);

    const posterWrap = document.createElement('div');
    posterWrap.className = 'anime-poster-wrap';
    posterWrap.setAttribute('role', 'button');
    posterWrap.setAttribute('tabindex', '0');
    posterWrap.setAttribute('aria-label', anime.title + ' detaylarını aç');

    const img = document.createElement('img');
    img.className = 'anime-poster';
    img.src = anime.image;
    img.alt = anime.title + ' anime afişi';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.src = 'img/poster-placeholder.svg';
    });
    posterWrap.appendChild(img);

    if (anime.score) {
      const scoreBadge = document.createElement('span');
      scoreBadge.className = 'anime-score-badge';
      scoreBadge.textContent = '★ ' + anime.score.toFixed(2);
      posterWrap.appendChild(scoreBadge);
    }

    if (anime.type) {
      const typeBadge = document.createElement('span');
      typeBadge.className = 'anime-type-badge';
      typeBadge.textContent = anime.type;
      posterWrap.appendChild(typeBadge);
    }

    const listTag = document.createElement('span');
    listTag.className = 'anime-list-tag';
    posterWrap.appendChild(listTag);

    function syncTag(statusKey) {
      listTag.className = 'anime-list-tag';
      if (statusKey && global.KiriSunaAuth.STATUS_LABELS[statusKey]) {
        listTag.classList.add('tag-' + statusKey);
        listTag.textContent = global.KiriSunaAuth.STATUS_LABELS[statusKey];
        listTag.hidden = false;
      } else {
        listTag.textContent = '';
        listTag.hidden = true;
      }
    }

    const currentStatus = global.KiriSunaAuth.getAnimeStatus(anime.mal_id);
    syncTag(currentStatus);

    const openDetails = () => openAnimeModal(anime, (newStatus) => {
      syncTag(newStatus);
      select.value = newStatus || '';
      if (typeof onListChanged === 'function') onListChanged();
    });

    posterWrap.addEventListener('click', openDetails);
    posterWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetails();
      }
    });

    const body = document.createElement('div');
    body.className = 'anime-card-body';

    const titleEl = document.createElement('h3');
    titleEl.className = 'anime-card-title';
    titleEl.textContent = anime.title;
    titleEl.addEventListener('click', openDetails);

    const meta = document.createElement('div');
    meta.className = 'anime-card-meta';

    const epSpan = document.createElement('span');
    epSpan.textContent = anime.episodes ? anime.episodes + ' Bölüm' : 'Bölüm: ?';
    meta.appendChild(epSpan);

    if (anime.year) {
      const yearSpan = document.createElement('span');
      yearSpan.textContent = '• ' + anime.year;
      meta.appendChild(yearSpan);
    }

    const actions = document.createElement('div');
    actions.className = 'anime-card-actions';

    const select = document.createElement('select');
    select.className = 'quick-list-select';
    select.setAttribute('aria-label', anime.title + ' için liste grubu seç');

    const optionsData = [
      { value: '', label: '+ Listeme Ekle' },
      { value: 'izledim', label: '✓ İzledim' },
      { value: 'izliyorum', label: '▶ İzlemeye Devam Ediyorum' },
      { value: 'planliyorum', label: '◷ İzlemeyi Planlıyorum' }
    ];

    optionsData.forEach((opt) => {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      select.appendChild(optionEl);
    });

    select.value = currentStatus || '';

    select.addEventListener('change', () => {
      const chosen = select.value;
      const result = global.KiriSunaAuth.setAnimeStatus(anime, chosen);

      if (!result.ok) {
        select.value = global.KiriSunaAuth.getAnimeStatus(anime.mal_id) || '';
        global.KiriSunaUI.showToast(result.error, 'error');
        return;
      }

      syncTag(chosen);
      if (result.removed) {
        global.KiriSunaUI.showToast('"' + anime.title + '" listenizden kaldırıldı.');
      } else {
        global.KiriSunaUI.showToast(
          '"' + anime.title + '" → ' + global.KiriSunaAuth.STATUS_LABELS[chosen] + ' listesine eklendi.',
          'success'
        );
      }
      if (typeof onListChanged === 'function') onListChanged();
    });

    actions.appendChild(select);

    body.appendChild(titleEl);
    body.appendChild(meta);
    body.appendChild(actions);

    card.appendChild(posterWrap);
    card.appendChild(body);
    return card;
  }

  /* Anime Detay Modalı */
  let modalInitialized = false;

  function initModalEvents() {
    if (modalInitialized) return;
    const overlay = document.getElementById('animeModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    if (!overlay || !closeBtn) return;

    function closeModal() {
      overlay.hidden = true;
      document.body.style.overflow = '';
    }

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !overlay.hidden) closeModal();
    });

    modalInitialized = true;
  }

  function openAnimeModal(anime, onStatusUpdated) {
    initModalEvents();
    const overlay = document.getElementById('animeModal');
    const body = document.getElementById('modalBody');
    if (!overlay || !body) return;

    global.KiriSunaUI.clearElement(body);

    const layout = document.createElement('div');
    layout.className = 'modal-layout';

    const poster = document.createElement('img');
    poster.className = 'modal-poster';
    poster.src = anime.image;
    poster.alt = anime.title + ' büyük afiş';
    poster.addEventListener('error', () => {
      poster.src = 'img/poster-placeholder.svg';
    });

    const info = document.createElement('div');

    const title = document.createElement('h2');
    title.id = 'modalTitle';
    title.className = 'modal-title';
    title.textContent = anime.title;
    info.appendChild(title);

    if (anime.title_japanese) {
      const sub = document.createElement('p');
      sub.className = 'modal-subtitle';
      sub.textContent = anime.title_japanese;
      info.appendChild(sub);
    }

    const badges = document.createElement('div');
    badges.className = 'modal-badges';

    const badgeItems = [
      { text: anime.score ? 'Puan: ★ ' + anime.score.toFixed(2) : 'Puan: Yok', highlight: true },
      { text: anime.type || 'TV', highlight: false },
      { text: anime.episodes ? anime.episodes + ' Bölüm' : 'Bölüm Belirsiz', highlight: false },
      { text: translateAirStatus(anime.status), highlight: false }
    ];

    if (anime.year) {
      badgeItems.push({ text: String(anime.year), highlight: false });
    }
    anime.genres.slice(0, 4).forEach((genre) => {
      badgeItems.push({ text: genre, highlight: false });
    });

    badgeItems.forEach((b) => {
      const span = document.createElement('span');
      span.className = b.highlight ? 'modal-badge modal-badge-crimson' : 'modal-badge';
      span.textContent = b.text;
      badges.appendChild(span);
    });
    info.appendChild(badges);

    const synopsis = document.createElement('p');
    synopsis.className = 'modal-synopsis';
    synopsis.textContent = anime.synopsis;
    info.appendChild(synopsis);

    const controls = document.createElement('div');
    controls.className = 'modal-list-controls';

    const controlLabel = document.createElement('strong');
    controlLabel.textContent = 'Kişisel Listeme Ekle / Taşı:';
    controls.appendChild(controlLabel);

    const btnGroup = document.createElement('div');
    btnGroup.className = 'modal-list-buttons';

    const groupDefs = [
      { key: 'izledim', label: 'İzledim' },
      { key: 'izliyorum', label: 'İzlemeye Devam Ediyorum' },
      { key: 'planliyorum', label: 'İzlemeyi Planlıyorum' }
    ];

    let activeStatus = global.KiriSunaAuth.getAnimeStatus(anime.mal_id);

    function renderGroupButtons() {
      global.KiriSunaUI.clearElement(btnGroup);

      groupDefs.forEach((grp) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = activeStatus === grp.key ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
        btn.textContent = grp.label;
        btn.addEventListener('click', () => {
          const res = global.KiriSunaAuth.setAnimeStatus(anime, grp.key);
          if (!res.ok) {
            global.KiriSunaUI.showToast(res.error, 'error');
            return;
          }
          activeStatus = grp.key;
          renderGroupButtons();
          global.KiriSunaUI.showToast(
            '"' + anime.title + '" → ' + grp.label + ' listesine kaydedildi.',
            'success'
          );
          if (typeof onStatusUpdated === 'function') onStatusUpdated(activeStatus);
        });
        btnGroup.appendChild(btn);
      });

      if (activeStatus) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-danger btn-sm';
        removeBtn.textContent = 'Listeden Kaldır';
        removeBtn.addEventListener('click', () => {
          const res = global.KiriSunaAuth.removeAnimeFromList(anime.mal_id);
          if (res.ok) {
            activeStatus = '';
            renderGroupButtons();
            global.KiriSunaUI.showToast('"' + anime.title + '" listenizden kaldırıldı.');
            if (typeof onStatusUpdated === 'function') onStatusUpdated('');
          }
        });
        btnGroup.appendChild(removeBtn);
      }
    }

    renderGroupButtons();
    controls.appendChild(btnGroup);
    info.appendChild(controls);

    layout.appendChild(poster);
    layout.appendChild(info);
    body.appendChild(layout);

    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  global.KiriSunaAPI = {
    getSeasonNow,
    getTopAnime,
    getSeasonUpcoming,
    searchAnime,
    createAnimeCard,
    openAnimeModal
  };
})(window);
