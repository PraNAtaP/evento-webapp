<?php

use App\Http\Controllers\Api\AdminAccountController;
use App\Http\Controllers\Api\AdminActionItemController;
use App\Http\Controllers\Api\AdminCalendarBookingController;
use App\Http\Controllers\Api\AdminClientController;
use App\Http\Controllers\Api\AdminEventOrderController;
use App\Http\Controllers\Api\AdminNotificationController;
use App\Http\Controllers\Api\AdminVendorController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\CancellationRequestController;
use App\Http\Controllers\Api\ClientEventController;
use App\Http\Controllers\Api\CustomerRegistrationController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\EventCategoryController;
use App\Http\Controllers\Api\EventDiscussionController;
use App\Http\Controllers\Api\EventInspectorController;
use App\Http\Controllers\Api\EventOperationsController;
use App\Http\Controllers\Api\EventSummaryController;
use App\Http\Controllers\Api\EventVendorController;
use App\Http\Controllers\Api\ForgotPasswordController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\KanbanController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ProgressApprovalController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\VendorCatalogController;
use App\Http\Controllers\Api\VendorController;
use App\Http\Controllers\Api\VendorJobController;
use App\Http\Controllers\Api\VendorPackageController;
use App\Http\Controllers\Api\VendorProgressController;
use App\Http\Controllers\Api\VendorRegistrationController;
use App\Http\Controllers\SeasonController;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\EnsureApprovedVendor;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1,login')->name('api.login');
Route::post('/register', [CustomerRegistrationController::class, 'register'])->name('api.register');
Route::post('/register/client', [CustomerRegistrationController::class, 'register'])->name('api.register.client');
Route::post('/register/vendor', [VendorRegistrationController::class, 'register'])->name('api.register.vendor');

// Lupa Password & Reset Password
Route::post('/forgot-password', [ForgotPasswordController::class, 'sendResetLinkEmail'])
    ->middleware('throttle:5,1')
    ->name('api.password.email');
Route::post('/reset-password', [ForgotPasswordController::class, 'reset'])
    ->middleware('throttle:5,1')
    ->name('api.password.update');

// Verifikasi Email
Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->name('api.verification.verify');
Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
    ->middleware('throttle:6,1')
    ->name('api.verification.send');

