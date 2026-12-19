<?php
declare(strict_types=1);
require __DIR__.'/app/bootstrap.php';
require __DIR__.'/app/playback.php';
if (publicOrigin() || !in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true)) {
    http_response_code(403);
    exit('Please install from localhost.');
}
startAppSession();
if (query('SELECT 1 FROM users LIMIT 1')->fetchColumn()) redirectTo('./');
$error = '';
if ($_SERVER['REQUEST_METHOD']==='POST') {
    checkCsrf($_POST['csrf']??null);
    $name = trim((string)($_POST['name']??''));
    $password = (string)($_POST['password']??'');
    if (!preg_match('/^[a-zA-Z0-9_.-]{3,32}$/D',$name) || strlen($password)<12 || strlen($password)>72 ||
        $password !== ($_POST['confirm']??'') || str_contains($password,"\0")) {
        $error = 'Use a valid username and matching passwords of 12 to 72 bytes.';
    } else {
        $db=database();
        $db->exec('BEGIN IMMEDIATE');
        if (query('SELECT 1 FROM users LIMIT 1')->fetchColumn()) {
            $db->exec('ROLLBACK');
            redirectTo('./');
        }
        $hash=password_hash($password,PASSWORD_DEFAULT);
        query('INSERT INTO users(name,password,admin) VALUES(?,?,1)',[$name,$hash]);
        $id=(int)$db->lastInsertId();
        putSetting('cms',json_encode(['access'=>'free']));
        $db->exec('COMMIT');
        session_regenerate_id(true);
        $_SESSION=['user_id'=>$id,'password_stamp'=>hash('sha256',$hash)];
        redirectTo('./admin.php?section=site');
    }
}
?>
<!doctype html><html lang="en"><meta charset="utf-8"><title>Install CMS</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="./assets/admin.css">
<main style="max-width:600px;margin:auto">
<h1>Install the TV CMS</h1>
<p>Create the first local administrator. Both themes use this account.</p>
<?php if ($error): ?><p role="alert"><?= escape($error) ?></p><?php endif ?>
<form method="post" class="card stack">
<input type="hidden" name="csrf" value="<?= csrf() ?>">
<label>Username<input name="name" required pattern="[a-zA-Z0-9_.\-]{3,32}" autocomplete="username"></label>
<label>Password (at least 12 characters)<input name="password" type="password" required minlength="12" autocomplete="new-password"></label>
<label>Repeat password<input name="confirm" type="password" required minlength="12" autocomplete="new-password"></label>
<button>Create administrator</button>
</form></main></html>
