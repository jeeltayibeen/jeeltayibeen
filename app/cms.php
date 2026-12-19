<?php
declare(strict_types=1);

const CMS_BUILD = '20261219.10';

// Settings shared by both themes. File paths are resolved locally, never fetched.
function defaults(): array
{
    return [
        'version' => hosting()['version'] ?? 'v1', 'site_name' => siteName(), 'tagline' => 'اختر الغرفة التي تريد الدخول إليها',
        'logo' => 'logo.png', 'access' => tvIsPublic() ? 'public' : 'key',
        'price' => setting('key_price_usd', '12'), 'currency' => 'USD',
        'phone' => '', 'message' => 'السلام عليكم، أود الحصول على مفتاح التفعيل.',
        'help' => 'تواصل مع الإدارة للحصول على مفتاح الاستعادة.',
        'featured' => 4, 'accent1' => '#ffcb66', 'accent2' => '#f1bf80',
        'tvFrame' => 'assets/scene/tv.webp', 'roomPhotos' => 'assets/scene/rooms.webp',
        'background' => 'magazine-assets/room-morning.webp',
        'news' => implode("\n", json_decode(setting('announcements', '[]'), true) ?: []),
        'showPreview' => true, 'switcher' => true, 'classic' => true,
        'labels' => ['video'=>'الفيديوهات','magazines'=>'المجلات','games'=>'الأقراص المدمجة','karaoke'=>'الكاريوكي'],
        'roomTitle' => 'غرف جيل الطيبين', 'enter'=>'دخول الغرفة', 'tvLabel'=>'التلفاز',
        'descriptions'=>[
            'tv'=>'عُد إلى زمن القنوات والذكريات الجميلة',
            'karaoke'=>'غنِّ أجمل شارات الطفولة واستعد ذكرياتك',
            'magazines'=>'اقرأ مجلات سبيستون واستعد ذكريات الصباح',
            'games'=>'استكشف أقراص الطفولة وألعاب الكمبيوتر والأغاني القديمة',
        ],
        'disabled' => [], 'channels' => [], 'library' => [], 'links' => [],
    ];
}

function cms(): array
{
    $config = array_replace(defaults(), json_decode(setting('cms', '{}'), true) ?: []);
    if (!isset($config['copyVersion'])) {
        if ($config['tagline'] === 'ذكريات الطفولة في مكان واحد') $config['tagline'] = defaults()['tagline'];
        if ($config['labels']['games'] === 'الألعاب') $config['labels']['games'] = defaults()['labels']['games'];
        if ($config['descriptions']['games'] === 'استكشف أقراص الطفولة وألعاب الكمبيوتر') $config['descriptions']['games'] = defaults()['descriptions']['games'];
    }
    $config['copyVersion']=2;
    if (isset(hosting()['version'])) $config['version'] = hosting()['version'];
    return $config;
}

function channels(array $config, bool $all = false): array
{
    $result = [];
    foreach (CHANNELS as $id => $channel) {
        $entry = ($config['channels'][$id] ?? []) + $channel + [
            'logo' => $id.'.png', 'rank' => count($result)+1, 'enabled' => true,
        ];
        if ($all || $entry['enabled']) $result[$id] = $entry;
    }
    uasort($result, static fn($a, $b) => $a['rank'] <=> $b['rank']);
    return $result;
}

function library(array $config, string $kind, bool $all = false): array
{
    if (!in_array($kind, ['magazines','games','karaoke'], true)) return [];
    $books = $kind === 'magazines';
    $root = privateStorage().'/'.$kind;
    $song = $kind === 'karaoke';
    $result = [];
    $entries = glob($root.($books ? '/*.pdf' : ($song ? '/*.json' : '/*/index.html'))) ?: [];
    if ($kind === 'games' && is_file($root.'/nes/games.json')) $entries[] = $root.'/nes/games.json';
    foreach ($entries as $file) {
        $id = $books ? basename($file,'.pdf') : ($song ? basename($file,'.json') : basename(dirname($file)));
        if (!preg_match('/^[a-zA-Z0-9_-]+$/D',$id) || is_link($file) || is_link(dirname($file))) continue;
        if ($song && !is_file("$root/$id.mp4")) continue;
        $title = match (true) {
            $song => json_decode(file_get_contents($file),true)['title'] ?? $id,
            $id === 'nes' => 'Super Game VCD',
            $id === 'orbit' => 'لعبة شعار سبيستون',
            str_starts_with($id,'spacetoon-') => 'سبيستون · العدد '.(int)substr($id,10),
            str_starts_with($id,'fatayat-') => 'سبيستون فتيات · العدد '.(int)substr($id,8),
            default => str_replace(['-','_'],' ',$id),
        };
        $cover = ($books || $song) ? "$root/$id.jpg" : "$root/$id/og-image.jpg";
        $entry = ($config['library'][$kind][$id] ?? []) + [
            'title'=>$title, 'rank'=>count($result)+1, 'enabled'=>true,
        ];
        $entry['cover'] = is_file($cover) && !is_link($cover);
        if ($all || $entry['enabled']) $result[$id] = $entry;
    }
    uasort($result, static fn($a,$b) => $a['rank'] <=> $b['rank']);
    return $result;
}

function activeSection(array $config, string $section): bool
{
    return isset($config['labels'][$section]) && !in_array($section,$config['disabled'],true);
}

