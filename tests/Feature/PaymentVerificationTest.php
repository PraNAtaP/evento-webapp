<?php

namespace Tests\Feature;

use App\Mail\PaymentRejectedMail;
use App\Models\Event;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PaymentVerificationTest extends TestCase
{
    use RefreshDatabase;

    private User $client;

    private User $eo;

    private Payment $dpPayment;

    protected function setUp(): void
    {
        parent::setUp();

        $this->client = User::factory()->client()->create();
        $this->eo = User::factory()->eo()->create();

        $event = Event::factory()->create([
            'client_id' => $this->client->id,
            'kanban_status' => 'awaiting_dp',
        ]);

        $this->dpPayment = Payment::create([
            'event_id' => $event->id,
            'payment_type' => 'dp',
            'nominal' => 5000000,
            'status' => 'unpaid',
        ]);
    }

    public function test_client_can_upload_dp_proof_and_status_becomes_pending_verification(): void
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->image('bukti.jpg');

        $this->actingAs($this->client, 'sanctum')
            ->postJson("/api/payments/{$this->dpPayment->id}/proof", [
                'payment_proof' => $file,
            ])
            ->assertOk()
            ->assertJsonPath('payment.status', 'pending_verification');

        $this->assertDatabaseHas('payments', [
            'id' => $this->dpPayment->id,
            'status' => 'pending_verification',
        ]);
        $this->assertNotNull($this->dpPayment->fresh()->payment_proof_url);
    }

    public function test_eo_can_approve_payment_and_status_becomes_paid(): void
    {
        $this->dpPayment->update(['status' => 'pending_verification']);

        $this->actingAs($this->eo, 'sanctum')
            ->patchJson("/api/payments/{$this->dpPayment->id}/verify", [
                'action' => 'approve',
            ])
            ->assertOk()
            ->assertJsonPath('payment.status', 'paid');

        $this->assertDatabaseHas('payments', [
            'id' => $this->dpPayment->id,
            'status' => 'paid',
            'verified_by' => $this->eo->id,
        ]);
        $this->assertNotNull($this->dpPayment->fresh()->verified_at);
        $this->assertNotNull($this->dpPayment->fresh()->receipt_number);
    }

    public function test_eo_can_reject_payment_with_reason_and_status_becomes_unpaid(): void
    {
        Mail::fake();
        $this->dpPayment->update(['status' => 'pending_verification']);

        $this->actingAs($this->eo, 'sanctum')
            ->patchJson("/api/payments/{$this->dpPayment->id}/verify", [
                'action' => 'reject',
                'rejection_note' => 'Nominal transfer tidak sesuai.',
            ])
            ->assertOk()
            ->assertJsonPath('payment.status', 'unpaid');

        $this->assertDatabaseHas('payments', [
            'id' => $this->dpPayment->id,
            'status' => 'unpaid',
            'rejection_note' => 'Nominal transfer tidak sesuai.',
        ]);

        Mail::assertSent(PaymentRejectedMail::class, function (PaymentRejectedMail $mail): bool {
            $mail->assertSeeInHtml('Nominal transfer tidak sesuai.')
                ->assertSeeInHtml('/client/payments');

            return $mail->hasTo($this->client->email) && $mail->payment->is($this->dpPayment);
        });

        $this->patchJson("/api/payments/{$this->dpPayment->id}/verify", [
            'action' => 'reject',
            'rejection_note' => 'Nominal transfer tidak sesuai.',
        ])->assertUnprocessable();

        Mail::assertSentCount(1);
    }

    public function test_eo_reject_payment_requires_reason(): void
    {
        $this->dpPayment->update(['status' => 'pending_verification']);

        $this->actingAs($this->eo, 'sanctum')
            ->patchJson("/api/payments/{$this->dpPayment->id}/verify", [
                'action' => 'reject',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('rejection_note');
    }

    public function test_client_cannot_upload_proof_for_paid_payment(): void
    {
        Storage::fake('public');

        $this->dpPayment->update(['status' => 'paid']);

        $file = UploadedFile::fake()->image('bukti.jpg');

        $this->actingAs($this->client, 'sanctum')
            ->postJson("/api/payments/{$this->dpPayment->id}/proof", [
                'payment_proof' => $file,
            ])
            ->assertStatus(422);
    }
}
