# KiriSuna-MyAnimeList (CEN303 Web ve Mobil Programlama Final Projesi)

- **Canlı Site Adresi:** https://kasapozgur61.github.io/KiriSuna-MyAnimeList/
- **GitHub Deposu:** https://github.com/kasapozgur61/KiriSuna-MyAnimeList

---

## 1. Projenin Amacı

**KiriSuna-MyAnimeList**, hiçbir harici çerçeve veya kütüphane (Bootstrap, Tailwind, jQuery vb.) kullanılmadan yalnızca saf **HTML5**, **CSS3** ve **JavaScript** ile geliştirilmiş, **Siyah-Kırmızı (Obsidian & Crimson)** temalı, çok sayfalı, duyarlı (responsive) ve etkileşimli bir anime takip platformudur.

### Öne Çıkan Özellikler
- **Canlı ve Güncel Tüm Anime Arşivi:** Ücretsiz ve API anahtarı gerektirmeyen **AniList GraphQL API** üzerinden mevcut tüm animeler, bu sezon yayında olan yeni animeler ve yakında çıkacak seriler kapak afişleriyle birlikte anlık olarak listelenir.
- **Benzersiz Kullanıcı Adı ve Kişisel Profiller:** Her kullanıcı kendine özel benzersiz bir kullanıcı adı ve şifreyle kayıt olur (aynı kullanıcı adı ikinci kez alınamaz). Şifreler Web Crypto **SHA-256** ile özetlenerek saklanır.
- **Profil Özelleştirme:** Kullanıcılar kendi profillerine cihazlarından (IndexedDB ile orijinal kalitede) veya güvenli `http://`/`https://` URL üzerinden **profil fotoğrafı (avatar)** ve **banner** yükleyebilir, görünen adlarını ve biyografilerini düzenleyebilir.
- **Kişisel Anime Liste Gruplandırma:** Kullanıcılar seçtikleri animeleri kendi profillerinde **İzledim**, **İzlemeye Devam Ediyorum** ve **İzlemeyi Planlıyorum** gruplarına ayırabilir; bölüm ilerlemesi ve 1-10 arası kişisel puan ekleyebilir.
- **Duyarlı Aktif Menü:** Tüm sayfalarda ortak gezinme çubuğu, aktif sayfa göstergesi, giriş yapan kullanıcı bilgisi ve mobil cihazlar için açılıp kapanan hamburger menü bulunur.

---

## 2. Sayfaların Açıklaması

| Sayfa | Dosya | Açıklama |
| :--- | :--- | :--- |
| **Ana Sayfa** | `index.html` | Karşılama alanı, hızlı anime arama çubuğu, "Bu Sezon Yayında (Yeni)", "En Yüksek Puanlı Animeler" ve "Yakında Çıkacak Animeler" vitrinleri, anime detay penceresi. |
| **Tüm Animeler** | `animeler.html` | Tüm anime arşivinde canlı arama; hızlı kategori çipleri, yayın durumu, format (TV/Film/OVA/ONA), tür ve sıralama filtreleri; Kart / Kompakt Liste görünüm geçişi ve sayfalama. |
| **Profilim & Listem** | `profil.html` | Giriş Yap / Kayıt Ol (anlık benzersiz kullanıcı adı kontrolü), kişisel banner ve avatar alanı, profil düzenleme paneli, istatistik kartları ve 3 gruplu kişisel anime listesi. |
| **İletişim** | `iletisim.html` | HTML5 + JavaScript doğrulamalı iletişim ve öneri formu, alan bazlı hata mesajları, karakter sayacı, `localStorage` ile otomatik taslak kaydetme ve gönderilen mesajlar geçmişi. |

---

## 3. Teknik Gereksinim Eşleştirme Tablosu

