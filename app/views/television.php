<!DOCTYPE html>
<html lang="ar" class="tv-auth-ok">
<head>
 <meta charset="UTF-8" />
 <script>
window.JT_BASE = new URL('.',location.href).href.slice(0,-1);
window.JT_API = JT_BASE+'/api/';
window.JT_MEDIA = JT_BASE+'/m';
</script>
 <script src="./room-transition.js?v=<?= CMS_BUILD ?>"></script>
<meta name="referrer" content="same-origin" />
 <meta name="viewport" content="width=device-width, initial-scale=1.0" />
 <link rel="manifest" href="./tv-app.webmanifest" />
 <link rel="icon" href="./<?= escape($cfg['logo']) ?>">
<link rel="apple-touch-icon" href="<?= escape($cfg['logo']) ?>" />
 <meta name="apple-mobile-web-app-capable" content="yes" />
 <title><?= escape(siteName()) ?></title>
<link rel="stylesheet" href="./assets/cms/classic.css?v=<?= CMS_BUILD ?>">
<link rel="stylesheet" href="./assets/fonts/fonts.css">
<script>window.localChannels = <?= json_encode($lineup, JSON_HEX_TAG|JSON_HEX_AMP) ?>;</script>
 




<link rel="stylesheet" href="./assets/cms/television.css?v=<?= CMS_BUILD ?>">
<link rel="stylesheet" href="./assets/cms/<?= $version ?>.css?v=<?= CMS_BUILD ?>">
<script src="./assets/cms/media.js?v=<?= CMS_BUILD ?>"></script>
</head>
<body style="--accent:<?= escape($cfg['accent'.$version[1]]) ?>;--tvFrame:url('../../<?= escape($cfg['tvFrame']) ?>');--room:url('../../<?= escape($cfg['background']) ?>')" class="<?= $version ?> television text-white min-h-screen flex flex-col justify-between items-center relative">
<div id="tv-auth-account" dir="rtl"><a href="./<?= $version ?>">العودة إلى الغرف</a>
<?php if (activeSection($cfg,'video')): ?><a href="./<?= $version ?>?room=video"><?= escape($cfg['labels']['video']) ?></a><?php endif ?>
<?php if ($cfg['switcher']): ?><a href="<?= $switchUrl ?>?room=tv"><?= strtoupper($other) ?></a><?php endif ?><span><?= escape($user['name']??'') ?></span></div>
<style>
#btn-ajial,#btn-jatfal, #btn-spacepower-year, #btn-spacetoon-year {display:none!important}
<?php foreach (array_diff_key(CHANNELS,$lineup) as $id=>$ch): ?>
#btn-<?= $id ?>, #<?= $id==='spacetoon'?'today-schedule-open':'schedule-'.$id ?> {display:none!important}
<?php endforeach ?>
<?php if (!activeSection($cfg,'games') || !isset(library($cfg,'games')['orbit'])): ?>
.left-game-stage {display:none!important}
<?php endif ?>
</style>
<?php if ($version==='v2'): ?>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<defs><clipPath id="tv-glass" clipPathUnits="objectBoundingBox">
<path d="M.061,.037 Q.5,-.033 .939,.037 Q.975,.042 .98,.117 Q1.02,.50 .98,.88 Q.973,.95 .94,.954 Q.5,1.041 .06,.954 Q.025,.948 .02,.88 Q-.02,.5 .02,.117 Q.025,.044 .061,.037Z"/>
</clipPath></defs></svg>
<?php endif ?>
 <!-- Deep-space warp canvas & mist -->
 <canvas id="space-warp-bg" aria-hidden="true"></canvas>
 <div id="space-mist-layer" aria-hidden="true"></div>

 <!-- Top Status Readout -->
 <div class="w-full flex items-center justify-center px-3 pt-1.5 pb-0.5 z-30 opacity-60">
 <div id="status-readout" class="text-[11px] font-mono tracking-wider text-neutral-400 truncate max-w-[90vw]">
      اختر القناة
 </div>
 </div>

 <!-- Main Row: Left Game Box, Center Wooden CRT TV, Right Toy Remote -->
 <main class="flex-1 w-full flex flex-col items-center justify-center gap-4 py-2">
 <nav class="broadcast-schedules" dir="rtl" aria-label="جداول البث"><button id="today-schedule-open" type="button" dir="rtl" class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer" aria-haspopup="dialog">جدول <?= escape($lineup['spacetoon']['label']??'') ?></button><button id="schedule-mbc3" type="button" class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer">جدول <?= escape($lineup['mbc3']['label']??'') ?></button><button id="schedule-arteenz" type="button" class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer">جدول <?= escape($lineup['arteenz']['label']??'') ?></button><button id="schedule-spacepower" type="button" class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer" aria-haspopup="dialog">جدول <?= escape($lineup['spacepower']['label']??'') ?></button><button id="crt-toggle" type="button" class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer">إخفاء خطوط الشاشة</button></nav>
 <div class="scene-row">
 <!-- 1. Left Spacetoon Game Box -->
 <aside
 aria-label="Spacetoon Game Box"
 class="left-game-stage shrink-0 select-none"
      >
 <a
 href="./game/orbit/index.html"
 target="_blank"
 rel="noopener noreferrer"
 aria-label="Open Spacetoon Game website"
 class="left-game-box flex flex-col gap-1 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-amber-300"
        >
 <div class="flex items-center justify-between px-1">
 <span class="font-retro text-xs sm:text-sm tracking-wider text-amber-100 group-hover:text-yellow-300 uppercase truncate">
              SPACETOON GAME
 </span>
 <span class="text-[10px] font-mono text-cyan-300 group-hover:text-yellow-300 underline shrink-0">
              PLAY &rarr;
 </span>
 </div>
 <div class="left-game-frame-wrap">
 <?php if (activeSection($cfg,'games') && isset(library($cfg,'games')['orbit'])): ?>