Route::middleware(['auth:sanctum', EnsureActiveAccount::class])->group(function () {
    Route::get('/email/verification-status', [EmailVerificationController::class, 'status'])
        ->name('api.verification.status');
    Route::get('/user', [AuthController::class, 'me'])->name('api.me');
    Route::post('/logout', [AuthController::class, 'logout'])->name('api.logout');

    // Modul Profil Pengguna & Ganti Password
    Route::get('/profile', [ProfileController::class, 'show'])->name('api.profile.show');
    Route::post('/profile', [ProfileController::class, 'update'])->name('api.profile.update');
    Route::post('/profile/change-password', [ProfileController::class, 'changePassword'])->name('api.profile.change-password');

    // Modul Diskusi & Catatan Acara (Thread Chat Klien - EO)
    Route::get('/events/{event}/discussions', [EventDiscussionController::class, 'index'])->name('api.events.discussions.index');
    Route::post('/events/{event}/discussions', [EventDiscussionController::class, 'store'])->name('api.events.discussions.store');

    Route::get('/reviews/inbox', [ReviewController::class, 'inbox'])->middleware(EnsureApprovedVendor::class);

    // Modul Ulasan & Rating Bintang (Client Review)
    Route::get('/events/{event}/reviews', [ReviewController::class, 'indexForEvent'])->name('api.events.reviews.index');
    Route::post('/events/{event}/reviews', [ReviewController::class, 'store'])->name('api.events.reviews.store');
    Route::get('/vendors/{vendor}/reviews', [ReviewController::class, 'indexForVendor'])->name('api.vendors.reviews.index');

    // Kategori Acara Aktif (dapat dibaca oleh Klien dan EO)
    Route::get('/event-categories', [EventCategoryController::class, 'index'])
        ->name('api.event-categories.index');

    // Widget Musim (perkiraan musim Open-Meteo)
    Route::post('/musim', SeasonController::class)
        ->middleware('throttle:30,1')
        ->name('api.musim');

    // Dashboard Analitik EO
    Route::get('/admin/event-summary', [EventSummaryController::class, 'index'])
        ->name('api.admin.event-summary');

    // Katalog Vendor & Paket (khusus EO)
    Route::middleware('role:eo')->group(function () {
        Route::get('/vendors', [VendorController::class, 'index'])
            ->name('api.vendors.index');
        Route::get('/vendors/{slug}', [VendorController::class, 'show'])
            ->name('api.vendors.show');

        // Review Progress Vendor (EO)
        Route::get('/admin/progress-logs', [ProgressApprovalController::class, 'index'])
            ->name('api.admin.progress-logs.index');
        Route::patch('/admin/progress-logs/{progressLog}/visibility', [ProgressApprovalController::class, 'toggleVisibility'])
            ->name('api.admin.progress-logs.visibility');
    });

    // Modul Master & Operasional EO
    Route::middleware('role:eo')->group(function () {
        Route::get('/admin/event-history', [EventOperationsController::class, 'eventHistory']);
        Route::get('/admin/cash-summary', [EventOperationsController::class, 'cashSummary']);

        // Daftar pekerjaan yang butuh tindakan EO (dashboard)
        Route::get('/admin/action-items', [AdminActionItemController::class, 'index'])
            ->name('api.admin.action-items');

        Route::get('/admin/kanban', [KanbanController::class, 'index'])
            ->name('api.admin.kanban.index');
        Route::patch('/admin/kanban/{event}/move', [KanbanController::class, 'move'])
            ->name('api.admin.kanban.move');

        // Pesanan Acara Masuk (Terima / Tolak Request Klien)
        Route::get('/admin/orders', [AdminEventOrderController::class, 'index'])
            ->name('api.admin.orders.index');
        Route::patch('/admin/orders/{event}/accept', [AdminEventOrderController::class, 'accept'])
            ->name('api.admin.orders.accept');

        // Review Permintaan Pembatalan Acara (EO)
        Route::get('/admin/cancellation-requests', [CancellationRequestController::class, 'index'])
            ->name('api.admin.cancellation-requests.index');
        Route::patch('/admin/cancellation-requests/{event}/approve', [CancellationRequestController::class, 'approve'])
            ->name('api.admin.cancellation-requests.approve');
        Route::patch('/admin/cancellation-requests/{event}/reject', [CancellationRequestController::class, 'reject'])
            ->name('api.admin.cancellation-requests.reject');
        Route::patch('/admin/orders/{event}/reject', [AdminEventOrderController::class, 'reject'])
            ->name('api.admin.orders.reject');

        // Smart Calendar EO (Manual Booking & Read-Only Tanggal Terisi)
        Route::get('/admin/smart-calendar', [AdminCalendarBookingController::class, 'index'])
            ->name('api.admin.smart-calendar.index');
        Route::post('/admin/smart-calendar/bookings', [AdminCalendarBookingController::class, 'store'])
            ->name('api.admin.smart-calendar.store');

        // Master Data Kategori Acara (EO CRUD)
        Route::get('/admin/event-categories', [EventCategoryController::class, 'adminIndex'])
            ->name('api.admin.event-categories.index');
        Route::post('/admin/event-categories', [EventCategoryController::class, 'store'])
            ->name('api.admin.event-categories.store');
        Route::get('/admin/event-categories/{eventCategory}', [EventCategoryController::class, 'show'])
            ->name('api.admin.event-categories.show');
        Route::put('/admin/event-categories/{eventCategory}', [EventCategoryController::class, 'update'])
            ->name('api.admin.event-categories.update');
        Route::delete('/admin/event-categories/{eventCategory}', [EventCategoryController::class, 'destroy'])
            ->name('api.admin.event-categories.destroy');

        // Manajemen Akun Admin EO (CRUD)
        Route::get('/admin/admins', [AdminAccountController::class, 'index'])
            ->name('api.admin.admins.index');
        Route::post('/admin/admins', [AdminAccountController::class, 'store'])
            ->name('api.admin.admins.store');
        Route::get('/admin/admins/{user}', [AdminAccountController::class, 'show'])
            ->name('api.admin.admins.show');
        Route::put('/admin/admins/{user}', [AdminAccountController::class, 'update'])
            ->name('api.admin.admins.update');
        Route::delete('/admin/admins/{user}', [AdminAccountController::class, 'destroy'])
            ->name('api.admin.admins.destroy');

        // Manajemen Akun Client (EO)
        Route::get('/admin/clients', [AdminClientController::class, 'index'])
            ->name('api.admin.clients.index');

        // Daftar Client yang sudah dihapus sementara
        Route::get('/admin/clients/deleted', [AdminClientController::class, 'deletedIndex'])
            ->name('api.admin.clients.deleted');

        // Memulihkan akun Client maksimal 14 hari sejak dihapus
        Route::post('/admin/clients/{id}/restore', [AdminClientController::class, 'restore'])
            ->name('api.admin.clients.restore');

        Route::get('/admin/clients/{user}', [AdminClientController::class, 'show'])
            ->name('api.admin.clients.show');
        Route::put('/admin/clients/{user}', [AdminClientController::class, 'update'])
            ->name('api.admin.clients.update');
        Route::delete('/admin/clients/{user}', [AdminClientController::class, 'destroy'])
            ->name('api.admin.clients.destroy');

        // Manajemen & Review Pendaftaran Vendor (EO)
        Route::get('/admin/vendors', [AdminVendorController::class, 'index'])
            ->name('api.admin.vendors.index');
        Route::get('/admin/vendors/{vendor}', [AdminVendorController::class, 'show'])
            ->name('api.admin.vendors.show');
        Route::patch('/admin/vendors/{vendor}/approve', [AdminVendorController::class, 'approve'])
            ->name('api.admin.vendors.approve');
        Route::patch('/admin/vendors/{vendor}/reject', [AdminVendorController::class, 'reject'])
            ->name('api.admin.vendors.reject');

        // Board Inspector (detail event, reschedule, biaya jasa EO, dan pembatalan acara oleh EO)
        Route::get('/events/{event}', [EventInspectorController::class, 'show'])
            ->name('api.events.show');
        Route::patch('/events/{event}/reschedule', [EventInspectorController::class, 'reschedule'])
            ->name('api.events.reschedule');
        Route::patch('/events/{event}/eo-fee', [EventInspectorController::class, 'updateEoFee'])
            ->name('api.events.eo-fee.update');
        Route::post('/events/{event}/cancel', [EventInspectorController::class, 'cancel'])
            ->name('api.events.cancel');

        // Section Vendor di Board Inspector
        Route::get('/events/{event}/vendor-catalog', [VendorCatalogController::class, 'index'])
            ->name('api.events.vendor-catalog.index');
        Route::get('/events/{event}/vendor-catalog/{vendor}/packages', [VendorCatalogController::class, 'packages'])
            ->name('api.events.vendor-catalog.packages');
        Route::post('/events/{event}/vendors', [EventVendorController::class, 'store'])
            ->name('api.events.vendors.store');
        Route::delete('/events/{event}/vendors/{assignment}', [EventVendorController::class, 'destroy'])
            ->name('api.events.vendors.destroy');
        Route::post('/events/{event}/send-quotation', [EventVendorController::class, 'sendQuotation'])
            ->name('api.events.send-quotation');

        // Pencairan Honorarium Vendor oleh EO (Payout / Settlement)
        Route::post('/admin/vendor-assignments/{assignment}/payout', [InvoiceController::class, 'disburseVendorPayout'])
            ->name('api.admin.vendor-assignments.payout');

        // Kotak Masuk Notifikasi Admin EO (Web Notification Center)
        Route::get('/admin/notifications', [AdminNotificationController::class, 'index'])
            ->name('api.admin.notifications.index');
        Route::patch('/admin/notifications/{id}/read', [AdminNotificationController::class, 'markAsRead'])
            ->name('api.admin.notifications.read');
        Route::post('/admin/notifications/mark-all-read', [AdminNotificationController::class, 'markAllRead'])
            ->name('api.admin.notifications.mark-all-read');
        Route::delete('/admin/notifications/{id}', [AdminNotificationController::class, 'destroy'])
            ->name('api.admin.notifications.destroy');
    });

    // Booking Acara (Modul Klien - Dian)
    Route::get('/eo-contact', [BookingController::class, 'eoContact'])
        ->name('api.eo-contact');
    Route::get('/bookings/booked-dates', [BookingController::class, 'bookedDates'])
        ->name('api.bookings.booked-dates');
    Route::post('/bookings', [BookingController::class, 'store'])
        ->middleware(['role:client', 'verified'])
        ->name('api.bookings.store');

    // Event & Review Penawaran (Modul Klien)
    Route::middleware('role:client')->group(function () {
        Route::get('/client/events', [ClientEventController::class, 'index'])
            ->name('api.client.events.index');
        Route::get('/client/events/{event}', [ClientEventController::class, 'show'])
            ->name('api.client.events.show');

        // Aksi perubahan status / transaksi (Wajib Email Terverifikasi)
        Route::middleware('verified')->group(function () {
            Route::post('/client/events/{event}/approve-quotation', [ClientEventController::class, 'approveQuotation'])
                ->name('api.client.events.approve-quotation');
            Route::post('/client/events/{event}/request-revision', [ClientEventController::class, 'requestRevision'])
                ->name('api.client.events.request-revision');

            // Permintaan Pembatalan Acara (Klien)
            Route::get('/client/events/{event}/cancellation-request/policy', [CancellationRequestController::class, 'policy'])
                ->name('api.client.events.cancellation-request.policy');
            Route::post('/client/events/{event}/cancellation-request', [CancellationRequestController::class, 'request'])
                ->name('api.client.events.cancellation-request.store');
            Route::delete('/client/events/{event}/cancellation-request', [CancellationRequestController::class, 'withdraw'])
                ->name('api.client.events.cancellation-request.withdraw');
        });
    });

    // Modul Vendor Packages (Agnes)
    Route::middleware(EnsureApprovedVendor::class)->group(function () {
        Route::get('/vendor/packages', [VendorPackageController::class, 'index'])
            ->name('api.vendor.packages.index');
        Route::post('/vendor/packages', [VendorPackageController::class, 'store'])
            ->name('api.vendor.packages.store');
        Route::put('/vendor/packages/{vendorPackage}', [VendorPackageController::class, 'update'])
            ->name('api.vendor.packages.update');
        Route::delete('/vendor/packages/{vendorPackage}', [VendorPackageController::class, 'destroy'])
            ->name('api.vendor.packages.destroy');
    });

    // Modul Vendor Job Response (Agnes)
    Route::middleware(['role:vendor', EnsureApprovedVendor::class])->group(function () {
        Route::get('/vendor/job-offers', [VendorJobController::class, 'index'])
            ->name('api.vendor.job-offers.index');

        Route::patch('/vendor/job-offers/{assignment}/response', [VendorJobController::class, 'respond'])
            ->name('api.vendor.job-offers.respond');
    });

    // Modul Vendor Progress Update (Agnes)
    Route::middleware(['role:vendor', EnsureApprovedVendor::class])->group(function () {
        Route::get('/vendor/job-history', [EventOperationsController::class, 'vendorHistory']);
        Route::get('/vendor/active-jobs', [VendorProgressController::class, 'index'])
            ->name('api.vendor.active-jobs.index');

        Route::post('/vendor/active-jobs/{assignment}/progress', [VendorProgressController::class, 'store'])
            ->name('api.vendor.active-jobs.progress.store');

        Route::put('/vendor/bank-account', [InvoiceController::class, 'updateVendorBankAccount'])
            ->name('api.vendor.bank-account.update');
    });

    // Modul Payment Tracking (Nety)
    Route::get('/payments', [PaymentController::class, 'index'])
        ->name('api.payments.index');
    Route::post('/payments/{payment}/proof', [PaymentController::class, 'uploadProof'])
        ->name('api.payments.upload-proof');
    Route::patch('/payments/{payment}/verify', [PaymentController::class, 'verify'])
        ->name('api.payments.verify');

    // Modul Dokumen Invoice & Kuitansi / Nota Pembayaran Resmi (Klien, EO, & Vendor)
    Route::get('/payments/{payment}/invoice', [InvoiceController::class, 'clientInvoice'])
        ->name('api.payments.invoice');
    Route::get('/vendor-assignments/{assignment}/invoice', [InvoiceController::class, 'vendorInvoice'])
        ->middleware(['role:vendor,eo', EnsureApprovedVendor::class])
        ->name('api.vendor-assignments.invoice');
});