| Katman | Gereksinim | Karşılandığı Dosya ve Satır |
| :--- | :--- | :--- |
| **HTML** | En az 3 ayrı sayfa ve ortak gezinme menüsü | `index.html`, `animeler.html`, `profil.html`, `iletisim.html` (4 sayfa, ortak `<header>` ve `<nav>` 14-39. satırlar) |
| **HTML** | Anlamsal etiketler (`header`, `nav`, `main`, `section`, `article`, `footer`) | Tüm HTML sayfaları (örn. `index.html`: `header` 14., `nav` 27., `main` 41., `section` 42/88/102/116., `article` 72/76/80., `footer` 131. satır) |
| **HTML** | `meta viewport` ve anlamlı `alt` metinleri | Tüm HTML sayfaları (5. satır `<meta name="viewport">` ve tüm `<img>` etiketleri) |
| **HTML** | Doğrulama nitelikli formlar (`required`, `type="email"`, `minlength`, `maxlength`, `type="url"`) | `iletisim.html` (55-95. satırlar), `profil.html` (57-103. ve 134-177. satırlar) |
| **CSS** | Tek bir harici stil dosyası | `css/style.css` (tüm HTML sayfalarında yalnızca bu dosya bağlıdır; satır içi stil yoktur) |
| **CSS** | CSS değişkenleri (`:root`) | `css/style.css`, 7-49. satırlar |
| **CSS** | Flexbox kullanımı | `css/style.css`, 70., 154., 161., 189., 198., 237., 244., 447. satırlar |
| **CSS** | CSS Grid kullanımı | `css/style.css`, 605., 814., 978., 1167., 1298., 1311., 1396., 1439., 1468. satırlar |
| **CSS** | En az 2 kırılma noktalı medya sorgusu (masaüstü, tablet, telefon) | `css/style.css`, 1640. satır (`1024px` tablet), 1673. satır (`768px` telefon), 1773. satır (`480px` küçük ekran) |
| **CSS** | Mobilde açılıp kapanan menü | `css/style.css`, 1674-1710. satırlar; `js/main.js`, 230-257. satırlar |
| **CSS** | Geçişler (`transition`), animasyonlar (`@keyframes`), `:hover` ve `:focus` | `css/style.css`: `:focus-visible` 103-110., `:focus` 463/754/1077-1079., `:hover` 172/215/344/627., `@keyframes` 594/910/936/1626. satırlar |
| **JS: DOM & Olaylar** | Harici `.js` dosyaları (HTML içinde satır içi `onclick` vb. olay yok) | `js/auth.js`, `js/main.js`, `js/api.js`, `js/home.js`, `js/catalog.js`, `js/profile.js`, `js/contact.js` |
| **JS: DOM & Olaylar** | `addEventListener` ile 3+ farklı olay (`click`, `submit`, `input`, `change`, `keydown`, `DOMContentLoaded`) | `js/main.js` (241-262.), `js/catalog.js` (148-293.), `js/profile.js` (57-615.), `js/contact.js` (157-257. satırlar) |
| **JS: DOM & Olaylar** | `createElement` ile dinamik öğe oluşturma | `js/api.js` (290-595. satırlar), `js/profile.js` (257-426. satırlar), `js/contact.js` (44-91. satırlar), `js/main.js` (16-92. ve 188-227. satırlar) |
| **JS: DOM & Olaylar** | Arama ve filtreleme | `js/home.js` (40-54. satırlar), `js/catalog.js` (152-294. satırlar), `js/profile.js` (265-271. ve 582-604. satırlar) |
| **JS: DOM & Olaylar** | `classList` ile görünüm değiştirme (mobil menü, kart/kompakt mod, sekmeler, hata vurgusu) | `js/main.js` (236-243. satırlar), `js/catalog.js` (137-139. satırlar), `js/profile.js` (18., 47-48., 610. satırlar), `js/contact.js` (23. satır) |
| **JS: Veri** | `fetch` ve `async/await` ile canlı API'den veri çekme | `js/api.js`, 97-276. satırlar (`https://graphql.anilist.co`) |
| **JS: Veri** | Yükleniyor ve hata durumlarının ekranda gösterilmesi | `js/main.js` (30-70. satırlar), `js/home.js` (9-38. satırlar), `js/catalog.js` (70-127. satırlar) |
| **JS: Veri** | `localStorage` kullanımı (hesaplar, oturum, anime listeleri, görünüm modu, form taslağı, mesaj geçmişi) | `js/auth.js` (107., 118., 195., 213., 218., 222. satırlar), `js/catalog.js` (142., 145. satırlar), `js/contact.js` (28., 38., 120., 129., 166., 239. satırlar) |
| **JS: Form** | `preventDefault`, alan bazlı hata mesajları ve gönderim geri bildirimi | `js/contact.js` (181-251. satırlar), `js/profile.js` (94-199. ve 504-592. satırlar) |
| **Güvenli Kodlama** | Kullanıcı girdisinin `innerHTML` yerine `textContent` ile yazılması, URL doğrulama ve anahtarsız API | Tüm `js/*.js` dosyalarında `innerHTML` hiç kullanılmamıştır; profil URL alanları `http://`/`https://` doğrulamalıdır (`js/profile.js`, 28-35. satırlar); AniList GraphQL API anahtarsızdır. |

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

