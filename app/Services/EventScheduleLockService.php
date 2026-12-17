<?php

namespace App\Services;

use App\Models\Event;
use Carbon\Carbon;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class EventScheduleLockService
{
    /**
     * Kunci advisory PostgreSQL khusus operasi penjadwalan acara (booking & reschedule)
     * agar dua request bersamaan tidak bisa lolos pengecekan konflik tanggal (TOCTOU).
     */
    private const SCHEDULE_ADVISORY_LOCK_KEY = 2026121701;

    /**
     * Mengambil kunci penjadwalan pada transaksi aktif (PostgreSQL advisory xact lock).
     */
    public function acquireTransactionLock(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::selectOne('SELECT pg_advisory_xact_lock(?)', [self::SCHEDULE_ADVISORY_LOCK_KEY]);
        }
    }

    /**
     * Memeriksa apakah rentang tanggal [startDate, endDate] bentrok dengan acara aktif lain.
     */
    public function hasScheduleConflict(string $startDate, ?string $endDate = null, ?int $ignoreEventId = null): bool
    {
        $normalizedStart = Carbon::parse($startDate)->format('Y-m-d');
        $normalizedEnd = $endDate ? Carbon::parse($endDate)->format('Y-m-d') : $normalizedStart;

        return Event::query()
            ->when($ignoreEventId !== null, fn ($query) => $query->where('id', '!=', $ignoreEventId))
            ->whereNotIn('kanban_status', ['rejected', 'cancelled'])
            ->where(function ($query) use ($normalizedStart, $normalizedEnd) {
                $query->where('event_date', '<=', $normalizedEnd)
                    ->where(function ($sub) use ($normalizedStart) {
                        $sub->where(function ($q1) use ($normalizedStart) {
                            $q1->whereNotNull('end_date')
                                ->where('end_date', '>=', $normalizedStart);
                        })->orWhere(function ($q2) use ($normalizedStart) {
                            $q2->whereNull('end_date')
                                ->where('event_date', '>=', $normalizedStart);
                        });
                    });
            })
            ->exists();
    }

    /**
     * Menjalankan aksi penjadwalan secara atomik dengan kunci dan re-validasi konflik tanggal.
     *
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     *
     * @throws ValidationException
     */
    public function runWithScheduleLock(
        string $startDate,
        ?string $endDate,
        Closure $callback,
        string $conflictMessage = 'Tanggal sudah terisi',
        ?int $ignoreEventId = null,
    ): mixed {
        return DB::transaction(function () use ($startDate, $endDate, $callback, $conflictMessage, $ignoreEventId) {
            $this->acquireTransactionLock();

            if ($this->hasScheduleConflict($startDate, $endDate, $ignoreEventId)) {
                throw ValidationException::withMessages([
                    'event_date' => [$conflictMessage],
                ]);
            }

            return $callback();
        });
    }
}
