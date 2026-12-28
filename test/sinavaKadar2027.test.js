import { describe, it, expect, jest, afterEach } from "@jest/globals";
import { computeUnitPriceForPackage, getAllValidUnitPrices } from "../utils/packagePricing.js";
import {
  SINAVA_KADAR_2027,
  getSinavaKadarTier,
  getSinavaKadarOverride,
  getSinavaKadarSnapshot,
  isKnownSinavaKadarPriceKurus,
} from "../utils/sinavaKadar2027.js";

// DB'deki gerçek "Sınava Kadar" / "LGS'ye Kadar" plan şekliyle birebir.
const sinavaKadarPlan = { label: "Sınava Kadar", unitPrice: 2790000, priceText: "27.900", oldPriceText: "32.900" };
const haftaPlan = { label: "4 Hafta", unitPrice: 389000 };
const yksPkg = { slug: "yks-kocluk-paketi", plans: [haftaPlan, sinavaKadarPlan] };
const lgsPkg = { slug: "lgs-kocluk-paketi", plans: [haftaPlan, { ...sinavaKadarPlan, label: "LGS'ye Kadar" }] };
const temelPaket = { slug: "temel-kocluk-paketi", unitPrice: 200000, plans: [] };

describe("getSinavaKadarTier — sınır tarihleri", () => {
  afterEach(() => jest.useRealTimers());

  it("31 Aralık 2026 23:59 İstanbul → legacy (eski statik fiyat)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-31T20:59:59.000Z"));
    expect(getSinavaKadarTier()).toEqual({ phase: "legacy" });
  });

  it("1 Ocak 2027 00:00 İstanbul → Ocak kademesi (21.000, 6 taksit)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-31T21:00:00.000Z"));
    const status = getSinavaKadarTier();
    expect(status.phase).toBe("tier");
    expect(status.tier.priceKurus).toBe(2100000);
    expect(status.tier.maxInstallment).toBe(6);
  });

  it("31 Ocak 2027 23:59 İstanbul → hâlâ Ocak kademesi", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-31T20:59:59.000Z"));
    const status = getSinavaKadarTier();
    expect(status.phase).toBe("tier");
    expect(status.tier.priceKurus).toBe(2100000);
  });

  it("1 Şubat 2027 00:00 İstanbul → Şubat kademesi (17.500, 5 taksit)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-31T21:00:00.000Z"));
    const status = getSinavaKadarTier();
    expect(status.tier.priceKurus).toBe(1750000);
    expect(status.tier.maxInstallment).toBe(5);
  });

  it("1 Mart 2027 00:00 İstanbul → Mart kademesi (14.000, 4 taksit)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-28T21:00:00.000Z"));
    const status = getSinavaKadarTier();
    expect(status.tier.priceKurus).toBe(1400000);
    expect(status.tier.maxInstallment).toBe(4);
  });

  it("30 Nisan 2027 23:59 İstanbul → hâlâ Nisan kademesi (10.500, 3 taksit)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-04-30T20:59:59.000Z"));
    const status = getSinavaKadarTier();
    expect(status.phase).toBe("tier");
    expect(status.tier.priceKurus).toBe(1050000);
    expect(status.tier.maxInstallment).toBe(3);
  });

  it("1 Mayıs 2027 00:00 İstanbul → unavailable", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-04-30T21:00:00.000Z"));
    expect(getSinavaKadarTier()).toEqual({ phase: "unavailable" });
  });

  it("enabled:false → her zaman legacy (tarih kademe içinde olsa bile)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-15T12:00:00.000Z"));
    const status = getSinavaKadarTier(new Date(), { ...SINAVA_KADAR_2027, enabled: false });
    expect(status).toEqual({ phase: "legacy" });
  });
});

describe("getSinavaKadarOverride — kapsam kontrolü", () => {
  afterEach(() => jest.useRealTimers());

  it("Kapsam dışı slug (Temel Paket) → null, hiçbir şey override edilmez", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-15T12:00:00.000Z"));
    expect(getSinavaKadarOverride("temel-kocluk-paketi", 1)).toBeNull();
  });

  it("Kapsamdaki paket ama yanlış plan index (0 = 4 Hafta) → null", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-15T12:00:00.000Z"));
    expect(getSinavaKadarOverride("yks-kocluk-paketi", 0)).toBeNull();
  });

  it("planIndex verilmezse (null/undefined) → null", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-15T12:00:00.000Z"));
    expect(getSinavaKadarOverride("yks-kocluk-paketi", null)).toBeNull();
    expect(getSinavaKadarOverride("yks-kocluk-paketi", undefined)).toBeNull();
  });
});