<iframe
 id="left-spacetoon-game-frame"
 src="./game/orbit/index.html?muted=1&mute=1"
 title="Spacetoon Game"
 loading="lazy"
 tabindex="-1"
 class="left-game-iframe"
            ></iframe><?php endif ?>
 <div class="left-game-crt-scanlines" aria-hidden="true"></div>
 <div class="left-game-crt-glare" aria-hidden="true"></div>
 <span class="left-game-click-overlay" aria-hidden="true"></span>
 </div>
 <div class="left-game-mini-deck" aria-hidden="true">
 <div class="left-game-mini-knobs">
 <span class="left-game-mini-knob"></span>
 <span class="left-game-mini-knob"></span>
 </div>
 <span class="left-game-mini-led"></span>
 </div>
 </a>
 <section id="jt-opinion" hidden><h2>رأيك يهمنا</h2><p id="jt-opinion-status" role="status"></p><button type="button" onclick="window.jtOpenInteractions()">الاقتراحات والطلبات</button></section>
 </aside>

 <!-- 2. Center Vintage Wooden CRT Television -->
 <section
 aria-label="Vintage Wooden Television"
 class="tv-stage is-powered-off wood-frame-outer rounded-[4px] p-2 sm:p-3.5 select-none"
      >
 <div class="flex flex-col">
 <div class="h-3 sm:h-5 w-full wood-side-panel border-b border-black/40"></div>

 <div class="flex items-stretch">
 <div class="w-5 sm:w-12 md:w-16 shrink-0 wood-side-panel border-r border-black/45"></div>

 <div class="relative flex-1 aspect-[4/3] crt-screen-shell overflow-hidden border-[3px] border-[#111113]">
 <video id="ch-spacetoon-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
 <video id="ch-spacetoon-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>

 <video id="ch-mbc3-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
 <video id="ch-mbc3-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>

 <video id="ch-arteenz-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
 <video id="ch-arteenz-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>

 <video id="ch-spacepower-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
 <video id="ch-spacepower-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepower2011-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepower2011-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepower2008-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepower2008-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepowertest-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-spacepowertest-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>

