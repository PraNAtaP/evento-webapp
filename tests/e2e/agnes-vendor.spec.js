import { test, expect } from "@playwright/test";

const PASSWORD = "testing@123$";
const VENDOR_EMAIL = "vendor.pratama@evento.test";

async function login(page) {
    await page.goto("/login");

    await page.locator("input[type='email']").fill(VENDOR_EMAIL);
    await page.locator("input[type='password']").fill(PASSWORD);

    await page.getByRole("button", { name: /masuk/i }).click();

    await page.waitForURL(
        (url) => !url.pathname.startsWith("/login")
    );
}

test.setTimeout(60000);

// AG01 - Vendor login dan membuka halaman tawaran pekerjaan
test("AG01. Vendor login dan melihat tawaran serta pekerjaan aktif", async ({ page }) => {
    await login(page);

    await page.goto("/vendor/job-offers");

    await expect(
        page.getByRole("heading", {
            name: /tawaran pekerjaan & progres acara/i
        })
    ).toBeVisible();

    await expect(
        page.getByText("Pekerjaan Aktif Berjalan").first()
    ).toBeVisible();
});

// AG02 - Vendor melihat pekerjaan aktif dan formulir progres
test("AG02. Vendor melihat pekerjaan aktif dan formulir progres", async ({ page }) => {
    await login(page);

    await page.goto("/vendor/job-offers");

    await expect(
        page.getByText("Pameran Industri Kreatif Jakarta 2027").first()
    ).toBeVisible();

    await expect(
        page.getByText("Tambah Update Progres Pekerjaan").first()
    ).toBeVisible();

    await expect(
        page.getByPlaceholder(/persiapan bahan dan dekorasi/i).first()
    ).toBeVisible();

    await expect(
        page.getByRole("button", {
            name: /simpan progres & beritahu eo/i
        }).first()
    ).toBeVisible();
});

// AG03 - Vendor mengirim catatan progres pekerjaan
test("AG03. Vendor berhasil mengirim catatan progres pekerjaan", async ({ page }) => {
    await login(page);

    await page.goto("/vendor/job-offers");

    const progressNote =
        "Pengujian E2E Agnes: persiapan pekerjaan telah dimulai.";

    await expect(
        page.getByText("Pameran Industri Kreatif Jakarta 2027").first()
    ).toBeVisible();

    await page.getByPlaceholder(/persiapan bahan dan dekorasi/i)
        .first()
        .fill(progressNote);

    await page.getByRole("button", {
        name: /simpan progres & beritahu eo/i
    }).first().click();

    await expect(
        page.getByText(/catatan progres berhasil disimpan/i)
    ).toBeVisible({ timeout: 15000 });

    await expect(
        page.getByText(progressNote).first()
    ).toBeVisible({ timeout: 15000 });
});

// AG04 - Vendor memiliki fasilitas unggah foto progres
test("AG04. Vendor dapat mengakses fasilitas unggah foto progres", async ({ page }) => {
    await login(page);

    await page.goto("/vendor/job-offers");

    await expect(
        page.getByText("Pameran Industri Kreatif Jakarta 2027").first()
    ).toBeVisible();

    const photoInput = page.locator(
        'input[type="file"][accept*="image"]'
    ).first();

    await expect(photoInput).toHaveCount(1);

    await expect(photoInput).toHaveAttribute(
        "accept",
        /image/
    );
});