## 5. Ekran Görüntüleri (Masaüstü ve Mobil)

### Ana Sayfa (`index.html`)
| Masaüstü (1440×900) | Mobil (520×844) |
| :---: | :---: |
| ![Ana Sayfa Masaüstü](img/screenshots/ana-sayfa-masaustu.png) | ![Ana Sayfa Mobil](img/screenshots/ana-sayfa-mobil.png) |

### Tüm Animeler Arşivi (`animeler.html`)
| Masaüstü (1440×900) | Mobil (520×844) |
| :---: | :---: |
| ![Tüm Animeler Masaüstü](img/screenshots/tum-animeler-masaustu.png) | ![Tüm Animeler Mobil](img/screenshots/tum-animeler-mobil.png) |

### Profilim & Listem (`profil.html`)
| Masaüstü (1440×900) | Mobil (520×844) |
| :---: | :---: |
| ![Profil Masaüstü](img/screenshots/profil-masaustu.png) | ![Profil Mobil](img/screenshots/profil-mobil.png) |

### İletişim (`iletisim.html`)
| Masaüstü (1440×900) | Mobil (520×844) |
| :---: | :---: |
| ![İletişim Masaüstü](img/screenshots/iletisim-masaustu.png) | ![İletişim Mobil](img/screenshots/iletisim-mobil.png) |

---

## 6. Klasör Yapısı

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
│   ├── poster-placeholder.svg
│   └── screenshots/
│       ├── ana-sayfa-masaustu.png
│       ├── ana-sayfa-mobil.png
│       ├── tum-animeler-masaustu.png
│       ├── tum-animeler-mobil.png
│       ├── profil-masaustu.png
│       ├── profil-mobil.png
│       ├── iletisim-masaustu.png
│       └── iletisim-mobil.png
└── README.md
```

---

## 7. Yapay Zekâ Kullanım Beyanı

Bu projenin geliştirilmesi sürecinde kod mimarisi planlaması, siyah-kırmızı CSS tema tasarımı, AniList GraphQL API entegrasyonu, `localStorage`/IndexedDB tabanlı profil ve liste yönetimi, form doğrulama kontrolleri ve `README.md` dokümantasyonunun hazırlanması aşamalarında yapay zekâ kodlama asistanından yararlanılmıştır. Tüm kaynak dosyalar proje gereksinimlerine göre kontrol edilmiş, yerelde test edilmiş ve GitHub deposuna aşamalı olarak aktarılmıştır.

---

## 8. Yerelde Çalıştırma ve GitHub Pages ile Yayına Alma

1. **Yerelde Çalıştırma:** Projeyi yerelde görüntülemek için `index.html` dosyasını doğrudan tarayıcıda açabilir veya VS Code **Live Server** eklentisi ile çalıştırabilirsiniz. (AniList GraphQL API harici ve CORS destekli olduğu için doğrudan açıldığında da verileri çeker.)
2. **GitHub Pages ile Ücretsiz Yayına Alma:**
   - GitHub deposunda **Settings → Pages** bölümüne gidin.
   - **Source** kısmında `Deploy from a branch` seçeneğini, **Branch** olarak `main` ve klasör olarak `/ (root)` seçip **Save** butonuna tıklayın.
   - Kısa süre içinde site `https://kasapozgur61.github.io/KiriSuna-MyAnimeList/` adresinde yayına girecektir.
