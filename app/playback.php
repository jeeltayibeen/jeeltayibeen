<?php
declare(strict_types=1);

const PLAYBACK_LEASE_SECONDS = 10800;

function enablePlaybackForSession(): void
{
    $_SESSION['playback_key'] ??= bin2hex(random_bytes(32));
}

function playbackSession(string $destination): string
{
    if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
        header('Allow: GET, HEAD');
        http_response_code(405);
        exit;
    }
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Cache-Control: private, no-store');
    $origin = requestOrigin();
    $fetchSite = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? null;
    $fetchDest = $_SERVER['HTTP_SEC_FETCH_DEST'] ?? null;
    $sameSite = $fetchSite !== null ? $fetchSite === 'same-origin'
        : ($_SERVER['HTTP_ORIGIN'] ?? '') === $origin
            || str_starts_with($_SERVER['HTTP_REFERER'] ?? '', $origin . '/');
    if (!$sameSite || ($fetchDest !== null && $fetchDest !== $destination) || ($_SERVER['HTTP_ORIGIN'] ?? $origin) !== $origin) {
        http_response_code(403);
        exit;
    }
    startAppSession();
    if (!canWatch()) {
        http_response_code(401);
        exit;
    }
    $secret = $_SESSION['playback_key'] ?? null;
    session_write_close();
    if (!is_string($secret) || !preg_match('/^[a-f0-9]{64}$/D', $secret)) {
        http_response_code(403);
        exit;
    }
    return hex2bin($secret);
}

function playbackToken(string $key, string $secret, string $purpose, int $expires): string
{
    $iv = random_bytes(12);
    $cipher = openssl_encrypt(pack('N', $expires) . $key, 'aes-256-gcm', $secret, OPENSSL_RAW_DATA, $iv, $tag, $purpose);
    if ($cipher === false) throw new RuntimeException('Cannot create playback token');
    return rtrim(strtr(base64_encode($iv . $tag . $cipher), '+/', '-_'), '=');
}

function playbackFile(mixed $token, string $secret, string $purpose): string
{
    if (is_string($token) && preg_match('/^[A-Za-z0-9_-]{45,150}$/D', $token)) {
        $raw = base64_decode(strtr($token, '-_', '+/'), true);
        if ($raw !== false && strlen($raw) > 32) {
            $payload = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', $secret, OPENSSL_RAW_DATA,
                substr($raw, 0, 12), substr($raw, 12, 16), $purpose);
            if ($payload !== false && strlen($payload) > 4 && unpack('Nexpiry', $payload)['expiry'] >= time()) {
                return substr($payload, 4);
            }
        }
    }
    http_response_code(403);
    exit;
}
