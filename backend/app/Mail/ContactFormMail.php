<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * "Someone submitted the contact form" email — delivered to the
 * inbox configured in CONTACT_TO_ADDRESS.
 *
 * Reply-To is set to the submitter so admins can just hit Reply in
 * Gmail and answer directly.
 */
class ContactFormMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $name,
        public string $fromEmail,
        public string $topic,
        public string $messageBody,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[CookBook contact] {$this->topic} — {$this->name}",
            replyTo: [
                new \Illuminate\Mail\Mailables\Address($this->fromEmail, $this->name),
            ],
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.contact');
    }
}
