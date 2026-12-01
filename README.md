# KiriSuna-MyAnimeList (CEN303 Web ve Mobil Programlama Final Projesi)

- **Canlı Site Adresi:** https://kasapozgur61.github.io/KiriSuna-MyAnimeList/
- **GitHub Deposu:** https://github.com/kasapozgur61/KiriSuna-MyAnimeList

---

## 1. Projenin Amacı

**KiriSuna-MyAnimeList**, hiçbir harici çerçeve (Bootstrap, Tailwind, jQuery vb.) kullanılmadan yalnızca saf **HTML5**, **CSS3** ve **JavaScript** ile geliştirilmiş, **Siyah-Kırmızı (Obsidian & Crimson)** temalı, çok sayfalı ve duyarlı (responsive) bir anime takip platformudur.

### Öne Çıkan Özellikler
- **Canlı ve Güncel Tüm Anime Arşivi:** Ücretsiz ve API anahtarı gerektirmeyen **AniList GraphQL API** üzerinden mevcut tüm animeler, bu sezon yayında olan yeni animeler ve yakında çıkacak seriler kapak afişleriyle birlikte anlık olarak listelenir.
- **Benzersiz Kullanıcı Adı ve Kişisel Profiller:** Her kullanıcı kendine özel benzersiz bir kullanıcı adı ve şifreyle kayıt olur (aynı kullanıcı adı ikinci kez alınamaz). Şifreler SHA-256 ile özetlenerek saklanır.
- **Profil Özelleştirme:** Kullanıcılar kendi profillerine cihazlarından veya URL üzerinden **profil fotoğrafı (avatar)** ve **banner** yükleyebilir, görünen adlarını ve biyografilerini düzenleyebilir.
- **Kişisel Anime Liste Gruplandırma:** Kullanıcılar seçtikleri animeleri kendi profillerinde **İzledim**, **İzlemeye Devam Ediyorum** ve **İzlemeyi Planlıyorum** gruplarına ayırabilir; bölüm ilerlemesi ve 1-10 arası kişisel puan ekleyebilir.
- **Duyarlı Aktif Menü:** Tüm sayfalarda ortak gezinme çubuğu, aktif sayfa göstergesi, giriş yapan kullanıcı bilgisi ve mobil cihazlar için açılıp kapanan hamburger menü bulunur.

---

## 2. Sayfaların Açıklaması

| Sayfa | Dosya | Açıklama |
| :--- | :--- | :--- |
| **Ana Sayfa** | `index.html` | Karşılama alanı, hızlı anime arama çubuğu, "Bu Sezon Yayında (Yeni)", "En Yüksek Puanlılar" ve "Yakında Çıkacak Animeler" vitrinleri, anime detay penceresi. |
| **Tüm Animeler** | `animeler.html` | Tüm MyAnimeList arşivinde canlı arama; yayın durumu, format (TV/Film/OVA/ONA), tür ve sıralama filtreleri; Kart / Kompakt Liste görünüm geçişi ve sayfalama. |
| **Profilim & Listem** | `profil.html` | Giriş Yap / Kayıt Ol (anlık benzersiz kullanıcı adı kontrolü), kişisel banner ve avatar alanı, profil düzenleme paneli, istatistik kartları ve 3 gruplu kişisel anime listesi. |
| **İletişim** | `iletisim.html` | HTML5 + JavaScript doğrulamalı iletişim ve öneri formu, alan bazlı hata mesajları, `localStorage` ile otomatik taslak kaydetme ve gönderilen mesajlar geçmişi. |

---

## 3. Teknik Gereksinim Eşleştirme Tablosu