<video id="ch-ajial-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-ajial-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-jatfal-a" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
<video id="ch-jatfal-b" crossorigin="use-credentials" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" class="hidden opacity-0 z-[1] absolute inset-0 w-full h-full object-fill bg-black"></video>
 <!-- Static shown while the TV is on but no channel video is playing yet -->
 <video id="ch-static" autoplay loop muted playsinline preload="auto" disablepictureinpicture disableremoteplayback class="absolute inset-0 w-full h-full object-cover bg-black pointer-events-none" style="z-index: 6;"></video>

 <!-- Built-in snow, used only if static.mp4 cannot be loaded from anywhere -->
 <canvas id="ch-static-canvas" width="160" height="120" class="hidden absolute inset-0 w-full h-full pointer-events-none" style="z-index: 6; image-rendering: pixelated;"></canvas>

 <!-- QR code shown for 30 seconds when TV Mode starts -->
 <div id="qr-overlay" dir="rtl" class="hidden absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/90 text-center text-white cursor-pointer px-4" style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif;">
 <div class="text-2xl sm:text-4xl font-bold">تحكّم بالتلفاز من هاتفك</div>
 <canvas id="qr-canvas" class="rounded bg-white" style="width: min(46vh, 70%); aspect-ratio: 1; image-rendering: pixelated;"></canvas>
 <div class="text-lg sm:text-2xl">امسح الرمز بكاميرا هاتفك للتحكم في التلفاز</div>
 <div id="qr-pairing-code" dir="ltr" class="text-lg sm:text-2xl font-mono"></div>
 <div id="qr-countdown" class="text-sm sm:text-xl text-lime-300"></div>
 <div class="text-xs sm:text-base text-white/60">اضغط في أي مكان للإغلاق</div>
 </div>

 <!-- Phone remote pairing code, shown while the TV is off -->
 <div id="remote-badge" class="hidden absolute inset-x-0 bottom-3 z-40 flex justify-center pointer-events-none">
 <div id="remote-badge-text" class="font-retro text-center text-xs sm:text-xl leading-tight px-3 py-1.5 rounded bg-black/85 border border-lime-400/40 text-lime-300"></div>
 </div>

 <!-- Mask used when video visual is toggled hidden while audio continues -->
 <div
 id="video-hidden-mask"
 class="hidden absolute inset-0 z-10 bg-[#0d0d0e] pointer-events-none"
              ></div>

 <div class="crt-scanlines absolute inset-0 z-20 pointer-events-none opacity-60"></div>
 <div class="crt-glass-glare absolute inset-0 z-20 pointer-events-none"></div>
 <div id="tv-tuning-overlay" class="tv-tuning-overlay" aria-hidden="true"></div>

 <!-- On-Screen Display (OSD) -->
 <div
 id="osd-overlay"
 class="hidden absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-30 pointer-events-none bg-black/75 border border-lime-400/40 px-2.5 py-1 rounded shadow-lg"
              >
 <div id="osd-label" class="font-retro text-sm sm:text-xl tracking-wider text-lime-400 leading-none">
                  VOL
 </div>
 <div id="osd-meter" class="mt-1 flex items-center gap-1"></div>
 </div>

 <!-- Screen Toast Message -->
 <div
 id="screen-message"
 class="hidden absolute inset-x-3 bottom-3 z-30 pointer-events-none flex justify-center"
              >
 <div
 id="screen-message-text"
 class="bg-black/85 border border-amber-400/40 text-amber-200 font-retro text-xs sm:text-lg px-2.5 py-1 rounded text-center"
                ></div>
 </div>
 </div>

 <div class="w-5 sm:w-12 md:w-16 shrink-0 wood-side-panel border-l border-black/45"></div>
 </div>

 <!-- Bottom TV Wood Rail & Controls -->
 <div class="relative w-full wood-bottom-rail border-t border-black/50 px-2 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2">
 <div class="flex items-center gap-1.5 sm:gap-3 md:gap-4 z-10">
 <div class="flex flex-col items-center gap-0.5 sm:gap-1">
 <span class="text-[7px] sm:text-[9px] font-bold tracking-wider text-amber-100/85 uppercase">MENU</span>
 <button
 id="tv-btn-menu"
 type="button"
 aria-label="TV Menu"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                ></button>
 </div>

 <div class="flex flex-col items-center gap-0.5 sm:gap-1">
 <div class="flex items-center gap-1 text-[7px] sm:text-[9px] font-bold tracking-wider text-amber-100/85">
 <span>-</span>
 <span>VOL</span>
 <span>+</span>
 </div>
 <div class="flex items-center gap-1 sm:gap-2">
 <button
 id="tv-btn-vol-down"
 type="button"
 aria-label="Volume Down"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                  ></button>
 <button
 id="tv-btn-vol-up"
 type="button"
 aria-label="Volume Up"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                  ></button>
 </div>
 </div>

 <div class="flex flex-col items-center gap-0.5 sm:gap-1">
 <div class="flex items-center gap-1 text-[7px] sm:text-[9px] font-bold tracking-wider text-amber-100/85">
 <span>▼</span>
 <span>CH</span>
 <span>▲</span>
 </div>
 <div class="flex items-center gap-1 sm:gap-2">
 <button
 id="tv-btn-ch-down"
 type="button"
 aria-label="Previous Channel"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                  ></button>
 <button
 id="tv-btn-ch-up"
 type="button"
 aria-label="Next Channel"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                  ></button>
 </div>
 </div>

 <div class="flex flex-col items-center justify-end pb-0.5">
 <div
 id="tv-power-led"
 title="Power light"
 class="tv-power-led w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-[#1a0f0a] border border-amber-950 shadow-inner"
                ></div>
 </div>

 <div class="flex flex-col items-center gap-0.5 sm:gap-1">
 <span class="text-[7px] sm:text-[9px] font-bold tracking-wider text-amber-100/85 uppercase">POWER</span>
 <button
 id="tv-btn-power"
 type="button"
 aria-label="Turn TV on"
 title="TV Power"
 class="tactile-tv-btn w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full cursor-pointer"
                ></button>
 </div>

 <button
 id="tv-btn-fullscreen"
 type="button"
 aria-label="ملء الشاشة"
 class="tactile-tv-btn font-arabic font-bold text-[8px] sm:text-[10px] text-amber-100 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded cursor-pointer shrink-0"
              >
                ملء الشاشة
 </button>
 <button
 id="tv-btn-tv-mode"
 type="button"
 aria-label="وضع التلفاز"
 title="وضع التلفاز"
 class="tactile-tv-btn font-arabic font-bold text-[8px] sm:text-[10px] text-amber-100 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded cursor-pointer shrink-0"
              >
                وضع التلفاز
 </button>
 </div>

 <!-- تلفاز جيل الطيبين Emblem -->
 <div
 aria-label="تلفاز جيل الطيبين"
 class="relative z-20 flex items-center justify-end select-none pointer-events-none shrink-0"
            >
 <img
 id="tayebeen-logo-img"
 src="./<?= escape($cfg['logo']) ?>"
 alt="تلفاز جيل الطيبين"
 class="h-10 sm:h-16 md:h-20 w-auto object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.75)]"
 onerror="this.style.display='none'; document.getElementById('tayebeen-logo-fallback').style.display='flex';"
              />

 <div
 id="tayebeen-logo-fallback"
 style="display: none;"
 class="relative items-center justify-end"
              >
 <svg
 viewBox="0 0 180 110"
 class="w-24 h-14 sm:w-36 sm:h-20 overflow-visible"
 aria-hidden="true"
                >
 <polygon
 points="90,4 104,24 128,10 124,34 152,28 136,48 164,54 138,66 156,86 128,82 132,104 108,88 94,108 82,88 56,104 60,82 30,88 48,66 20,56 48,46 32,26 60,34 56,10 80,24"
 fill="#facc15"
 stroke="#d97706"
 stroke-width="2.5"
 stroke-linejoin="round"
                  />
 <polygon
 points="108,42 152,32 142,88 98,92"
 fill="#2563eb"
 opacity="0.88"
                  />
 <polygon
 points="126,56 160,52 154,94 120,96"
 fill="#f97316"
 opacity="0.92"
                  />
 </svg>

 <div class="absolute inset-0 flex flex-col items-center justify-center pr-1 sm:pr-2">
 <div class="telfaz-pill self-start ml-1.5 sm:ml-3 -mb-1 sm:-mb-1.5 z-20 px-1.5 sm:px-2.5 py-0.5 rounded-full flex items-center gap-1">
 <span class="font-arabic font-black text-[9px] sm:text-xs leading-none text-[#1e3a8a]">
                      تلفاز
 </span>
 </div>

 <div class="tayebeen-banner z-10 px-2 sm:px-3 py-0.5 rounded-[4px]">
 <div class="tayebeen-banner-inner leading-none text-center">
 <span class="font-arabic font-black text-[11px] sm:text-base md:text-lg tracking-tight text-[#111827] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
                        جيل الطيبين
 </span>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 <button id="tv-viewport-exit" type="button">خروج من التلفاز</button>
 </section>

 <!-- 3. Right Toy Remote Control + 'بعد قليل' Bumper Preview -->
 <section
 aria-label="Toy Remote Control"
 class="remote-stage relative flex flex-col items-center shrink-0 select-none pt-1 sm:pt-2"
      >
 <div
 id="next-section"
 aria-label="Next Video Preview"
 class="bumper-next-wrapper w-28 sm:w-44 md:w-48 mb-2 sm:mb-3 z-20"
        >
 <div class="retro-preview-screen"><img id="next-preview-img" alt="صورة البرنامج القادم" crossorigin="use-credentials" class="opacity-0 transition-opacity duration-150" /></div>
 <div class="retro-preview-frame" aria-hidden="true"></div>
 <div class="retro-preview-nameplate"><div class="sp-next-label" dir="rtl">التالي:</div><div id="next-show-title" dir="rtl" hidden></div></div>
 </div>

 <div class="flex flex-col items-center -mb-1 sm:-mb-1.5 z-0">
 <div class="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-b from-neutral-200 via-neutral-400 to-neutral-600 border border-neutral-700 shadow"></div>
 <div class="w-1.5 h-2 sm:w-2 sm:h-2.5 bg-gradient-to-r from-neutral-500 via-neutral-300 to-neutral-600 border-x border-neutral-700"></div>
 </div>

 <!-- Toy Remote Body -->
 <div class="remote-shell relative w-full rounded-[28px] sm:rounded-[46px] px-2 sm:px-4 pt-3 sm:pt-5 pb-3 sm:pb-5 border-[2px] sm:border-[3px] border-sky-300/60 overflow-hidden">
 <div class="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-20 sm:w-28 h-6 sm:h-8 rounded-full bg-yellow-300/90 border-2 border-yellow-500/40"></div>
 <div class="pointer-events-none absolute top-14 sm:top-24 -left-4 w-10 sm:w-14 h-24 sm:h-36 rounded-full bg-purple-600/85 border-2 border-purple-400/30"></div>
 <div class="pointer-events-none absolute top-16 sm:top-28 -right-4 w-10 sm:w-14 h-24 sm:h-36 rounded-full bg-yellow-300/90 border-2 border-amber-400/40"></div>

 <div class="pointer-events-none hidden sm:block absolute top-32 left-2.5 text-purple-200/50 text-xs">★</div>
 <div class="pointer-events-none hidden sm:block absolute bottom-16 right-2.5 text-amber-800/40 text-xs">★</div>

 <div class="relative z-10 flex flex-col items-center gap-2 sm:gap-3.5">
 <!-- Volume + / - -->
 <div class="w-full flex items-center justify-between gap-1 sm:gap-2 px-0.5 sm:px-1">
 <button
 id="btn-vol-plus"
 type="button"
 aria-label="Volume Up"
 title="Volume +"
 class="remote-btn remote-btn-3d-green w-7 h-7 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0"
              >
 <span class="text-white font-black text-base sm:text-2xl leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]">+</span>
 </button>

 <button
 id="btn-vol-minus"
 type="button"
 aria-label="Volume Down"
 title="Volume -"
 class="remote-btn remote-btn-3d-red w-8 h-5 sm:w-12 sm:h-7 rounded-xl flex items-center justify-center shrink-0"
              >
 <span class="block w-3.5 sm:w-5 h-1 sm:h-1.5 rounded-full bg-white/95 shadow-sm"></span>
 </button>
 </div>

 <!-- Play / Visual Toggle -->
 <div class="w-full flex items-center justify-center">
 <button
 id="btn-play-toggle"
 type="button"
 aria-label="Turn TV on or off"
 title="TV Power"
 class="remote-btn remote-btn-3d-blue w-9 h-9 sm:w-14 sm:h-14 rounded-full flex items-center justify-center"
              >
 <svg viewBox="0 0 24 24" class="w-4 h-4 sm:w-7 sm:h-7 fill-white translate-x-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" aria-hidden="true">
 <polygon points="6,4 20,12 6,20" />
 </svg>
 </button>
 </div>

 <div class="remote-channel-grid" aria-label="القنوات">
