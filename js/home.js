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

  document.addEventListener('DOMContentLoaded', async () => {
    initHeroSearch();

    /* Jikan API hız limitine (3 istek/sn) saygılı sıralı yükleme */
    await loadSection({
      gridId: 'seasonNowGrid',
      statusId: 'seasonNowStatus',
      loadingText: 'Bu sezon yayında olan yeni animeler yükleniyor...',
      fetcher: () => window.KiriSunaAPI.getSeasonNow(8)
    });

    await loadSection({
      gridId: 'topAnimeGrid',
      statusId: 'topAnimeStatus',
      loadingText: 'En yüksek puanlı animeler yükleniyor...',
      fetcher: () => window.KiriSunaAPI.getTopAnime(8)
    });

    await loadSection({
      gridId: 'upcomingGrid',
      statusId: 'upcomingStatus',
      loadingText: 'Yakında çıkacak yeni animeler yükleniyor...',
      fetcher: () => window.KiriSunaAPI.getSeasonUpcoming(8)
    });
  });
})();
