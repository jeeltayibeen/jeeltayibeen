<?php
$rooms = [
    'tv' => $cfg['tvLabel'],
    'karaoke' => $cfg['labels']['karaoke'],
    'magazines' => $cfg['labels']['magazines'],
    'games' => $cfg['labels']['games'],
];
?>
<section class="room-page">
<div class="room-wrap">
    <img class="room-logo" src="./<?= escape($cfg['logo']) ?>" alt="">
    <h1><?= escape($cfg['roomTitle']) ?></h1>
    <p><?= escape($cfg['tagline']) ?></p>
    <div class="room-grid">
    <?php foreach ($rooms as $id=>$title):
        if ($id==='tv' ? !$cfg['classic'] : !isset($sections[$id])) continue; ?>
        <a class="room-card <?= $id ?>-card" data-room-transition href="./<?= $version ?>?room=<?= $id ?>">
            <?php if ($id==='tv'): ?>
                <div class="mini-tv"><div class="mini-screen">TV</div></div>
            <?php elseif ($id==='karaoke'): ?>
                <div class="mini-stage"><div class="stage-screen">♫</div><div class="stage-mic"><i></i></div></div>
            <?php elseif ($id==='magazines'): ?>
                <div class="mini-magazine"><img src="./<?= escape($cfg['background']) ?>" alt=""></div>
            <?php else: ?>
                <div class="mini-cd"><div class="cd-disc"></div><div class="cd-drive"><i></i></div></div>
            <?php endif ?>
            <h2>غرفة <?= escape($title) ?></h2>
            <p><?= escape($cfg['descriptions'][$id]) ?></p>
            <span class="room-enter"><?= escape($cfg['enter']) ?></span>
        </a>
    <?php endforeach ?>
    </div>
    <div class="room-soon">غرف أخرى قادمة قريباً!</div>
</div>
</section>