<button
 id="btn-spacetoon"
 type="button"
 aria-label="<?= escape($lineup['spacetoon']['label'] ?? '') ?>"
 title="<?= escape($lineup['spacetoon']['label'] ?? '') ?>"
 class="remote-btn spacetoon-logo-btn w-12 h-9 sm:w-20 sm:h-14 flex items-center justify-center shrink-0 overflow-visible"
              >
 <img
 id="spacetoon-logo-img"
 src="./<?= escape($lineup['spacetoon']['logo'] ?? 'spacetoon.png') ?>"
 alt="Spacetoon"
 class="w-full h-full object-contain pointer-events-none"
 onerror="this.style.display='none'; document.getElementById('spacetoon-logo-fallback').style.display='block';"
                />
 <svg id="spacetoon-logo-fallback" style="display: none;" viewBox="0 0 220 110" class="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
 <path
 d="M36 16
                       L212 16
                       L208 32
                       L42 32
                       C33 32 29 36 29 42
                       C29 48 34 51 44 51
                       L66 51
                       C82 51 90 58 90 71
                       C90 85 79 93 60 93
                       L12 93
                       L16 77
                       L57 77
                       C66 77 71 74 71 69
                       C71 64 66 61 56 61
                       L36 61
                       C20 61 11 54 11 41
                       C11 26 21 16 36 16 Z"
 fill="#facc15"
                  />
 <g font-family="'Inter', sans-serif" font-weight="900" font-style="italic" font-size="30" letter-spacing="-1">
 <text x="92" y="54" fill="#ef4444">p</text>
 <text x="114" y="54" fill="#a855f7">a</text>
 <text x="139" y="54" fill="#f9a8d4">c</text>
 <text x="163" y="54" fill="#e2e8f0">e</text>
 </g>
 <g font-family="'Inter', sans-serif" font-weight="900" font-style="italic" font-size="31" letter-spacing="-1">
 <text x="94" y="88" fill="#facc15">t</text>
 <text x="112" y="88" fill="#10b981">o</text>
 <text x="138" y="88" fill="#f97316">o</text>
 <text x="164" y="88" fill="#38bdf8">n</text>
 </g>
 </svg>
 </button>
