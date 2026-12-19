<form method="post" class="stack">
    <?= $csrfFields ?>
    <section class="card stack"><h2>نصوص الغرف</h2>
        <label>عنوان الغرف<input name="roomTitle" maxlength="80" value="<?= escape($cfg['roomTitle']) ?>" required></label>
        <label>زر الدخول<input name="enter" maxlength="80" value="<?= escape($cfg['enter']) ?>" required></label>
        <label>اسم التلفاز<input name="tvLabel" maxlength="80" value="<?= escape($cfg['tvLabel']) ?>" required></label>
        <?php foreach ($cfg['descriptions'] as $id=>$text): ?>
        <label><?= escape($cfg['labels'][$id]??$cfg['tvLabel']) ?><input name="descriptions[<?= $id ?>]" maxlength="160" value="<?= escape($text) ?>"></label>
        <?php endforeach ?>
    </section>
    <section class="card stack"><h2>الأقسام</h2>
        <?php foreach ($cfg['labels'] as $id=>$label): ?>
        <div class="tools">
            <label class="check"><input type="checkbox" name="visible[<?= $id ?>]" <?= activeSection($cfg,$id)?'checked':'' ?>><?= $id ?></label>
            <input name="labels[<?= $id ?>]" required maxlength="45" value="<?= escape($label) ?>">
        </div>
        <?php endforeach ?>
    </section>
    <?php foreach (['channels'=>'القنوات','magazines'=>'المجلات','games'=>'الألعاب','karaoke'=>'الكاريوكي'] as $kind=>$label): ?>
    <section class="card stack"><h2><?= $label ?></h2>
        <?php if ($kind==='magazines'): ?><p class="muted">أضف ملفات PDF وأغلفتها JPG بنفس الاسم في runtime/magazines واستخدم حروفًا لاتينية وأرقامًا وشرطات فقط.</p><?php endif ?>
        <?php if ($kind==='games'): ?><p class="muted">أضف مجلد اللعبة الموثوقة داخل runtime/games مع index.html و og-image.jpg.</p><?php endif ?>
        <?php foreach (($kind==='channels'?channels($cfg,true):library($cfg,$kind,true)) as $id=>$item):
            $field = $kind.'['.$id.']'; ?>
        <div class="entry">
            <label class="check"><input name="<?= $field ?>[enabled]" type="checkbox" <?= $item['enabled']?'checked':'' ?>><bdi><?= $id ?></bdi></label>
            <label>العنوان<input name="<?= $field ?>[title]" value="<?= escape($item['label']??$item['title']) ?>" required></label>
            <label>الترتيب<input name="<?= $field ?>[rank]" type="number" min="0" value="<?= $item['rank'] ?>"></label>
            <?php if ($kind==='channels'): ?>
            <label>الشعار<input dir="ltr" name="<?= $field ?>[logo]" value="<?= escape($item['logo']) ?>" required></label>
            <?php endif ?>
        </div>
        <?php endforeach ?>
    </section>
    <?php endforeach ?>
    <button class="save" name="action" value="cms">حفظ المحتوى</button>
</form>
