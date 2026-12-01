/* ==========================================================================
   KiriSuna-MyAnimeList | Tüm Animeler Arşivi (animeler.html) Kontrolcüsü
   Canlı arama, tür/durum/format filtreleme, sayfalama ve görünüm modu.
   ========================================================================== */

(function () {
  'use strict';

  const VIEW_MODE_KEY = 'kirisuna_catalog_view_v1';

  const state = {
    q: '',
    status: 'airing',
    type: '',
    genres: '',
    order_by: 'trending',
    page: 1,
    hasNextPage: false,
    lastPage: 1
  };

  let debounceTimer = null;

  function syncFormInputsFromState() {
    const searchInput = document.getElementById('catalogSearch');
    const statusSelect = document.getElementById('filterStatus');
    const typeSelect = document.getElementById('filterType');
    const genreSelect = document.getElementById('filterGenre');
    const orderSelect = document.getElementById('filterOrder');

    if (searchInput) searchInput.value = state.q;
    if (statusSelect) statusSelect.value = state.status;
    if (typeSelect) typeSelect.value = state.type;
    if (genreSelect) genreSelect.value = state.genres;
    if (orderSelect) orderSelect.value = state.order_by;
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const hasAnyParam =
      params.has('q') ||
      params.has('status') ||
      params.has('type') ||
      params.has('genres') ||
      params.has('order_by');

    if (hasAnyParam) {
      state.q = params.get('q') || '';
      state.status = params.get('status') || '';
      state.type = params.get('type') || '';
      state.genres = params.get('genres') || '';
      state.order_by = params.get('order_by') || 'trending';
    }

    syncFormInputsFromState();
  }

  function updatePaginationUI() {
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    const indicator = document.getElementById('pageIndicator');

    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = !state.hasNextPage;
    if (indicator) {
      indicator.textContent = 'Sayfa ' + state.page + ' / ' + Math.max(state.lastPage, state.page);
    }
  }

  async function fetchAndRenderCatalog() {
    const grid = document.getElementById('catalogGrid');
    const statusBox = document.getElementById('catalogStatus');
    const summary = document.getElementById('resultSummary');
    if (!grid || !statusBox) return;

    window.KiriSunaUI.clearElement(grid);
    window.KiriSunaUI.renderLoading(statusBox, 'Anime arşivi getiriliyor...');
    if (summary) summary.textContent = 'Aranıyor...';

    try {
      const response = await window.KiriSunaAPI.searchAnime({
        q: state.q,
        status: state.status,
        type: state.type,
        genres: state.genres,
        order_by: state.order_by,
        page: state.page,
        limit: 20
      });

      window.KiriSunaUI.clearElement(statusBox);
      state.hasNextPage = Boolean(response.pagination.has_next_page);
      state.lastPage = response.pagination.last_visible_page || 1;
      updatePaginationUI();

      const total =
        response.pagination.items && response.pagination.items.total
          ? response.pagination.items.total
          : response.items.length;

      if (summary) {
        summary.textContent =
          'Toplam ' + total.toLocaleString('tr-TR') + ' sonuç bulundu (Sayfa ' + state.page + ')';
      }

      if (!response.items.length) {
        window.KiriSunaUI.renderEmpty(
          statusBox,
          'Arama kriterlerinize uygun anime bulunamadı. Filtreleri değiştirmeyi deneyin.'
        );
        return;
      }

      const fragment = document.createDocumentFragment();
      response.items.forEach((anime) => {
        fragment.appendChild(window.KiriSunaAPI.createAnimeCard(anime));
      });
      grid.appendChild(fragment);
    } catch (err) {
      window.KiriSunaUI.renderError(
        statusBox,
        'Anime listesi alınırken bir hata oluştu. Lütfen tekrar deneyin.',
        fetchAndRenderCatalog
      );
      if (summary) summary.textContent = 'Bağlantı hatası oluştu.';
    }
  }

  function initViewSwitcher() {
    const grid = document.getElementById('catalogGrid');
    const gridBtn = document.getElementById('viewGridBtn');
    const compactBtn = document.getElementById('viewCompactBtn');
    if (!grid || !gridBtn || !compactBtn) return;

    function setViewMode(mode) {
      const isCompact = mode === 'compact';
      grid.classList.toggle('compact-view', isCompact);
      gridBtn.classList.toggle('active', !isCompact);
      compactBtn.classList.toggle('active', isCompact);
      gridBtn.setAttribute('aria-pressed', String(!isCompact));
      compactBtn.setAttribute('aria-pressed', String(isCompact));
      localStorage.setItem(VIEW_MODE_KEY, mode);
    }

    const savedMode = localStorage.getItem(VIEW_MODE_KEY) || 'grid';
    setViewMode(savedMode);

    gridBtn.addEventListener('click', () => setViewMode('grid'));
    compactBtn.addEventListener('click', () => setViewMode('compact'));
  }

  function initCatalogEvents() {
    const form = document.getElementById('catalogFilterForm');
    const searchInput = document.getElementById('catalogSearch');
    const statusSelect = document.getElementById('filterStatus');
    const typeSelect = document.getElementById('filterType');
    const genreSelect = document.getElementById('filterGenre');
    const orderSelect = document.getElementById('filterOrder');
    const resetBtn = document.getElementById('resetFiltersBtn');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');

    function syncAndFetch(resetPage) {
      state.q = searchInput ? searchInput.value.trim() : '';
      state.status = statusSelect ? statusSelect.value : '';
      state.type = typeSelect ? typeSelect.value : '';
      state.genres = genreSelect ? genreSelect.value : '';
      state.order_by = orderSelect ? orderSelect.value : 'score';
      if (resetPage) state.page = 1;
      fetchAndRenderCatalog();
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (searchInput && searchInput.value.trim() && statusSelect && statusSelect.value === 'airing') {
          statusSelect.value = '';
          clearActiveChips();
        }
        syncAndFetch(true);
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          if (searchInput.value.trim() && statusSelect && statusSelect.value === 'airing') {
            statusSelect.value = '';
            clearActiveChips();
          }
          syncAndFetch(true);
        }, 380);
      });
    }

    [statusSelect, typeSelect, genreSelect, orderSelect].forEach((sel) => {
      if (sel) {
        sel.addEventListener('change', () => syncAndFetch(true));
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (statusSelect) statusSelect.value = '';
        if (typeSelect) typeSelect.value = '';
        if (genreSelect) genreSelect.value = '';
        if (orderSelect) orderSelect.value = 'trending';
        clearActiveChips();
        syncAndFetch(true);
      });
    }

    initQuickChips();

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (state.page > 1) {
          state.page -= 1;
          fetchAndRenderCatalog();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (state.hasNextPage) {
          state.page += 1;
          fetchAndRenderCatalog();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  }

  function clearActiveChips() {
    const chips = document.querySelectorAll('#quickFilterChips .chip-btn');
    chips.forEach((chip) => chip.classList.remove('active'));
  }

  function initQuickChips() {
    const wrap = document.getElementById('quickFilterChips');
    if (!wrap) return;

    const chips = wrap.querySelectorAll('.chip-btn');

    /* İlk yüklemede URL parametresi varsa aktif çipi senkronize et */
    clearActiveChips();
    if (!state.q && !state.genres && state.status === 'airing') {
      const airingChip = wrap.querySelector('[data-preset="airing"]');
      if (airingChip) airingChip.classList.add('active');
    } else if (!state.q && !state.genres && state.status === 'upcoming') {
      const upChip = wrap.querySelector('[data-preset="upcoming"]');
      if (upChip) upChip.classList.add('active');
    } else if (!state.q && !state.genres && state.order_by === 'score') {
      const topChip = wrap.querySelector('[data-preset="top"]');
      if (topChip) topChip.classList.add('active');
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const preset = chip.dataset.preset || '';
        clearActiveChips();
        chip.classList.add('active');

        state.q = '';
        state.type = '';
        state.genres = '';
        state.status = '';
        state.order_by = 'trending';
        state.page = 1;

        if (preset === 'airing') {
          state.status = 'airing';
          state.order_by = 'trending';
        } else if (preset === 'trending') {
          state.order_by = 'trending';
        } else if (preset === 'top') {
          state.order_by = 'score';
        } else if (preset === 'upcoming') {
          state.status = 'upcoming';
          state.order_by = 'popularity';
        } else if (preset.startsWith('genre:')) {
          state.genres = preset.slice(6);
          state.order_by = 'popularity';
        }

        syncFormInputsFromState();
        fetchAndRenderCatalog();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyUrlParams();
    initViewSwitcher();
    initCatalogEvents();
    fetchAndRenderCatalog();
  });
})();
