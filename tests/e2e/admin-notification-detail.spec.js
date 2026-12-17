import { expect, test } from "@playwright/test";

const notifications = [
    {
        id: "booking",
        title: "Pesanan baru",
        action_url: "/admin/orders",
        metadata: { event_id: 42 },
        is_read: false,
    },
    {
        id: "payment",
        title: "Bukti pembayaran masuk",
        action_url: "/admin/payments",
        metadata: { event_id: 42, payment_id: 16 },
        is_read: true,
    },
    {
        id: "vendor",
        title: "Pendaftar vendor baru",
        action_url: "/admin/vendors",
        metadata: { vendor_id: 7 },
        is_read: false,
    },
];

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("auth_token", "token-pengujian"));
    await page.route("**/api/**", async (route) => {
        const path = new URL(route.request().url()).pathname;
        const responses = {
            "/api/user": { user: { id: 1, name: "Admin EO", role: "eo", email_verified_at: "2026-12-17" } },
            "/api/admin/notifications": { data: notifications, summary: { unread_count: 2, total_count: 3 } },
            "/api/admin/notifications/vendor/read": { unread_count: 1 },
            "/api/events/42": { data: { id: 42, event_name: "Seminar dari kotak masuk", kanban_status: "request" } },
            "/api/events/42/discussions": { data: [] },
            "/api/payments": {
                payments: [
                    { id: 16, status: "paid", event: { event_name: "Pembayaran dari kotak masuk" } },
                    { id: 17, status: "pending_verification", event: { event_name: "Pembayaran lain" } },
                ],
            },
            "/api/admin/vendors/7": { data: { id: 7, business_name: "Vendor dari kotak masuk", status: "pending" } },
        };

        if (path === "/api/admin/notifications/booking/read") {
            await route.fulfill({ status: 500, json: { message: "Penyimpanan status baca gagal" } });
            return;
        }

        await route.fulfill({ json: responses[path] ?? { data: [], events: [] } });
    });
});

async function openDetail(page, index) {
    await page.getByRole("button", { name: "Kotak Masuk Notifikasi" }).click();
    await page.getByRole("button", { name: "Buka rincian" }).nth(index).click();
}

test("rincian acara tetap terbuka saat pembaruan status baca gagal", async ({ page }) => {
    await page.goto("/admin/orders");
    await openDetail(page, 0);

    await expect(page).toHaveURL(/\/admin\/kanban\?event=42$/);
    await expect(page.getByRole("dialog", { name: "Seminar dari kotak masuk" })).toBeVisible();
});

test("notifikasi yang sudah dibaca tetap membuka pembayaran yang tepat", async ({ page }) => {
    await page.goto("/admin/orders");
    await openDetail(page, 1);

    await expect(page).toHaveURL(/\/admin\/payments\?payment=16$/);
    await expect(page.getByText("Pembayaran dari kotak masuk")).toBeVisible();
    await expect(page.getByText("Pembayaran lain")).toHaveCount(0);
});

test("rincian vendor terbuka dari notifikasi", async ({ page }) => {
    await page.goto("/admin/vendors");
    const markedRead = page.waitForResponse("**/api/admin/notifications/vendor/read");
    await openDetail(page, 2);

    await expect(page).toHaveURL(/\/admin\/vendors\?vendor=7$/);
    await expect(page.getByRole("heading", { name: "Vendor dari kotak masuk" })).toBeVisible();
    expect((await markedRead).ok()).toBe(true);
    await page.getByRole("button", { name: "Tutup", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/vendors$/);
});
