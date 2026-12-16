import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

const mockUseAuth = vi.fn();

vi.mock("../context/AuthContext", () => ({
    useAuth: () => mockUseAuth(),
}));

vi.mock("react-router-dom", async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        Navigate: ({ to }) => React.createElement("div", { "data-redirect-to": to }),
    };
});

import ProtectedRoute from "./ProtectedRoute";

const getRoleDashboard = (role) => {
    if (role === "eo") return "/admin/dashboard";
    if (role === "vendor") return "/vendor/dashboard";
    return "/client/dashboard";
};

function renderKanbanProtectedRoute(authState) {
    mockUseAuth.mockReturnValue({
        isLoading: false,
        getRoleDashboard,
        ...authState,
    });

    return renderToStaticMarkup(
        <MemoryRouter initialEntries={["/admin/kanban"]}>
            <Routes>
                <Route
                    path="/admin/kanban"
                    element={
                        <ProtectedRoute allowedRoles={["eo"]}>
                            <main>Papan Kanban Acara</main>
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </MemoryRouter>
    );
}

describe("ProtectedRoute - proteksi akses Kanban berdasarkan role", () => {
    it("mengizinkan role eo mengakses halaman Kanban", () => {
        const html = renderKanbanProtectedRoute({
            isAuthenticated: true,
            user: { role: "eo", is_email_verified: true },
        });

        expect(html).toContain("Papan Kanban Acara");
        expect(html).not.toContain("data-redirect-to");
    });

    it("memblokir role client dan mengarahkan ke /client/dashboard", () => {
        const html = renderKanbanProtectedRoute({
            isAuthenticated: true,
            user: { role: "client", is_email_verified: true },
        });

        expect(html).not.toContain("Papan Kanban Acara");
        expect(html).toContain('data-redirect-to="/client/dashboard"');
    });

    it("memblokir role vendor dan mengarahkan ke /vendor/dashboard", () => {
        const html = renderKanbanProtectedRoute({
            isAuthenticated: true,
            user: { role: "vendor", is_email_verified: true },
        });

        expect(html).not.toContain("Papan Kanban Acara");
        expect(html).toContain('data-redirect-to="/vendor/dashboard"');
    });

    it("memblokir pengguna yang belum login dan mengarahkan ke /login", () => {
        const html = renderKanbanProtectedRoute({
            isAuthenticated: false,
            user: null,
        });

        expect(html).not.toContain("Papan Kanban Acara");
        expect(html).toContain('data-redirect-to="/login"');
    });
});

describe("App.jsx - konfigurasi rute Kanban", () => {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const appSource = fs.readFileSync(path.resolve(currentDir, "../App.jsx"), "utf8");

    it("tidak lagi mendaftarkan rute pratinjau /kanban tanpa proteksi role", () => {
        expect(appSource).not.toMatch(/path=["']\/kanban["']/);
    });

    it("melindungi rute /admin/kanban dengan ProtectedRoute allowedRoles eo", () => {
        expect(appSource).toMatch(
            /path=["']\/admin\/kanban["'][\s\S]*?<ProtectedRoute\s+allowedRoles=\{\["eo"\]\}>[\s\S]*?<KanbanPage\s*\/>/
        );
    });
});
