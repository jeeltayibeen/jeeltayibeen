<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= escape($cfg['site_name']) ?> · <?= strtoupper($version) ?></title>
<link rel="icon" href="./<?= escape($cfg['logo']) ?>">
<link rel="stylesheet" href="./assets/fonts/fonts.css">
<link rel="stylesheet" href="./assets/cms/home.css?v=<?= CMS_BUILD ?>">
<link rel="stylesheet" href="./assets/cms/<?= $version ?>.css?v=<?= CMS_BUILD ?>">
<script src="./assets/cms/media.js?v=<?= CMS_BUILD ?>"></script>
<script src="./room-transition.js?v=<?= CMS_BUILD ?>"></script>
</head>
<body class="<?= $version ?>" data-login="<?= $login ?>" data-allowed="<?= (int)$allowed ?>" data-room="<?= escape($room) ?>"
 style="--accent:<?= escape($cfg['accent'.$version[1]]) ?>;--roomPhotos:url('../../<?= escape($cfg['roomPhotos']) ?>');--room:url('../../<?= escape($cfg['background']) ?>')">
<header<?= $room===''?' class="room-account"':'' ?>><div class="bar">
<?php if ($room!==''): ?>
<a class="brand" href="./<?= $version ?>"><img src="./<?= escape($cfg['logo']) ?>" alt=""><span><?= escape(siteName()) ?></span></a>
<?php endif ?>
<nav>
<?php if ($room!==''): ?>
<a href="./<?= $version ?>">الغرف</a>
<?php if ($cfg['classic']): ?><a href="./<?= $version ?>?room=tv"><?= escape($cfg['tvLabel']) ?></a><?php endif ?>
<?php foreach ($sections as $id=>$label): ?><a href="./<?= $version ?>?room=<?= $id ?>"><?= escape($label) ?></a><?php endforeach ?>
<?php elseif (isset($sections['video'])): ?>
<a href="./<?= $version ?>?room=video"><?= escape($sections['video']) ?></a>
<?php endif ?>
<?php foreach ($cfg['links'] as $link): ?><a href="<?= escape($link['url']) ?>"><?= escape($link['title']) ?></a><?php endforeach ?>
</nav>
<div class="actions">
<?php if ($cfg['switcher'] || $admin): ?><a class="switch" href="<?= $switchUrl ?>"><?= strtoupper($other) ?></a><?php endif ?>
<?php if ($admin): ?><a href="./admin.php">الإدارة</a><?php endif ?>
<?php if ($user): ?>
<details><summary><?= escape($user['name']) ?></summary><aside><a href="./login.php?change=1&amp;next=<?= $version ?>">تغيير كلمة المرور</a><button id="logout">تسجيل الخروج</button></aside></details>
<?php else: ?><a class="primary" href="<?= $login ?>">تسجيل الدخول</a><?php endif ?>
</div>
</div></header>
<main>
<?php if ($cfg['news']): ?><p class="news"><?= nl2br(escape($cfg['news'])) ?></p><?php endif ?>
<?php if ($room==='') require __DIR__.'/rooms.php'; ?>
<?php foreach ($sections as $kind=>$heading): if ($kind!==$room) continue; ?>
<section class="collection" id="<?= $kind ?>">
    <h2><?= escape($heading) ?></h2>
    <?php if ($kind==='video'): ?>
        <?php foreach ($lineup as $id=>$channel):
            $list = $videos[$id] ?? [];
            if (!$list) continue; ?>
        <div class="row-title"><h3><?= escape($channel['label']) ?></h3>
        <?php if (count($list)>$cfg['featured']): ?><button class="expand" aria-expanded="false">عرض الكل (<?= count($list) ?>)</button><?php endif ?>
        </div>
        <div class="grid">
        <?php foreach ($list as $i=>$clip): ?>
        <button class="tile" data-file="<?= escape($clip['key']) ?>" <?= $i>=$cfg['featured']?'hidden data-extra':'' ?>>
            <img loading="lazy" src="<?= escape($clip['image']) ?>" alt="">
            <span><?= escape($clip['title'] ?: $channel['label'].' · '.pathinfo($clip['key'],PATHINFO_FILENAME)) ?></span>
        </button>
        <?php endforeach ?>
        </div>
        <?php endforeach ?>
        <?php if (!$videos): ?><p>لا توجد فيديوهات منشورة حالياً.</p><?php endif ?>
    <?php endif ?>
</section>
<?php endforeach ?>
</main>
<dialog id="viewer">
    <div class="toolbar"><strong></strong><button id="close">إغلاق ×</button></div>
    <div id="stage"></div>
    <div id="controls"></div>
</dialog>
<script src="./assets/cms/home.js?v=<?= CMS_BUILD ?>" type="module"></script>
</body></html>
