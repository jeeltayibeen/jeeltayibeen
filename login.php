<?php
declare(strict_types=1);
require __DIR__.'/app/bootstrap.php';
startAppSession();
$cfg = cms();
$next = match ($_GET['next']??'') {
    'admin'=>'./admin.php', 'tv'=>'./tv', 'v1'=>'./v1', 'v2'=>'./v2', default=>'./',
};
$version = hosting()['version'] ?? (($cfg['switcher'] && in_array($_GET['next']??'', ['v1','v2'],true)) ? $_GET['next'] : $cfg['version']);
$other = $version==='v1'?'v2':'v1';
$switchUrl = isset(hosting()['version']) ? '../jeeltayibeentv-'.$other.'/' : './'.$other;
$changing = account() && isset($_GET['change']);
if (account() && !$changing) redirectTo($next);
$keyRequired = in_array($cfg['access'],['key','paid'],true);
?>
<!doctype html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="./<?= escape($cfg['logo']) ?>">
<title><?= escape(siteName()) ?></title>
<link rel="stylesheet" href="./assets/fonts/fonts.css">
<link rel="stylesheet" href="./assets/cms/classic.css?v=<?= CMS_BUILD ?>">
<link rel="stylesheet" href="./assets/cms/login.css?v=<?= CMS_BUILD ?>">
<link rel="stylesheet" href="./assets/cms/<?= $version ?>.css?v=<?= CMS_BUILD ?>">
<script src="./assets/cms/media.js?v=<?= CMS_BUILD ?>"></script>
</head>
<body class="<?= $version ?>" style="--accent:<?= escape($cfg['accent'.$version[1]]) ?>">
<main id="tv-auth-gate">
    <div id="machine-stage"><img src="./time-machine/open.webp" alt=""><img id="machine-closed" src="./time-machine/closed.jpg" alt=""><video id="machine-smoke" src="./time-machine/smoke.mp4" muted playsinline></video></div>
    <div id="machine-fade"></div>
    <audio id="machine-door-audio" src="./time-machine/door.mp3" preload="auto"></audio>
    <audio id="machine-steam-audio" src="./time-machine/steam.mp3" preload="auto"></audio>
    <div class="auth-card">
        <img src="<?= escape($cfg['logo']) ?>" alt="" style="max-height:85px;margin:auto">
        <h1><?= escape(siteName()) ?></h1>
        <form id="tv-auth-form" data-next="<?= $next ?>" data-mode="<?= $changing?'change':(isset($_GET['register'])?'register':'login') ?>" data-key="<?= (int)$keyRequired ?>">
            <label id="user">اسم المستخدم<input name="username" autocomplete="username" dir="auto"></label>
            <label id="current" hidden>كلمة المرور الحالية<input name="current" type="password" autocomplete="current-password"></label>
            <label><span id="pass-label">كلمة المرور</span><input name="password" type="password" autocomplete="current-password" required></label>
            <label id="confirm" hidden>تأكيد كلمة المرور<input type="password" name="confirm" autocomplete="new-password"></label>
            <label id="key" hidden><span></span><input name="key" autocomplete="off" dir="ltr"></label>
            <button id="tv-auth-submit">تسجيل الدخول</button>
            <button id="switch" type="button">إنشاء حساب جديد</button>
            <button id="forgot" type="button">نسيت كلمة المرور؟</button>
        </form>
        <p id="tv-auth-message" role="status"></p>
        <p id="help" hidden><?= escape($cfg['help']) ?></p>
        <p id="tv-auth-price"><?php if ($cfg['access']==='paid'): ?>سعر التفعيل <bdi><?= escape($cfg['price'].' '.$cfg['currency']) ?></bdi><?php elseif (!$keyRequired): ?>التسجيل مجاني<?php else: ?>التسجيل بمفتاح من الإدارة<?php endif ?></p>
        <?php if (contact($cfg)): ?><a target="_blank" rel="noopener noreferrer" href="<?= escape(contact($cfg)) ?>">تواصل عبر واتساب</a><?php endif ?>
        <?php if ($cfg['showPreview'] && !$changing): ?>
        <div id="tv-auth-offers"><button id="tv-preview-open" type="button">شاهد معاينة مجانية</button></div>
        <?php endif ?>
        <?php if ($changing || tvIsPublic()): ?><a href="./<?= $version ?>">العودة إلى المنصة</a><?php endif ?>
        <?php if ($cfg['switcher']): ?><a href="<?= $switchUrl ?>">واجهة <?= strtoupper($other) ?></a><?php endif ?>
    </div>
<?php if ($cfg['showPreview'] && !$changing): ?>
<section id="tv-preview-panel"  hidden role="dialog" aria-modal="true" aria-labelledby="tv-preview-title"><div class="preview-card">
<h2 id="tv-preview-title" style="font-size:22px;font-weight:bold">معاينة مجانية</h2>
<div id="tv-preview-channels">
<?php foreach (channels($cfg) as $channel):
    if (!is_file(privateStorage().'/teasers/'.$channel['folder'].'.mp4')) continue; ?>
<button type="button" data-src="./m/<?= escape($channel['folder']) ?>.mp4"><?= escape($channel['label']) ?></button>
<?php endforeach ?>
</div>
<video id="tv-preview-video" controls playsinline preload="none" disablepictureinpicture disableremoteplayback controlslist="nodownload noremoteplayback"></video>
<p id="tv-preview-status" role="status">اختر قناة للمشاهدة</p><button id="tv-preview-close" type="button">إغلاق المعاينة</button>
</div></section>
<?php endif ?>
</main>
<script src="./assets/cms/login.js?v=<?= CMS_BUILD ?>"></script>
</body></html>
