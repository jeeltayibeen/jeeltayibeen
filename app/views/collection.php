<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= escape($cfg['site_name'].' · '.$cfg['labels'][$room]) ?></title>
<link rel="icon" href="./<?= escape($cfg['logo']) ?>">
<link rel="stylesheet" href="./assets/fonts/fonts.css">
<link rel="stylesheet" href="./assets/cms/<?= $room ?>.css?v=<?= CMS_BUILD ?>">
<?php if ($room==='games'): ?>
<link rel="stylesheet" href="./assets/cd/nes-room.css?v=<?= CMS_BUILD ?>">
<script src="./assets/cd/jsnes.min.js" defer></script>
<script src="./assets/cd/nes-room.js?v=<?= CMS_BUILD ?>" defer></script>
<?php elseif ($room==='magazines'): ?>
<script src="./assets/pdfjs/pdf.min.js" defer></script>
<script src="./magazine-scene-v4.js?v=<?= CMS_BUILD ?>" defer></script>
<?php endif ?>
<?php if ($version==='v2'): ?>
<link rel="stylesheet" href="./assets/cms/interiors.css?v=<?= CMS_BUILD ?>">
<?php endif ?>
<script src="./room-transition.js?v=<?= CMS_BUILD ?>"></script>
<script src="./assets/cms/media.js?v=<?= CMS_BUILD ?>"></script>
<script type="application/json" id="catalog"><?= json_encode(array_map(
    static fn($id,$item) => ['id'=>(string)$id, 'title'=>$item['title'], 'cover'=>$item['cover']],
    array_keys($catalog), array_values($catalog)
), JSON_HEX_TAG|JSON_UNESCAPED_UNICODE) ?></script>
<script src="./assets/cms/<?= $room ?>.js?v=<?= CMS_BUILD ?>" defer></script>
</head>
<body style="--roomPhotos:url('../../<?= escape($cfg['roomPhotos']) ?>')" class="<?= $room ?> <?= $version ?>">
<?php require __DIR__.'/'.$room.'.php'; ?>
</body>
</html>
