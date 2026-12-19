<p align="center">
  <img src="logo.png" alt="Jeel Tayibeen TV logo" width="180">
</p>

<h1 align="center">Jeel Tayibeen TV · تلفاز جيل الطيبين</h1>

<p align="center">
  A free, open-source CMS for a nostalgic Arabic TV website: live channels, videos, magazines, karaoke and retro games, with two themes and an easy admin panel.
</p>

<p align="center">
  <a href="#english">English</a> · <a href="#arabic">العربية</a>
</p>

<p align="center">
  <img alt="PHP 8.2+" src="https://img.shields.io/badge/PHP-8.2%2B-777bb4">
  <img alt="SQLite" src="https://img.shields.io/badge/database-SQLite-0f80cc">
  <img alt="No build step" src="https://img.shields.io/badge/build-none-2ea44f">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-f1bf80">
</p>

<p align="center">
  <a href="https://jeeltayibeentv.web.app"><img alt="Live demo" src="https://img.shields.io/badge/%E2%96%B6%20live%20demo-jeeltayibeentv.web.app-e9a23b?style=for-the-badge"></a>
</p>

<p align="center">
  <img src="docs/screenshots/v2-home.webp" alt="V2 premium theme: the rooms" width="49%">
  <img src="docs/screenshots/v1-home.webp" alt="V1 classic theme: the rooms" width="49%">
</p>

---

<a id="english"></a>

# English