<button
 id="btn-mbc3"
 type="button"
 aria-label="<?= escape($lineup['mbc3']['label'] ?? '') ?>"
 title="<?= escape($lineup['mbc3']['label'] ?? '') ?>"
 class="remote-btn w-10 h-10 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 overflow-visible bg-transparent border-0 p-0 shadow-none"
 style="filter: drop-shadow(0 3px 5px rgba(0,0,0,0.55));"
              >
 <img
 id="mbc3-logo-img"
 src="./<?= escape($lineup['mbc3']['logo'] ?? 'mbc3.png') ?>"
 alt="MBC3"
 class="w-full h-full object-contain pointer-events-none"
 onerror="this.style.display='none'; document.getElementById('mbc3-logo-fallback').style.display='block';"
                />
 <svg id="mbc3-logo-fallback" style="display: none;" viewBox="0 0 120 120" class="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
 <polygon points="60,8 10,26 10,94 60,112" fill="#65a30d" />
 <polygon points="60,8 110,26 110,94 60,112" fill="#2e8b22" />
 <line x1="60" y1="8" x2="60" y2="112" stroke="#a3e635" stroke-width="2" opacity="0.65" />
 <g transform="translate(15, 52) skewY(17)" font-family="'Inter', 'Cairo', sans-serif" font-weight="900" font-size="16" letter-spacing="-0.8">
 <text x="0" y="12" fill="#14532d" opacity="0.55">mbc</text>
 <text x="0" y="10.5" fill="#ffffff">mbc</text>
 </g>
 <g transform="translate(66, 22) skewY(-14)">
 <path
 d="M6 6 L34 6 C41 6 44 10 44 17 L44 33 L24 38 L44 43 L44 69 C44 76 41 80 34 80 L6 80 C2 80 0 77 0 72 C0 67 2 64 6 64 L31 64 L31 46 L14 46 C10 46 8 43 8 38 C8 33 10 30 14 30 L31 30 L31 20 L6 20 C2 20 0 17 0 12 C0 8 2 6 6 6 Z"
 fill="#14532d"
 opacity="0.5"
 transform="translate(1.5, 2)"
                    />
 <path
 d="M6 6 L34 6 C41 6 44 10 44 17 L44 33 L24 38 L44 43 L44 69 C44 76 41 80 34 80 L6 80 C2 80 0 77 0 72 C0 67 2 64 6 64 L31 64 L31 46 L14 46 C10 46 8 43 8 38 C8 33 10 30 14 30 L31 30 L31 20 L6 20 C2 20 0 17 0 12 C0 8 2 6 6 6 Z"
 fill="#ffffff"
                    />
 </g>
 </svg>
 </button>
