import { describe, it, expect, jest, afterEach } from "@jest/globals";
import { isPlanCampaignActive, computeUnitPriceForPackage } from "../utils/packagePricing.js";
import { computeYilbasiKampanyasiStatus, YILBASI_KAMPANYASI } from "../utils/yilbasiKampanyasi.js";

// 4 Hafta planı — DB'ye yazılan gerçek yilbasi-2027 değerleriyle birebir.
const yksPlan = {
  label: "4 Hafta",
  unitPrice: 389000,
  campaignLabel: "Yeni yıl fiyatı",
  campaignStartsAt: "2026-12-24T07:00:00.000Z", // 24 Ara 10:00 İstanbul
  campaignEndsAt: "2026-12-31T20:59:59.000Z", // 31 Ara 23:59:59 İstanbul
  campaignUnitPrice: 359000,
};
const lgsPlan = { ...yksPlan };
const sinavaKadarPlan = { label: "Sınava Kadar", unitPrice: 2790000, oldPriceText: "32.900" };

describe("isPlanCampaignActive — yilbasi-2027 sınır tarihleri", () => {
  afterEach(() => jest.useRealTimers());

  it("24 Aralık 09:59 İstanbul → pasif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-24T06:59:00.000Z"));
    expect(isPlanCampaignActive(yksPlan)).toBe(false);
  });

  it("24 Aralık 10:00 İstanbul (başlangıç anı) → aktif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-24T07:00:00.000Z"));
    expect(isPlanCampaignActive(yksPlan)).toBe(true);
  });

  it("31 Aralık 23:59 İstanbul (bitişe 59 sn kala) → aktif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-31T20:59:00.000Z"));
    expect(isPlanCampaignActive(yksPlan)).toBe(true);
  });

  it("1 Ocak 00:00 İstanbul (bitişten 1 sn sonra) → pasif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-31T21:00:00.000Z"));
    expect(isPlanCampaignActive(yksPlan)).toBe(false);
  });

  it("enabled:false → computeYilbasiKampanyasiStatus her zaman pasif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-25T00:00:00.000Z")); // kampanya penceresi içinde
    const status = computeYilbasiKampanyasiStatus([yksPlan, lgsPlan], { ...YILBASI_KAMPANYASI, enabled: false });
    expect(status.active).toBe(false);
  });
});

describe("Tutar hesabı — yilbasi-2027", () => {
  afterEach(() => jest.useRealTimers());

  it("Kampanya içinde: YKS/LGS 4 Hafta → 359000 kuruş (3.590 TL)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z"));
    const dbPkg = { plans: [yksPlan, sinavaKadarPlan] };
    expect(computeUnitPriceForPackage(dbPkg, 0)).toBe(359000);
  });

  it("Kampanya dışında: YKS/LGS 4 Hafta → 389000 kuruş (3.890 TL)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-10T12:00:00.000Z"));
    const dbPkg = { plans: [yksPlan, sinavaKadarPlan] };
    expect(computeUnitPriceForPackage(dbPkg, 0)).toBe(389000);
  });

  it("'Sınava Kadar' planı kampanyadan her zaman bağımsız → 2.790.000 kuruş (27.900 TL)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z")); // kampanya içi
    const dbPkg = { plans: [yksPlan, sinavaKadarPlan] };
    expect(computeUnitPriceForPackage(dbPkg, 1)).toBe(2790000);
  });

  it("Temel Paket (plans yok, tek unitPrice) → kampanyadan etkilenmez", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z"));
    const temelPaket = { unitPrice: 200000, plans: [] };
    expect(computeUnitPriceForPackage(temelPaket, null)).toBe(200000);
  });
});

describe("computeYilbasiKampanyasiStatus — tutarlılık koruması", () => {
  afterEach(() => jest.useRealTimers());

  it("YKS ve LGS'nin kampanya alanları birebir eşleşince ve pencere içindeyken → aktif, fiyatlar doğru", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z"));
    const status = computeYilbasiKampanyasiStatus([yksPlan, lgsPlan], YILBASI_KAMPANYASI);
    expect(status.active).toBe(true);
    expect(status.consistent).toBe(true);
    expect(status.oldPriceTL).toBe(3890);
    expect(status.newPriceTL).toBe(3590);
  });

  it("LGS'nin kampanya tutarı YKS'den farklıysa → kampanya tamamen pasif gösterilir (şerit/ödeme tutarsızlığına karşı savunma)", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z"));
    const bozukLgsPlan = { ...lgsPlan, campaignUnitPrice: 300000 };
    const status = computeYilbasiKampanyasiStatus([yksPlan, bozukLgsPlan], YILBASI_KAMPANYASI);
    expect(status.active).toBe(false);
    expect(status.consistent).toBe(false);
  });

  it("Paketlerden biri bulunamazsa (null plan) → pasif", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00.000Z"));
    const status = computeYilbasiKampanyasiStatus([yksPlan, null], YILBASI_KAMPANYASI);
    expect(status.active).toBe(false);
  });

  it("Kampanya penceresi dışındayken → pasif ama tutarlı", () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-10T12:00:00.000Z"));
    const status = computeYilbasiKampanyasiStatus([yksPlan, lgsPlan], YILBASI_KAMPANYASI);
    expect(status.active).toBe(false);
    expect(status.consistent).toBe(true);
  });
});
