import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

/**
 * E2E lanjutan: semua aksi dilakukan lewat tampilan, seperti pengguna asli.
 * Butuh database uji yang baru di-seed (php artisan migrate:fresh --seed), karena skenario mengubah data.
 * Persiapan data lewat API hanya dipakai bila data seed belum menyediakan kondisinya.
 */
const PASSWORD = "testing@123$";
const PNG = {
    name: "bukti.png",
    mimeType: "image/png",
    buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpVdAAAAABJRU5ErkJggg==",
        "base64",
    ),
};

test.use({ actionTimeout: 7000 });
test.setTimeout(45000);

async function login(page, email, password = PASSWORD) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(email);
    await page.locator("input[type='password']").fill(password);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function apiToken(request, email) {
    const res = await request.post("/api/login", { data: { email, password: PASSWORD } });
    expect(res.ok()).toBeTruthy();
    return (await res.json()).token;
}

const row = (page, text) => page.locator("tr", { hasText: text });

test("E01. EO login lewat form lalu keluar", async ({ page }) => {
    await login(page, "eo@evento.test");
    await expect(page).toHaveURL(/admin\/dashboard/);
    await page.getByRole("button", { name: "Keluar" }).first().click();
    await expect(page).toHaveURL((url) => url.pathname === "/login");
    await expect(page.locator("input[type='email']")).toBeVisible();
});

for (const [role, email, dashboard] of [
    ["Klien", "client@evento.test", "/client/dashboard"],
    ["Vendor", "vendor@evento.test", "/vendor/dashboard"],
]) {
    test(`E01b. ${role} login lewat form dan masuk ke dashboard sesuai peran`, async ({ page }) => {
        await login(page, email);
        await expect(page).toHaveURL((url) => url.pathname === dashboard);
    });
}

test("E02. Calon klien mendaftar akun dan diarahkan ke verifikasi email", async ({ page }) => {
    const email = `maya.uji+${randomUUID()}@evento.test`;
    await page.goto("/register");
    await page.getByPlaceholder("cth: Maya Pratama").fill("Maya Uji");
    await page.getByPlaceholder("nama@email.com").fill(email);
    await page.getByPlaceholder("Minimal 8 karakter").fill(PASSWORD);
    await page.getByPlaceholder("Ulangi kata sandi").fill(PASSWORD);
    await page.locator("form button[type='submit']").click();
    await expect(page).toHaveURL(/verify-email/);
    await expect(page.getByText(email, { exact: true })).toBeVisible();
});

test("E03. Klien mengajukan acara baru dari kalender", async ({ page }) => {
    await login(page, "client@evento.test");
    await page.goto("/client/booking");
    await page.locator("select").first().selectOption({ index: 0 });
    await page.locator(".react-calendar__tile:not([disabled])", { hasText: /^20$/ }).first().click();
    await page.getByPlaceholder(/Pernikahan Budi/).fill("Acara E2E Klien");
    await page.getByPlaceholder("Contoh: 250").fill("150");
    await page.getByPlaceholder("Contoh: 50.000.000").fill("45000000");
    await page.locator("form button[type='submit']").click();
    const confirm = page.getByRole("button", { name: /^ya/i });
    if (await confirm.isVisible({ timeout: 1500 }).catch(() => false)) await confirm.click();
    await expect(page.getByText(/berhasil/i).first()).toBeVisible();
});

test("E04. EO menerima pesanan masuk", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/orders");
    await row(page, "Acara E2E Klien").getByRole("button", { name: "Terima" }).click();
    const confirm = page.getByRole("button", { name: /^ya/i });
    if (await confirm.isVisible({ timeout: 1500 }).catch(() => false)) await confirm.click();
    await expect(page.getByText(/berhasil diterima/i).first()).toBeVisible();
});

test("E05. EO wajib mengisi alasan sebelum menolak pesanan (BUG048)", async ({ page }) => {
    const eventName = "Intimate Garden Engagement";
    const reason = "Kapasitas EO sudah penuh pada tanggal acara.";
    await login(page, "eo@evento.test");
    await page.goto("/admin/orders");
    await row(page, eventName).getByRole("button", { name: "Tolak" }).click();

    const reasonInput = page.getByPlaceholder(/Tanggal bertabrakan/);
    const submit = page.getByRole("button", { name: "Konfirmasi Tolak" });
    await submit.click();
    await expect(reasonInput).toHaveJSProperty("value", "");
    await expect(reasonInput).toHaveJSProperty("required", true);
    await expect(submit).toBeVisible();

    await reasonInput.fill("   ");
    await submit.click();
    await expect(page.getByText("Alasan penolakan wajib diisi.", { exact: true })).toBeVisible();
    await expect(submit).toBeVisible();

    await reasonInput.fill(reason);
    const [response] = await Promise.all([
        page.waitForResponse((res) => res.request().method() === "PATCH" && /\/api\/admin\/orders\/\d+\/reject$/.test(new URL(res.url()).pathname)),
        submit.click(),
    ]);
    expect(response.status()).toBe(200);
    await expect(submit).toBeHidden();

    await page.getByRole("button", { name: "Ditolak", exact: true }).click();
    await expect(row(page, eventName)).toContainText(reason);
});

