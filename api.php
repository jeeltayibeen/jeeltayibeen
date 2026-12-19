<?php
declare(strict_types=1);
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/playback.php';
require __DIR__ . '/app/live.php';

const V2_CHANNEL_GRID = [
    'spacetoon' => 'spacetoon', 'mbc3' => 'mbc3', 'arteenz' => 'arteenz',
    'spacepower' => 'spacepower', 'spacepower2011' => 'spacepower', 'spacepower2008'=>'spacepower', 'spacepowertest'=>'spacepower',
    'spacetoon2003' => 'spacetoon', 'spacetoon2005' => 'spacetoon', 'spacetoon2008' => 'spacetoon',
];
const V2_TEASERS = ['spacetoon.mp4', 'Arteenz.mp4', 'mbc3.mp4', 'spacepower.mp4'];

function v2Reply(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, no-store');
    header('Cross-Origin-Resource-Policy: same-origin');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

function v2Fail(string $message, int $status = 400): never
{
    v2Reply(['success' => false, 'error' => $message], $status);
}

function v2Body(): array
{
    $raw = file_get_contents('php://input', length: 65536);
    $data = json_decode($raw === false || $raw === '' ? '{}' : $raw, true);
    return is_array($data) ? $data : [];
}

function v2Text(array $body, string $name, int $max = 200): string
{
    $value = $body[$name] ?? '';
    return is_string($value) ? mb_substr(trim($value), 0, $max, 'UTF-8') : '';
}

function v2ValidPassword(string $password): bool
{
    return mb_strlen($password, 'UTF-8') >= 8 && strlen($password) <= 72 && !str_contains($password, "\0");
}

function v2Login(array $user): void
{
    session_regenerate_id(true);
    $_SESSION = ['user_id' => $user['id'], 'password_stamp' => hash('sha256', $user['password'])];
    enablePlaybackForSession();
}

/* ---------- broadcast grid ---------- */

function v2Slots(string $grid, int $from, int $until, int $limit = 2000): array
{
    $entries = broadcastGrid()['channels'][$grid] ?? [];
    $entries = array_values(array_filter($entries, static fn ($e) => ($e['ms'] ?? 0) > 0));
    if (!$entries) return [];
    $epoch = broadcastGrid()['epoch'] ?? 0;
    $cycle = array_sum(array_column($entries, 'ms'));
    $start = $epoch + (int) floor(($from - $epoch) / $cycle) * $cycle;
    $index = 0;
    while ($from >= $start + $entries[$index]['ms']) {
        $start += $entries[$index++]['ms'];
    }
    $slots = [];
    while ($start < $until && count($slots) < $limit) {
        $entry = $entries[$index];
        $number = (int) pathinfo($entry['key'], PATHINFO_FILENAME);
        $slots[] = [
            'key' => $entry['key'], 'number' => $number, 'start' => $start, 'end' => $start + $entry['ms'],
            'title' => $entry['title'] ?? '',
        ];
        $start += $entry['ms'];
        $index = ($index + 1) % count($entries);
    }
    return $slots;
}

function v2Title(string $key, string $title): string
{
    if ($title !== '') return $title;
    return 'الحلقة ' . (int) pathinfo($key, PATHINFO_FILENAME);
}

function v2Secret(): string
{
    $secret = $_SESSION['playback_key'] ?? null;
    if (!is_string($secret) || !preg_match('/^[a-f0-9]{64}$/D', $secret)) v2Reply(['error' => 'Unauthorized'], 401);
    return hex2bin($secret);
}

function v2Position(string $channel): never
{
    $grid = V2_CHANNEL_GRID[$channel] ?? null;
    $now = broadcastTime();
    $slots = $grid === null ? [] : v2Slots($grid, $now, $now + 1, 2);
    if (count($slots) < 1) v2Reply(['maintenance' => true]);
    $slots = v2Slots($grid, $now, $slots[0]['end'] + 1, 2);
    $secret = v2Secret();
    $expires = time() + PLAYBACK_LEASE_SECONDS;
    [$current, $next] = [$slots[0], $slots[1] ?? $slots[0]];
    $preview = ownedMediaFile(previewDirectory(), $next['key'], '.jpg') !== null
        ? '/p/' . playbackToken($next['key'], $secret, 'preview', $expires) : null;
    v2Reply([
        'channel' => $channel,
        'clipId' => $grid . ':' . $current['start'] . ':' . $current['number'],
        'videoUrl' => '/v/' . playbackToken($current['key'], $secret, 'video', $expires).'.mp4',
        'offsetSeconds' => max(0, ($now - $current['start']) / 1000),
        'endsAt' => $current['end'],
        'serverTime' => $now,
        'nextAvailableAt' => $current['end'],
        'nextClipId' => $grid . ':' . $next['start'] . ':' . $next['number'],
        'nextVideoUrl' => '/v/' . playbackToken($next['key'], $secret, 'video', $expires).'.mp4',
        'nextShow' => v2Title($next['key'], $next['title']),
        'nextImageUrl' => $preview,
    ]);
}

function v2Schedule(string $channel, string $mode): never
{
    $grid = V2_CHANNEL_GRID[$channel] ?? null;
    $mode = $mode === 'weekly' ? 'weekly' : 'daily';
    // Broadcast days start at 06:40 Mecca time (UTC+3), like the reference player.
    $ksa = new DateTimeZone('Asia/Riyadh');
    $day = new DateTimeImmutable('now', $ksa);
    $start = $day->setTime(6, 40);
    if ($day < $start) $start = $start->modify('-1 day');
    $days = [];
    $programs = [];
    for ($i = 0; $i < ($mode === 'weekly' ? 7 : 1); $i++) {
        $from = ($start->getTimestamp() + $i * 86400) * 1000;
        $list = [];
        foreach ($grid === null ? [] : v2Slots($grid, $from, $from + 86400000) as $slot) {
            $item = ['time' => max($slot['start'], $from), 'show' => v2Title($slot['key'], $slot['title']),
                'episode' => '', 'repeat' => false];
            $list[] = $item;
            $programs[] = $item;
        }
        $days[] = ['anchor' => $from, 'programs' => $list];
    }
    v2Reply(['mode' => $mode, 'channel' => $channel, 'days' => $days, 'programs' => $programs]);
}

function v2Teaser(string $name): never
{
    $root = realpath(privateStorage().(is_file(privateStorage().'/clips/'.$name)?'/clips':'/teasers'));
    $path = $root === false ? false : realpath($root . '/' . $name);
    if ($path === false || !str_starts_with($path, $root . DIRECTORY_SEPARATOR) || !is_file($path)) {
        v2Reply(['error' => 'File not found'], 404);
    }
    $size = filesize($path);
    [$start, $end] = [0, $size - 1];
    header('Accept-Ranges: bytes');
    header('Content-Type: video/mp4');
    header('Cache-Control: public, max-age=86400');
    if (preg_match('/^bytes=(\d*)-(\d*)$/D', $_SERVER['HTTP_RANGE'] ?? '', $m) && ($m[1] !== '' || $m[2] !== '')) {
        if ($m[1] === '') {
            $start = max(0, $size - (int) $m[2]);
        } else {
            $start = (int) $m[1];
            if ($m[2] !== '') $end = min($end, (int) $m[2]);
        }
        if ($start > $end) {
            http_response_code(416);
            header("Content-Range: bytes */$size");
            exit;
        }
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$size");
    }
    header('Content-Length: ' . ($end - $start + 1));
    if ($_SERVER['REQUEST_METHOD'] === 'HEAD') exit;
    set_time_limit(0);
    while (ob_get_level() > 0) ob_end_clean();
    $stream = fopen($path, 'rb');
    fseek($stream, $start);
    $remaining = $end - $start + 1;
    while ($remaining > 0 && !connection_aborted() && !feof($stream)) {
        $chunk = fread($stream, min($remaining, 1048576));
        if ($chunk === false || $chunk === '') break;
        echo $chunk;
        $remaining -= strlen($chunk);
        flush();
    }
    exit;
}

/* ---------- routing ---------- */

$route = is_string($_GET['route'] ?? null) ? trim($_GET['route'], '/') : '';
$method = $_SERVER['REQUEST_METHOD'];
$config = cms();
$lineup = channels($config);

// Free previews are public, like on the reference site.
if (preg_match('~^m/([A-Za-z0-9_-]+\.mp4)$~D', $route, $m) && in_array($m[1], V2_TEASERS, true)
    && in_array($method, ['GET', 'HEAD'], true)) {
    if (!$config['showPreview'] || !isset($lineup[strtolower(pathinfo($m[1],PATHINFO_FILENAME))])) v2Fail('Not found',404);
    v2Teaser($m[1]);
}

if (!sameOriginRequest()) v2Reply(['error' => 'Forbidden'], 403);
if ($method === 'POST' && !str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? 'application/json'), 'application/json')
    && $route !== 'm/session') {
    v2Reply(['error' => 'Unsupported content type'], 415);
}
if (!in_array($method, ['GET', 'POST'], true)) v2Reply(['error' => 'Method not allowed'], 405);

