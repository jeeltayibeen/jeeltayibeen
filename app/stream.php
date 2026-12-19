<?php
$size = filesize($path);
$start = 0;
$end = $size - 1;
header("Accept-Ranges: bytes");
$range = $_SERVER['HTTP_X_TV_RANGE'] ?? $_SERVER['HTTP_RANGE'] ?? '';
if ($range !== '') {
    if (preg_match('/^bytes=(\d*)-(\d*)$/D', $range, $parts) && ($parts[1] !== '' || $parts[2] !== '')) {
        if ($parts[1] === '') {
            $start = max(0, $size - (int) $parts[2]);
        } else {
            $start = (int) $parts[1];
            if ($parts[2] !== '') {
                $end = min($end, (int) $parts[2]);
            }
        }
    } else {
        $start = $size;
    }
    if ($start > $end) {
        http_response_code(416);
        header("Content-Range: bytes */$size");
        exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
$remaining = $end - $start + 1;
$stream = fopen($path, 'rb');
if ($stream === false) {
    http_response_code(404);
    exit;
}
header('Content-Length: ' . $remaining);
if ($_SERVER['REQUEST_METHOD'] === 'HEAD') {
    fclose($stream);
    exit;
}
set_time_limit(0);
while (ob_get_level() > 0) {
    ob_end_clean();
}
fseek($stream, $start);
while ($remaining > 0 && !connection_aborted() && !feof($stream)) {
    $buffer = fread($stream, min($remaining, 1024 * 1024));
    if ($buffer === false || $buffer === '') {
        break;
    }
    echo $buffer;
    $remaining -= strlen($buffer);
    flush();
}
fclose($stream);
