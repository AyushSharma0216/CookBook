<?php

namespace App\Http\Controllers;

use App\Mail\ContactFormMail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ContactController extends Controller
{
    /**
     * POST /api/contact — send a contact-form submission to the inbox
     * configured in CONTACT_TO_ADDRESS.
     *
     * Defensive layers:
     *  - Honeypot field (`hp`) — bots fill it, humans don't. Silently 200.
     *  - Per-IP rate limit — 5 submissions / hour via Laravel cache.
     *  - Server-side validation mirroring the client validate().
     */
    public function store(Request $request): JsonResponse
    {
        // Honeypot: real humans leave this empty. Pretend it worked so
        // the bot has no signal to retry.
        if (trim((string) $request->input('hp', '')) !== '') {
            return response()->json(['message' => 'Sent.'], 200);
        }

        // Rate limit per IP — 5 messages / hour.
        $ipKey = 'contact:ip:' . md5((string) $request->ip());
        $count = (int) Cache::get($ipKey, 0);
        if ($count >= 5) {
            return response()->json([
                'message' => 'You\'ve sent a lot of messages already — please try again later.',
            ], 429);
        }

        $data = $request->validate([
            'name'    => ['required', 'string', 'min:2', 'max:80'],
            'email'   => ['required', 'email:rfc', 'max:255'],
            'topic'   => ['required', 'string', 'max:40'],
            'message' => ['required', 'string', 'min:12', 'max:4000'],
        ]);

        $to = config('mail.from.address') ?: env('CONTACT_TO_ADDRESS', 'cookbook016002@gmail.com');
        $to = env('CONTACT_TO_ADDRESS', $to);

        try {
            Mail::to($to)->send(new ContactFormMail(
                name:        $data['name'],
                fromEmail:   $data['email'],
                topic:       $data['topic'],
                messageBody: $data['message'],
            ));
        } catch (\Throwable $e) {
            // Don't 500 in the user's face — log it and tell them the
            // mail server is having a moment. Cache key is NOT bumped
            // so a transient SMTP blip doesn't burn their quota.
            Log::error('Contact form mail failed', [
                'error' => $e->getMessage(),
                'name'  => $data['name'],
            ]);
            return response()->json([
                'message' => 'Couldn\'t reach the mail server. Please try again in a minute.',
            ], 502);
        }

        Cache::put($ipKey, $count + 1, now()->addHour());

        return response()->json(['message' => 'Sent.'], 200);
    }
}
