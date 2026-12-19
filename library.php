<?php
declare(strict_types=1);
require __DIR__.'/app/bootstrap.php';

function missing(): never { http_response_code(404); exit; }

startAppSession();
$config = cms();
$allowed = canWatch();
session_write_close();
$kind = (string)($_GET['kind'] ?? '');
$id = (string)($_GET['id'] ?? '');
$file = (string)($_GET['asset'] ?? '');
if (!activeSection($config,$kind) || !isset(library($config,$kind)[$id])) missing();
$root = privateStorage().'/'.$kind;
$types = ['jpg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','svg'=>'image/svg+xml',
    'html'=>'text/html; charset=utf-8','js'=>'text/javascript','css'=>'text/css','woff2'=>'font/woff2',
    'nes'=>'application/octet-stream','wav'=>'audio/wav','webmanifest'=>'application/manifest+json','pdf'=>'application/pdf',
    'mp4'=>'video/mp4','json'=>'application/json','mp3'=>'audio/mpeg'];
if ($file==='cover') {
    $file = $kind==='games' ? "$id/og-image.jpg" : "$id.jpg";
} else {
    if (!$allowed) { http_response_code(401); exit; }
    if ($kind==='games') {
        if (!preg_match('~^[a-zA-Z0-9_./-]+$~D',$file) || str_contains($file,'..')) missing();
        $root .= '/'.$id;
    } else {
        if (!in_array($file,$kind==='magazines'?['pdf']:['mp4','json','mp3'],true)) missing();
        $file = $id.'.'.$file;
    }
}
$path = realpath($root.'/'.$file);
$type = $types[strtolower(pathinfo($file,PATHINFO_EXTENSION))] ?? null;
if (!$path || !$type || !str_starts_with($path,realpath($root).DIRECTORY_SEPARATOR) || !is_file($path)) missing();
header('Content-Type: '.$type);
header('Cache-Control: private, max-age=1800');
require __DIR__.'/app/stream.php';
