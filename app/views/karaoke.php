<header><a data-room-transition href="./<?= $version ?>">↩ الغرف</a><b>مسرح <?= escape($cfg['site_name']) ?></b><span>♪ KARAOKE</span></header>
<main>
<section class="performance" id="performance" aria-label="مسرح الكاريوكي">
<section class="stage" id="stage">
<div class="floor"></div>
<div class="wall">
<div class="projection"><video id="video" playsinline preload="metadata" crossorigin="use-credentials"></video>
<div class="idle" id="idle">ليلة من الذكريات<small>اختر أغنية من مكتبة المسرح</small></div></div></div>
<div class="beam"></div>
<div class="spot a"></div>
<div class="spot b"></div>
<div class="curtain left"></div>
<div class="curtain right"></div>
<div class="valance"></div>
<div class="controls">
<button id="play">تشغيل</button>
<button id="next-song" title="الأغنية التالية">التالي <span aria-hidden="true">⏭</span></button>
<button id="backing" hidden aria-pressed="false">موسيقى فقط</button>
<button id="restart">من البداية</button><input id="seek" type="range" min="0" max="1000" value="0" aria-label="موضع الأغنية"><span id="time">0:00</span>
<button id="full">ملء الشاشة</button><label>الصوت <input id="volume" type="range" min="0" max="1" step=".05" value="1" style="width:70px"></label></div>
<div class="mic"></div></section>
<section class="lyrics" aria-label="كلمات الأغنية">
<div class="lyrics-meta" id="lyric-state">كلمات الأغنية</div>
<div id="line" class="placeholder" dir="rtl">اختر أغنية من المكتبة</div>
<div class="next-wrap" id="next-wrap" hidden><span class="next-label">التالي</span>
<div class="next" id="next" dir="rtl"></div></div></section></section><p class="status" id="status" role="status"></p>
<section class="console">
<div class="console-top">
<div><small>مكتبة الذكريات</small><h2>اختر أغنيتك</h2></div><input id="search" type="search" placeholder="ابحث عن أغنية...">
<button id="refresh">تحديث المكتبة</button></div><p id="library-status" class="status" role="status">جارٍ تحميل المكتبة...</p>
<div class="songs" id="songs"></div></section></main>