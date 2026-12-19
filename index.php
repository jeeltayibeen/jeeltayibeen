<?php
declare(strict_types=1);
require __DIR__.'/app/bootstrap.php';
require __DIR__.'/app/playback.php';
require __DIR__.'/app/live.php';
startAppSession();
if (!query('SELECT 1 FROM users LIMIT 1')->fetchColumn() && !publicOrigin()) redirectTo('./install.php');
$cfg = cms();
$user = account();
$admin = !empty($user['admin']);
$allowed = $user || tvIsPublic();
$lineup = channels($cfg);
$lockedVersion = hosting()['version'] ?? null;
$version = $lockedVersion ?? $cfg['version'];
if (!$lockedVersion && ($cfg['switcher'] || $admin) && in_array($_GET['theme']??'', ['v1','v2'],true)) $version = $_GET['theme'];
$other = $version === 'v1' ? 'v2' : 'v1';
$switchUrl = $lockedVersion ? '../jeeltayibeentv-'.$other.'/' : './'.$other;
$login = './login.php?next='.$version;
if ($allowed) {
    enablePlaybackForSession();
    $secret = hex2bin($_SESSION['playback_key']);
}
session_write_close();
$room = (string)($_GET['room'] ?? '');
if (!$allowed) redirectTo($login);
if (isset($_GET['classic']) || $room==='tv') {
    if (!$cfg['classic']) redirectTo('./');

    require __DIR__.'/app/views/television.php';
    exit;
}
if ($room && !activeSection($cfg,$room)) redirectTo('./'.$version);
if ($room) $switchUrl .= '?room='.$room;
$videos = [];
foreach ($room==='video' ? videoCatalogue() : [] as $video) {
    if (!isset($lineup[$video['channel']])) continue;
    $key = $video['key'];
    $video['image'] = $allowed && ownedMediaFile(previewDirectory(),$key,'.jpg')
        ? './m/p/'.playbackToken($key,$secret,'preview',time()+PLAYBACK_LEASE_SECONDS)
        : $lineup[$video['channel']]['logo'];
    $videos[$video['channel']][] = $video;
}
$sections = array_filter($cfg['labels'],static fn($id)=>activeSection($cfg,$id),ARRAY_FILTER_USE_KEY);
if (in_array($room, ['games','magazines','karaoke'], true)) {
    $catalog = library($cfg, $room);
    require __DIR__.'/app/views/collection.php';
    exit;
}
require __DIR__.'/app/views/home.php';