| Katman | Gereksinim | Karşılandığı Dosya ve Satır |
| :--- | :--- | :--- |
| **HTML** | En az 3 ayrı sayfa ve ortak gezinme menüsü | `index.html`, `animeler.html`, `profil.html`, `iletisim.html` (4 sayfa, 15-42. satırlar) |
| **HTML** | Anlamsal etiketler (`header`, `nav`, `main`, `section`, `article`, `footer`) | Tüm HTML sayfaları (örn. `index.html`, 15-169. satırlar) |
| **HTML** | `meta viewport` ve anlamlı `alt` metinleri | Tüm HTML sayfaları (6. satır ve tüm `<img>` etiketleri) |
| **HTML** | Doğrulama nitelikli formlar (`required`, `type="email"`, `minlength`) | `profil.html` (57-105. satırlar), `iletisim.html` (58-96. satırlar) |
| **CSS** | Tek bir harici stil dosyası | `css/style.css` (tüm sayfalarda yalnızca bu dosya bağlıdır) |
| **CSS** | CSS değişkenleri (`:root`) | `css/style.css`, 7. satır |
| **CSS** | Flexbox kullanımı | `css/style.css`, 70., 154., 189., 198., 237., 447. satırlar |
| **CSS** | CSS Grid kullanımı | `css/style.css`, 605., 782., 946., 1264., 1277., 1362., 1434. satırlar |
| **CSS** | En az 2 kırılma noktalı medya sorgusu (tablet & telefon) | `css/style.css`, 1606. satır (`1024px`), 1639. satır (`768px`), 1739. satır (`480px`) |
| **CSS** | Mobilde açılıp kapanan menü | `css/style.css`, 1640-1672. satırlar; `js/main.js`, 175-199. satırlar |
| **CSS** | Geçişler (`transition`), animasyonlar (`@keyframes`), `:hover` ve `:focus` | `css/style.css`, 103., 172., 215., 344., 594., 878., 904., 1592. satırlar |
| **JS: DOM & Olaylar** | Harici `.js` dosyaları (satır içi olay yok) | `js/auth.js`, `js/main.js`, `js/api.js`, `js/home.js`, `js/catalog.js`, `js/profile.js`, `js/contact.js` |
| **JS: DOM & Olaylar** | `addEventListener` ile 3+ farklı olay (`click`, `submit`, `input`, `change`, `keydown`) | `js/main.js`, `js/catalog.js`, `js/profile.js`, `js/contact.js` |
| **JS: DOM & Olaylar** | `createElement` ile dinamik öğe oluşturma | `js/api.js`, 159-370. satırlar; `js/profile.js`, 284-403. satırlar |
| **JS: DOM & Olaylar** | Arama ve filtreleme | `js/catalog.js`, 144-215. satırlar; `js/profile.js`, 262-268. satırlar |
| **JS: DOM & Olaylar** | `classList` ile görünüm değiştirme (menü, kart/kompakt mod, sekmeler) | `js/main.js`, 185. satır; `js/catalog.js`, 124. satır; `js/profile.js`, 38. satır |
| **JS: Veri** | `fetch` ve `async/await` ile canlı API'den veri çekme | `js/api.js`, 97-246. satırlar (`https://graphql.anilist.co`) |
| **JS: Veri** | Yükleniyor ve hata durumlarının ekranda gösterilmesi | `js/main.js`, 30-74. satırlar; `js/home.js`, 10-37. satırlar; `js/catalog.js`, 70-125. satırlar |
| **JS: Veri** | `localStorage` kullanımı (hesaplar, listeler, görünüm modu, form taslağı) | `js/auth.js`, 24-35. satırlar; `js/catalog.js`, 141. satır; `js/contact.js`, 124. satır |
| **JS: Form** | `preventDefault`, alan bazlı hata mesajları ve gönderim geri bildirimi | `js/profile.js`, 85-184. satırlar; `js/contact.js`, 176-243. satırlar |
| **Güvenli Kodlama** | Kullanıcı girdisinin `innerHTML` yerine `textContent` ile yazılması ve anahtarsız API | Tüm `js/*.js` dosyalarında `innerHTML` hiç kullanılmamıştır; AniList GraphQL API anahtarsızdır. |

---

## 4. Kullanılan API

- **API Adı:** [AniList GraphQL API v2](https://anilist.gitbook.io/anilist-apiv2-docs/)
- **Anahtar Gereksinimi:** Yok (Herkese açık, ücretsiz, anahtarsız, CORS destekli API)
- **Kullanılan Sorgular (`POST https://graphql.anilist.co`):**
  - `status: RELEASING`, `sort: [TRENDING_DESC, POPULARITY_DESC]` — Şu an yayında olan güncel animeler ve afişleri
  - `status: NOT_YET_RELEASED`, `sort: [POPULARITY_DESC]` — Yakında çıkacak yeni animeler
  - `sort: [SCORE_DESC, POPULARITY_DESC]` — En yüksek puanlı animeler
  - `search`, `status`, `format`, `genre`, `sort`, `page` — Canlı arama, filtreleme ve sayfalama

---

## 5. Klasör Yapısı

```text
KiriSuna-MyAnimeList/
├── index.html
├── animeler.html
├── profil.html
├── iletisim.html
├── css/
│   └── style.css
├── js/
│   ├── auth.js
│   ├── main.js
│   ├── api.js
│   ├── home.js
│   ├── catalog.js
│   ├── profile.js
│   └── contact.js
├── img/
│   ├── logo.svg
│   ├── default-avatar.svg
│   ├── default-banner.svg
│   └── poster-placeholder.svg
└── README.md
```

---

## 6. Yapay Zekâ Kullanım Beyanı

Bu projenin geliştirilmesi sürecinde kod yapısı planlaması, CSS siyah-kırmızı tema tasarımı, AniList GraphQL API entegrasyonu, `localStorage` tabanlı profil/liste yönetimi ve dokümantasyon hazırlanması aşamalarında yapay zekâ kodlama asistanından yararlanılmıştır. Tüm dosyalar proje gereksinimlerine uygun şekilde incelenmiş, test edilmiş ve GitHub deposuna aşamalı olarak aktarılmıştır.

---

## 7. Yerelde Çalıştırma ve GitHub Pages ile Yayına Alma

1. Projeyi yerelde test etmek için VS Code **Live Server** eklentisi ile `index.html` dosyasını açabilirsiniz.
2. GitHub Pages üzerinden ücretsiz yayına almak için:
   - GitHub deposunda **Settings → Pages** bölümüne gidin.
   - **Source** kısmında `Deploy from a branch` seçeneğini, **Branch** olarak `main` ve klasör olarak `/ (root)` seçip **Save** butonuna tıklayın.
   - Kısa süre içinde site `https://kasapozgur61.github.io/KiriSuna-MyAnimeList/` adresinde yayına girecektir.
