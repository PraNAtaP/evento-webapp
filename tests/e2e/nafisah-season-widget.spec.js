import { test, expect } from "@playwright/test";

/**
 * Pengujian E2E Widget Prediksi Musim pada halaman pengajuan acara klien (/client/booking):
 * - State awal (idle) sebelum titik lokasi dipilih
 * - Memuat dan menampilkan perkiraan musim (musim, saran, tips, curah hujan, suhu, ikon) setelah titik dipilih
 * - Menangani tanggal di luar rentang (422 range error) beserta catatan fallback musim hujan
 * - Menangani kegagalan layanan (502) dan memuat ulang otomatis saat tanggal di kalender diubah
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

    await page.locator("#hasOwnVenue").check();
    await expect(page.locator(".leaflet-container")).toBeVisible();
}

async function clickMapCenter(page) {
    const mapContainer = page.locator(".leaflet-container");
    await mapContainer.scrollIntoViewIfNeeded();
    await mapContainer.click();
}

test.describe("Pengujian E2E Widget Prediksi Musim", () => {
    test.describe.configure({ timeout: 60000 });

    test("WM01. Menampilkan state awal (idle) sebelum titik lokasi dipilih", async ({ page }) => {
        await openBookingWithOwnVenue(page);

        const widgetHeading = page.getByRole("heading", { name: /Widget Musim/i });
        await widgetHeading.scrollIntoViewIfNeeded();
        await expect(widgetHeading).toBeVisible();

        await expect(
            page.getByText("Pilih tanggal dan titik lokasi untuk melihat perkiraan musim.")
        ).toBeVisible();
        await expect(
            page.getByText("Perkiraan kecenderungan, bukan prediksi cuaca harian. Data: Open-Meteo.com")
        ).toBeVisible();
    });

    test("WM02. Menampilkan hasil perkiraan musim lengkap setelah klien memilih titik di peta", async ({ page }) => {
        let capturedPayload = null;
        await page.route("**/api/musim", async (route) => {
            capturedPayload = route.request().postDataJSON();
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    musim: "Musim Hujan",
                    kategori: "hujan",
                    saran: "Curah hujan cenderung tinggi. Sebaiknya pilih venue indoor atau siapkan tenda cadangan.",
                    tips: [
                        "Siapkan tenda cadangan untuk area outdoor",
                        "Pastikan akses parkir bebas genangan",
                        "Sediakan payung untuk tamu VIP",
                    ],
                    hujan_mm_bulan: 265.4,
                    suhu_min: 22,
                    suhu_max: 30,
                }),
            });
        });

        await openBookingWithOwnVenue(page);

        const seasonResponsePromise = page.waitForResponse((res) => res.url().includes("/api/musim"));
        await clickMapCenter(page);
        await seasonResponsePromise;

        expect(capturedPayload).not.toBeNull();
        expect(typeof capturedPayload.latitude).toBe("number");
        expect(typeof capturedPayload.longitude).toBe("number");
        expect(capturedPayload.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);

        await expect(page.getByText("Musim Hujan", { exact: true })).toBeVisible();
        await expect(
            page.getByText("Curah hujan cenderung tinggi. Sebaiknya pilih venue indoor atau siapkan tenda cadangan.")
        ).toBeVisible();
        await expect(page.getByText("Siapkan tenda cadangan untuk area outdoor")).toBeVisible();
        await expect(page.getByText(/~265 mm\/bulan\s*·\s*22–30°C/)).toBeVisible();
    });

    test("WM03. Menampilkan pesan dan saran fallback saat tanggal di luar rentang prakiraan (422)", async ({ page }) => {
        await page.route("**/api/musim", async (route) => {
            await route.fulfill({
                status: 422,
                contentType: "application/json",
                body: JSON.stringify({
                    message: "Tanggal di luar rentang prakiraan musiman.",
                }),
            });
        });

        await openBookingWithOwnVenue(page);

        const seasonResponsePromise = page.waitForResponse((res) => res.url().includes("/api/musim"));
        await clickMapCenter(page);
        await seasonResponsePromise;

        await expect(page.getByText("Tanggal di luar rentang prakiraan musiman.")).toBeVisible();
        await expect(
            page.getByText(
                "Umumnya Oktober sampai Maret adalah musim hujan. Pertimbangkan opsi indoor atau tenda untuk acara Anda."
            )
        ).toBeVisible();
    });

    test("WM04. Menampilkan error layanan (502) lalu memuat ulang otomatis saat tanggal acara diubah", async ({ page }) => {
        let requestCount = 0;
        const requestedDates = [];

        await page.route("**/api/musim", async (route) => {
            requestCount += 1;
            const body = route.request().postDataJSON();
            requestedDates.push(body?.tanggal);

            if (requestCount === 1) {
                await route.fulfill({
                    status: 502,
                    contentType: "application/json",
                    body: JSON.stringify({
                        message: "Layanan perkiraan musim sedang tidak tersedia. Coba lagi nanti.",
                    }),
                });
                return;
            }

            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    musim: "Musim Kemarau",
                    kategori: "kemarau",
                    saran: "Cuaca cenderung cerah dan kering, cocok untuk konsep outdoor.",
                    tips: ["Sediakan kipas atau area teduh untuk siang hari"],
                    hujan_mm_bulan: 42.2,
                    suhu_min: 21,
                    suhu_max: 32,
                }),
            });
        });

        await openBookingWithOwnVenue(page);

        const firstSeasonRes = page.waitForResponse((res) => res.url().includes("/api/musim"));
        await clickMapCenter(page);
        await firstSeasonRes;

        await expect(
            page.getByText("Layanan perkiraan musim sedang tidak tersedia. Coba lagi nanti.")
        ).toBeVisible();

        // Ubah tanggal di kalender untuk memicu pemuatan ulang perkiraan musim
        const secondSeasonRes = page.waitForResponse((res) => res.url().includes("/api/musim"));
        await page.locator(".react-calendar__navigation__next-button").click();
        await page.locator(".react-calendar__navigation__next-button").click();
        await page
            .locator(
                ".react-calendar__month-view__days__day:not([disabled]):not(.react-calendar__tile--booked):not(.react-calendar__month-view__days__day--neighboringMonth)"
            )
            .first()
            .click();
        await secondSeasonRes;

        expect(requestCount).toBe(2);
        expect(requestedDates[0]).not.toBe(requestedDates[1]);
        await expect(page.getByText("Musim Kemarau", { exact: true })).toBeVisible();
        await expect(
            page.getByText("Cuaca cenderung cerah dan kering, cocok untuk konsep outdoor.")
        ).toBeVisible();
        await expect(page.getByText(/~42 mm\/bulan\s*·\s*21–32°C/)).toBeVisible();
    });
});
