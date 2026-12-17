import { describe, expect, it } from "vitest";
import {
    CATEGORY_CONFIG,
    checkRangeOverlap,
    formatDateToDMY,
    formatDateToYMD,
    generateWhatsAppUrl,
    normalizeWhatsAppPhone,
    parseYmdLocal,
} from "./BookingCalendar";

describe("CATEGORY_CONFIG", () => {
    it("menyimpan batas hari persiapan minimum untuk kategori bawaan", () => {
        expect(CATEGORY_CONFIG.wedding.minDays).toBe(60);
        expect(CATEGORY_CONFIG.seminar.minDays).toBe(30);
        expect(CATEGORY_CONFIG.birthday.minDays).toBe(14);
    });
});

describe("formatDateToYMD", () => {
    it("memformat objek Date menjadi YYYY-MM-DD dengan padding nol", () => {
        expect(formatDateToYMD(new Date(2026, 0, 5))).toBe("2026-01-05");
        expect(formatDateToYMD(new Date(2026, 11, 25))).toBe("2026-12-25");
    });

    it("mengembalikan string kosong bila input kosong", () => {
        expect(formatDateToYMD(null)).toBe("");
        expect(formatDateToYMD(undefined)).toBe("");
    });
});

describe("parseYmdLocal", () => {
    it("mem-parsing YYYY-MM-DD sebagai tanggal lokal tanpa pergeseran hari", () => {
        const parsed = parseYmdLocal("2027-01-15");
        expect(parsed).toBeInstanceOf(Date);
        expect(formatDateToYMD(parsed)).toBe("2027-01-15");
        expect(parsed.getHours()).toBe(0);
    });

    it("mengembalikan null untuk input kosong atau tidak valid", () => {
        expect(parseYmdLocal("")).toBeNull();
        expect(parseYmdLocal(null)).toBeNull();
        expect(parseYmdLocal("bukan-tanggal")).toBeNull();
    });
});

describe("formatDateToDMY", () => {
    it("memformat string YYYY-MM-DD dan objek Date ke dd/MM/yyyy", () => {
        expect(formatDateToDMY("2026-08-17")).toBe("17/08/2026");
        expect(formatDateToDMY(new Date(2026, 2, 9))).toBe("09/03/2026");
    });

    it("mengembalikan string kosong untuk input kosong atau tidak valid", () => {
        expect(formatDateToDMY("")).toBe("");
        expect(formatDateToDMY(null)).toBe("");
        expect(formatDateToDMY("bukan-tanggal")).toBe("");
    });
});

describe("checkRangeOverlap", () => {
    const booked = ["2026-11-10", "2026-11-15", "2026-11-16"];

    it("mengembalikan true bila rentang melewati tanggal yang sudah terisi", () => {
        expect(
            checkRangeOverlap(new Date(2026, 10, 14), new Date(2026, 10, 17), booked)
        ).toBe(true);
        expect(
            checkRangeOverlap(new Date(2026, 10, 10), new Date(2026, 10, 10), booked)
        ).toBe(true);
    });

    it("tetap mendeteksi bentrok meski urutan tanggal mulai dan selesai terbalik", () => {
        expect(
            checkRangeOverlap(new Date(2026, 10, 18), new Date(2026, 10, 14), booked)
        ).toBe(true);
    });

    it("mengembalikan false bila rentang kosong dari bentrok atau daftar booking kosong", () => {
        expect(
            checkRangeOverlap(new Date(2026, 10, 11), new Date(2026, 10, 14), booked)
        ).toBe(false);
        expect(
            checkRangeOverlap(new Date(2026, 10, 14), new Date(2026, 10, 16), [])
        ).toBe(false);
        expect(checkRangeOverlap(null, new Date(2026, 10, 16), booked)).toBe(false);
    });
});

describe("normalizeWhatsAppPhone", () => {
    it("menormalisasi format lokal 08xx, +62, spasi, dan strip menjadi 628xx", () => {
        expect(normalizeWhatsAppPhone("0812-3456-7890")).toBe("6281234567890");
        expect(normalizeWhatsAppPhone("+62 813-9876-5432")).toBe("6281398765432");
        expect(normalizeWhatsAppPhone("81511223344")).toBe("6281511223344");
    });

    it("mengembalikan nomor fallback bila input kosong atau tidak memiliki digit", () => {
        expect(normalizeWhatsAppPhone("")).toBe("6281234567890");
        expect(normalizeWhatsAppPhone(null)).toBe("6281234567890");
        expect(normalizeWhatsAppPhone(undefined)).toBe("6281234567890");
        expect(normalizeWhatsAppPhone("---")).toBe("6281234567890");
    });
});

describe("generateWhatsAppUrl", () => {
    it("membentuk tautan wa.me dengan kategori dan tanggal ter-encode", () => {
        const url = generateWhatsAppUrl({
            phone: "6281234567890",
            category: "wedding",
            targetDate: "20/12/2026",
        });

        expect(url).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
        expect(decodeURIComponent(url)).toContain("Wedding");
        expect(decodeURIComponent(url)).toContain("20/12/2026");
    });

    it("menormalisasi nomor dinamis EO dari format lokal dan memakai fallback bila kosong", () => {
        const dynamicUrl = generateWhatsAppUrl({
            phone: "0813-9876-5432",
            category: "seminar",
        });
        expect(dynamicUrl).toMatch(/^https:\/\/wa\.me\/6281398765432\?text=/);
        expect(decodeURIComponent(dynamicUrl)).toContain("Seminar");

        const fallbackUrl = generateWhatsAppUrl({
            phone: undefined,
            category: "birthday",
        });
        expect(fallbackUrl).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
        expect(decodeURIComponent(fallbackUrl)).toContain("Birthday");
    });
});
