import { describe, expect, it } from "vitest";
import {
    INDONESIA_PROVINCES,
    getCitiesByProvince,
    isValidIndonesianRegion,
} from "./indonesiaRegions";

describe("indonesiaRegions", () => {
    it("memuat 38 provinsi resmi di Indonesia", () => {
        expect(INDONESIA_PROVINCES).toHaveLength(38);
        expect(INDONESIA_PROVINCES).toContain("Jawa Timur");
        expect(INDONESIA_PROVINCES).toContain("DKI Jakarta");
        expect(INDONESIA_PROVINCES).toContain("Papua Selatan");
    });

    it("mengembalikan daftar kota/kabupaten untuk provinsi Indonesia yang valid", () => {
        const jatimCities = getCitiesByProvince("Jawa Timur");
        expect(jatimCities).toContain("Kota Malang");
        expect(jatimCities).toContain("Kota Surabaya");
        expect(getCitiesByProvince("Tokyo")).toEqual([]);
    });

    it("memvalidasi pasangan provinsi dan kota khusus wilayah Indonesia", () => {
        expect(isValidIndonesianRegion("Jawa Timur", "Kota Malang")).toBe(true);
        expect(isValidIndonesianRegion("DKI Jakarta", "Kota Jakarta Selatan")).toBe(true);
        expect(isValidIndonesianRegion("Tokyo", "Shibuya")).toBe(false);
        expect(isValidIndonesianRegion("DKI Jakarta", "Singapore")).toBe(false);
        expect(isValidIndonesianRegion("", "")).toBe(false);
    });
});
