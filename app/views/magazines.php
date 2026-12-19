<canvas id="room-scene" aria-hidden="true"></canvas>
<div class="room" id="room">
<div class="room-bg"></div>
<header class="top"><a data-room-transition href="./<?= $version ?>">↩ الغرف</a><span class="mark"><?= escape($cfg['site_name']) ?> · غرفة المجلات</span></header>
<main class="library">
<div class="library-title">
<div><h1>مجلات سبيستون</h1><p>اختر عدداً لتفتحه على السجادة</p></div><input id="search" type="search" placeholder="ابحث برقم العدد…" aria-label="ابحث عن عدد"></div>
<div class="cabinet">
<div class="shelves" id="shelves">
<div class="empty">جارٍ تحميل المجلات…</div></div>
<div class="shelf-footer"><span id="catalog-status">المكتبة</span>
<button id="refresh">تحديث المكتبة</button></div></div>
</main></div>
<section class="reader" id="reader" role="dialog" aria-modal="true" aria-label="قراءة المجلة" hidden>

<header class="reader-top">
<button id="close-reader">عودة إلى الرف</button>
<div class="reader-title" id="reader-title"></div>
<div class="controls">
<button id="schedule" hidden>جدول البرامج</button>
<button id="single">صفحة واحدة</button>
<button id="sound-toggle" aria-pressed="true" title="صوت تقليب الورق">الصوت ✓</button><a class="sound-credit" href="./magazine-assets/AUDIO-CREDITS.txt" target="_blank" rel="noopener" title="حقوق صوت تقليب الورق">مصدر الصوت</a>
<button id="fullscreen">ملء الشاشة</button></div></header>
<div class="viewport" id="viewport">
<div class="book-wrap">
<div class="book" id="book">
<div class="page left" id="left"><img alt="">
<button class="corner forward" id="drag-next" aria-label="اقلب الصفحة التالية"></button></div>
<div class="page right" id="right"><img alt="">
<button class="corner backward" id="drag-prev" aria-label="اقلب الصفحة السابقة"></button></div>
</div></div></div>
<footer class="reader-bottom">
<button id="prev">السابق →</button><span id="counter" class="page-counter"></span>
<button id="next" class="primary">← التالي</button>
<div class="controls"><label for="jump">صفحة</label><input id="jump" inputmode="numeric" type="number" min="1" aria-label="رقم الصفحة">
<button id="jump-go">اذهب</button></div>
<div class="controls">
<button id="zoom-out" class="icon-button" aria-label="تصغير">−</button>
<button id="zoom-fit">ملاءمة</button>
<button id="zoom-in" class="icon-button" aria-label="تكبير">+</button></div>
</footer></section>
<div id="toast" class="toast" role="status" hidden></div>
