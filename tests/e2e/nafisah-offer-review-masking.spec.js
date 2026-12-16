import { test, expect } from "@playwright/test";

/**
 * Pengujian E2E Review Penawaran & Vendor Masking pada portal klien (/client/offers):
 * - Verifikasi Vendor Masking dari API real (/api/client/events): identitas vendor disamarkan sebelum DP lunas & dibuka setelah on_progress/DP lunas
 * - Tampilan kartu review penawaran: nama paket, harga, Biaya Jasa EO, Total Nilai Penawaran, Estimasi DP, tanpa membocorkan identitas/kontak vendor
 * - Validasi Syarat & Ketentuan (S&K) sebelum tombol Setujui Penawaran aktif
 * - Alur Minta Revisi Penawaran (validasi catatan kosong & pengiriman catatan revisi)
 * - Alur Setujui Penawaran (konfirmasi & persetujuan penawaran)
 *
 * Membutuhkan database uji yang sudah di-seed (php artisan migrate:fresh --seed).
 */
const PASSWORD = "testing@123$";
const CLIENT_EMAIL = "client@evento.test";

const MOCK_OFFER_EVENT = {
    id: 9901,
    event_name: "Gala Dinner Nusantara 2027",
    event_date: "2027-08-20",
    venue: "Ballroom Hotel Majapahit",
    kanban_status: "client_review",
    eo_fee: "5000000.00",
    dp_percentage: 30,
    is_vendor_unmasked: false,
    vendor_assignments: [
        {
            id: 501,
            package_name: "Paket Prasmanan Royal 300 Pax",
            locked_price: "25000000.00",
            vendor: {
                id: 11,
                category: "catering",
                business_name: "Mitra Catering EO",
                contact_number: null,
                social_media: null,
                address: null,
                description: null,
                average_rating: 4.9,
                review_count: 1,
                reviews: [
                    {
                        id: 1,
                        rating: 5,
                        comment: "Hidangan sangat lezat dan penyajian tepat waktu.",
                        client: { name: "Sinta W." },
                    },
                ],
            },
            package: {
                id: 21,
                package_name: "Paket Prasmanan Royal 300 Pax",
                description: "Menu lengkap appetizer, main course, dessert, dan pramusaji.",
                price: "25000000.00",
                images: [],
            },
        },
    ],
};

async function loginAsClient(page) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(CLIENT_EMAIL);
    await page.locator("input[type='password']").fill(PASSWORD);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function openMockedOfferReview(page, { onRevision, onApprove } = {}) {
    await page.route("**/api/client/events", async (route) => {
        if (route.request().method() === "GET") {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ events: [MOCK_OFFER_EVENT] }),
            });
            return;
        }
        await route.continue();
    });

    if (onRevision) {
        await page.route(`**/api/client/events/${MOCK_OFFER_EVENT.id}/request-revision`, onRevision);
    }

    if (onApprove) {
        await page.route(`**/api/client/events/${MOCK_OFFER_EVENT.id}/approve-quotation`, onApprove);
    }

    await loginAsClient(page);
    await page.goto("/client/offers");
    await expect(
        page.getByRole("heading", { level: 1, name: /Review Penawaran Paket Acara/i })
    ).toBeVisible();
}