test("E06. Penawaran yang sampai ke klien bernilai di atas Rp 0 (data awal Sweet 17th)", async ({ page }) => {
    await login(page, "ratna.sari@evento.test");
    const card = page.getByText("Total Nilai Penawaran:").first().locator("..");
    await expect(card).toBeVisible();
    await expect(card, "klien menerima penawaran bernilai Rp 0").not.toContainText(/Rp\s*0$/);
});

test("E06b. Klien menyetujui penawaran dan tagihan DP terbit", async ({ page, request }) => {
    const eo = { Authorization: `Bearer ${await apiToken(request, "eo@evento.test")}`, Accept: "application/json" };
    const vendor = { Authorization: `Bearer ${await apiToken(request, "vendor.pratama@evento.test")}`, Accept: "application/json" };
    // Persiapan: data awal tidak punya vendor pada acara ini, jadi EO menambahkan satu paket dan vendor menerimanya.
    const client = { Authorization: `Bearer ${await apiToken(request, "ratna.sari@evento.test")}`, Accept: "application/json" };
    expect((await request.post("/api/client/events/3/request-revision", { headers: client, data: { note: "Mohon dilengkapi" } })).ok()).toBeTruthy();
    const packages = await (await request.get("/api/vendor/packages", { headers: vendor })).json();
    const packageId = (packages.data ?? packages)[0].id;
    expect((await request.post("/api/events/3/vendors", { headers: eo, data: { package_id: packageId } })).ok()).toBeTruthy();
    const offers = await (await request.get("/api/vendor/job-offers", { headers: vendor })).json();
    const offer = (offers.data ?? offers).find((o) => (o.event?.id ?? o.event_id) === 3);
    expect((await request.patch(`/api/vendor/job-offers/${offer.id}/response`, { headers: vendor, data: { status: "accepted" } })).ok()).toBeTruthy();
    expect((await request.post("/api/events/3/send-quotation", { headers: eo, data: {} })).ok()).toBeTruthy();

    await login(page, "ratna.sari@evento.test");
    await page.getByText("Lihat Rincian & Review Penawaran").first().click();
    await page.getByRole("checkbox", { name: /menyetujui Syarat dan Ketentuan/i }).first().check();
    await page.getByRole("button", { name: "Setujui Penawaran" }).first().click();
    await page.getByRole("button", { name: "Ya, Setujui Penawaran" }).click();
    await expect(page.getByText("Penawaran Disetujui")).toBeVisible();
});

test("E07. Klien mengunggah bukti transfer pelunasan", async ({ page }) => {
    await login(page, "siti.aminah@evento.test");
    await page.goto("/client/payments");
    await page.getByRole("button", { name: "Pelunasan" }).click();
    await page.getByRole("button", { name: "Unggah Bukti Transfer" }).first().click();
    await page.locator("input[type='file']").setInputFiles(PNG);
    await page.getByRole("button", { name: "Unggah Bukti", exact: true }).click();
    await expect(page.getByText(/menunggu verifikasi/i).first()).toBeVisible();
});

test("E08. Tandai Lunas harus meminta konfirmasi dulu", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/payments");
    let verified = false;
    page.on("request", (req) => {
        if (req.url().includes("/verify") && req.method() === "PATCH") verified = true;
    });
    await page.getByRole("button", { name: "Tandai Lunas" }).first().click();
    await page.waitForTimeout(2000);
    expect(verified, "pembayaran langsung disimpan lunas tanpa dialog konfirmasi").toBeFalsy();
});

test("E09. Vendor menerima tawaran pekerjaan", async ({ page }) => {
    await login(page, "vendor.pratama@evento.test");
    await page.goto("/vendor/job-offers");
    await page.getByRole("button", { name: "Terima Tawaran" }).first().click();
    const confirm = page.getByRole("button", { name: /^ya/i });
    if (await confirm.isVisible({ timeout: 2000 }).catch(() => false)) await confirm.click();
    await expect(page.getByText(/berhasil diterima/i).first()).toBeVisible();
});

test("E10. Vendor menambah paket jasa", async ({ page }) => {
    await login(page, "vendor.pratama@evento.test");
    await page.goto("/vendor/packages/create");
    await page.locator("input[name='package_name']").fill("Paket E2E Panggung");
    await page.locator("textarea[name='description']").fill("Panggung ukuran sedang untuk uji");
    await page.locator("input[name='price']").fill("2500000");
    await page.getByRole("button", { name: "Tambah Paket" }).click();
    const ok = page.getByRole("button", { name: /^(ok|oke|mengerti|tutup)/i });
    if (await ok.isVisible({ timeout: 2000 }).catch(() => false)) await ok.click();
    await page.goto("/vendor/packages");
    await expect(page.getByText("Paket E2E Panggung").first()).toBeVisible();
});

