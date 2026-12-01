/* ==========================================================================
   KiriSuna-MyAnimeList | Ana Sayfa (index.html) Kontrolcüsü
   Bu sezon yayında olan, en yüksek puanlı ve yakında çıkacak animeleri yükler.
   ========================================================================== */

(function () {
  'use strict';

  async function loadSection(config) {
    const grid = document.getElementById(config.gridId);
    const statusBox = document.getElementById(config.statusId);
    if (!grid || !statusBox) return;

    window.KiriSunaUI.clearElement(grid);
    window.KiriSunaUI.renderLoading(statusBox, config.loadingText);

    try {
      const animeList = await config.fetcher();
      window.KiriSunaUI.clearElement(statusBox);

      if (!animeList.length) {
        window.KiriSunaUI.renderEmpty(statusBox, 'Bu bölümde şu anda gösterilecek anime bulunamadı.');
        return;
      }

      const fragment = document.createDocumentFragment();
      animeList.forEach((anime) => {
        fragment.appendChild(window.KiriSunaAPI.createAnimeCard(anime));
      });
      grid.appendChild(fragment);
    } catch (err) {
      window.KiriSunaUI.renderError(
        statusBox,
        'Animeler yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.',
        () => loadSection(config)
      );
    }
  }

  function initHeroSearch() {
    const form = document.getElementById('heroSearchForm');
    const input = document.getElementById('heroSearchInput');
    if (!form || !input) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const query = input.value.trim();
      if (query) {
        window.location.href = 'animeler.html?q=' + encodeURIComponent(query);
      } else {
        window.location.href = 'animeler.html';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroSearch();

    /* AniList GraphQL API yüksek hız limitiyle tüm bölümleri paralel yükler */
    Promise.all([
      loadSection({
        gridId: 'seasonNowGrid',
        statusId: 'seasonNowStatus',
        loadingText: 'Şu anda güncel olarak yayınlanan animeler yükleniyor...',
        fetcher: () => window.KiriSunaAPI.getSeasonNow(12)
      }),
      loadSection({
        gridId: 'topAnimeGrid',
        statusId: 'topAnimeStatus',
        loadingText: 'En yüksek puanlı animeler yükleniyor...',
        fetcher: () => window.KiriSunaAPI.getTopAnime(8)
      }),
      loadSection({
        gridId: 'upcomingGrid',
        statusId: 'upcomingStatus',
        loadingText: 'Yakında çıkacak yeni animeler yükleniyor...',
        fetcher: () => window.KiriSunaAPI.getSeasonUpcoming(8)
      })
    ]);
  });
})();
