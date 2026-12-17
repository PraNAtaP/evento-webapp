<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} - EVENTO</title>
</head>
<body style="margin:0;background-color:#FAF6F0;color:#2F3931;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF6F0;">
        <tr>
            <td align="center" style="padding:24px 12px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E8E2D7;border-radius:20px;overflow:hidden;">
                    <tr>
                        <td align="center" bgcolor="#657166" style="padding:24px;color:#FFFFFF;">
                            @php
                                $logoPath = public_path('logo.png');
                                $logoSrc = isset($message) && file_exists($logoPath)
                                    ? $message->embed($logoPath)
                                    : asset('logo.png');
                            @endphp
                            <img src="{{ $logoSrc }}" alt="EVENTO" height="28" style="display:inline-block;height:28px;background-color:#FFFFFF;padding:8px 16px;border-radius:12px;">
                            <p style="margin:10px 0 0;font-size:18px;font-weight:bold;">EVENTO PLATFORM</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px;font-size:14px;line-height:1.6;">
                            <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;">{{ $title }}</h1>
                            @yield('content')
                            <table role="presentation" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td bgcolor="#657166" style="border-radius:10px;">
                                        <a href="{{ $actionUrl }}" style="display:inline-block;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:11px 18px;">{{ $actionLabel }}</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" bgcolor="#FAF6F0" style="padding:16px;font-size:12px;color:#556056;border-top:1px solid #E8E2D7;">
                            Email ini dikirim otomatis oleh EVENTO.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