describe("Tutar hesabı — sinava-kadar-2027 (computeUnitPriceForPackage / getAllValidUnitPrices)", () => {
  afterEach(() => jest.useRealTimers());

  it("Legacy (1 Ocak 2027 öncesi): YKS/LGS Sınava Kadar → 2.790.000 kuruş (27.900 TL), değişmez", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-20T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(yksPkg, 1)).toBe(2790000);
    expect(computeUnitPriceForPackage(lgsPkg, 1)).toBe(2790000);
  });

  it("Ocak kademesi: YKS/LGS Sınava Kadar → 2.100.000 kuruş (21.000 TL)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-10T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(yksPkg, 1)).toBe(2100000);
    expect(computeUnitPriceForPackage(lgsPkg, 1)).toBe(2100000);
  });

  it("Şubat kademesi: → 1.750.000 kuruş (17.500 TL)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-10T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(yksPkg, 1)).toBe(1750000);
  });

  it("1 Mayıs sonrası (unavailable): Sınava Kadar fiyatı null döner (satın alınamaz)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-05-10T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(yksPkg, 1)).toBeNull();
    expect(computeUnitPriceForPackage(lgsPkg, 1)).toBeNull();
  });

  it("Sezon ortasında bile '4 Hafta' planı (index 0) etkilenmez → 389.000 kuruş", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-10T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(yksPkg, 0)).toBe(389000);
  });

  it("Temel Paket (kapsam dışı, plans yok) hiçbir zaman etkilenmez", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-02-10T12:00:00.000Z"));
    expect(computeUnitPriceForPackage(temelPaket, null)).toBe(200000);
  });

  it("getAllValidUnitPrices — tier fazında SADECE kademe fiyatı geçerli, eski 27.900 geçerli DEĞİL", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-10T12:00:00.000Z"));
    const valid = getAllValidUnitPrices(yksPkg);
    expect(valid).toContain(2100000);
    expect(valid).not.toContain(2790000);
    expect(valid).toContain(389000); // "4 Hafta" planı hâlâ geçerli
  });

  it("getAllValidUnitPrices — unavailable fazında Sınava Kadar'ın hiçbir fiyatı geçerli değil, '4 Hafta' etkilenmez", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-05-10T12:00:00.000Z"));
    const valid = getAllValidUnitPrices(yksPkg);
    expect(valid).not.toContain(2790000);
    expect(valid.some((p) => isKnownSinavaKadarPriceKurus(p))).toBe(false);
    expect(valid).toContain(389000);
  });

  it("getAllValidUnitPrices — legacy fazında eski statik 27.900 geçerli (davranış değişmedi)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-20T12:00:00.000Z"));
    expect(getAllValidUnitPrices(yksPkg)).toContain(2790000);
  });
});

describe("getSinavaKadarSnapshot — vitrin özeti (kozmetik, ödemeye karışmaz)", () => {
  afterEach(() => jest.useRealTimers());

  it("Ocak kademesinde doğru TL'ye çevrilmiş özet döner", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-10T12:00:00.000Z"));
    const snap = getSinavaKadarSnapshot();
    expect(snap.phase).toBe("tier");
    expect(snap.tier.priceTL).toBe(21000);
    expect(snap.tier.monthlyEquivalentTL).toBe(23340);
    expect(snap.tier.savingTL).toBe(2340);
    expect(snap.tier.installmentMonthlyTL).toBe(3500);
    expect(snap.tier.maxInstallment).toBe(6);
    expect(snap.tier.nextMonthLabel).toBe("Şubat");
  });

  it("Nisan kademesinde nextMonthLabel null (son kademe)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-04-10T12:00:00.000Z"));
    expect(getSinavaKadarSnapshot().tier.nextMonthLabel).toBeNull();
  });

  it("Legacy ve unavailable fazlarında tier null döner", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-20T12:00:00.000Z"));
    expect(getSinavaKadarSnapshot().tier).toBeNull();
    jest.useFakeTimers().setSystemTime(new Date("2027-05-10T12:00:00.000Z"));
    expect(getSinavaKadarSnapshot().tier).toBeNull();
  });
});