function contact(array $config): string
{
    return $config['phone'] === '' ? '' : 'https://wa.me/'.$config['phone'].'?text='.rawurlencode($config['message']);
}

function cmsText(mixed $input, int $max, bool $required = false): string
{
    $value = is_string($input) ? trim($input) : '';
    if (mb_strlen($value) > $max || ($required && $value === '')) throw new DomainException('تحقق من النصوص المطلوبة وطولها.');
    return $value;
}

function localImage(mixed $path): string
{
    $path = cmsText($path, 180, true);
    if (!preg_match('~^(?:(?:assets|magazine-assets|time-machine)/[a-z0-9_/-]*)?[a-z0-9_-]+\.(png|jpe?g|webp)$~iD', $path)
        || !is_file(PROJECT.'/'.$path)) throw new DomainException('اختر صورة محلية موجودة في الموقع.');
    return $path;
}

function saveCms(string $section, array $post): void
{
    $cfg = cms();
    if ($section === 'site') {
        foreach (['version'=>['v1','v2'], 'access'=>['public','free','key','paid']] as $field=>$allowed) {
            if (!in_array($post[$field] ?? '',$allowed,true)) throw new DomainException('خيار غير صالح.');
            $cfg[$field] = $post[$field];
        }
        foreach (['site_name'=>72,'tagline'=>150,'message'=>360,'help'=>360,'news'=>2000] as $field=>$limit) {
            $cfg[$field] = cmsText($post[$field] ?? '',$limit,$field === 'site_name');
        }
        $cfg['phone'] = preg_replace('/[ +()-]/','',cmsText($post['phone'] ?? '',32));
        if ($cfg['phone'] !== '' && !preg_match('/^[1-9][0-9]{6,14}$/D',$cfg['phone'])) throw new DomainException('اكتب الرقم مع رمز الدولة.');
        $cfg['price'] = str_replace(',','.',cmsText($post['price'] ?? '',12));
        $cfg['currency'] = strtoupper(cmsText($post['currency'] ?? '',3));
        if (!preg_match('/^[A-Z]{3}$/D',$cfg['currency']) || !preg_match('/^\d{1,8}(?:\.\d{1,2})?$/D',$cfg['price'])
            || ($cfg['access']==='paid' && (float)$cfg['price']<=0)) throw new DomainException('تحقق من السعر ورمز العملة.');
        foreach (['accent1','accent2'] as $field) {
            $cfg[$field] = cmsText($post[$field] ?? '',7);
            if (!preg_match('/^#[a-f0-9]{6}$/iD',$cfg[$field])) throw new DomainException('لون غير صالح.');
        }
        foreach (['showPreview','switcher','classic'] as $field) $cfg[$field] = isset($post[$field]);
        foreach (['logo','background','tvFrame','roomPhotos'] as $field) {
            $cfg[$field] = localImage($post[$field] ?? $cfg[$field]);
        }
        $cfg['featured'] = max(1,min(60,(int)($post['featured'] ?? 4)));
        $cfg['links'] = [];
        foreach ($post['links'] ?? [] as $link) {
            $url = cmsText($link['url'] ?? '',180);
            if ($url === '') continue;
            if (!preg_match('~^(?:\./)?[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*(?:\.(?:html|php)|/)?(?:\?[a-zA-Z0-9_=&-]+)?$~D',$url)) {
                throw new DomainException('استخدم روابط محلية نسبية فقط.');
            }
            $cfg['links'][] = ['url'=>$url, 'title'=>cmsText($link['title']??'',40,true)];
        }
    } elseif ($section === 'content') {
        foreach (['roomTitle','enter','tvLabel'] as $key) $cfg[$key] = cmsText($post[$key]??'',80,true);
        foreach ($cfg['descriptions'] as $key=>$description) {
            $cfg['descriptions'][$key] = cmsText($post['descriptions'][$key]??'',160);
        }
        $cfg['disabled'] = [];
        foreach ($cfg['labels'] as $id=>$label) {
            $cfg['labels'][$id] = cmsText($post['labels'][$id] ?? '',45,true);
            if (!isset($post['visible'][$id])) $cfg['disabled'][] = $id;
        }
        foreach (['channels','magazines','games','karaoke'] as $kind) {
            $items = $kind==='channels' ? channels($cfg,true) : library($cfg,$kind,true);
            foreach ($items as $id=>$item) {
                $input = $post[$kind][$id] ?? null;
                if (!is_array($input)) continue;
                $row = ['rank'=>max(0,(int)($input['rank']??0)), 'enabled'=>isset($input['enabled'])];
                if ($kind==='channels') {
                    $row['label'] = cmsText($input['title']??'',50,true);
                    $row['logo'] = localImage($input['logo']??'');
                    $cfg['channels'][$id] = $row;
                } else {
                    $row['title'] = cmsText($input['title']??'',100,true);
                    $cfg['library'][$kind][$id] = $row;
                }
            }
        }
        if (!channels($cfg)) throw new DomainException('اختر قناة واحدة على الأقل.');
    } else {
        throw new DomainException('قسم غير صالح.');
    }
    $db = database();
    $db->beginTransaction();
    try {
        putSetting('cms',json_encode($cfg,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
        putSetting('tv_access',$cfg['access']==='public'?'public':'account');
        putSetting('site_name',$cfg['site_name']);
        putSetting('announcements',json_encode(preg_split('/\R/u',$cfg['news'],-1,PREG_SPLIT_NO_EMPTY),JSON_THROW_ON_ERROR));
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}
