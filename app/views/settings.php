<form method="post" class="stack">
    <?= $csrfFields ?>
    <section class="card stack">
        <h2>الهوية والواجهة</h2>
        <div class="two-cards">
            <label>اسم المنصة<input name="site_name" required maxlength="72" value="<?= escape($cfg['site_name']) ?>"></label>
            <label>الشعار <input name="logo" dir="ltr" required value="<?= escape($cfg['logo']) ?>"></label>
            <label>وصف المنصة<input name="tagline" maxlength="150" value="<?= escape($cfg['tagline']) ?>"></label>
            <label>إطار التلفاز V2 · 1536 × 1024<input name="tvFrame" dir="ltr" required value="<?= escape($cfg['tvFrame']) ?>"></label>
            <label>صور الغرف V2 · 2 × 2<input name="roomPhotos" dir="ltr" required value="<?= escape($cfg['roomPhotos']) ?>"></label>
            <label>خلفية V2<input name="background" dir="ltr" required value="<?= escape($cfg['background']) ?>"></label>
            <?php if (!isset(hosting()['version'])): ?>
            <label>الواجهة الافتراضية<select name="version">
                <?php foreach (['v1'=>'V1 · الكلاسيكية','v2'=>'V2 · الصالون'] as $id=>$title): ?>
                <option value="<?= $id ?>" <?= $cfg['version']===$id?'selected':'' ?>><?= $title ?></option>
                <?php endforeach ?>
            </select></label>
            <?php else: ?><input type="hidden" name="version" value="<?= $cfg['version'] ?>"><?php endif ?>
            <label>عدد الفيديوهات المختارة لكل قناة<input type="number" min="1" max="60" name="featured" value="<?= $cfg['featured'] ?>"></label>
            <?php foreach ([1,2] as $n): ?>
            <label>لون V<?= $n ?><input name="accent<?= $n ?>" type="color" value="<?= escape($cfg['accent'.$n]) ?>"></label>
            <?php endforeach ?>
        </div>
        <?php foreach (['switcher'=>'السماح بالتبديل بين الواجهتين','classic'=>'عرض التلفاز الكلاسيكي','showPreview'=>'معاينة القنوات قبل تسجيل الدخول'] as $id=>$label): ?>
        <label class="check"><input type="checkbox" name="<?= $id ?>" <?= $cfg[$id]?'checked':'' ?>><?= $label ?></label>
        <?php endforeach ?>
        <label>رسائل الإدارة · رسالة في كل سطر<textarea rows="3" name="news" maxlength="2000"><?= escape($cfg['news']) ?></textarea></label>
    </section>
    <section class="card stack">
        <h2>الدخول والتسعير</h2>
        <label>نظام الوصول<select name="access">
            <?php foreach (['public'=>'مجاني دون حساب','free'=>'تسجيل مجاني دون مفتاح','key'=>'بدعوة · مفتاح من الإدارة','paid'=>'مدفوع · تفعيل يدوي بمفتاح'] as $id=>$label): ?>
            <option value="<?= $id ?>" <?= $id===$cfg['access']?'selected':'' ?>><?= $label ?></option>
            <?php endforeach ?>
        </select></label>
        <div class="two-cards">
            <label>السعر<input type="number" step="0.01" min="0" name="price" required value="<?= escape($cfg['price']) ?>"></label>
            <label>رمز العملة<input name="currency" dir="ltr" maxlength="3" required value="<?= escape($cfg['currency']) ?>"></label>
        </div>
        <p class="muted">السعر يظهر فقط في الوضع المدفوع. بعد التأكد من الدفع، أنشئ مفتاحًا من صفحة مفاتيح الدخول.</p>
        <label>رقم واتساب الدولي · اتركه فارغًا لإخفاء الرابط<input name="phone" dir="ltr" value="<?= escape($cfg['phone']) ?>"></label>
        <label>رسالة واتساب<input name="message" maxlength="360" value="<?= escape($cfg['message']) ?>"></label>
        <label>تعليمات استرجاع الحساب<input name="help" maxlength="360" value="<?= escape($cfg['help']) ?>"></label>
    </section>
    <section class="card stack">
        <h2>روابط محلية إضافية</h2>
        <p class="muted">مسار نسبي داخل المنصة. المجلد الحالي يحدد عنوان الموقع تلقائياً.</p>
        <?php foreach (array_merge($cfg['links'],[['title'=>'','url'=>'']]) as $i=>$link): ?>
        <div class="two-cards">
            <label>العنوان<input name="links[<?= $i ?>][title]" maxlength="40" value="<?= escape($link['title']) ?>"></label>
            <label>المسار<input name="links[<?= $i ?>][url]" dir="ltr" placeholder="./v2" value="<?= escape($link['url']) ?>"></label>
        </div>
        <?php endforeach ?>
    </section>
    <button class="save" name="action" value="cms">حفظ الإعدادات</button>
</form>
