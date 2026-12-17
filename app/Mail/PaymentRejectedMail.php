<?php

namespace App\Mail;

use App\Models\Payment;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PaymentRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Payment $payment) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Bukti Pembayaran Acara {$this->payment->event->event_name} Ditolak - EVENTO",
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.payment.rejected',
        );
    }
}