test("E11. EO menambah kategori acara", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "Tambah Kategori" }).click();
    await page.getByPlaceholder("Contoh: Wedding, Ulang Tahun, Konser Musik").fill("Pameran Seni");
    await page.locator("form button[type='submit']").click();
    await expect(row(page, "Pameran Seni")).toBeVisible();
});

test("E12. Kartu Permintaan Batal di dashboard membuka tab yang sesuai", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/dashboard");
    await page.getByText("Permintaan Batal", { exact: true }).first().click();
    await expect(page).toHaveURL(/admin\/orders/);
    await expect(page.getByText(/Annual Corporate Gathering|Pernikahan Akbar|alasan/i).first(), "daftar yang tampil bukan Permintaan Batal").toBeVisible({ timeout: 4000 });
    await expect(row(page, "Intimate Garden Engagement")).toHaveCount(0);
});

test("E13. Nomor WhatsApp berisi huruf harus ditolak", async ({ page }) => {
    await login(page, "client@evento.test");
    await page.goto("/profile");
    await page.getByPlaceholder("Contoh: 081234567890").fill("abcdefgh");
    await page.getByRole("button", { name: "Simpan Perubahan Profil" }).click();
    await page.waitForTimeout(2000);
    await expect(page.getByText(/profil berhasil diperbarui/i), "huruf diterima sebagai nomor WhatsApp").toHaveCount(0);
});

test("E14. EO memasukkan pesanan manual lewat Smart Calendar", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/smart-calendar");
    await page.getByPlaceholder("Nama Klien (cth: Andi & Sari)").fill("Ibu Rina");
    await page.locator("select").first().selectOption({ index: 1 });
    await page.getByPlaceholder("Contoh: Resepsi Pernikahan Andi & Sari (Urgent)").fill("Acara Manual E2E");
    await page.getByPlaceholder("Contoh: 250").fill("200");
    await page.getByPlaceholder("Contoh: 50.000.000").fill("30000000");
    await page.locator(".react-calendar__tile:not([disabled])", { hasText: /^23$/ }).first().click();
    await page.locator("form button[type='submit']").click();
    const confirm = page.getByRole("button", { name: /^ya/i });
    if (await confirm.isVisible({ timeout: 1500 }).catch(() => false)) await confirm.click();
    await expect(page.getByText(/berhasil/i).first()).toBeVisible();
});

test("E15. Permintaan reset kata sandi", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByPlaceholder("nama@email.com").fill("hendra.tech@evento.test");
    await page.locator("form button[type='submit']").click();
    await expect(page.getByText("Instruksi Pemulihan Dikirim")).toBeVisible();
});

test("E16. Klien mengajukan pembatalan acara", async ({ page, request }) => {
    const token = await apiToken(request, "siti.aminah@evento.test");
    const list = await request.get("/api/client/events", { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
    expect(list.ok()).toBeTruthy();
    await login(page, "siti.aminah@evento.test");
    await page.goto("/client/booked-events");
    await page.getByText("Klik untuk Lihat Detail").first().click();
    await page.getByRole("button", { name: "Ajukan Pembatalan" }).first().click();
    await page.getByPlaceholder(/Jelaskan alasan Anda/).fill("Acara keluarga harus ditunda tahun depan");
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "Ajukan Pembatalan" }).last().click();
    await expect(page.getByText(/menunggu|berhasil/i).first()).toBeVisible();
});

test("E17. Tombol lihat kata sandi bisa dipakai berulang kali", async ({ page }) => {
    for (const path of ["/login", "/register"]) {
        await page.goto(path);
        const input = page.locator("input[placeholder='••••••••'], input[placeholder='Minimal 8 karakter']").first();
        const eye = page.locator("button[aria-label*='sandi' i], input[placeholder='Minimal 8 karakter'] ~ button").first();
        for (const type of ["text", "password", "text", "password"]) {
            await eye.click();
            await expect(input).toHaveAttribute("type", type);
        }
    }
});

test("E18. Halaman vendor tidak bergeser ke samping di layar HP", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await login(page, "vendor@evento.test");
    for (const path of ["/vendor/dashboard", "/vendor/packages", "/vendor/job-offers"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} melebar ${overflow}px`).toBeLessThanOrEqual(0);
    }
});

test("E19. Tagihan data awal bisa dilihat buktinya oleh EO", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/payments");
    await page.getByRole("button", { name: "Lihat Bukti" }).first().click();
    await expect(page.locator("img[src*='payment'], img[src*='unsplash'], img[src*='storage']").first()).toBeVisible();
});