<button
 id="btn-arteenz"
 type="button"
 aria-label="<?= escape($lineup['arteenz']['label'] ?? '') ?>"
 title="<?= escape($lineup['arteenz']['label'] ?? '') ?>"
 class="remote-btn arteenz-logo-btn w-16 h-12 sm:w-28 sm:h-20 flex items-center justify-center overflow-visible"
              >
 <img
 id="arteenz-logo-img"
 src="./<?= escape($lineup['arteenz']['logo'] ?? 'arteenz.png') ?>"
 alt="ARTeeNZ"
 class="w-full h-full object-contain pointer-events-none"
 onerror="this.style.display='none'; document.getElementById('arteenz-logo-fallback').style.display='block';"
                />
 <svg
 id="arteenz-logo-fallback"
 style="display: none;"
 viewBox="0 0 240 165"
 class="w-full h-full overflow-visible pointer-events-none"
 aria-hidden="true"
                >
 <defs>
 <linearGradient id="arteenzSplashGrad" x1="0%" y1="0%" x2="100%" y2="100%">
 <stop offset="0%" stop-color="#e11d48" />
 <stop offset="32%" stop-color="#f43f5e" />
 <stop offset="62%" stop-color="#fb923c" />
 <stop offset="100%" stop-color="#facc15" />
 </linearGradient>
 <radialGradient id="arteenzSphereGrad" cx="42%" cy="32%" r="62%">
 <stop offset="0%" stop-color="#fef08a" />
 <stop offset="55%" stop-color="#facc15" />
 <stop offset="100%" stop-color="#eab308" />
 </radialGradient>
 </defs>

 <path
 d="M126 12
                       L156 26 L188 18 L182 48 L216 58 L194 82 L228 96 L196 114
                       L208 142 L174 138 L166 156 L136 146 L112 158 L88 144
                       L56 150 L58 124 L26 116 L48 94 L18 82 L44 62
                       L38 34 L72 38 L92 16 L112 26 Z"
 fill="url(#arteenzSplashGrad)"
                  />

 <g opacity="0.34" stroke="#fff7ed" stroke-linecap="round">
 <line x1="48" y1="54" x2="188" y2="50" stroke-width="2" />
 <line x1="34" y1="78" x2="206" y2="75" stroke-width="2.5" />
 <line x1="44" y1="104" x2="196" y2="102" stroke-width="2" />
 <line x1="62" y1="128" x2="178" y2="126" stroke-width="1.8" />
 </g>

 <circle
 cx="122"
 cy="82"
 r="48"
 fill="url(#arteenzSphereGrad)"
                  />

 <g transform="translate(82, 56)" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
 <path
 d="M27 33 C27 40, 21 44, 14 44 C7 44, 3 39, 3 31 C3 22, 9 16, 17 16 C22 16, 26 19, 27 23 L27 17 L34 17 L34 43 L27 43 Z M17 22 C13 22, 10 26, 10 31 C10 35, 12 38, 16 38 C21 38, 25 35, 25 30 C25 25, 21 22, 17 22 Z"
 fill="#1d4ed8"
                    />
 <path
 d="M41 43 L41 17 L48 17 L48 22 C50 18, 54 16, 59 16 C61 16, 63 17, 65 18 L62 24 C60 23, 58 23, 56 23 C51 23, 48 26, 48 32 L48 43 Z"
 fill="#1d4ed8"
                    />
 <path
 d="M68 17 L93 17 L93 24 L84 24 L84 43 L77 43 L77 24 L68 24 Z"
 fill="#1d4ed8"
                    />
 </g>
 <g transform="translate(82, 56)" fill="#1d4ed8">
 <path
 d="M27 33 C27 40, 21 44, 14 44 C7 44, 3 39, 3 31 C3 22, 9 16, 17 16 C22 16, 26 19, 27 23 L27 17 L34 17 L34 43 L27 43 Z M17 22 C13 22, 10 26, 10 31 C10 35, 12 38, 16 38 C21 38, 25 35, 25 30 C25 25, 21 22, 17 22 Z"
                    />
 <path
 d="M41 43 L41 17 L48 17 L48 22 C50 18, 54 16, 59 16 C61 16, 63 17, 65 18 L62 24 C60 23, 58 23, 56 23 C51 23, 48 26, 48 32 L48 43 Z"
                    />
 <path
 d="M68 17 L93 17 L93 24 L84 24 L84 43 L77 43 L77 24 L68 24 Z"
                    />
 </g>

 <g transform="translate(54, 126) rotate(-9)">
 <text
 x="0"
 y="0"
 font-family="'Inter', 'Cairo', sans-serif"
 font-weight="900"
 font-style="italic"
 font-size="31"
 letter-spacing="-0.5"
 fill="none"
 stroke="#7e22ce"
 stroke-width="7.5"
 stroke-linejoin="round"
                    >
                      TeeNZ
 </text>
 <text
 x="0"
 y="0"
 font-family="'Inter', 'Cairo', sans-serif"
 font-weight="900"
 font-style="italic"
 font-size="31"
 letter-spacing="-0.5"
 fill="#ffffff"
                    >
                      TeeNZ
 </text>
 </g>
 </svg>
 </button>
