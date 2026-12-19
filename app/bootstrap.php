<?php
declare(strict_types=1);

require_once __DIR__.'/cms.php';

const PROJECT = __DIR__ . '/..';
// Channel id => media folder (relative to videoDirectory()) and admin label.
const CHANNELS = [
    'spacetoon' => ['folder' => 'spacetoon', 'label' => 'سبيستون'],
    'mbc3' => ['folder' => 'mbc3', 'label' => 'MBC3'],
    'arteenz' => ['folder' => 'Arteenz', 'label' => 'آرتينز'],
    'spacepower' => ['folder' => 'spacepower', 'label' => 'سبيس باور'],
];
const VIDEO_EXTENSIONS = ['mp4' => 'video/mp4', 'webm' => 'video/webm', 'mov' => 'video/quicktime', 'm4v' => 'video/mp4'];
const DEFAULT_SITE_NAME = 'تلفاز جيل الطيبين';

function hosting(): array
{
    static $config;
    $file = __DIR__ . '/hosting.php';
    return $config ??= is_file($file) ? require $file : [];
}

function privateStorage(): string
{
    return hosting()['storage'] ?? PROJECT . '/runtime';
}

function publicOrigin(): ?string
{
    return hosting()['origin'] ?? null;
}

function videoDirectory(): string
{
    return publicOrigin() === null ? PROJECT : privateStorage() . '/media';
}

function previewDirectory(): string
{
    return publicOrigin() === null ? PROJECT . '/runtime/previews' : privateStorage() . '/previews';
}

function catalogueDirectory(): string
{
    return publicOrigin() === null ? PROJECT . '/data' : privateStorage() . '/catalogue';
}

/** A media key is "<channel folder>/<number>.<video extension>", e.g. "Arteenz/12.mp4". */
function isMediaKey(string $key): bool
{
    $folders = implode('|', array_map(static fn ($c) => preg_quote($c['folder'], '~'), CHANNELS));
    $extensions = implode('|', array_keys(VIDEO_EXTENSIONS));
    return (bool) preg_match('~^(?:' . $folders . ')/\d+\.(?:' . $extensions . ')$~D', $key);
}

function ownedMediaFile(string $root, string $key, string $extension = ''): ?string
{
    if (!isMediaKey($key)) return null;
    $base = realpath($root);
    if ($base === false) return null;
    $candidate = $base . '/' . $key . $extension;
    $resolved = realpath($candidate);
    return $resolved !== false && str_starts_with($resolved, $base . DIRECTORY_SEPARATOR)
        && !is_link($candidate) && is_file($resolved) ? $resolved : null;
}

function requestOrigin(): string
{
    return publicOrigin() ?? ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost'));
}

function sameOriginRequest(bool $allowDirectNavigation = false): bool
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    $site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin';
    return ($origin === null || $origin === requestOrigin()) &&
        ($site === 'same-origin' || ($allowDirectNavigation && $site === 'none'));
}

function tvIsPublic(): bool
{
    return setting('tv_access', 'account') === 'public';
}

function canWatch(): bool
{
    return tvIsPublic() || account() !== null;
}

function startAppSession(string $name = 'JeelTV'): void
{
    session_name($name . (hosting()['version'] ?? ''));
    session_start([
        'cookie_path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/',
        'cookie_httponly' => true,
        'cookie_samesite' => 'Strict',
        'cookie_secure' => publicOrigin() !== null || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        'use_strict_mode' => true,
    ]);
    header('Cache-Control: private, no-store');
}

