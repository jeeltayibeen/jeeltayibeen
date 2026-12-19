<?php
declare(strict_types=1);
require __DIR__ . '/app/bootstrap.php';
startAppSession();
$admin = account();
if (!$admin) {
    redirectTo('./login.php?next=admin');
}
if (!$admin['admin']) {
    http_response_code(403);
    exit('هذه الصفحة مخصصة للإدارة.');
}

$section = $_POST['section'] ?? $_GET['section'] ?? 'videos';
if (!in_array($section, ['videos', 'content', 'codes', 'site'], true)) {
    $section = 'videos';
}
$error = '';
$notice = '';
$generated = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    checkCsrf($_POST['csrf'] ?? null);
    try {
        switch ($_POST['action'] ?? '') {
            case 'video':
                $key = (string) ($_POST['file'] ?? '');
                $title = trim((string) ($_POST['title'] ?? ''));
                if (!in_array($key, array_column(videoCatalogue(includeHidden: true), 'key'), true) || mb_strlen($title) > 100) {
                    throw new DomainException('تحقق من الملف وعنوان الفيديو.');
                }
                query('INSERT INTO video_options(file, title, hidden) VALUES (?, ?, ?)
                    ON CONFLICT(file) DO UPDATE SET title = excluded.title, hidden = excluded.hidden',
                    [$key, $title, isset($_POST['hidden']) ? 1 : 0]);
                $priority = max(0,min(9999,(int)($_POST['priority']??0)));
                $duration = (int)round(max(0,min(86400,(float)($_POST['seconds']??0)))*1000);
                query('INSERT INTO video_schedule(file,priority,duration_ms) VALUES(?,?,?)
                    ON CONFLICT(file) DO UPDATE SET priority=excluded.priority,duration_ms=excluded.duration_ms',
                    [$key,$priority,$duration]);
                $notice = 'تم حفظ إعدادات الفيديو.';
                break;
            case 'import':
                foreach (CHANNELS as $channel => ['folder' => $folder]) {
                    $directory = videoDirectory() . '/' . $folder;
                    if (!is_dir($directory)) continue;
                    foreach (new DirectoryIterator($directory) as $file) {
                        if ($file->isFile() && !$file->isLink() && isMediaKey($folder . '/' . $file->getFilename())) {
                            query('INSERT INTO video_imports(file, channel, size) VALUES (?, ?, ?)
                                ON CONFLICT(file) DO UPDATE SET size = excluded.size',
                                [$folder . '/' . $file->getFilename(), $channel, $file->getSize()]);
                        }
                    }
                }
                $notice = 'تمت مزامنة مجلدات القنوات.';
                break;
            case 'cms':
                saveCms($section, $_POST);
                $notice = 'تم حفظ التعديلات للواجهتين.';
                break;
            case 'invite':
                $generated = strtoupper(bin2hex(random_bytes(8)));
                query('DELETE FROM invites WHERE expires < ?', [time()]);
                query('INSERT INTO invites VALUES (?, ?)', [hash('sha256', $generated), time() + 86400]);
                $notice = 'مفتاح التفعيل صالح لمدة 24 ساعة ويُستخدم مرة واحدة.';
                break;
            case 'recovery':
                $recipient = trim((string) ($_POST['name'] ?? ''));
                $id = query('SELECT id FROM users WHERE name = ? OR email = ? COLLATE NOCASE', [$recipient, $recipient])->fetchColumn();
                if (!$id) {
                    throw new DomainException('الحساب غير موجود.');
                }
                $generated = strtoupper(bin2hex(random_bytes(8)));
                query('INSERT INTO recoveries VALUES (?, ?, ?)
                    ON CONFLICT(user_id) DO UPDATE SET digest = excluded.digest, expires = excluded.expires',
                    [hash('sha256', $generated), $id, time() + 86400]);
                $notice = 'مفتاح الاستعادة صالح لمدة 24 ساعة ويُستخدم مرة واحدة.';
                break;
        }
    } catch (DomainException $exception) {
        $error = $exception->getMessage();
    }
}

$cfg = cms();
$channelList = channels($cfg, true);
$all = $section === 'videos' ? videoCatalogue(includeHidden: true) : [];
$filter = (string) ($_GET['channel'] ?? $_POST['channel'] ?? '');
$rows = $filter === '' ? $all : array_filter($all, static fn ($video) => $video['channel'] === $filter);
$csrfFields = '<input type="hidden" name="csrf" value="' . csrf() . '"><input type="hidden" name="section" value="' . escape($section) . '">';
$navigation = ['videos' => 'إدارة الفيديوهات', 'content'=>'القنوات والأقسام', 'codes' => 'مفاتيح الدخول', 'site' => 'إعدادات الموقع'];
?>
<!doctype html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="./logo.png">
    <link rel="stylesheet" href="./assets/fonts/fonts.css">
    <link rel="stylesheet" href="./assets/admin.css?v=<?= CMS_BUILD ?>">
    <title>لوحة الإدارة · <?= escape(siteName()) ?></title>
