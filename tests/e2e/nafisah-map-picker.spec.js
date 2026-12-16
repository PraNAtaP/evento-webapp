import { test, expect } from "@playwright/test";

/**
 * Pengujian E2E Map Picker (LocationPicker) pada halaman pengajuan acara klien (/client/booking):
 * - Validasi titik lokasi wajib saat klien memiliki venue sendiri
 * - Klik langsung di peta menaruh pin dan menampilkan koordinat terpilih
 * - Pencarian tempat di peta (Nominatim) untuk hasil ditemukan & hasil kosong
 * - Tombol "Pakai lokasi saya" (Geolocation) dan pengiriman booking dengan koordinat tersimpan
 *
 * Membutuhkan database uji yang sudah di-seed (php artisan migrate:fresh --seed).
 */
const PASSWORD = "testing@123$";
const CLIENT_EMAIL = "client@evento.test";

// 1x1 transparent PNG agar tile OpenStreetMap tidak bergantung koneksi internet saat uji E2E
const TRANSPARENT_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64"
);

async function loginAsClient(page) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(CLIENT_EMAIL);
    await page.locator("input[type='password']").fill(PASSWORD);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function openBookingWithOwnVenue(page) {
    await page.route("https://*.tile.openstreetmap.org/**", (route) =>
        route.fulfill({ status: 200, contentType: "image/png", body: TRANSPARENT_PNG })
    );

    await loginAsClient(page);
    await page.goto("/client/booking");
    await expect(page.getByRole("heading", { level: 1, name: /Pengajuan Acara Baru/i })).toBeVisible();

    const ownVenueCheckbox = page.locator("#hasOwnVenue");
    await ownVenueCheckbox.check();
    await expect(page.locator(".leaflet-container")).toBeVisible();
}

test.describe("Pengujian E2E Map Picker (LocationPicker)", () => {
    test.describe.configure({ timeout: 60000 });

    test("MP01. Validasi menolak submit jika venue sendiri dicentang tanpa memilih titik di peta", async ({ page }) => {
        await openBookingWithOwnVenue(page);

        await expect(page.getByText("Belum ada titik lokasi yang dipilih.")).toBeVisible();

        await page.locator("#eventName").fill("Seminar Tanpa Koordinat Peta");
        await page.locator("#guestCount").fill("100");
        await page.locator("#budget").fill("25000000");
        await page.locator("#venue").fill("Aula Utama Kampus Malang");

        let bookingSubmitted = false;
        page.on("request", (req) => {
            if (req.url().includes("/api/bookings") && req.method() === "POST") {
                bookingSubmitted = true;
            }
        });

        await page.getByRole("button", { name: /^Ajukan Acara$/i }).click();

        await expect(page.getByText("Pilih titik lokasi venue di peta.")).toBeVisible();
        expect(bookingSubmitted).toBe(false);
    });

    test("MP02. Klik langsung di peta menaruh pin marker dan menampilkan koordinat terpilih", async ({ page }) => {
        await openBookingWithOwnVenue(page);

        await expect(page.locator(".leaflet-marker-icon")).toHaveCount(0);

        const mapContainer = page.locator(".leaflet-container");
        await mapContainer.scrollIntoViewIfNeeded();
        await mapContainer.click();

        await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
        await expect(page.getByText("Belum ada titik lokasi yang dipilih.")).toHaveCount(0);
        await expect(page.getByText(/Koordinat terpilih:\s*-?\d+\.\d{7},\s*-?\d+\.\d{7}/)).toBeVisible();
    });

    test("MP03. Pencarian tempat di peta (Nominatim) menampilkan hasil, memilih titik, dan menangani hasil kosong", async ({ page }) => {
        let searchMode = "found";
        await page.route("https://nominatim.openstreetmap.org/search*", (route) => {
            if (searchMode === "empty") {
                return route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify([]),
                });
            }

            return route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify([
                    {
                        place_id: 1001,
                        display_name: "Hotel Atria Malang, Kota Malang, Jawa Timur, Indonesia",
                        lat: "-7.9553000",
                        lon: "112.6384000",
                    },
                    {
                        place_id: 1002,
                        display_name: "Balai Kota Malang, Kota Malang, Jawa Timur, Indonesia",
                        lat: "-7.9771000",
                        lon: "112.6340000",
                    },
                ]),
            });
        });

        await openBookingWithOwnVenue(page);

        const searchInput = page.locator("#locationSearch");
        await searchInput.fill("Atria Malang");
        await page.getByRole("button", { name: /^Cari$/i }).click();

        const firstOption = page.getByRole("button", {
            name: /Hotel Atria Malang, Kota Malang, Jawa Timur/i,
        });
        await expect(firstOption).toBeVisible();
        await firstOption.click();

        await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
        await expect(page.getByText(/Koordinat terpilih:\s*-7\.9553000,\s*112\.6384000/)).toBeVisible();

        // Uji skenario pencarian tidak ditemukan
        searchMode = "empty";
        await searchInput.fill("Tempat Fiktif Tidak Ada 999");
        await page.getByRole("button", { name: /^Cari$/i }).click();

        await expect(
            page.getByText("Tempat tidak ditemukan. Coba kata kunci lain atau klik langsung di peta.")
        ).toBeVisible();
    });

    test("MP04. Tombol Pakai lokasi saya mengisi koordinat Geolocation dan tersimpan saat booking diajukan", async ({
        context,
        page,
    }) => {
        const mockLat = -7.96662;
        const mockLng = 112.63263;

        await context.grantPermissions(["geolocation"]);
        await context.setGeolocation({ latitude: mockLat, longitude: mockLng });

        await openBookingWithOwnVenue(page);

        // Pilih tanggal kosong yang memenuhi H-60 di kalender agar aman saat uji dijalankan berulang
        const nextMonthBtn = page.locator(".react-calendar__navigation__next-button");
        await nextMonthBtn.click();
        await nextMonthBtn.click();
        await nextMonthBtn.click();
        const availableDay = page
            .locator(
                ".react-calendar__month-view__days__day:not([disabled]):not(.react-calendar__tile--booked):not(.react-calendar__month-view__days__day--neighboringMonth)"
            )
            .first();
        await availableDay.click();

        await page.getByRole("button", { name: /Pakai lokasi saya/i }).click();

        await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
        await expect(page.getByText(/Koordinat terpilih:\s*-7\.9666200,\s*112\.6326300/)).toBeVisible();

        const uniqueEventName = `Uji E2E Map Picker ${Date.now()}`;
        await page.locator("#eventName").fill(uniqueEventName);
        await page.locator("#guestCount").fill("120");
        await page.locator("#budget").fill("30000000");
        await page.locator("#venue").fill("Grand Ballroom Malang");

        const bookingResponsePromise = page.waitForResponse(
            (res) => res.url().includes("/api/bookings") && res.request().method() === "POST"
        );

        await page.getByRole("button", { name: /^Ajukan Acara$/i }).click();

        const bookingResponse = await bookingResponsePromise;
        expect(bookingResponse.status()).toBe(201);

        const responseJson = await bookingResponse.json();
        expect(responseJson.event.event_name).toBe(uniqueEventName);
        expect(Number(responseJson.event.lat)).toBeCloseTo(mockLat, 5);
        expect(Number(responseJson.event.lng)).toBeCloseTo(mockLng, 5);

        await expect(page.getByText(/Booking acara berhasil dibuat\./i)).toBeVisible({ timeout: 10000 });
    });
});
