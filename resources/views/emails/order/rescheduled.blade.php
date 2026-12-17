<x-mail::message>
# Jadwal acara berubah

Tim EO memperbarui jadwal acara **{{ $eventName }}**.

- **Jadwal sebelumnya** {{ $previousSchedule }}
- **Jadwal baru** {{ $newSchedule }}

Gunakan jadwal baru saat menyiapkan acara. Anda bisa melihat rincian acara di EVENTO.

<x-mail::button :url="$portalUrl">
Buka EVENTO
</x-mail::button>

Tim EVENTO
</x-mail::message>
