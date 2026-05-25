<?php

namespace App\Console\Commands;

use App\Models\Story;
use Carbon\Carbon;
use Illuminate\Console\Command;

/**
 * Debug helper: prints every story currently in MongoDB.
 *
 *   php artisan stories:list
 *
 * Useful when "I posted a story but it's not showing" — this tells you
 * whether the document actually exists, how old it is, and whether the
 * date fields are stored as proper BSON dates or strings.
 */
class StoriesList extends Command
{
    protected $signature = 'stories:list';
    protected $description = 'List every story document in MongoDB with key fields for diagnosis';

    public function handle(): int
    {
        $stories = Story::orderBy('created_at', 'desc')->limit(50)->get();

        if ($stories->isEmpty()) {
            $this->warn('No stories in the database.');
            return self::SUCCESS;
        }

        $this->info("Found {$stories->count()} story document(s):");
        $this->line('');

        foreach ($stories as $s) {
            $createdAt  = $s->getRawOriginal('created_at');
            $expiresAt  = $s->getRawOriginal('expires_at');
            $ageMinutes = $s->created_at
                ? Carbon::parse($s->created_at)->diffInMinutes(Carbon::now())
                : null;

            $this->line('───────────────────────────────────────────────────');
            $this->line("id            : {$s->getKey()}");
            $this->line("user_id       : {$s->user_id}");
            $this->line("author        : @{$s->author_username}");
            $this->line("media_type    : {$s->media_type}");
            $this->line('caption       : ' . ($s->caption ?? '—'));
            $this->line('created_at    : ' . $this->describeDate($createdAt));
            $this->line('expires_at    : ' . $this->describeDate($expiresAt));
            if ($ageMinutes !== null) {
                $fresh = $ageMinutes < 24 * 60 ? '✓ within 24h' : '✗ EXPIRED';
                $this->line("age           : {$ageMinutes} min  ({$fresh})");
            }
            $this->line('viewers_count : ' . count($s->viewers ?? []));
        }

        $this->line('───────────────────────────────────────────────────');
        $this->line('');
        $this->info('Stories whose age is "within 24h" should appear on /home for their author + followers.');
        return self::SUCCESS;
    }

    protected function describeDate($v): string
    {
        if ($v === null) return '(null)';
        if (is_string($v)) return "'{$v}' [type: string — BAD, the aggregation can't compare this]";
        if ($v instanceof \MongoDB\BSON\UTCDateTime) {
            return $v->toDateTime()->format('Y-m-d H:i:s') . ' UTC  [type: BSON UTCDateTime — good]';
        }
        if ($v instanceof \DateTimeInterface) {
            return $v->format('Y-m-d H:i:s') . ' [type: ' . get_class($v) . ']';
        }
        return '[type: ' . get_debug_type($v) . '] ' . print_r($v, true);
    }
}
