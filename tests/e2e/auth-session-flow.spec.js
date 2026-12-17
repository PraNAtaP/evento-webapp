import { expect, test } from "@playwright/test";

test("tautan reset dipakai untuk pemulihan sandi tanpa membuat sesi login", async ({ page }) => {
    await page.route("**/api/reset-password", (route) =>
        route.fulfill({ json: { message: "Kata sandi berhasil diperbarui." } })
    );

    await page.goto("/reset-password?token=reset-demo&email=klien%40evento.test");
    const passwords = page.locator('input[type="password"]');
    await passwords.nth(0).fill("SandiUjiBaru123");
    await passwords.nth(1).fill("SandiUjiBaru123");

    const request = page.waitForRequest((candidate) =>
        candidate.url().endsWith("/api/reset-password") && candidate.method() === "POST"
    );
    await page.getByRole("button", { name: "Simpan Kata Sandi Baru" }).click();

    const submit = await request;
    expect(submit.postDataJSON().token).toBe("reset-demo");
    expect(submit.headers().authorization).toBeUndefined();
    await expect(page.getByText(/kata sandi berhasil diperbarui/i)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("auth_token"))).toBeNull();
});

test("akun yang sudah punya sesi bisa lanjut setelah verifikasi email", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("auth_token", "sesi-uji"));
    let checks = 0;
    await page.route("**/api/**", (route) => {
        if (new URL(route.request().url()).pathname === "/api/user") {
            checks++;
            return route.fulfill({ json: { user: {
                id: 1, name: "Klien Uji", role: "client", email: "klien@evento.test",
                is_email_verified: checks > 1,
            } } });
        }

        return route.fulfill({ json: { events: [] } });
    });

    await page.goto("/verify-email");
    await expect(page).toHaveURL(/\/client\/dashboard\?verified=1$/);
    expect(await page.evaluate(() => localStorage.getItem("auth_token"))).toBe("sesi-uji");
});