> **Try it first:** the public demo at **[jeeltayibeentv.web.app](https://jeeltayibeentv.web.app)** shows both themes and the live TV with free sample films. It is a read-only showcase: accounts and the admin panel are only available once you install the CMS yourself.

## Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Installation, step by step (Windows)](#installation-step-by-step-windows)
4. [Adding your content](#adding-your-content)
5. [Settings and access modes](#settings-and-access-modes)
6. [Watching from a phone or putting the site online](#watching-from-a-phone-or-putting-the-site-online)
7. [Troubleshooting](#troubleshooting)
8. [Backup and updates](#backup-and-updates)
9. [Project structure](#project-structure)
10. [License and credits](#license-and-credits)

## Features

- **Two themes in one installation.** V1 is the classic look, V2 is a premium "living room" look. Both share the same accounts, content and settings. Visit `/v1` or `/v2`, or choose the default theme in the admin.
- **Live TV.** Four channels play a rotating schedule, like real television. Viewers zap between channels with a remote control, see the daily and weekly programme and an "up next" preview.
- **Video library** for on-demand viewing.
- **Magazine room** with a built-in PDF reader that turns pages on a carpet.
- **Karaoke room** with synchronized lyrics and optional instrumental track.
- **CD room** for your own HTML5 games and an optional NES emulator.
- **Easy admin panel** in Arabic: site name, logo, colours, texts, channels, videos, access keys, price, WhatsApp number.
- **Four access modes:** public, free registration, invitation key, or paid (manual activation).
- **Installer page:** the first visit opens a setup page that creates the administrator.
- **No database server needed.** Everything is stored in one SQLite file. No Node.js, no Composer, no build step.
- **Works offline** on your local network once installed. No external CDN is used.
- **Protected media:** videos are streamed through short-lived signed links tied to the viewer's session.

## Screenshots

| Installer | Login (V2) |
|---|---|
| ![Installer](docs/screenshots/install.webp) | ![Login V2](docs/screenshots/v2-login.webp) |

| Live TV | CD room (V2) |
|---|---|
| ![Live TV](docs/screenshots/tv.webp) | ![CD room](docs/screenshots/v2-room-games.webp) |

| Magazines (V2) | Karaoke (V2) |
|---|---|
| ![Magazines](docs/screenshots/v2-room-magazines.webp) | ![Karaoke](docs/screenshots/v2-room-karaoke.webp) |

| Admin: site settings | Admin: channels and sections |
|---|---|
| ![Settings](docs/screenshots/admin-settings.webp) | ![Content](docs/screenshots/admin-content.webp) |

| Admin: videos | Admin: access keys |
|---|---|
| ![Videos](docs/screenshots/admin-videos.webp) | ![Keys](docs/screenshots/admin-codes.webp) |

<details>
<summary>More screenshots (V1 classic theme)</summary>

| Login (V1) | Video library (V1) |
|---|---|
| ![Login V1](docs/screenshots/v1-login.webp) | ![Videos V1](docs/screenshots/v1-room-video.webp) |

| CD room (V1) | Magazines (V1) |
|---|---|
| ![CD room V1](docs/screenshots/v1-room-games.webp) | ![Magazines V1](docs/screenshots/v1-room-magazines.webp) |

</details>

## Installation, step by step (Windows)

You do not need to know programming. Follow the steps in order. It takes about 15 minutes.

### Step 1: Install WampServer

WampServer is a free program that turns your PC into a small web server.

1. Go to **https://www.wampserver.com/en/** and download the **64-bit** version.
2. Run the installer and keep the default choices (it installs into `C:\wamp64`).
   - If the installer says a **Visual C++** package is missing, download *"All VC Redistributable Packages"* from **https://wampserver.aviatechno.net/** (section *Visual C++ Redistributable Packages*), install it, then run the WampServer installer again.
3. Open the Start menu and launch **Wampserver64**.
4. Look at the bottom-right corner of the screen, near the clock. A small **W** icon appears. Wait until it turns **green**. Green means everything is running. (Orange or red: see [Troubleshooting](#troubleshooting).)

### Step 2: Download Jeel Tayibeen TV

1. At the top of this GitHub page, click the green **Code** button, then **Download ZIP**.
   Direct link: https://github.com/jeeltayibeen/jeeltayibeen/archive/refs/heads/main.zip
2. Open your **Downloads** folder, right-click `jeeltayibeen-main.zip` and choose **Extract All…**, then **Extract**.

### Step 3: Put the files in the right place

1. Open the extracted folder. Inside you will find another folder called `jeeltayibeen-main`.
2. Rename it to **`jeeltayibeen`** (right-click → *Rename*).
3. Move it into **`C:\wamp64\www`**.
4. Check: the file `C:\wamp64\www\jeeltayibeen\index.php` must exist. If you see `C:\wamp64\www\jeeltayibeen\jeeltayibeen-main\index.php`, you have one folder too many: move the contents up one level.

> You can choose another folder name (for example `mytv`). Just use that name instead of `jeeltayibeen` in every address below.

### Step 4: Check two WampServer options (one time only)

1. **Left-click** the green **W** icon → **Apache** → **Apache modules**.
   Make sure **`rewrite_module`** and **`headers_module`** have a tick ✔. If one has no tick, click it. WampServer restarts by itself (the icon turns orange, then green again).
2. **Left-click** the icon → **PHP** → **Version**: choose **8.2** or newer.
3. **Left-click** the icon → **PHP** → **PHP extensions**: make sure **`pdo_sqlite`**, **`sqlite3`**, **`mbstring`** and **`openssl`** have a tick ✔.

### Step 5: Run the installer

1. Open your web browser (Chrome, Edge, Firefox…) and go to:
   **http://localhost/jeeltayibeen/**
2. The **Install the TV CMS** page appears (only the very first time).
3. Choose an administrator **username** (3 to 32 Latin letters, digits, `.` `_` or `-`) and a **password of at least 12 characters**. Write the password down somewhere safe.
4. Click **Create administrator**. The admin settings page opens: your site is installed! 🎉

<p align="center"><img src="docs/screenshots/install.webp" alt="Installer page" width="70%"></p>

### Step 6: Open your TV

| Page | Address |
|---|---|
| Home (default theme) | http://localhost/jeeltayibeen/ |
| Classic theme | http://localhost/jeeltayibeen/v1 |
| Premium theme | http://localhost/jeeltayibeen/v2 |
| Live TV | http://localhost/jeeltayibeen/tv |
| Admin panel | http://localhost/jeeltayibeen/admin.php |

The installation is **empty on purpose**: no videos, songs, games or magazines are included. Add your own (next section).

## Adding your content

> ⚠️ Only add files that you have the right to use and share.

### Videos (live TV and video library)

1. Open the folder of a channel: `spacetoon`, `mbc3`, `Arteenz` or `spacepower` (inside `C:\wamp64\www\jeeltayibeen`).
2. Copy your videos there and **name them with numbers**: `1.mp4`, `2.mp4`, `3.mp4`… The number gives the order.
   Best format for all browsers: **MP4 (H.264 video + AAC audio)**.
3. In the admin panel, open **إدارة الفيديوهات** (Video management) and click **مزامنة مجلدات الفيديو** (Synchronize video folders). The videos now appear in the list.
4. In the same list you can give each video a **title**, **hide** it, set a **priority** (higher = plays first) and its **duration in seconds**.
   A video needs a duration to appear on the **live TV** schedule.

**Automatic durations and preview images (optional).** Instead of typing durations, you can let the computer measure them:

1. Install **Python 3.10+** from https://www.python.org/downloads/ (tick *"Add python.exe to PATH"* during installation).
2. Install **FFmpeg** (includes `ffprobe`): open PowerShell and run `winget install Gyan.FFmpeg`, then close and reopen PowerShell.
3. In the project folder, click the address bar of the File Explorer window, type `powershell` and press Enter. Then run:

```powershell
python tools/reindex.py
python tools/make_previews.py
```

The first command rebuilds the catalogue and the live schedule. The second creates the "up next" still images. Run them again whenever you add, replace or remove videos.

### Free teaser on the login page

Put a short MP4 named after the channel folder in `runtime/teasers`, for example `runtime/teasers/spacetoon.mp4`. Visitors can watch it without an account.

### Magazines

Put a PDF and its cover image with the **same name** in `runtime/magazines`:
`issue-01.pdf` + `issue-01.jpg`. Refresh the page: the magazine appears on the carpet.

### Karaoke

Put these files with the same name in `runtime/karaoke`:

- `song-01.mp4`: the video
- `song-01.jpg`: the cover
- `song-01.json`: the lyrics with their times
- `song-01.mp3` (optional): an instrumental track of the same length

Example of `song-01.json` (times are in seconds):

```json
{
  "title": "My first song",
  "backing": false,
  "lines": [[0, "Intro"], [4.5, "First line"], [9, "Second line"], [14, "♪"]]
}
```

Set `"backing": true` if you added the instrumental MP3: viewers can then switch between the original voice and the instrumental.

### Games (CD room)

Each game is a folder inside `runtime/games`, for example `runtime/games/my-game/index.html` (plus an optional `og-image.jpg` cover). Only use static HTML5 games that you trust: they run inside your site.

<details>
<summary>Optional NES disc</summary>

Use the reserved folder `runtime/games/nes`. Save a cartridge you are allowed to use as `roms/1.nes` and create `games.json` next to the `roms` folder:

```json
{
  "games": [{"id": "1", "title": "My game", "mirror": "h"}],
  "pages": [{"page": 1, "entries": [
    {"slot": "G001", "game": "1", "label": "My game"}
  ]}]
}
```

Use `"h"` (horizontal) or `"v"` (vertical) mirroring depending on the cartridge. Pages hold up to ten entries. The emulator supports a subset of NES boards.
</details>

**File names:** for magazines, songs and games use Latin letters, digits, `-` and `_` only. Display names can be in Arabic (set them in the admin).

## Settings and access modes

Open **http://localhost/jeeltayibeen/admin.php**. The admin panel has four tabs:

| Tab | What you can do |
|---|---|
| **إدارة الفيديوهات** · Videos | Synchronize folders, rename, hide, order and time the videos |
| **القنوات والأقسام** · Channels & sections | Edit room texts, channel names, logos, order and visibility, hide unused rooms |
| **مفاتيح الدخول** · Access keys | Create one-time invitation keys and password-recovery keys (valid 24 hours) |
| **إعدادات الموقع** · Site settings | Name, tagline, logo, default theme, colours, announcements, access mode, price, WhatsApp |

**Access modes** (in *Site settings → الدخول والتسعير*):

| Mode | Who can watch |
|---|---|
| مجاني دون حساب · Public | Everyone, no account needed |
| تسجيل مجاني · Free registration | Anyone who creates an account (username + password) |
| بدعوة · Invitation | Only people who received a one-time key from you |
| مدفوع · Paid | Shows your price and currency. You confirm the payment yourself, then create a key in *Access keys*. No online payment is built in. |

**WhatsApp contact:** type your international number with the country code (for example `212600000000`) and the pre-filled message. The login page then shows a WhatsApp button that opens a draft message to you. Leave the number empty to hide the button. The site never sends messages by itself.

**Your own images:** put a PNG, JPG or WebP file in the `assets` folder and type its path in the settings, for example `assets/my-logo.png`. For V2 you can also change the TV frame (3:2 image like `assets/scene/tv.webp`) and the room photos (one 3:2 image split in four: TV and karaoke on top, magazines and computer at the bottom).

## Watching from a phone or putting the site online

**On your home network.** Phones and tablets connected to the same Wi-Fi can open the site with your PC's address, for example `http://192.168.1.20/jeeltayibeen/`. To find the address, open PowerShell and run `ipconfig` (line *IPv4 Address*). If the phone cannot connect, allow Apache in the Windows Firewall for **private networks**.

**On the internet (advanced).** By default the site only answers the local PC and private networks. To publish it on a PHP web host (PHP 8.2+ with SQLite):

1. Install it on your PC first (the installer only runs from `localhost`), then upload the whole folder, including `runtime/jeel.sqlite`.
2. In `.htaccess`, replace the block `<RequireAny> … </RequireAny>` with `Require all granted`.
3. Use HTTPS. Optionally, create `app/hosting.php` to keep private data outside the public folder:

```php
<?php
return [
    'origin'  => 'https://tv.example.com',       // your site address, without a trailing slash
    'storage' => '/home/me/jeeltayibeen-data',    // private folder: database, previews, karaoke…
];
```

With `storage` set, videos are read from `<storage>/media/<channel folder>/`.

## Troubleshooting

| Problem | Solution |
|---|---|
| The **W** icon stays orange or red | Another program uses port 80 (often Skype or IIS). Left-click the icon → *Apache* → *Service administration* → *Test port 80*. Close the program that uses it, or restart Windows. |
| `Not Found` on `/v1`, `/v2` or `/tv` | `rewrite_module` is not enabled (Step 4), or the `.htaccess` file was not copied. Windows may hide it: that is normal, but it must be in the folder. |
| `could not find driver` | Enable `pdo_sqlite` and `sqlite3` (Step 4) and restart WampServer. |
| `Please install from localhost.` | Open the installer from the PC itself, at `http://localhost/…`, not from another device. |
| The TV shows a black screen | The channel has no schedule yet: add videos, synchronize, and give them a duration (or run `tools/reindex.py`). |
| A video does not play | Convert it to MP4 (H.264 + AAC). |
| Forgot the admin password | Ask another admin for a recovery key, or reinstall (see below). |
| 3D games do not start | Enable hardware acceleration / WebGL in the browser. |

## Backup and updates

- **Backup:** stop WampServer, then copy the whole `jeeltayibeen` folder. The file `runtime/jeel.sqlite` holds all accounts and settings: keep it private and never share it.
- **Start again from zero:** delete `runtime/jeel.sqlite`. The installer appears again at the next visit.
- **Update:** download the new version, then copy your `runtime` folder, your channel video folders and your own images into it.

## Project structure

| Path | Role |
|---|---|
| `index.php` | Chooses the theme (`/v1`, `/v2`) and the room |
| `install.php` | First-run installer (creates the administrator) |
| `login.php` | Login, registration, key activation, password reset |
| `admin.php` + `app/views/` | Admin panel and its pages |
| `api.php` | JSON API: accounts, schedule, live position, announcements, polls |
| `media.php`, `preview.php`, `library.php` | Signed streaming of videos, previews, magazines, songs and games |
| `app/bootstrap.php` | Channels, paths, SQLite database, sessions, settings |
| `app/cms.php` | Default settings shared by both themes |
| `assets/cms/v1.css`, `assets/cms/v2.css` | Theme styles |
| `runtime/` | Your data (database, magazines, karaoke, games, previews). Not publicly accessible. |
| `tools/` | Optional Python helpers (catalogue, previews) |

## License and credits

The source code is released under the **[MIT License](LICENSE)**: you can use, modify and share it freely, including commercially, as long as you keep the copyright notice.

Third-party components keep their own licenses:

- **PDF.js** (`assets/pdfjs`) by Mozilla, Apache License 2.0
- **JSNES** (`assets/cd/jsnes.min.js`), Apache License 2.0
- **Cairo, Inter and VT323 fonts** (`assets/fonts`), SIL Open Font License 1.1
- **Page-flip sounds** (`magazine-assets`) by Wandering Door Games, CC BY-SA 4.0 (see `magazine-assets/AUDIO-CREDITS.txt`)

The [public demo](https://jeeltayibeentv.web.app) plays short excerpts of open movies by the **Blender Foundation** (Big Buck Bunny, Elephants Dream, Tears of Steel, Sintel), licensed under Creative Commons Attribution; details in [jeeltayibeen-demo](https://github.com/jeeltayibeen/jeeltayibeen-demo).

Channel names and logos (Spacetoon, MBC3, Arteenz, Space Power…) are trademarks of their respective owners. They are shown for nostalgic, non-commercial reference only and are **not** covered by the MIT License. No videos, songs, magazines or games are distributed with this project.

<p align="right"><a href="#arabic">العربية ↓</a></p>

---

<a id="arabic"></a>

<div dir="rtl" align="right">

<p align="center"><img src="docs/ar/title.png" alt="تلفاز جيل الطيبين: نظام مجاني ومفتوح المصدر لإدارة قنوات وذكريات الطفولة" width="100%"></p>

**تلفاز جيل الطيبين** نظام مجاني ومفتوح المصدر لإنشاء موقع تلفاز عربي يعيدك إلى زمن الطفولة: قنوات مباشرة، مكتبة فيديو، مجلات، كاريوكي وألعاب قديمة، مع واجهتين ولوحة إدارة سهلة.

> **جرّبه أولاً:** النسخة التجريبية العامة على **[jeeltayibeentv.web.app](https://jeeltayibeentv.web.app)** تعرض الواجهتين والتلفاز المباشر بأفلام حرة للتجربة. هي نسخة عرض فقط: الحسابات ولوحة الإدارة متاحة بعد تثبيت النظام على جهازك.

## المحتويات

1. [المميزات](#ar-features)
2. [صور من الموقع](#ar-screenshots)
3. [التثبيت خطوة بخطوة](#ar-install)
4. [إضافة المحتوى](#ar-content)
5. [الإعدادات وطريقة الدخول](#ar-settings)
6. [المشاهدة من الهاتف أو على الإنترنت](#ar-network)
7. [حل المشكلات الشائعة](#ar-troubleshooting)
8. [النسخ الاحتياطي والتحديث](#ar-backup)
9. [الترخيص والحقوق](#ar-license)

<a id="ar-features"></a>
<img src="docs/ar/features.png" alt="المميزات" width="100%">

- **واجهتان في تثبيت واحد:** V1 الكلاسيكية و V2 بطابع الصالون. تتشاركان الحسابات والمحتوى والإعدادات. افتح `‎/v1` أو `‎/v2` أو اختر الواجهة الافتراضية من لوحة الإدارة.
- **تلفاز مباشر:** أربع قنوات تعرض برنامجًا دوريًا مثل التلفاز الحقيقي، مع جهاز تحكم للتنقل بين القنوات، وجدول يومي وأسبوعي، ومعاينة «بعد قليل».
- **مكتبة فيديو** للمشاهدة حسب الطلب.
- **غرفة المجلات** مع قارئ PDF مدمج تُقلب صفحاته على السجادة.
- **غرفة الكاريوكي** مع كلمات متزامنة وموسيقى بدون صوت (اختيارية).
- **غرفة الأقراص** لألعاب HTML5 الخاصة بك ومحاكي NES اختياري.
- **لوحة إدارة سهلة بالعربية:** اسم الموقع، الشعار، الألوان، النصوص، القنوات، الفيديوهات، مفاتيح الدخول، السعر، رقم واتساب.
- **أربعة أنظمة دخول:** عام، تسجيل مجاني، بدعوة بمفتاح، أو مدفوع بتفعيل يدوي.
- **صفحة تثبيت:** أول زيارة تفتح صفحة تنشئ حساب المدير.
- **بدون خادم قاعدة بيانات:** كل شيء محفوظ في ملف SQLite واحد، بدون Node.js أو Composer.
- **يعمل دون إنترنت** على شبكتك المحلية بعد التثبيت.
- **حماية الفيديوهات:** تُعرض عبر روابط موقّعة قصيرة المدة مرتبطة بجلسة المشاهد.

<a id="ar-screenshots"></a>
<img src="docs/ar/screenshots.png" alt="صور من الموقع" width="100%">

| صفحة التثبيت | تسجيل الدخول (V2) |
|---|---|
| ![التثبيت](docs/screenshots/install.webp) | ![تسجيل الدخول](docs/screenshots/v2-login.webp) |

| التلفاز المباشر | غرفة الأقراص (V2) |
|---|---|
| ![التلفاز](docs/screenshots/tv.webp) | ![الأقراص](docs/screenshots/v2-room-games.webp) |

| إعدادات الموقع | إدارة الفيديوهات |
|---|---|
| ![الإعدادات](docs/screenshots/admin-settings.webp) | ![الفيديوهات](docs/screenshots/admin-videos.webp) |

<a id="ar-install"></a>
<img src="docs/ar/install.png" alt="التثبيت خطوة بخطوة" width="100%">

لا تحتاج إلى أي معرفة بالبرمجة. اتبع الخطوات بالترتيب، وتستغرق العملية حوالي 15 دقيقة.

### الخطوة 1: تثبيت برنامج WampServer

برنامج WampServer مجاني ويحوّل حاسوبك إلى خادم مواقع صغير.

1. ادخل إلى **https://www.wampserver.com/en/** وحمّل نسخة **64-bit**.
2. شغّل ملف التثبيت واترك الخيارات الافتراضية (يُثبَّت في `C:\wamp64`).
   - إذا ظهرت رسالة بأن حزمة **Visual C++** ناقصة، حمّل *All VC Redistributable Packages* من **https://wampserver.aviatechno.net/** وثبّتها، ثم أعد تثبيت WampServer.
3. افتح قائمة ابدأ وشغّل **Wampserver64**.
4. انظر إلى أسفل يمين الشاشة بجانب الساعة: تظهر أيقونة صغيرة على شكل حرف **W**. انتظر حتى يصبح لونها **أخضر**، فهذا يعني أن كل شيء يعمل.

### الخطوة 2: تحميل تلفاز جيل الطيبين

1. في أعلى صفحة GitHub هذه، اضغط على الزر الأخضر **Code** ثم **Download ZIP**.
   رابط مباشر: https://github.com/jeeltayibeen/jeeltayibeen/archive/refs/heads/main.zip
2. افتح مجلد **التنزيلات**، واضغط بالزر الأيمن على `jeeltayibeen-main.zip` واختر **استخراج الكل** ثم **استخراج**.

### الخطوة 3: وضع الملفات في المكان الصحيح

1. افتح المجلد المستخرج، ستجد بداخله مجلدًا اسمه `jeeltayibeen-main`.
2. غيّر اسمه إلى **`jeeltayibeen`** (زر أيمن ← إعادة تسمية).
3. انقله إلى المجلد **`C:\wamp64\www`**.
4. تأكد أن الملف `C:\wamp64\www\jeeltayibeen\index.php` موجود. إذا وجدته داخل مجلد إضافي، انقل المحتوى مستوى واحدًا إلى الأعلى.

> يمكنك اختيار اسم آخر للمجلد، وعندها استخدمه بدل `jeeltayibeen` في جميع العناوين.

### الخطوة 4: التحقق من خيارين في WampServer (مرة واحدة فقط)

1. اضغط **بالزر الأيسر** على أيقونة **W** الخضراء ← **Apache** ← **Apache modules**، وتأكد من وجود علامة ✔ بجانب **`rewrite_module`** و **`headers_module`**. إذا لم تكن موجودة، اضغط عليها وسيعيد البرنامج التشغيل تلقائيًا.
2. اضغط على الأيقونة ← **PHP** ← **Version** واختر الإصدار **8.2** أو أحدث.
3. اضغط على الأيقونة ← **PHP** ← **PHP extensions** وتأكد من تفعيل **`pdo_sqlite`** و **`sqlite3`** و **`mbstring`** و **`openssl`**.

### الخطوة 5: تشغيل صفحة التثبيت

1. افتح المتصفح (Chrome أو Edge أو Firefox) واكتب العنوان:
   **http://localhost/jeeltayibeen/**
2. تظهر صفحة **Install the TV CMS** (في المرة الأولى فقط).
3. اختر **اسم مستخدم** للمدير (من 3 إلى 32 حرفًا لاتينيًا أو رقمًا) و**كلمة مرور لا تقل عن 12 حرفًا**، واحفظها في مكان آمن.
4. اضغط **Create administrator**، فتُفتح صفحة الإعدادات: تم تثبيت موقعك! 🎉

### الخطوة 6: افتح تلفازك

| الصفحة | العنوان |
|---|---|
| الرئيسية | http://localhost/jeeltayibeen/ |
| الواجهة الكلاسيكية | http://localhost/jeeltayibeen/v1 |
| واجهة الصالون | http://localhost/jeeltayibeen/v2 |
| التلفاز المباشر | http://localhost/jeeltayibeen/tv |
| لوحة الإدارة | http://localhost/jeeltayibeen/admin.php |

التثبيت **فارغ عمدًا**: لا يحتوي على فيديوهات أو أغانٍ أو ألعاب أو مجلات. أضف محتواك الخاص كما في القسم التالي.

<a id="ar-content"></a>
<img src="docs/ar/content.png" alt="إضافة المحتوى" width="100%">

> ⚠️ لا تضف إلا الملفات التي تملك حق استخدامها ونشرها.

### الفيديوهات (التلفاز المباشر والمكتبة)

1. افتح مجلد القناة: `spacetoon` أو `mbc3` أو `Arteenz` أو `spacepower`.
2. انسخ الفيديوهات فيه **بأسماء رقمية**: `1.mp4` و `2.mp4` و `3.mp4`… والرقم يحدد الترتيب. أفضل صيغة: **MP4 (H.264 + AAC)**.
3. في لوحة الإدارة افتح **إدارة الفيديوهات** واضغط **مزامنة مجلدات الفيديو**.
4. يمكنك لكل فيديو كتابة **عنوان**، أو **إخفاؤه**، أو تحديد **الأولوية**، و**المدة بالثواني**. الفيديو يحتاج إلى مدة ليظهر في جدول **البث المباشر**.

**حساب المدة والصور تلقائيًا (اختياري):** ثبّت **Python 3.10** أو أحدث من https://www.python.org/downloads/ (فعّل خيار *Add python.exe to PATH*)، ثم ثبّت **FFmpeg** بالأمر `winget install Gyan.FFmpeg` في PowerShell. بعدها افتح PowerShell داخل مجلد المشروع ونفّذ:

```powershell
python tools/reindex.py
python tools/make_previews.py
```

الأمر الأول يعيد بناء الفهرس وجدول البث، والثاني يصنع صور «بعد قليل». أعد تشغيلهما بعد أي تغيير في الفيديوهات.

### إعلان مجاني في صفحة الدخول

ضع فيديو قصيرًا باسم مجلد القناة في `runtime/teasers`، مثل `runtime/teasers/spacetoon.mp4`.

### المجلات

ضع ملف PDF وصورة الغلاف **بالاسم نفسه** في `runtime/magazines`: مثل `issue-01.pdf` و `issue-01.jpg`.

### الكاريوكي

ضع في `runtime/karaoke` ملفات بالاسم نفسه: الفيديو `song-01.mp4`، الغلاف `song-01.jpg`، الكلمات وتوقيتها `song-01.json`، والموسيقى بدون صوت `song-01.mp3` (اختياري). مثال على ملف الكلمات موجود في القسم الإنجليزي أعلاه، والأوقات بالثواني. اجعل `"backing": true` إذا أضفت ملف MP3.

### الألعاب (غرفة الأقراص)

كل لعبة مجلد داخل `runtime/games` يحتوي على `index.html` (وغلاف اختياري `og-image.jpg`). استخدم فقط ألعاب HTML5 تثق بها لأنها تعمل داخل موقعك.

**أسماء الملفات:** للمجلات والأغاني والألعاب استخدم حروفًا لاتينية وأرقامًا و `-` و `_` فقط. ويمكن كتابة الأسماء المعروضة بالعربية من لوحة الإدارة.

<a id="ar-settings"></a>
<img src="docs/ar/settings.png" alt="الإعدادات وطريقة الدخول" width="100%">

افتح **http://localhost/jeeltayibeen/admin.php**. تحتوي لوحة الإدارة على أربعة أقسام:

| القسم | ماذا يمكنك أن تفعل |
|---|---|
| **إدارة الفيديوهات** | مزامنة المجلدات، العناوين، الإخفاء، الترتيب، المدة |
| **القنوات والأقسام** | نصوص الغرف، أسماء القنوات وشعاراتها وترتيبها، إخفاء الغرف غير المستخدمة |
| **مفاتيح الدخول** | مفاتيح دعوة ومفاتيح استعادة كلمة المرور، صالحة 24 ساعة ولمرة واحدة |
| **إعدادات الموقع** | الاسم، الوصف، الشعار، الواجهة الافتراضية، الألوان، الرسائل، نظام الدخول، السعر، واتساب |

**أنظمة الدخول:**

| النظام | من يستطيع المشاهدة |
|---|---|
| مجاني دون حساب | الجميع |
| تسجيل مجاني | كل من ينشئ حسابًا |
| بدعوة | من حصل على مفتاح منك فقط |
| مدفوع | يُعرض السعر والعملة، وبعد تأكدك من الدفع تنشئ مفتاحًا للمشاهد. لا يوجد دفع إلكتروني مدمج. |

**واتساب:** اكتب رقمك الدولي مع رمز الدولة (مثل `212600000000`) ونص الرسالة، فيظهر زر واتساب في صفحة الدخول يفتح رسالة جاهزة إليك. اترك الرقم فارغًا لإخفاء الزر. الموقع لا يرسل أي رسالة تلقائيًا.

**صورك الخاصة:** ضع الصورة في مجلد `assets` واكتب مسارها في الإعدادات، مثل `assets/my-logo.png`.

<a id="ar-network"></a>
<img src="docs/ar/network.png" alt="المشاهدة من الهاتف أو على الإنترنت" width="100%">

**على شبكة المنزل:** يمكن للهواتف المتصلة بنفس شبكة Wi-Fi فتح الموقع بعنوان الحاسوب، مثل `http://192.168.1.20/jeeltayibeen/`. لمعرفة العنوان نفّذ `ipconfig` في PowerShell (سطر IPv4 Address). إذا لم يتصل الهاتف، اسمح لـ Apache في جدار حماية Windows على **الشبكات الخاصة**.

**على الإنترنت (للمتقدمين):** ثبّت الموقع على حاسوبك أولًا، ثم ارفع المجلد كاملًا مع `runtime/jeel.sqlite` إلى استضافة PHP 8.2 تدعم SQLite، واستبدل في ملف `.htaccess` الكتلة `<RequireAny> … </RequireAny>` بالسطر `Require all granted`، واستخدم HTTPS. التفاصيل وملف `app/hosting.php` الاختياري موجودة في القسم الإنجليزي.

<a id="ar-troubleshooting"></a>
<img src="docs/ar/troubleshooting.png" alt="حل المشكلات الشائعة" width="100%">

| المشكلة | الحل |
|---|---|
| أيقونة **W** برتقالية أو حمراء | برنامج آخر يستخدم المنفذ 80 (مثل Skype أو IIS). أغلقه أو أعد تشغيل Windows. |
| رسالة `Not Found` في `‎/v1` أو `‎/tv` | فعّل `rewrite_module` (الخطوة 4) وتأكد من وجود ملف `.htaccess` في المجلد. |
| رسالة `could not find driver` | فعّل `pdo_sqlite` و `sqlite3` ثم أعد تشغيل WampServer. |
| رسالة `Please install from localhost.` | افتح صفحة التثبيت من الحاسوب نفسه عبر `http://localhost/…`. |
| شاشة التلفاز سوداء | أضف فيديوهات، ثم زامن، وحدد مدتها (أو شغّل `tools/reindex.py`). |
| الفيديو لا يعمل | حوّله إلى MP4 (H.264 + AAC). |
| نسيت كلمة مرور المدير | اطلب مفتاح استعادة من مدير آخر، أو أعد التثبيت (انظر القسم التالي). |

<a id="ar-backup"></a>
<img src="docs/ar/backup.png" alt="النسخ الاحتياطي والتحديث" width="100%">

- **النسخ الاحتياطي:** أوقف WampServer ثم انسخ مجلد `jeeltayibeen` كاملًا. الملف `runtime/jeel.sqlite` يحتوي على كل الحسابات والإعدادات، فاحتفظ به سرًّا ولا تشاركه أبدًا.
- **البدء من الصفر:** احذف الملف `runtime/jeel.sqlite`، فتظهر صفحة التثبيت من جديد.
- **التحديث:** حمّل النسخة الجديدة، ثم انقل إليها مجلد `runtime` ومجلدات الفيديو وصورك الخاصة.

<a id="ar-license"></a>
<img src="docs/ar/license.png" alt="الترخيص والحقوق" width="100%">

الكود المصدري منشور بترخيص **[MIT](LICENSE)**: يمكنك استخدامه وتعديله ونشره بحرية، حتى لأغراض تجارية، بشرط الإبقاء على إشعار حقوق النشر.

المكونات الخارجية تحتفظ بتراخيصها: **PDF.js** و **JSNES** (Apache 2.0)، وخطوط **Cairo** و **Inter** و **VT323** (SIL OFL 1.1)، وأصوات تقليب الصفحات (CC BY-SA 4.0).

تعرض [النسخة التجريبية](https://jeeltayibeentv.web.app) مقاطع قصيرة من أفلام حرة لمؤسسة **Blender** (Big Buck Bunny و Elephants Dream و Tears of Steel و Sintel) بترخيص المشاع الإبداعي CC BY، والتفاصيل في [jeeltayibeen-demo](https://github.com/jeeltayibeen/jeeltayibeen-demo).

أسماء القنوات وشعاراتها (سبيستون، MBC3، آرتينز، سبيس باور…) علامات مملوكة لأصحابها، وتُعرض لأغراض الحنين غير التجارية فقط، ولا يشملها ترخيص MIT. لا يوزع هذا المشروع أي فيديوهات أو أغانٍ أو مجلات أو ألعاب.

<p align="left"><a href="#english">↑ English</a></p>

</div>
