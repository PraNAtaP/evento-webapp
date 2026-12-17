import { expect, test } from "@playwright/test";

const paginated = (data) => ({ data, current_page: 1, last_page: 1 });
const event = { event_name: "Seminar Pengujian", event_date: "2026-11-21", kanban_status: "done" };
const assignment = { id: 12, package_name: "Paket audio", payout_status: "paid", payout_nominal: 1250000, eo_offer_status: "accepted", vendor: { business_name: "Studio Audio" }, event };
const payment = { id: 10, nominal: 2000000, payment_type: "dp", status: "paid", event };

async function mockPortal(page, user, responses = {}) {
    await page.addInitScript(() => localStorage.setItem("auth_token", "test-session"));
    await page.route("**/api/**", async route => {
        const path = new URL(route.request().url()).pathname;
        await route.fulfill({ json: path === "/api/user" ? { user } : responses[path] ?? { data: [], events: [] } });
    });
}

for (const role of ["client", "vendor", "eo"]) {
    test(`OPS01. ${role} membuka halaman ulasannya`, async ({ page }) => {
        const prefix = role === "eo" ? "admin" : role;
        const comment = role === "client" ? "Ulasan yang saya tulis" : "Ulasan masuk dari klien";
        await mockPortal(page, { id: 1, name: "Pengguna Uji", role, is_email_verified: true, vendor: { status: "approved" } }, {
            "/api/reviews/inbox": paginated([{ id: 1, event, comment, rating: 4, vendor: assignment.vendor, client: { name: "Klien Uji" } }]),
        });
        await page.goto(`/${prefix}/reviews`);
        await expect(page.getByText(comment, { exact: true })).toBeVisible();
        await expect(page.getByText("4/5", { exact: true })).toBeVisible();
    });
}

test("OPS02. Honor pekerjaan selesai tetap muncul pada dashboard dan riwayat Vendor", async ({ page }) => {
    await mockPortal(page, { id: 1, name: "Vendor Uji", role: "vendor", is_email_verified: true, vendor: { status: "approved" } }, {
        "/api/vendor/job-history": { history: paginated([assignment]), summary: { paid_count: 1, paid_total: 1250000 } },
    });
    await page.goto("/vendor/dashboard");
    await expect(page.getByText(/1.250.000/).first()).toBeVisible();
    await page.getByRole("link", { name: "Riwayat Pekerjaan" }).click();
    await expect(page.getByRole("heading", { name: event.event_name })).toBeVisible();
    await expect(page.getByRole("button", { name: "Lihat voucher" })).toBeVisible();
});

test("OPS03 dan OPS04. EO melihat vendor di riwayat acara dan transaksi di Rekap Kas", async ({ page }) => {
    await mockPortal(page, { id: 1, name: "EO Uji", role: "eo" }, {
        "/api/admin/event-history": paginated([{ ...event, id: 42, vendor_assignments: [assignment], payments: [payment] }]),
        "/api/admin/cash-summary": { summary: { income: 2000000, expense: 1250000, net: 750000 }, income: paginated([payment]), expense: paginated([assignment]) },
    });
    await page.goto("/admin/event-history");
    await page.getByText(`${event.event_name} · Selesai`, { exact: true }).click();
    await expect(page.getByText(/Studio Audio · Paket audio · Diterima/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Lihat voucher" })).toBeVisible();

    await page.getByRole("link", { name: "Rekap Kas" }).click();
    await expect(page.getByText(/750.000/, { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pembayaran klien" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pencairan vendor" })).toBeVisible();
});

test("OPS05. Vendor terverifikasi menunggu persetujuan sebelum membuka dashboard", async ({ page }) => {
    const vendor = { status: "pending", is_active: false };
    await mockPortal(page, { id: 1, name: "Vendor Baru", role: "vendor", is_email_verified: true, vendor }, {
        "/api/vendor/job-history": { history: paginated([]), summary: { paid_count: 0, paid_total: 0 } },
    });
    await page.goto("/vendor/dashboard");
    await expect(page).toHaveURL(/\/vendor\/approval-status$/);
    await expect(page.getByRole("heading", { name: "Menunggu persetujuan EO" })).toBeVisible();

    vendor.status = "approved";
    vendor.is_active = true;
    await page.getByRole("button", { name: "Cek status" }).click();
    await expect(page).toHaveURL(/\/vendor\/dashboard$/);
});