if ($route === 'api/price') {
    $paid = $config['access'] === 'paid';
    v2Reply(['currency'=>$config['currency'], 'price'=>$paid ? (float)$config['price'] : 0,
        'price_usd'=>$paid && $config['currency']==='USD' ? (float)$config['price'] : null, 'access'=>$config['access']]);
}

startAppSession();
$user = account();

switch ($route) {
    case 'api/session':
        if (!$user) v2Reply(['authenticated' => false]);
        enablePlaybackForSession();
        v2Reply(['authenticated' => true, 'username' => $user['name'], 'can_seek' => false, 'admin' => (bool) $user['admin']]);

    case 'api/login':
        if ($method !== 'POST') v2Fail('Method not allowed', 405);
        if (!allowedAttempt('login', 12)) v2Fail('محاولات كثيرة. حاول بعد بضع دقائق.', 429);
        $body = v2Body();
        $name = v2Text($body, 'username', 120);
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        $candidate = $name === '' ? false
            : query('SELECT * FROM users WHERE name = ? OR email = ? COLLATE NOCASE', [$name, $name])->fetch();
        if (!$candidate || strlen($password) > 72 || !password_verify($password, $candidate['password'])) {
            v2Fail('اسم المستخدم أو كلمة المرور غير صحيحة.', 401);
        }
        v2Login($candidate);
        v2Reply(['success' => true]);

    case 'api/register':
        if (!query('SELECT 1 FROM users WHERE admin=1 LIMIT 1')->fetchColumn()) v2Fail('Setup required',503);
        if ($method !== 'POST') v2Fail('Method not allowed', 405);
        if (!allowedAttempt('register', 12)) v2Fail('محاولات كثيرة. حاول بعد بضع دقائق.', 429);
        $body = v2Body();
        $name = v2Text($body, 'username', 64);
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        $key = strtoupper(v2Text($body, 'key', 64));
        if (!preg_match('/^[\p{L}\p{N}_.-]{3,32}$/u', $name)) v2Fail('اختر اسم مستخدم من 3 إلى 32 حرفًا (حروف وأرقام و _ . -).');
        if (!v2ValidPassword($password)) v2Fail('كلمة المرور يجب ألا تقل عن 8 أحرف.');
        $db = database();
        $db->exec('BEGIN IMMEDIATE');
        try {
            if (query('SELECT 1 FROM users WHERE name = ? OR email = ? COLLATE NOCASE', [$name, $name])->fetch()) {
                throw new DomainException('اسم المستخدم مستخدم بالفعل.');
            }
            if (in_array($config['access'], ['key','paid'], true)) {
                $used = query('DELETE FROM invites WHERE digest = ? AND expires >= ?', [hash('sha256', $key), time()]);
                if ($used->rowCount() !== 1) throw new DomainException('مفتاح التفعيل غير صالح أو مستخدم من قبل.');
            }
            $hash = password_hash($password, PASSWORD_DEFAULT);
            query('INSERT INTO users (name, password, admin) VALUES (?, ?, 0)', [$name, $hash]);
            $id = (int) $db->lastInsertId();
            $db->exec('COMMIT');
        } catch (DomainException $error) {
            $db->exec('ROLLBACK');
            v2Fail($error->getMessage());
        } catch (Throwable $error) {
            $db->exec('ROLLBACK');
            throw $error;
        }
        v2Login(['id' => $id, 'password' => $hash]);
        v2Reply(['success' => true]);

    case 'api/reset-password':
        if ($method !== 'POST') v2Fail('Method not allowed', 405);
        if (!allowedAttempt('reset', 12)) v2Fail('محاولات كثيرة. حاول بعد بضع دقائق.', 429);
        $body = v2Body();
        $name = v2Text($body, 'username', 120);
        $key = strtoupper(v2Text($body, 'key', 64));
        $password = is_string($body['new_password'] ?? null) ? $body['new_password'] : '';
        if (!v2ValidPassword($password)) v2Fail('كلمة المرور يجب ألا تقل عن 8 أحرف.');
        $db = database();
        $db->exec('BEGIN IMMEDIATE');
        try {
            $row = query('DELETE FROM recoveries WHERE digest = ? AND expires >= ?
                AND user_id = (SELECT id FROM users WHERE name = ? OR email = ? COLLATE NOCASE) RETURNING user_id',
                [hash('sha256', $key), time(), $name, $name]);
            $id = $row->fetchColumn();
            $row->closeCursor();
            if ($id) query('UPDATE users SET password = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $id]);
            $db->exec('COMMIT');
        } catch (Throwable $error) {
            $db->exec('ROLLBACK');
            throw $error;
        }
        if (!$id) v2Fail('اسم المستخدم أو مفتاح الاستعادة غير صالح.');
        v2Reply(['success' => true]);

    case 'api/change-password':
        if ($method !== 'POST') v2Fail('Method not allowed', 405);
        if (!$user) v2Fail('يرجى تسجيل الدخول.', 401);
        if (!allowedAttempt('password', 12)) v2Fail('محاولات كثيرة. حاول بعد بضع دقائق.', 429);
        $body = v2Body();
        $current = is_string($body['current_password'] ?? null) ? $body['current_password'] : '';
        $password = is_string($body['new_password'] ?? null) ? $body['new_password'] : '';
        if (!password_verify($current, $user['password'])) v2Fail('كلمة المرور الحالية غير صحيحة.');
        if (!v2ValidPassword($password)) v2Fail('كلمة المرور يجب ألا تقل عن 8 أحرف.');
        $hash = password_hash($password, PASSWORD_DEFAULT);
        query('UPDATE users SET password = ? WHERE id = ?', [$hash, $user['id']]);
        v2Login(['id' => $user['id'], 'password' => $hash]);
        v2Reply(['success' => true]);

    case 'api/logout':
        if ($method !== 'POST') v2Fail('Method not allowed', 405);
        $_SESSION = [];
        session_regenerate_id(true);
        v2Reply(['success' => true]);


}

if (!$user && !tvIsPublic()) v2Reply(['error' => 'Unauthorized'], 401);
if (tvIsPublic()) enablePlaybackForSession();

switch ($route) {
    case 'api/play':
        $key = is_string($_GET['file'] ?? null) ? $_GET['file'] : '';
        $item = array_column(videoCatalogue(), null, 'key')[$key] ?? null;
        if (!$item || !isset($lineup[$item['channel']]) || !activeSection($config,'video')) v2Fail('Not found',404);
        enablePlaybackForSession();
        v2Reply(['url'=>'./m/v/'.playbackToken($key,v2Secret(),'video',time()+PLAYBACK_LEASE_SECONDS).'.mp4']);
    case 'api/media/token':
        v2Reply(['token' => bin2hex(random_bytes(32)), 'expires_at' => (time() + 3600) * 1000]);
    case 'm/session':
        v2Reply(['ok' => true]);
    case 'api/watch':
        v2Reply(['success' => true]);
    case 'api/announcements':
        $messages = json_decode(setting('announcements', '[]'), true);
        v2Reply(['messages' => array_map(static fn ($m) => ['message' => (string) $m], is_array($messages) ? $messages : [])]);
    case 'api/interactions':
        if ($method === 'POST') {
            if (!$user) v2Fail('يرجى تسجيل الدخول.', 401);
            $body = v2Body();
            $item = query('SELECT * FROM interactions WHERE id = ? AND open = 1', [(int) ($body['id'] ?? 0)])->fetch();
            $answer = v2Text($body, 'answer', 1000);
            if (!$item || $answer === '' || ($item['kind'] === 'poll' && !in_array($answer, json_decode($item['options'], true) ?: [], true))) {
                v2Fail('المشاركة غير صالحة.');
            }
            query('INSERT OR IGNORE INTO interaction_answers VALUES (?, ?, ?)', [$item['id'], $user['id'], $answer]);
            v2Reply(['success' => true]);
        }
        $items = [];
        foreach (query('SELECT i.*, a.answer FROM interactions i LEFT JOIN interaction_answers a
            ON a.interaction = i.id AND a.user_id = ? WHERE i.open = 1 ORDER BY i.id DESC', [$user['id'] ?? 0]) as $row) {
            $items[] = ['id' => $row['id'], 'kind' => $row['kind'], 'prompt' => $row['prompt'],
                'options' => json_decode($row['options'], true) ?: [], 'my_answer' => $row['answer']];
        }
        v2Reply(['items' => $items]);
    case 'api/suggestions':
        if ($method !== 'POST' || !$user) v2Fail('يرجى تسجيل الدخول.', 401);
        if (!allowedAttempt('suggestion', 10)) v2Fail('محاولات كثيرة. حاول بعد بضع دقائق.', 429);
        $body = v2Body();
        $message = v2Text($body, 'message', 1000);
        if ($message === '') v2Fail('اكتب رسالتك أولاً.');
        query('INSERT INTO suggestions (user_id, kind, message, created) VALUES (?, ?, ?, ?)',
            [$user['id'], v2Text($body, 'kind', 40), $message, time()]);
        v2Reply(['success' => true]);
    case 'm/channels':
        v2Reply(array_map(static fn ($id) => ['id'=>$id, 'name'=>$lineup[$id]['label']], array_keys($lineup)));
}

if (preg_match('~^m/live/([a-z0-9]+)/(position|schedule|watch|personal)$~D', $route, $m)) {
    if (!isset($lineup[V2_CHANNEL_GRID[$m[1]] ?? ''])) v2Fail('Not found',404);
    session_write_close();
    match ($m[2]) {
        'position' => v2Position($m[1]),
        'schedule' => v2Schedule($m[1], is_string($_GET['mode'] ?? null) ? $_GET['mode'] : 'daily'),
        'watch' => v2Reply(['ok' => true]),
        'personal' => v2Reply(['error' => 'Not available'], 404),
    };
}

v2Reply(['error' => 'Not found'], 404);
