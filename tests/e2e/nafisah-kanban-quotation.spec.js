import { test, expect } from "@playwright/test";

/**
 * Pengujian E2E bagian Nafisah:
 * Landing page -> login, Board Inspector & assign vendor (harga read-only),
 * proteksi Biaya Layanan EO / regresi BUG046, kirim penawaran valid ke klien,
 * serta Dashboard Analitik EO.
 *
 * Membutuhkan database uji terpisah yang baru di-seed (php artisan migrate:fresh --seed).
 */
const PASSWORD = "testing@123$";
const EO_EMAIL = "eo@evento.test";
const CLIENT_EMAIL = "client@evento.test";
const TARGET_EVENT = "Pameran Industri Kreatif Jakarta 2027";

test.setTimeout(60000);

async function login(page, email, password = PASSWORD) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(email);
    await page.locator("input[type='password']").fill(password);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function apiToken(request, email) {
    const res = await request.post("/api/login", { data: { email, password: PASSWORD } });
    expect(res.ok(), `login API gagal untuk ${email}`).toBeTruthy();
    return (await res.json()).token;
}

test.describe.serial("Pengujian E2E Bagian Nafisah - Kanban, Penugasan Vendor, Penawaran & Landing", () => {
    test("NF01. Smoke test landing page menuju halaman login", async ({ page }) => {
        await page.goto("/");

        await expect(page.getByRole("heading", { name: "Evento" })).toBeVisible();

        await page.getByRole("link", { name: /^Masuk/i }).first().click();
        await expect(page).toHaveURL(/\/login/);
        await expect(page.locator("input[type='email']")).toBeVisible();
        await expect(page.locator("input[type='password']")).toBeVisible();
    });

    test("NF02. EO membuka Kanban, Board Inspector, dan menugaskan paket vendor dengan harga read-only", async ({ page }) => {
        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");

        await expect(page.getByText(/kanban event board/i).first()).toBeVisible();
        await page.getByText(TARGET_EVENT).first().click();

        const inspector = page.getByRole("dialog", { name: TARGET_EVENT });
        await expect(inspector).toBeVisible();

        // Tambah vendor melalui VendorPickerModal
        await inspector.getByRole("button", { name: /\+ Tambah vendor/i }).click();

        const picker = page.getByRole("dialog", { name: /Pilih vendor/i });
        await expect(picker).toBeVisible();
        await picker.getByRole("button", { name: /Aroma Selera Catering/i }).first().click();

        // Pilih paket vendor
        await expect(page.getByRole("heading", { name: /Pilih paket/i })).toBeVisible();
        await page.getByRole("button", { name: /Coffee Break & Pastry Set/i }).first().click();

        // Langkah konfirmasi: harga tampil read-only tanpa input edit harga
        await expect(page.getByRole("heading", { name: /Konfirmasi & catatan/i })).toBeVisible();
        await expect(page.locator("#vendor-price")).toHaveCount(0);
        await expect(page.getByText(/Harga paket vendor/i)).toBeVisible();
        await expect(page.getByText(/tidak dapat diubah/i)).toBeVisible();

        await page.locator("#vendor-notes").fill("Penugasan uji E2E Nafisah");
        await page.getByRole("button", { name: /^Simpan$/i }).last().click();

        // Tunggu modal pemilih vendor tertutup lalu pastikan vendor baru masuk daftar Board Inspector
        await expect(page.getByRole("heading", { name: /Konfirmasi & catatan/i })).toBeHidden({ timeout: 10000 });
        await expect(inspector.locator("ul li", { hasText: "Aroma Selera Catering" }).first()).toBeVisible({ timeout: 10000 });
        await expect(inspector.locator("ul li", { hasText: /Coffee Break & Pastry Set/i }).first()).toBeVisible();
    });

    test("NF03. Regresi BUG046 - Penawaran tanpa Biaya Layanan EO (Rp 0) dicegah dikirim", async ({ page }) => {
        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");
        await page.getByText(TARGET_EVENT).first().click();

        const inspector = page.getByRole("dialog", { name: TARGET_EVENT });
        await expect(inspector).toBeVisible();

        // Tombol kirim penawaran harus nonaktif dan menampilkan blocker Biaya Jasa/Layanan EO
        const sendBtn = inspector.getByRole("button", { name: /Kirim penawaran ke klien/i });
        await expect(sendBtn).toBeDisabled();
        await expect(inspector.getByText(/Biaya (jasa|layanan) EO wajib diatur lebih dari Rp 0\./i)).toBeVisible();

        // Memasukkan 0 pada input Biaya EO harus ditolak validasi form (min="1") dan tidak memanggil API
        let eoFeeSaved = false;
        page.on("response", (res) => {
            if (res.url().includes("/eo-fee") && res.ok()) eoFeeSaved = true;
        });
        const eoFeeInput = inspector.locator('input[id^="eo-fee-input-"]');
        await eoFeeInput.fill("0");
        await eoFeeInput.locator("..").getByRole("button", { name: /^Simpan$/i }).click();
        const isInputValid = await eoFeeInput.evaluate((el) => el.validity.valid);
        expect(isInputValid).toBe(false);
        expect(eoFeeSaved).toBe(false);
        await expect(sendBtn).toBeDisabled();
    });

    test("NF04. EO mengirim penawaran valid (vendor + Biaya Layanan EO) dan penawaran tampil di portal Klien", async ({ page, request }) => {
        // Vendor menerima tawaran pending untuk TARGET_EVENT agar syarat pengiriman penawaran terpenuhi
        for (const vendorEmail of ["vendor.pratama@evento.test", "vendor.aroma@evento.test"]) {
            const token = await apiToken(request, vendorEmail);
            const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
            const offersRes = await request.get("/api/vendor/job-offers", { headers });
            expect(offersRes.ok()).toBeTruthy();
            const offers = (await offersRes.json()).data || [];
            for (const offer of offers) {
                if (offer.event?.event_name === TARGET_EVENT) {
                    const acceptRes = await request.patch(`/api/vendor/job-offers/${offer.id}/response`, {
                        headers,
                        data: { status: "accepted" },
                    });
                    expect(acceptRes.ok()).toBeTruthy();
                }
            }
        }

        // EO login, atur Biaya Layanan EO valid, lalu kirim penawaran ke klien
        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");
        await page.getByText(TARGET_EVENT).first().click();

        const inspector = page.getByRole("dialog", { name: TARGET_EVENT });
        await expect(inspector).toBeVisible();

        const eoFeeInput = inspector.locator('input[id^="eo-fee-input-"]');
        await eoFeeInput.fill("5000000");
        await eoFeeInput.locator("..").getByRole("button", { name: /^Simpan$/i }).click();
        await expect(inspector.getByText(/Biaya (jasa|layanan) EO tersimpan\./i)).toBeVisible({ timeout: 10000 });

        const sendBtn = inspector.getByRole("button", { name: /Kirim penawaran ke klien/i });
        await expect(sendBtn).toBeEnabled({ timeout: 10000 });
        await sendBtn.click();

        const sendModal = page.getByRole("dialog", { name: /Kirim Penawaran ke Klien/i });
        await expect(sendModal).toBeVisible();
        await expect(sendModal.getByText(/Subtotal Paket Vendor/i)).toBeVisible();
        await expect(sendModal.getByText(/Biaya (Jasa|Layanan) EO/i).first()).toBeVisible();
        await expect(sendModal.getByText(/Rp\s*5\.000\.000/i).first()).toBeVisible();

        await sendModal.getByRole("button", { name: /^Kirim Penawaran$/i }).click();
        await expect(sendModal).toBeHidden({ timeout: 15000 });

        // Login sebagai Klien pemilik acara dan pastikan penawaran valid tampil
        await page.evaluate(() => localStorage.clear());
        await login(page, CLIENT_EMAIL);
        await page.goto("/client/offers");

        await expect(page.getByText(TARGET_EVENT).first()).toBeVisible({ timeout: 10000 });
        await expect(page.getByText(/Biaya (Jasa Event Organizer \(EO\)|Layanan EO)/i).first()).toBeVisible();
        await expect(page.getByText(/Rp\s*5\.000\.000/i).first()).toBeVisible();

        const totalRow = page.getByText("Total Nilai Penawaran").first().locator("..");
        await expect(totalRow).toBeVisible();
        await expect(totalRow).not.toContainText(/Rp\s*0$/);
    });

    test("NF05. EO dapat melihat ringkasan metrik di Dashboard Analitik EO", async ({ page }) => {
        await login(page, EO_EMAIL);
        await page.goto("/admin/dashboard");

        await expect(page.getByText(/Dashboard Analitik/i).first()).toBeVisible({ timeout: 10000 });
        await expect(page.getByText(/Pendapatan Selesai Diakui/i).first()).toBeVisible();
        await expect(page.getByText(/Kas Masuk Terverifikasi/i).first()).toBeVisible();
    });

    test("NF06. Klien dan Vendor tidak dapat mengakses frontend Kanban (/admin/kanban maupun /kanban)", async ({ page }) => {
        // 1. Role Klien
        await login(page, CLIENT_EMAIL);

        await page.goto("/admin/kanban");
        await expect(page).toHaveURL(/\/client\/dashboard/);
        await expect(page.getByText(/Papan Kanban Acara/i)).toHaveCount(0);

        await page.goto("/kanban");
        await expect(page.getByRole("heading", { name: /Halaman Tidak Ditemukan/i })).toBeVisible();
        await expect(page.getByText(/Papan Kanban Acara/i)).toHaveCount(0);

        // 2. Role Vendor
        await page.evaluate(() => localStorage.clear());
        await login(page, "vendor.aroma@evento.test");

        await page.goto("/admin/kanban");
        await expect(page).toHaveURL(/\/vendor\/dashboard/);
        await expect(page.getByText(/Papan Kanban Acara/i)).toHaveCount(0);

        await page.goto("/kanban");
        await expect(page.getByRole("heading", { name: /Halaman Tidak Ditemukan/i })).toBeVisible();
        await expect(page.getByText(/Papan Kanban Acara/i)).toHaveCount(0);

        // 3. Role EO tetap dapat mengakses /admin/kanban
        await page.evaluate(() => localStorage.clear());
        await login(page, EO_EMAIL);

        await page.goto("/admin/kanban");
        await expect(page).toHaveURL(/\/admin\/kanban/);
        await expect(page.getByText(/Papan Kanban Acara/i)).toBeVisible();
    });

    test("NF07. Drag kartu dari Persiapan ke Review Klien tidak memunculkan popup Set DP dan langsung ditolak", async ({
        page,
    }) => {
        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");
        await expect(page.getByText(/Papan Kanban Acara/i)).toBeVisible();

        const sourceCard = page.locator('[draggable="true"]', { hasText: "Pernikahan Akbar Raden & Ayu" }).first();
        await expect(sourceCard).toBeVisible({ timeout: 10000 });

        const clientReviewColumn = page
            .locator("div.w-80", { has: page.getByRole("heading", { name: /^Review Klien$/i }) })
            .first();
        await expect(clientReviewColumn).toBeVisible();

        const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
        await sourceCard.dispatchEvent("dragstart", { dataTransfer });
        await clientReviewColumn.dispatchEvent("dragover", { dataTransfer });
        await clientReviewColumn.dispatchEvent("drop", { dataTransfer });
        await sourceCard.dispatchEvent("dragend");

        // Popup Set DP tidak boleh muncul untuk perpindahan mundur dari Persiapan
        await expect(page.getByText(/Batas validasi: 10% - 100%/i)).toHaveCount(0);
        await expect(page.getByText(/Perpindahan Ditolak:/i)).toBeVisible({ timeout: 10000 });
        await expect(page.getByText(/Perpindahan mundur status tidak diizinkan/i)).toBeVisible();
    });

    test("NF08. Drag kartu dari Penyusunan Penawaran tanpa vendor ke Review Klien tidak memunculkan popup Set DP dan menampilkan warning", async ({
        page,
    }) => {
        await page.route("**/api/admin/kanban", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    events: [
                        {
                            id: 9902,
                            event_name: "Acara Tanpa Vendor Uji",
                            category: "seminar",
                            event_date: "2027-09-10",
                            kanban_status: "drafting_quotation",
                            estimated_budget: 20000000,
                            eo_fee: 0,
                            vendor_assignments: [],
                            payments: [],
                            client: { id: 1, name: "Klien Uji" },
                        },
                    ],
                }),
            });
        });

        await login(page, EO_EMAIL);
        await page.goto("/admin/kanban");
        await expect(page.getByText(/Papan Kanban Acara/i)).toBeVisible();

        const sourceCard = page.locator('[draggable="true"]', { hasText: "Acara Tanpa Vendor Uji" }).first();
        await expect(sourceCard).toBeVisible({ timeout: 10000 });

        const clientReviewColumn = page
            .locator("div.w-80", { has: page.getByRole("heading", { name: /^Review Klien$/i }) })
            .first();
        await expect(clientReviewColumn).toBeVisible();

        const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
        await sourceCard.dispatchEvent("dragstart", { dataTransfer });
        await clientReviewColumn.dispatchEvent("dragover", { dataTransfer });
        await clientReviewColumn.dispatchEvent("drop", { dataTransfer });
        await sourceCard.dispatchEvent("dragend");

        await expect(page.getByText(/Batas validasi: 10% - 100%/i)).toHaveCount(0);
        await expect(page.getByText(/Perpindahan Ditolak:/i)).toBeVisible();
        await expect(page.getByText(/Belum ada vendor yang di-assign ke acara ini\./i)).toBeVisible();
    });
});
