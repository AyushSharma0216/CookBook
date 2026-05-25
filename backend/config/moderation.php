<?php

return [

    'admin_usernames' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('MODERATOR_USERNAMES', ''))
    ))),

    'hide_threshold'   => (int) env('MODERATION_HIDE_THRESHOLD', 5),
    'review_threshold' => (int) env('MODERATION_REVIEW_THRESHOLD', 10),

    'report_rate_limit' => (int) env('MODERATION_REPORTS_PER_HOUR', 8),

    'reasons' => [
        'incorrect',
        'harmful_unsafe',
        'spam',
        'offensive',
        'copyright',
        'fake_misleading',
        'incomplete',
        'other',
    ],
];