</head>
<body>
<div class="layout">
    <aside class="sidebar">
        <a class="brand" href="./"><img src="<?= escape($cfg['logo']) ?>" alt="" width="66"><span><?= escape(siteName()) ?></span></a>
        <nav aria-label="أقسام الإدارة">
        <?php foreach ($navigation as $id => $label): ?>
            <a href="?section=<?= $id ?>" <?= $section === $id ? 'aria-current="page"' : '' ?>><?= $label ?></a>
        <?php endforeach; ?>
        </nav>
        <div class="side-links"><?php foreach (['v1','v2'] as $v): ?><a href="<?= publicOrigin()?'../jeeltayibeentv-'.$v.'/':'./'.$v ?>"><?= strtoupper($v) ?></a><?php endforeach ?><a href="./">العودة إلى التلفاز</a></div>
    </aside>
    <main>
        <header class="page-head"><div><p>لوحة الإدارة</p><h1><?= $navigation[$section] ?></h1></div><bdi><?= escape($admin['name']) ?></bdi></header>
        <?php if ($error !== ''): ?><p class="message error" role="alert"><?= escape($error) ?></p><?php endif; ?>
        <?php if ($notice !== ''): ?><p class="message" role="status"><?= escape($notice) ?></p><?php endif; ?>
        <?php if ($generated !== ''): ?><output class="generated" dir="ltr"><?= escape($generated) ?></output><?php endif; ?>
        <?php if ($section === 'videos'): ?>
            <div class="stats">
                <article><strong><?= count($all) ?></strong><span>إجمالي الفيديوهات</span></article>
                <article><strong><?= count(array_filter($all, static fn ($video) => !$video['hidden'])) ?></strong><span>الفيديوهات المعروضة</span></article>
                <article><strong><?= count(CHANNELS) ?></strong><span>القنوات</span></article>
            </div>
            <section class="card">
                <div class="tools">
                    <form method="get"><input type="hidden" name="section" value="videos">
                        <label for="channel">القناة</label>
                        <select id="channel" name="channel"><option value="">كل القنوات</option>
                            <?php foreach ($channelList as $name => ['label' => $label]): ?><option value="<?= $name ?>" <?= $filter === $name ? 'selected' : '' ?>><?= escape($label) ?></option><?php endforeach; ?>
                        </select><button class="secondary">عرض</button>
                    </form>
                    <form method="post"><?= $csrfFields ?><button name="action" value="import">مزامنة مجلدات الفيديو</button></form>
                </div>
                <p class="muted">أضف الفيديو إلى مجلد القناة <?= publicOrigin() === null ? 'على جهاز Wamp' : 'داخل مجلد الفيديوهات الخاص على الخادم' ?> باسم رقمي مثل <bdi>58.mp4</bdi>، ثم اضغط على مزامنة. للبث المباشر أدخل المدة بالثواني للفيديو الجديد. الأولوية الأعلى تظهر أولاً.</p>
                <div class="table-wrap"><table>
                    <thead><tr><th scope="col">الفيديو</th><th scope="col">القناة</th><th scope="col">الحجم</th><th scope="col">العنوان والظهور</th></tr></thead>
                    <tbody>
                    <?php foreach ($rows as $video): ?>
                    <tr><td class="video-file"><bdi><?= escape($video['key']) ?></bdi></td><td class="video-channel"><?= escape($channelList[$video['channel']]['label']) ?></td><td class="video-size"><bdi><?= number_format($video['size'] / 1e6, 1) ?></bdi> م.ب</td>
                        <td><form method="post" class="video-form"><?= $csrfFields ?>
                            <input type="hidden" name="file" value="<?= escape($video['key']) ?>">
                            <input type="hidden" name="channel" value="<?= escape($filter) ?>">
                            <input name="title" maxlength="100" aria-label="عنوان الفيديو" placeholder="عنوان اختياري" value="<?= escape($video['title']) ?>">
                            <label>الأولوية<input name="priority" type="number" min="0" max="9999" value="<?= $video['priority'] ?>"></label>
                            <label>المدة بالثواني<input name="seconds" type="number" min="0" max="86400" step="0.001" placeholder="تلقائي" value="<?= $video['duration_ms'] ? $video['duration_ms']/1000 : '' ?>"></label>
                            <label class="check"><input name="hidden"  type="checkbox" <?= $video['hidden'] ? 'checked' : '' ?>> إخفاء</label>
                            <button name="action" value="video" class="secondary">حفظ</button>
                        </form></td></tr>
                    <?php endforeach; ?>
                    </tbody>
                </table></div>
            </section>
        <?php elseif ($section === 'codes'): ?>
            <div class="two-cards">
                <section class="card"><h2>مفتاح تفعيل يدوي</h2><p class="muted">أنشئ مفتاحًا يستخدمه المشاهد لإنشاء حسابه.</p><form method="post"><?= $csrfFields ?><button name="action" value="invite">إنشاء مفتاح تفعيل</button></form></section>
                <section class="card"><h2>مفتاح استعادة</h2><p class="muted">أصدر مفتاحًا لحساب موجود لاستعادة كلمة المرور.</p><form method="post" class="stack"><?= $csrfFields ?><label>اسم المستخدم أو البريد الإلكتروني <input name="name" required></label><button name="action" value="recovery">إنشاء مفتاح استعادة</button></form></section>
            </div>
        <?php elseif ($section === 'site'): ?>
            <?php require __DIR__.'/app/views/settings.php'; ?>
        <?php elseif ($section === 'content'): ?>
            <?php require __DIR__.'/app/views/content.php'; ?>
        <?php endif; ?>
    </main>
</div>
</body>
</html>
