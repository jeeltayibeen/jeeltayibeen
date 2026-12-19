<?php
declare(strict_types=1);
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/playback.php';
$secret = playbackSession('image');
$file = playbackFile($_GET['v'] ?? null, $secret, 'preview');
$image = ownedMediaFile(previewDirectory(), $file, '.jpg');
if (!isset(channels(cms())[strtolower(dirname($file))]) || query('SELECT hidden FROM video_options WHERE file = ?', [$file])->fetchColumn()
    || ownedMediaFile(videoDirectory(), $file) === null || $image === null) {
    http_response_code(404);
    exit;
}
header('Content-Type: image/jpeg');
header('Content-Length: ' . filesize($image));
if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    readfile($image);
}
