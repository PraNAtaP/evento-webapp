<?php

namespace App\Http\Resources;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representasi read-only sebuah event untuk panel Board Inspector.
 *
 * @mixin Event
 */
class EventInspectorResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $vendorsTotal = round(
            $this->relationLoaded('vendorAssignments')
                ? $this->vendorAssignments
                    ->where('eo_offer_status', '!=', 'rejected')
                    ->sum(fn ($assignment) => (float) $assignment->locked_price)
                : 0.0,
            2
        );
        $eoFee = round((float) ($this->eo_fee ?? 0), 2);

        return [
            'id' => $this->id,
            'event_name' => $this->event_name,
            'category' => $this->category,
            'kanban_status' => $this->kanban_status,
            'can_reschedule' => in_array($this->kanban_status, ['request', 'drafting_quotation', 'client_review', 'awaiting_dp'], true),
            'can_cancel' => ! in_array($this->kanban_status, ['cancelled', 'done'], true),
            'client_name' => $this->manual_client_name ?: $this->client?->name,
            'booked_by_eo' => (bool) $this->booked_by_eo,
            'event_date' => $this->event_date?->format('Y-m-d'),
            'end_date' => $this->end_date?->format('Y-m-d'),
            'is_multi_day' => (bool) $this->is_multi_day,
            'has_own_venue' => (bool) $this->has_own_venue,
            'venue' => $this->venue,
            'lat' => $this->lat !== null ? (float) $this->lat : null,
            'lng' => $this->lng !== null ? (float) $this->lng : null,
            'guest_count' => $this->guest_count,
            'estimated_budget' => $this->estimated_budget !== null ? (float) $this->estimated_budget : null,
            'eo_fee' => $eoFee,
            'cancellation_reason' => $this->cancellation_reason,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancellation_request_reason' => $this->cancellation_request_reason,
            'cancellation_requested_at' => $this->cancellation_requested_at?->toIso8601String(),
            'cancellation_request_status' => $this->cancellation_request_status,
            'cancellation_review_note' => $this->cancellation_review_note,
            'cancellation_reviewed_at' => $this->cancellation_reviewed_at?->toIso8601String(),
            'revision_note' => $this->revision_note,
            'revision_requested_at' => $this->revision_requested_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'show_vendor_section' => $this->showsVendorSection(),
            'can_manage_vendors' => $this->canManageVendors(),
            'can_send_quotation' => $this->canSendQuotation(),
            'send_quotation_blockers' => $this->quotationBlockers(),
            'dp_percentage' => $this->dp_percentage !== null ? (float) $this->dp_percentage : 30.0,
            'vendors' => EventVendorResource::collection($this->whenLoaded('vendorAssignments', default: [])),
            // Subtotal vendor dan total gabungan (vendor + Biaya Jasa EO) mengikuti predikat Event::quotation_total.
            'vendors_total' => $vendorsTotal,
            'quotation_total' => round($vendorsTotal + $eoFee, 2),
        ];
    }
}
