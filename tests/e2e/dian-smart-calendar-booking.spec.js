import { test, expect } from "@playwright/test";

/**
 * Pengujian E2E bagian Dian:
 * Smart Calendar, validasi batas kategori & tanggal terisi, booking manual oleh EO,
 * sinkronisasi pesanan masuk, reschedule jadwal di Board Inspector, dan pembatalan oleh EO.
 */

const PASSWORD = "testing@123$";
const EO_EMAIL = "eo@evento.test";
const CLIENT_EMAIL = "client@evento.test";

const RUN_TAG = String(Date.now()).slice(-6);
const MANUAL_EVENT_NAME = `Konferensi Smart Calendar Dian ${RUN_TAG}`;
const MANUAL_CLIENT_NAME = "PT Nusantara Harmoni";
const CANCEL_REASON = "Klien meminta pembatalan jadwal karena perubahan agenda internal.";

const MONTH_SHORT_ID = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

test.setTimeout(60000);

async function login(page, email, password = PASSWORD) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(email);
    await page.locator("input[type='password']").fill(password);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function apiToken(request, email) {
    const res = await request.post("/api/login", {
        data: { email, password: PASSWORD },
    });
    expect(res.ok(), `login API gagal untuk ${email}`).toBeTruthy();
    return (await res.json()).token;
}

function formatYmdToIndoShort(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return `${d} ${MONTH_SHORT_ID[m - 1]} ${y}`;
}

