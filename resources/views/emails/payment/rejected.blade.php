<x-mail::message>
# Bukti pembayaran perlu diunggah ulang

Tim EO menolak bukti pembayaran {{ $payment->payment_type === 'dp' ? 'uang muka (DP)' : 'pelunasan' }}
untuk acara **{{ $payment->event->event_name }}**.

<p><strong>Catatan dari EO</strong><br>{{ $payment->rejection_note }}</p>

Buka halaman pembayaran dan unggah kembali bukti transfer yang sesuai dengan catatan EO.

<x-mail::button :url="url('/client/payments')">
Buka Pembayaran
</x-mail::button>

Tim EVENTO
</x-mail::message>
