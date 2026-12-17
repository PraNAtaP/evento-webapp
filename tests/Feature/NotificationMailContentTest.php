<?php

namespace Tests\Feature;

use App\Mail\InvoiceIssuedMail;
use App\Mail\OrderAcceptedMail;
use App\Mail\PaymentVerifiedMail;
use App\Mail\VendorJobOfferMail;
use App\Models\Event;
use App\Models\EventVendorAssignment;
use App\Models\Payment;
use App\Models\Vendor;
use Tests\TestCase;

class NotificationMailContentTest extends TestCase
{
    public function test_payment_emails_show_the_recorded_nominal(): void
    {
        $event = (new Event(['event_name' => 'Seminar Uji']))->setRelation('client', null);
        $payment = new Payment(['nominal' => 1234567, 'payment_type' => 'dp']);

        (new InvoiceIssuedMail($event, $payment))->assertSeeInHtml('1.234.567');
        (new PaymentVerifiedMail($payment, $event))->assertSeeInHtml('1.234.567');
    }

    public function test_accepted_order_and_vendor_offer_show_the_venue(): void
    {
        $event = (new Event([
            'event_name' => 'Seminar Uji',
            'venue' => 'Gedung Pertemuan Uji',
        ]))->setRelation('client', null);
        $assignment = new EventVendorAssignment(['locked_price' => 2000000]);
        $vendor = new Vendor(['business_name' => 'Vendor Uji']);

        (new OrderAcceptedMail($event))->assertSeeInHtml('Gedung Pertemuan Uji');
        (new VendorJobOfferMail($assignment, $vendor, $event))->assertSeeInHtml('Gedung Pertemuan Uji');
    }
}