test.describe.serial("Pengujian E2E Bagian Dian - Smart Calendar, Booking, Reschedule & Pembatalan EO", () => {
    let bookedYmd = "";
    let rescheduledYmd = "";

    test("DN01. Klien melihat batas H-min per kategori dan tanggal terblokir pada kalender booking", async ({ page }) => {
        await login(page, CLIENT_EMAIL);
        await page.goto("/client/booking");

        // Pastikan halaman booking & kalender tampil
        await expect(page.locator(".react-calendar").first()).toBeVisible();

        // Kategori bawaan Wedding memiliki batas minimal H-60
        const categorySelect = page.locator("select").first();
        await expect(categorySelect).toBeVisible();
        await expect(page.getByText(/H-60|60 hari/i).first()).toBeVisible();

        // Pada kategori Wedding (H-60), tanggal sebelum H+60 harus diblokir (disabled).
        // Jika seluruh tanggal bulan yang sedang tampil kebetulan >= H+60, mundur 1 bulan.
        const disabledTiles = page.locator(".react-calendar__tile[disabled]");
        if ((await disabledTiles.count()) === 0) {
            await page.locator(".react-calendar__navigation__prev-button").click();
        }
        await expect(disabledTiles.first()).toBeVisible();

        // Ubah kategori ke Birthday -> batas minimal berubah ke H-14
        await categorySelect.selectOption("birthday");
        await expect(page.getByText(/Birthday: Batas Minimal: H-14/i)).toBeVisible();

        // Pastikan tombol sebelumnya masih dapat dinavigasi hingga bulan berjalan dan tetap ada tanggal terblokir
        const prevBtn = page.locator(".react-calendar__navigation__prev-button");
        for (let i = 0; i < 3; i++) {
            if (await prevBtn.isDisabled()) break;
            await prevBtn.click();
        }
        await expect(disabledTiles.first()).toBeVisible();
    });

    test("DN02. EO membuka Smart Calendar, membuat booking manual, dan pesanan tampil di Pesanan Masuk & Kalender", async ({ page, request }) => {
        const eoHeaders = {
            Authorization: `Bearer ${await apiToken(request, EO_EMAIL)}`,
            Accept: "application/json",
        };

        await login(page, EO_EMAIL);
        await page.goto("/admin/smart-calendar");
        await expect(page.locator(".react-calendar").first()).toBeVisible();

        // Pindah 1 bulan ke depan agar selalu tersedia banyak tanggal kosong
        await page.locator(".react-calendar__navigation__next-button").click();

        // Ambil daftar tanggal terisi saat ini untuk memilih tanggal kosong yang pasti valid
        const beforeRes = await request.get("/api/admin/smart-calendar", { headers: eoHeaders });
        expect(beforeRes.ok()).toBeTruthy();
        const beforeData = await beforeRes.json();
        const bookedSet = new Set(beforeData.booked_dates || []);

        const now = new Date();
        const targetMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        let chosenDay = null;
        for (let day = 10; day <= 25; day++) {
            const ymd = `${targetMonth.getFullYear()}-${String(targetMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            if (!bookedSet.has(ymd)) {
                chosenDay = day;
                bookedYmd = ymd;
                break;
            }
        }
        expect(chosenDay, "tidak ditemukan tanggal kosong pada bulan depan").not.toBeNull();

        // Klik tanggal kosong di kalender
        const tile = page
            .locator(".react-calendar__month-view__days__day:not(.react-calendar__month-view__days__day--neighboringMonth):not([disabled])")
            .filter({ hasText: new RegExp(`^${chosenDay}$`) })
            .first();
        await tile.click();

        // Isi formulir booking manual EO
        await page.getByPlaceholder("Nama Klien (cth: Andi & Sari)").fill(MANUAL_CLIENT_NAME);
        await page.getByPlaceholder("No. WhatsApp / Telp (opsional)").fill("081234509876");
        await page.locator("select").first().selectOption("seminar");
        await page.getByPlaceholder("Contoh: Resepsi Pernikahan Andi & Sari (Urgent)").fill(MANUAL_EVENT_NAME);
        await page.getByPlaceholder("Contoh: 250").fill("180");
        await page.getByPlaceholder("Contoh: 50.000.000").fill("42000000");

        const [storeResponse] = await Promise.all([
            page.waitForResponse(
                (res) =>
                    res.request().method() === "POST" &&
                    res.url().includes("/api/admin/smart-calendar/bookings")
            ),
            page.locator("form button[type='submit']").click(),
        ]);
        expect(storeResponse.status()).toBe(201);
        await expect(page.getByText(/berhasil/i).first()).toBeVisible();

        // Verifikasi tanggal baru tercatat terisi pada Smart Calendar & klik untuk membuka Read-Only Detail
        await page.reload();
        await page.locator(".react-calendar__navigation__next-button").click();

        const bookedTile = page
            .locator(`.react-calendar__tile--booked:has([data-date="${bookedYmd}"])`)
            .first();
        await expect(bookedTile).toBeVisible({ timeout: 10000 });
        await bookedTile.click();

        await expect(page.getByText("Detail Acara (Read-Only)")).toBeVisible();
        await expect(page.getByText(MANUAL_EVENT_NAME)).toBeVisible();
        await expect(page.getByText(MANUAL_CLIENT_NAME)).toBeVisible();
        await expect(page.getByText("Diinput Manual oleh EO")).toBeVisible();

        // Verifikasi pesanan manual muncul di halaman Pesanan Masuk EO (/admin/orders)
        await page.goto("/admin/orders");
        await expect(page.getByText(MANUAL_EVENT_NAME).first()).toBeVisible();
    });

    test("DN03. EO menerima pesanan, mengubah jadwal (Reschedule) di Board Inspector, dan tanggal baru tampil di detail & Smart Calendar", async ({ page, request }) => {
        expect(bookedYmd, "DN02 harus berhasil lebih dulu").toBeTruthy();

        const eoHeaders = {
            Authorization: `Bearer ${await apiToken(request, EO_EMAIL)}`,
            Accept: "application/json",
        };

        await login(page, EO_EMAIL);

        // Terima pesanan manual di halaman Pesanan Masuk agar berpindah ke kolom Drafting Quotation di Kanban
        await page.goto("/admin/orders");
        const orderRow = page
            .locator("tr, article, [class*='rounded']")
            .filter({ hasText: MANUAL_EVENT_NAME })
            .filter({ has: page.getByRole("button", { name: "Terima" }) })
            .last();
        await orderRow.getByRole("button", { name: "Terima" }).click();

        const confirmAccept = page.getByRole("button", { name: /^ya/i });
        if (await confirmAccept.isVisible({ timeout: 2000 }).catch(() => false)) {
            await confirmAccept.click();
        }
        await expect(page.getByText(/berhasil diterima/i).first()).toBeVisible();

        // Buka Kanban dan klik kartu acara untuk membuka Board Inspector
        await page.goto("/admin/kanban");
        await expect(page.getByText(MANUAL_EVENT_NAME).first()).toBeVisible();
        await page.getByText(MANUAL_EVENT_NAME).first().click();

        const inspector = page.getByRole("dialog", { name: MANUAL_EVENT_NAME });
        await expect(inspector).toBeVisible();

        // Cari tanggal kosong baru pada bulan yang sama untuk Reschedule
        const calRes = await request.get("/api/admin/smart-calendar", { headers: eoHeaders });
        const bookedSet = new Set((await calRes.json()).booked_dates || []);
        const [yearStr, monthStr, oldDayStr] = bookedYmd.split("-");
        const oldDay = Number(oldDayStr);

        let newDay = null;
        for (let day = 1; day <= 28; day++) {
            if (day === oldDay) continue;
            const candidate = `${yearStr}-${monthStr}-${String(day).padStart(2, "0")}`;
            if (!bookedSet.has(candidate)) {
                newDay = day;
                rescheduledYmd = candidate;
                break;
            }
        }
        expect(newDay, "tidak ditemukan tanggal kosong pengganti untuk reschedule").not.toBeNull();

        // Klik tombol Reschedule Tanggal lalu pilih tanggal baru pada RescheduleDatePicker
        await inspector.getByRole("button", { name: "Reschedule Tanggal" }).click();
        const newDayBtn = inspector.locator(`button[title="${rescheduledYmd}"]`);
        await expect(newDayBtn).toBeEnabled();
        await newDayBtn.click();

        const [rescheduleResponse] = await Promise.all([
            page.waitForResponse(
                (res) =>
                    res.request().method() === "PATCH" &&
                    /\/api\/events\/\d+\/reschedule$/.test(new URL(res.url()).pathname)
            ),
            inspector.getByRole("button", { name: "Simpan Jadwal" }).click(),
        ]);
        expect(rescheduleResponse.status()).toBe(200);

        // Cek tanggal baru tampil di detail acara Board Inspector
        await expect(inspector.getByText(formatYmdToIndoShort(rescheduledYmd))).toBeVisible();

        // Verifikasi Smart Calendar mencerminkan tanggal baru dan melepas tanggal lama
        await page.goto("/admin/smart-calendar");
        await page.locator(".react-calendar__navigation__next-button").click();

        const rescheduledTile = page
            .locator(`.react-calendar__tile--booked:has([data-date="${rescheduledYmd}"])`)
            .first();
        await expect(rescheduledTile).toBeVisible({ timeout: 10000 });
        await rescheduledTile.click();

        await expect(page.getByText("Detail Acara (Read-Only)")).toBeVisible();
        await expect(page.getByText(MANUAL_EVENT_NAME)).toBeVisible();

        const afterRes = await request.get("/api/admin/smart-calendar", { headers: eoHeaders });
        const afterBooked = (await afterRes.json()).booked_dates || [];
        expect(afterBooked).toContain(rescheduledYmd);
        expect(afterBooked).not.toContain(bookedYmd);
    });

    test("DN04. EO membatalkan acara dari Board Inspector dan tanggal kembali bebas di Smart Calendar", async ({ page, request }) => {
        expect(rescheduledYmd, "DN03 harus berhasil lebih dulu").toBeTruthy();

        const eoHeaders = {
            Authorization: `Bearer ${await apiToken(request, EO_EMAIL)}`,
            Accept: "application/json",
        };

        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");
        await page.getByText(MANUAL_EVENT_NAME).first().click();

        const inspector = page.getByRole("dialog", { name: MANUAL_EVENT_NAME });
        await expect(inspector).toBeVisible();

        // Buka modal pembatalan EO
        await inspector.getByRole("button", { name: "Batalkan Acara" }).click();
        const cancelDialog = page.getByRole("dialog", { name: "Konfirmasi Pembatalan Acara" });
        await expect(cancelDialog).toBeVisible();

        // Validasi: tombol konfirmasi nonaktif saat alasan masih kosong
        const confirmCancelBtn = cancelDialog.getByRole("button", { name: "Ya, Batalkan Acara" });
        await expect(confirmCancelBtn).toBeDisabled();

        // Isi alasan valid dan konfirmasi pembatalan
        await cancelDialog.locator("#cancellation-reason").fill(CANCEL_REASON);
        await expect(confirmCancelBtn).toBeEnabled();

        const [cancelResponse] = await Promise.all([
            page.waitForResponse(
                (res) =>
                    res.request().method() === "POST" &&
                    /\/api\/events\/\d+\/cancel$/.test(new URL(res.url()).pathname)
            ),
            confirmCancelBtn.click(),
        ]);
        expect(cancelResponse.status()).toBe(200);

        // Cek banner pembatalan tampil pada detail acara
        await expect(inspector.getByText("Acara Ini Telah Dibatalkan")).toBeVisible();
        await expect(inspector.getByText(CANCEL_REASON)).toBeVisible();

        // Cek tanggal yang sebelumnya terisi kini kembali bebas di Smart Calendar
        const afterCancelRes = await request.get("/api/admin/smart-calendar", { headers: eoHeaders });
        const afterCancelBooked = (await afterCancelRes.json()).booked_dates || [];
        expect(afterCancelBooked).not.toContain(rescheduledYmd);
    });

    test("DN05. Nomor WhatsApp Admin EO di halaman Booking Klien mengikuti pembaruan profil EO secara dinamis", async ({ page, request }) => {
        const eoHeaders = {
            Authorization: `Bearer ${await apiToken(request, EO_EMAIL)}`,
            Accept: "application/json",
        };

        // Simpan profil EO semula agar bisa dikembalikan setelah pengujian selesai
        const profileBeforeRes = await request.get("/api/profile", { headers: eoHeaders });
        expect(profileBeforeRes.ok()).toBeTruthy();
        const profileBefore = (await profileBeforeRes.json()).data;
        const originalName = profileBefore?.name || "Admin EO Evento";
        const originalPhone = profileBefore?.phone || "";

        const dynamicPhoneInput = `0819-${RUN_TAG.slice(0, 4)}-${RUN_TAG.slice(-4)}`;
        const expectedNormalized = `62819${RUN_TAG.slice(0, 4)}${RUN_TAG.slice(-4)}`;

        try {
            // 1. EO memperbarui nomor telepon di profil melalui API /api/profile
            const updateRes = await request.post("/api/profile", {
                headers: eoHeaders,
                data: {
                    name: originalName,
                    phone: dynamicPhoneInput,
                },
            });
            expect(updateRes.ok()).toBeTruthy();

            // 2. Klien login dan membuka halaman Pengajuan Acara (/client/booking)
            await login(page, CLIENT_EMAIL);
            await page.goto("/client/booking");

            // 3. Verifikasi tombol WhatsApp Admin EO langsung mengarah ke nomor baru (ter-normalisasi 62...)
            const waLink = page.getByRole("link", { name: /Hubungi Admin EO via WhatsApp/i });
            await expect(waLink).toBeVisible();
            await expect(waLink).toHaveAttribute(
                "href",
                new RegExp(`^https://wa\\.me/${expectedNormalized}\\?text=`)
            );
        } finally {
            // Kembalikan nomor telepon EO ke nilai semula
            await request.post("/api/profile", {
                headers: eoHeaders,
                data: {
                    name: originalName,
                    phone: originalPhone,
                },
            });
        }
    });
});
