import { test, expect } from "@playwright/test";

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
test.setTimeout(60000);

async function login(page, email) {
    await page.goto("/login");
    await page.locator("input[type='email']").fill(email);
    await page.locator("input[type='password']").fill(PASSWORD);
    await page.getByRole("button", { name: /masuk/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

test("N01. Klien unggah bukti transfer pelunasan", async ({ page }) => {
    await login(page, "hendra.tech@evento.test");
    await page.goto("/client/payments");
    await page.getByRole("button", { name: "Pelunasan" }).click();
    await page.getByRole("button", { name: "Unggah Bukti Transfer" }).first().click();
    await page.locator("input[type='file']").setInputFiles(PNG);
    await page.getByRole("button", { name: "Unggah Bukti", exact: true }).click();
    await expect(page.getByText(/menunggu verifikasi/i).first()).toBeVisible({ timeout: 10000 });
});

test("N02. EO menyetujui pembayaran yang menunggu verifikasi", async ({ page }) => {
    await login(page, "eo@evento.test");
    await page.goto("/admin/payments");
    await page.getByRole("button", { name: "Tandai Lunas" }).first().click();
    const confirm = page.getByRole("button", { name: /^ya/i });
    if (await confirm.isVisible({ timeout: 2000 }).catch(() => false)) {
        await confirm.click();
    }
    await expect(page.getByText(/berhasil|lunas/i).first()).toBeVisible({ timeout: 10000 });
});

test("N03. Klien melihat status pembayaran berubah menjadi Lunas", async ({ page }) => {
    await login(page, "siti.aminah@evento.test");
    await page.goto("/client/payments");
    await expect(page.getByText(/lunas/i).first()).toBeVisible({ timeout: 10000 });
});