<button
 id="btn-spacepower"
 type="button"
 aria-label="<?= escape($lineup['spacepower']['label'] ?? '') ?>"
 title="<?= escape($lineup['spacepower']['label'] ?? '') ?>"
 class="remote-btn spacepower-logo-btn w-16 h-10 sm:w-28 sm:h-14 flex items-center justify-center overflow-visible"
              >
 <img
 id="spacepower-logo-img"
 src="./<?= escape($lineup['spacepower']['logo'] ?? 'spacepower.png') ?>"
 alt="SpacePower"
 class="w-full h-full object-contain pointer-events-none"
 onerror="this.style.display='none'; document.getElementById('spacepower-logo-fallback').style.display='block';"
                />
 <svg
 id="spacepower-logo-fallback"
 style="display: none;"
 viewBox="0 0 220 96"
 class="w-full h-full overflow-visible pointer-events-none"
 aria-hidden="true"
                >
 <defs>
 <linearGradient id="spPowerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
 <stop offset="0%" stop-color="#38bdf8" />
 <stop offset="55%" stop-color="#2563eb" />
 <stop offset="100%" stop-color="#7e22ce" />
 </linearGradient>
 </defs>
 <ellipse cx="110" cy="48" rx="102" ry="36" fill="url(#spPowerGrad)" stroke="#bae6fd" stroke-width="3" />
 <text
 x="110"
 y="45"
 text-anchor="middle"
 font-family="'Inter', sans-serif"
 font-weight="900"
 font-style="italic"
 font-size="22"
 fill="#fef08a"
                  >
                    SPACE
 </text>
 <text
 x="110"
 y="67"
 text-anchor="middle"
 font-family="'Inter', sans-serif"
 font-weight="900"
 font-style="italic"
 font-size="22"
 fill="#ffffff"
                  >
                    POWER
 </text>
 </svg>
 </button>
