@extends('emails.layout', [
    'title' => 'Jadwal acara berubah',
    'actionUrl' => $portalUrl,
    'actionLabel' => 'Buka EVENTO',
])

@section('content')
    <p style="margin:0 0 16px;">Tim EO memperbarui jadwal acara <strong>{{ $eventName }}</strong>.</p>
    <table width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF6F0;border:1px solid #E8E2D7;border-radius:12px;">
        <tr>
            <th scope="row" align="left" style="padding:10px 14px;font-weight:normal;">Jadwal sebelumnya</th>
            <td style="padding:10px 14px;">{{ $previousSchedule }}</td>
        </tr>
        <tr>
            <th scope="row" align="left" style="padding:10px 14px;border-top:1px solid #E8E2D7;">Jadwal baru</th>
            <td style="padding:10px 14px;border-top:1px solid #E8E2D7;"><strong>{{ $newSchedule }}</strong></td>
        </tr>
    </table>
    <p style="margin:16px 0;">Gunakan jadwal baru saat menyiapkan acara. Rincian acara bisa dilihat di EVENTO.</p>
@endsection
