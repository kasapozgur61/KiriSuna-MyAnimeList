/* ==========================================================================
   KiriSuna-MyAnimeList | AniList GraphQL API İstemcisi ve Kart Üretici
   fetch + async/await ile canlı, hızlı ve anahtarsız anime verisi çekme.
   ========================================================================== */

(function (global) {
  'use strict';

  const API_URL = 'https://graphql.anilist.co';
  const CACHE_PREFIX = 'kirisuna_anilist_cache_v1::';
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 dakika

  const PAGE_MEDIA_QUERY = `
    query (
      $page: Int,
      $perPage: Int,
      $search: String,
      $status: MediaStatus,
      $format: MediaFormat,
      $genre: String,
      $sort: [MediaSort]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
        }
        media(
          type: ANIME,
          isAdult: false,
          search: $search,
          status: $status,
          format: $format,
          genre: $genre,
          sort: $sort
        ) {
          id
          idMal
          title {
            romaji
            english
            native
          }
          coverImage {
            extraLarge
            large
          }
          episodes
          averageScore
          format
          status
          seasonYear
          startDate {
            year
          }
          genres
          description(asHtml: false)
          studios(isMain: true) {
            nodes {
              name
            }
          }
          siteUrl
        }
      }
    }
  `;

  function readCache(cacheKey) {
    try {
      const raw = sessionStorage.getItem(CACHE_PREFIX + cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
        sessionStorage.removeItem(CACHE_PREFIX + cacheKey);
        return null;
      }
      return parsed.payload;
    } catch (err) {
      return null;
    }
  }

  function writeCache(cacheKey, payload) {
    try {
      sessionStorage.setItem(
        CACHE_PREFIX + cacheKey,
        JSON.stringify({ savedAt: Date.now(), payload })
      );
    } catch (err) {
      // sessionStorage doluysa sessizce geç
    }
  }

  async function graphqlFetch(variables) {
    const cacheKey = JSON.stringify(variables);
    const cached = readCache(cacheKey);
    if (cached) return cached;

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        query: PAGE_MEDIA_QUERY,
        variables
      })
    });

    if (!response.ok) {
      throw new Error('API isteği başarısız oldu (HTTP ' + response.status + ').');
    }

    const json = await response.json();
    if (json.errors && json.errors.length) {
      throw new Error(json.errors[0].message || 'API sorgu hatası oluştu.');
    }

    const pageData = json.data && json.data.Page ? json.data.Page : { media: [], pageInfo: {} };
    writeCache(cacheKey, pageData);
    return pageData;
  }

  function cleanSynopsis(rawText) {
    if (!rawText) return 'Bu anime için özet bilgisi bulunmuyor.';
    return String(rawText)
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatDisplayType(format) {
    const map = {
      TV: 'TV',
      TV_SHORT: 'TV Kısa',
      MOVIE: 'Film',
      OVA: 'OVA',
      ONA: 'ONA',
      SPECIAL: 'Özel',
      MUSIC: 'Müzik'
    };
    return map[format] || format || 'TV';
  }

  function normalizeAnime(raw) {
    const titleObj = raw.title || {};
    const displayTitle = titleObj.english || titleObj.romaji || titleObj.native || 'İsimsiz Anime';
    const altTitle =
      titleObj.romaji && titleObj.romaji !== displayTitle
        ? titleObj.romaji
        : titleObj.native || '';

    const cover = raw.coverImage || {};
    const image = cover.extraLarge || cover.large || 'img/poster-placeholder.svg';
    const year = raw.seasonYear || (raw.startDate && raw.startDate.year) || '';
    const score = typeof raw.averageScore === 'number' ? raw.averageScore / 10 : null;

    return {
      mal_id: raw.idMal || raw.id,
      anilist_id: raw.id,
      title: displayTitle,
      title_japanese: altTitle,
      image,
      episodes: raw.episodes || 0,
      score,
      type: formatDisplayType(raw.format),
      status: raw.status || '',
      year,
      synopsis: cleanSynopsis(raw.description),
      genres: Array.isArray(raw.genres) ? raw.genres : [],
      studios:
        raw.studios && Array.isArray(raw.studios.nodes)
          ? raw.studios.nodes.map((s) => s.name)
          : [],
      url: raw.siteUrl || ''
    };
  }

  async function getSeasonNow(limit) {
    const pageData = await graphqlFetch({
      page: 1,
      perPage: limit || 12,
      status: 'RELEASING',
      sort: ['TRENDING_DESC', 'POPULARITY_DESC']
    });
    return (pageData.media || []).map(normalizeAnime);
  }

  async function getTopAnime(limit) {
    const pageData = await graphqlFetch({
      page: 1,
      perPage: limit || 8,
      sort: ['SCORE_DESC', 'POPULARITY_DESC']
    });
    return (pageData.media || []).map(normalizeAnime);
  }

  async function getSeasonUpcoming(limit) {
    const pageData = await graphqlFetch({
      page: 1,
      perPage: limit || 8,
      status: 'NOT_YET_RELEASED',
      sort: ['POPULARITY_DESC']
    });
    return (pageData.media || []).map(normalizeAnime);
  }

  function mapStatusFilter(status) {
    const map = {
      airing: 'RELEASING',
      complete: 'FINISHED',
      upcoming: 'NOT_YET_RELEASED'
    };
    return map[status] || undefined;
  }

  function mapFormatFilter(type) {
    const map = {
      tv: 'TV',
      movie: 'MOVIE',
      ova: 'OVA',
      ona: 'ONA'
    };
    return map[type] || undefined;
  }

  function mapSortFilter(orderBy, hasSearch) {
    if (hasSearch) {
      return ['SEARCH_MATCH', 'POPULARITY_DESC'];
    }
    const map = {
      trending: ['TRENDING_DESC', 'POPULARITY_DESC'],
      score: ['SCORE_DESC', 'POPULARITY_DESC'],
      popularity: ['POPULARITY_DESC'],
      start_date: ['START_DATE_DESC', 'POPULARITY_DESC'],
      favorites: ['FAVOURITES_DESC']
    };
    return map[orderBy] || ['TRENDING_DESC', 'POPULARITY_DESC'];
  }

  async function searchAnime(params) {
    const trimmedQuery = params.q ? params.q.trim() : '';
    const variables = {
      page: params.page || 1,
      perPage: params.limit || 20,
      sort: mapSortFilter(params.order_by, Boolean(trimmedQuery))
    };

    if (trimmedQuery) variables.search = trimmedQuery;

    const mappedStatus = mapStatusFilter(params.status);
    if (mappedStatus) variables.status = mappedStatus;

    const mappedFormat = mapFormatFilter(params.type);
    if (mappedFormat) variables.format = mappedFormat;

    if (params.genres) variables.genre = params.genres;

    const pageData = await graphqlFetch(variables);
    const info = pageData.pageInfo || {};

    return {
      items: (pageData.media || []).map(normalizeAnime),
      pagination: {
        current_page: info.currentPage || params.page || 1,
        has_next_page: Boolean(info.hasNextPage),
        last_visible_page: info.lastPage || 1,
        items: { total: info.total || (pageData.media ? pageData.media.length : 0) }
      }
    };
  }

  function translateAirStatus(statusCode) {
    const map = {
      RELEASING: 'Şu An Yayında',
      FINISHED: 'Tamamlandı',
      NOT_YET_RELEASED: 'Yakında Çıkacak',
      CANCELLED: 'İptal Edildi',
      HIATUS: 'Ara Verdi'
    };
    return map[statusCode] || statusCode || 'Bilinmiyor';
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
      scoreBadge.textContent = '★ ' + anime.score.toFixed(1);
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
    epSpan.textContent = anime.episodes ? anime.episodes + ' Bölüm' : 'Devam Ediyor';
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
      { text: anime.score ? 'Puan: ★ ' + anime.score.toFixed(1) : 'Puan: Yok', highlight: true },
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