function database(): PDO
{
    static $db;
    if ($db instanceof PDO) {
        return $db;
    }
    $folder = privateStorage();
    if (!is_dir($folder) && !mkdir($folder, 0700, true) && !is_dir($folder)) {
        throw new RuntimeException('Cannot create the local data directory');
    }
    $db = new PDO('sqlite:' . $folder . '/jeel.sqlite', options: [PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('PRAGMA foreign_keys = ON');
    $db->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE,
            password TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, email TEXT
        );
        CREATE TABLE IF NOT EXISTS invites (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS recoveries (
            digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            expires INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS attempts (
            scope TEXT NOT NULL, address TEXT NOT NULL, started INTEGER NOT NULL,
            count INTEGER NOT NULL, PRIMARY KEY(scope, address)
        );
        CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS video_options (
            file TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS video_schedule (
            file TEXT PRIMARY KEY, priority INTEGER NOT NULL DEFAULT 0, duration_ms INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS video_imports (
            file TEXT PRIMARY KEY, channel TEXT NOT NULL, size INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS suggestions (
            id INTEGER PRIMARY KEY, user_id INTEGER, kind TEXT NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS interactions (
            id INTEGER PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'poll', prompt TEXT NOT NULL,
            options TEXT NOT NULL DEFAULT '[]', open INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS interaction_answers (
            interaction INTEGER NOT NULL, user_id INTEGER NOT NULL, answer TEXT NOT NULL,
            PRIMARY KEY(interaction, user_id)
        );
    ");
    $db->exec('CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email COLLATE NOCASE)');
    return $db;
}

function query(string $sql, array $params = []): PDOStatement
{
    $statement = database()->prepare($sql);
    $statement->execute($params);
    return $statement;
}

function account(): ?array
{
    if (!isset($_SESSION['user_id'], $_SESSION['password_stamp'])) {
        return null;
    }
    $user = query('SELECT * FROM users WHERE id = ?', [$_SESSION['user_id']])->fetch();
    if (!$user || !hash_equals(hash('sha256', $user['password']), $_SESSION['password_stamp'])) {
        unset($_SESSION['user_id'], $_SESSION['password_stamp']);
        return null;
    }
    return $user;
}

function setting(string $name, string $default = ''): string
{
    $value = query('SELECT value FROM settings WHERE name = ?', [$name])->fetchColumn();
    return $value === false ? $default : $value;
}

function siteName(): string
{
    return setting('site_name', DEFAULT_SITE_NAME);
}

function putSetting(string $name, string $value): void
{
    query('INSERT INTO settings VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value', [$name, $value]);
}

function videoOptions(): array
{
    return array_column(query('SELECT * FROM video_options')->fetchAll(), null, 'file');
}

function videoCatalogue(?string $channel = null, bool $includeHidden = false): array
{
    $name = $channel === null ? 'catalogue' : 'local-' . $channel;
    $catalogue = json_decode(file_get_contents(catalogueDirectory() . '/' . $name . '.json'), true, flags: JSON_THROW_ON_ERROR);
    $videos = array_column($catalogue['videos'], null, 'key');
    foreach (query('SELECT file AS "key", channel, size FROM video_imports')->fetchAll() as $item) {
        if (($channel === null || $item['channel'] === $channel) && ownedMediaFile(videoDirectory(), $item['key']) !== null) {
            $videos[$item['key']] = $item;
        }
    }
    $positions = array_column(query('SELECT * FROM video_schedule')->fetchAll(), null, 'file');
    $options = videoOptions();
    $videos = array_values(array_filter($videos, static function ($video) use ($channel, $includeHidden, $options) {
        if (!$includeHidden && !empty($options[$video['key']]['hidden'])) return false;

        $file = ownedMediaFile(videoDirectory(), $video['key']);
        return $file !== null && filesize($file) === $video['size'];
    }));
    foreach ($videos as &$video) {
        $option = $options[$video['key']] ?? [];
        $video['priority'] = $positions[$video['key']]['priority'] ?? 0;
        $video['duration_ms'] = $positions[$video['key']]['duration_ms'] ?? 0;
        $video['title'] = $option['title'] ?? '';
        $video['hidden'] = !empty($option['hidden']);
    }
    unset($video);
    usort($videos, static fn($a,$b) => ($b['priority'] <=> $a['priority']) ?: strnatcasecmp($a['key'],$b['key']));
    return $videos;
}

function csrf(): string
{
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function checkCsrf(mixed $token): void
{
    if (!is_string($token) || !hash_equals(csrf(), $token)) {
        http_response_code(403);
        exit('انتهت صلاحية النموذج. أعد تحميل الصفحة.');
    }
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirectTo(string $path): never
{
    header('Location: ' . $path, true, 303);
    exit;
}

function allowedAttempt(string $scope, int $limit): bool
{
    $address = $_SERVER['REMOTE_ADDR'] ?? '';
    $now = time();
    $cutoff = $now - 300;
    query('DELETE FROM attempts WHERE started < ?', [$cutoff]);
    $statement = query('
        INSERT INTO attempts(scope, address, started, count) VALUES (?, ?, ?, 1)
        ON CONFLICT(scope, address) DO UPDATE SET count = count + 1
        RETURNING count
    ', [$scope, $address, $now]);
    return (int) $statement->fetchColumn() <= $limit;
}

function requireAccount(): array
{
    $user = account();
    if ($user === null) {
        http_response_code(401);
        exit;
    }
    return $user;
}
