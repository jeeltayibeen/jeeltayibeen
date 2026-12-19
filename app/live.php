<?php
declare(strict_types=1);

function broadcastGrid(): array
{
    static $grid;
    if (isset($grid)) return $grid;
    $path = hosting()['live_grid'] ?? privateStorage() . '/tv-live-grid.json';
    if (!is_file($path)) $path = __DIR__ . '/live-grid.json';
    $grid = is_file($path) ? json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR) : [];
    $timings = [];
    foreach ($grid['channels'] ?? [] as $items) {
        foreach ($items as $item) $timings[$item['key']] = $item;
    }
    $grid['channels'] = [];
    foreach (videoCatalogue() as $video) {
        $entry = $timings[$video['key']] ?? [];
        $ms = $video['duration_ms'] ?: (($entry['size']??0)===$video['size'] ? $entry['ms'] : 0);
        if ($ms > 0) $grid['channels'][$video['channel']][] = [
            'key'=>$video['key'], 'ms'=>$ms, 'title'=>$video['title'],
        ];
    }
    return $grid;
}

function broadcastTime(): int
{
    return (int) floor(microtime(true) * 1000);
}