<button id="btn-ajial" type="button" aria-label="أجيال" title="أجيال" class="remote-btn w-16 h-10 sm:w-28 sm:h-14 flex items-center justify-center" style="filter:drop-shadow(0 3px 5px #0008)"><img src="./ajial.png" alt="أجيال" class="w-full h-full object-contain pointer-events-none" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="font-arabic text-sm">أجيال</span></button>
<button id="btn-jatfal" type="button" aria-label="الجزيرة للأطفال" title="الجزيرة للأطفال" class="remote-btn w-16 h-10 sm:w-28 sm:h-14 flex items-center justify-center" style="filter:drop-shadow(0 3px 5px #0008)"><img src="./jatfal.png" alt="الجزيرة للأطفال" class="w-full h-full object-contain pointer-events-none" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="font-arabic text-sm">الجزيرة للأطفال</span></button>
<button id="btn-spacepower-year" type="button" hidden dir="rtl" aria-label="اختر سنة بث سبيس باور" class="font-arabic font-bold">سنة البث ▾</button>
 </div>
 </div>
 </div>
 </section>
 </div>
 <button
 id="tv-btn-static-mute"
 type="button"
 dir="rtl"
 class="tactile-tv-btn font-arabic font-bold text-sm text-amber-100 min-h-[44px] px-3 rounded cursor-pointer"
    >كتم صوت التشويش</button>

 </main>



<script src="./assets/cms/television.js?v=<?= CMS_BUILD ?>"></script>


<section id="today-schedule-dialog" hidden dir="rtl" lang="ar" role="dialog" aria-modal="true" aria-labelledby="today-schedule-title"><div id="today-schedule-card"><h2 id="today-schedule-title">جدول سبيستون اليوم</h2><ol id="today-schedule-list"></ol><button id="today-schedule-close" type="button">إغلاق</button></div></section>
<script src="./assets/cms/schedule.js?v=<?= CMS_BUILD ?>"></script>


<script src="./assets/cms/crt.js?v=<?= CMS_BUILD ?>-local"></script>

<script src="./assets/cms/announcements.js?v=<?= CMS_BUILD ?>"></script><section id="jt-interactions" hidden role="dialog" aria-modal="true" aria-label="التصويت والأسئلة والاقتراحات"><div class="jt-panel"><button id="jt-close" type="button">إغلاق</button><h2>التصويت والأسئلة</h2><div id="jt-polls"></div><h2>الاقتراحات والطلبات</h2><form id="jt-suggestion"><select id="jt-kind"><option value="suggestion">اقتراح</option><option value="cartoon">طلب مسلسل كرتوني</option><option value="song">طلب أغنية</option></select><textarea id="jt-message" required maxlength="1500" placeholder="اكتب طلبك أو اقتراحك"></textarea><button>إرسال</button></form><p id="jt-result" role="status"></p></div></section><script src="./assets/cms/interactions.js?v=<?= CMS_BUILD ?>"></script><script src="./assets/cms/suggestions.js?v=<?= CMS_BUILD ?>"></script></body>
</html>
