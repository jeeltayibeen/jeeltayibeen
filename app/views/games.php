<header><strong><?= escape($cfg['site_name']) ?> · غرفة الأقراص</strong><a id="rooms-back" data-room-transition href="./<?= $version ?>">العودة إلى الغرف</a><small>ذاكرة الألفينات</small></header>
<main>
<div class="room" id="room">
<div class="desk">
<div class="tv">
<div class="screen" id="screen">
<div>الجهاز جاهز<br><small>اختر قرصاً من المجموعة</small></div></div></div>
<div class="tower">
<div class="slot" id="slot"></div>
<div class="led"></div>
<div style="position:absolute;bottom:15px;left:12px;color:#45443e;font:12px Arial">CD-ROM</div></div></div>
<div class="tabletop"></div></div>
<div class="shelf" id="shelf"></div>
<div class="controls">
<button data-mode="crt">تلفزيون CRT</button>
<button data-mode="windows">ويندوز كلاسيكي</button>
<button id="eject">إخراج القرص</button>
<button onclick="document.getElementById('screen').requestFullscreen?.()">ملء الشاشة</button></div>
<div id="nes-page-controls" class="nes-page-controls" dir="ltr" hidden>
<button type="button" data-page-prev>◀ Prev</button><select aria-label="Choose menu page"></select>
<button type="button" data-page-next>Next ▶</button><span class="nes-page-counter" aria-live="polite"></span></div>
<div class="nes-controls" id="nes-controls" hidden>
<div class="nes-tools">
<button onclick="NESRoom.menu()">قائمة الألعاب</button>
<button onclick="NESRoom.reset()">إعادة اللعبة</button>
<button id="nes-mute" onclick="NESRoom.mute()">كتم الصوت</button>
<button onclick="NESRoom.alt()" title="Switch horizontal/vertical mirroring if graphics appear wrong">إصلاح العرض</button>
<button onclick="NESRoom.map()" title="Advanced cartridge compatibility">توافق متقدم</button></div>
<div class="nes-pad-area">
<div class="nes-dpad">
<button data-nes="UP">▲</button>
<button data-nes="LEFT">◀</button>
<button data-nes="RIGHT">▶</button>
<button data-nes="DOWN">▼</button></div>
<div class="nes-middle">
<button data-nes="SELECT">SELECT</button>
<button data-nes="START">START</button></div>
<div class="nes-ab">
<button data-nes="B">B</button>
<button data-nes="A">A</button></div></div>
<div class="nes-hint">Arrow keys: move · Z: B · X: A · Enter: START · Shift: SELECT · USB/Bluetooth gamepad supported</div></div>
<div id="status" role="status">اختر القرص لتشغيله</div>
<div hidden id="gallery"></div></main>