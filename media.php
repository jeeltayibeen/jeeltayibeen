<?php
declare(strict_types=1);
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/playback.php';
$viaWorker = ($_SERVER['HTTP_SEC_FETCH_DEST'] ?? '') === 'empty'
    && preg_match('/^bytes=\d*-\d*$/D', $_SERVER['HTTP_X_TV_RANGE'] ?? '');
$secret = playbackSession($viaWorker ? 'empty' : 'video');
$key = playbackFile($_GET['v'] ?? null, $secret, 'video');
$path = ownedMediaFile(videoDirectory(), $key);
if (!isset(channels(cms())[strtolower(dirname($key))]) || query('SELECT hidden FROM video_options WHERE file = ?', [$key])->fetchColumn()
    || $path === null || ($size = filesize($path)) <= 0) {
    http_response_code(404);
    exit;
}
header('X-Accel-Buffering: no');
header('Content-Disposition: inline');
header('Content-Type: ' . VIDEO_EXTENSIONS[strtolower(pathinfo($key, PATHINFO_EXTENSION))]);
require __DIR__.'/app/stream.php';
