@extends('emails.layout', [
    'title' => 'Bukti pembayaran perlu diunggah ulang',
    'actionUrl' => url('/client/payments'),
    'actionLabel' => 'Buka Pembayaran',
])

@section('content')
    <p style="margin:0 0 16px;">
        Tim EO menolak bukti pembayaran {{ $payment->payment_type === 'dp' ? 'uang muka (DP)' : 'pelunasan' }}
        untuk acara <strong>{{ $payment->event->event_name }}</strong>.
    </p>
    <div style="background-color:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:14px 16px;">
        <strong>Catatan dari EO</strong>
        <p style="margin:4px 0 0;white-space:pre-line;">{{ $payment->rejection_note }}</p>
    </div>
    <p style="margin:16px 0;">Buka halaman pembayaran dan unggah kembali bukti transfer yang sesuai dengan catatan EO.</p>
@endsection
