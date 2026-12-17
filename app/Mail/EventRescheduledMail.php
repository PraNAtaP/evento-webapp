<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EventRescheduledMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $eventName,
        public string $previousSchedule,
        public string $newSchedule,
        public string $portalUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Perubahan Jadwal Acara {$this->eventName} - EVENTO",
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.order.rescheduled',
        );
    }
}
