<?php

/**
 * Admin access — single source of truth.
 *
 * Only the email(s) listed here can pass the EnsureAdmin middleware. The
 * `is_admin` flag on a User document is treated as belt-and-braces: an
 * email must match AND the flag must be true. The check is intentionally
 * narrow — the platform brief calls out exactly one admin.
 */
return [
    /**
     * Whitelist of email addresses allowed into /api/admin/*.
     * Override in .env with ADMIN_EMAILS="a@x.com,b@x.com" if you ever
     * need to widen access. Matching is case-insensitive.
     */
    'emails' => array_filter(array_map('trim', explode(',', env(
        'ADMIN_EMAILS',
        'cookbook016002@gmail.com'
    )))),
];
