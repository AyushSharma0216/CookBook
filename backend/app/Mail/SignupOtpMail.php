<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * 6-digit OTP sent during signup so we can verify the user owns the
 * email address before letting them set a password.
 */
class SignupOtpMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $code,
        public string $username,
        public int $ttlMinutes = 10,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Your CookBook verification code: {$this->code}",
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.signup-otp');
    }
}