test.describe("Pengujian E2E Review Penawaran & Vendor Masking", () => {
    test.describe.configure({ timeout: 60000 });

    test("ORM01. API menyamarkan identitas vendor sebelum DP lunas dan membuka identitas setelah DP lunas", async ({
        request,
    }) => {
        const loginRes = await request.post("/api/login", {
            data: { email: CLIENT_EMAIL, password: PASSWORD },
        });
        expect(loginRes.ok()).toBeTruthy();
        const { token } = await loginRes.json();

        const eventsRes = await request.get("/api/client/events", {
            headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        expect(eventsRes.ok()).toBeTruthy();
        const { events } = await eventsRes.json();

        // Acara yang belum bayar DP (drafting_quotation) harus ter-masking
        const maskedEvent = events.find((e) => e.event_name === "Pameran Industri Kreatif Jakarta 2027");
        expect(maskedEvent).toBeTruthy();
        expect(maskedEvent.is_vendor_unmasked).toBe(false);
        expect(maskedEvent.vendor_assignments.length).toBeGreaterThan(0);

        const maskedVendor = maskedEvent.vendor_assignments[0].vendor;
        expect(maskedVendor.business_name).toMatch(/^Mitra .+ EO$/);
        expect(maskedVendor.contact_number).toBeNull();
        expect(maskedVendor.social_media).toBeNull();
        expect(maskedVendor.address).toBeNull();

        // Acara yang sudah on_progress / DP lunas (milik siti.aminah@evento.test) harus terbuka (unmasked)
        const sitiLoginRes = await request.post("/api/login", {
            data: { email: "siti.aminah@evento.test", password: PASSWORD },
        });
        expect(sitiLoginRes.ok()).toBeTruthy();
        const { token: sitiToken } = await sitiLoginRes.json();

        const sitiEventsRes = await request.get("/api/client/events", {
            headers: { Authorization: `Bearer ${sitiToken}`, Accept: "application/json" },
        });
        expect(sitiEventsRes.ok()).toBeTruthy();
        const { events: sitiEvents } = await sitiEventsRes.json();

        const unmaskedEvent = sitiEvents.find((e) => e.event_name === "Pernikahan Akbar Raden & Ayu");
        expect(unmaskedEvent).toBeTruthy();
        expect(unmaskedEvent.is_vendor_unmasked).toBe(true);
        expect(unmaskedEvent.vendor_assignments.length).toBeGreaterThan(0);

        const unmaskedVendor = unmaskedEvent.vendor_assignments[0].vendor;
        expect(unmaskedVendor.business_name).not.toMatch(/^Mitra .+ EO$/);
    });

    test("ORM02. Halaman Review Penawaran menampilkan rincian harga, label Mitra Terkurasi, dan validasi S&K", async ({
        page,
    }) => {
        await openMockedOfferReview(page);

        await expect(page.getByText(MOCK_OFFER_EVENT.event_name)).toBeVisible();
        await expect(page.getByText("Mitra Terkurasi Evento")).toBeVisible();
        await expect(page.getByText("Paket Prasmanan Royal 300 Pax")).toBeVisible();

        // Pastikan kalkulasi Subtotal Vendor (25 jt) + Biaya EO (5 jt) = Total (30 jt) & Estimasi DP 30% (9 jt)
        await expect(page.getByText(/Rp\s*25\.000\.000/).first()).toBeVisible();
        await expect(page.getByText(/Rp\s*5\.000\.000/).first()).toBeVisible();
        await expect(page.getByText(/Rp\s*30\.000\.000/).first()).toBeVisible();
        await expect(page.getByText(/Rp\s*9\.000\.000/).first()).toBeVisible();

        // Tombol Setujui Penawaran harus nonaktif sebelum S&K dicentang
        const approveBtn = page.getByRole("button", { name: /^Setujui Penawaran$/i });
        await expect(approveBtn).toBeDisabled();

        // Buka dan tutup accordion Syarat & Ketentuan
        await page.getByRole("button", { name: /Syarat dan Ketentuan EVENTO/i }).click();
        await expect(page.getByText("1. Ketentuan Umum")).toBeVisible();
        await expect(page.getByText("2. Pembayaran dan Down Payment (DP)")).toBeVisible();
        await expect(page.getByText("3. Pembatalan dan Pengembalian Dana")).toBeVisible();

        // Centang S&K -> tombol Setujui Penawaran menjadi aktif
        await page.locator(`#terms-${MOCK_OFFER_EVENT.id}`).check();
        await expect(approveBtn).toBeEnabled();
    });

    test("ORM03. Klien dapat mengajukan revisi penawaran dengan validasi catatan wajib diisi", async ({
        page,
    }) => {
        let sentRevisionPayload = null;

        await openMockedOfferReview(page, {
            onRevision: async (route) => {
                sentRevisionPayload = route.request().postDataJSON();
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({
                        message: "Permintaan revisi berhasil dikirim ke Event Organizer.",
                    }),
                });
            },
        });

        await page.getByRole("button", { name: /Minta Penyesuaian \/ Revisi/i }).click();
        await expect(page.getByRole("heading", { name: /Minta Revisi Penawaran/i })).toBeVisible();

        // Submit kosong ditolak di sisi klien
        await page.getByRole("button", { name: /Kirim Permintaan Revisi/i }).click();
        await expect(page.getByText("Catatan revisi wajib diisi.")).toBeVisible();
        expect(sentRevisionPayload).toBeNull();

        // Isi catatan revisi lalu kirim
        const revisionNote = "Mohon tambahkan opsi menu vegetarian untuk 30 tamu.";
        await page.locator("textarea").fill(revisionNote);
        await page.getByRole("button", { name: /Kirim Permintaan Revisi/i }).click();

        await expect(page.getByText("Permintaan Revisi Terkirim")).toBeVisible();
        expect(sentRevisionPayload).toEqual({ note: revisionNote });
    });

    test("ORM04. Klien dapat menyetujui penawaran setelah mencentang S&K dan mengonfirmasi dialog", async ({
        page,
    }) => {
        let sentApprovePayload = null;

        await openMockedOfferReview(page, {
            onApprove: async (route) => {
                sentApprovePayload = route.request().postDataJSON();
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({
                        message: "Penawaran berhasil disetujui. Tagihan DP telah diterbitkan.",
                    }),
                });
            },
        });

        await page.locator(`#terms-${MOCK_OFFER_EVENT.id}`).check();
        await page.getByRole("button", { name: /^Setujui Penawaran$/i }).click();

        await expect(page.getByText("Setujui Penawaran Acara?")).toBeVisible();
        await page.getByRole("button", { name: /Ya, Setujui Penawaran/i }).click();

        await expect(page.getByText("Penawaran Disetujui")).toBeVisible();
        expect(sentApprovePayload).toEqual({ terms_accepted: true });
    });
});
