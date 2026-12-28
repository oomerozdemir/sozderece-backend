// SINAVA-KADAR: 2027
//
// "Sınava Kadar" / "LGS'ye Kadar" planı için 2027 sezonu boyunca aya göre
// düşen fiyat/taksit tablosu. Yılbaşı kampanyasından (yilbasiKampanyasi.js)
// kasıtlı olarak FARKLI bir desen: orada tarih/fiyat DB'deki Package.plans[]
// alanlarındaydı çünkü tek bir pencereydi ve admin'in erken bitirebilmesi
// gerekiyordu. Burada kademe tarihleri baştan bilinen sabit takvim ayları
// olduğu için tek kaynak bu dosyadaki sabit tablo + saf fonksiyonlardır —
// DB'ye hiç yazılmaz. Böylece her ay geçişi VE 1 Mayıs'ta sezonun tamamen
// kapanması, deploy veya DB yazımı gerekmeden, yalnızca sunucu saatine göre
// kendiliğinden olur.
export const SINAVA_KADAR_2027 = {
  id: "sinava-kadar-2027",
  enabled: true,
  packageSlugs: ["yks-kocluk-paketi", "lgs-kocluk-paketi"],
  planIndex: 1, // "Sınava Kadar" / "LGS'ye Kadar"
  monthlyPriceKurus: 389000, // "4 Hafta" planının aylık karşılığı (3.890 TL) — karşılaştırma metni için
  examDates: { yks: "2027-06-19", lgs: "2027-06-13" },
};

// Sezon sınırları: "İstanbul yerel 00:00" → UTC. İstanbul yıl boyu UTC+3
// (DST yok), bu yüzden "İstanbul 00:00" = "UTC, 3 saat geri, aynı takvim günü".
const JAN_START = new Date("2026-12-31T21:00:00.000Z"); // 1 Oca 2027 00:00 İstanbul
const FEB_START = new Date("2027-01-31T21:00:00.000Z"); // 1 Şub 2027 00:00 İstanbul
const MAR_START = new Date("2027-02-28T21:00:00.000Z"); // 1 Mar 2027 00:00 İstanbul
const APR_START = new Date("2027-03-31T21:00:00.000Z"); // 1 Nis 2027 00:00 İstanbul
const MAY_START = new Date("2027-04-30T21:00:00.000Z"); // 1 May 2027 00:00 İstanbul — bu andan itibaren seçenek tamamen kapanır

// Ham kademe verisi (kuruş). Her kademede aylık karşılığı sabit 3.500 TL'dir
// (priceKurus / maxInstallment = 350000 — tabloyla birebir doğrulandı).
const RAW_TIERS = [
  { monthLabel: "Ocak", startsAt: JAN_START, priceKurus: 2100000, monthlyEquivalentKurus: 2334000, savingKurus: 234000, installmentMonthlyKurus: 350000, maxInstallment: 6 },
  { monthLabel: "Şubat", startsAt: FEB_START, priceKurus: 1750000, monthlyEquivalentKurus: 1945000, savingKurus: 195000, installmentMonthlyKurus: 350000, maxInstallment: 5 },
  { monthLabel: "Mart", startsAt: MAR_START, priceKurus: 1400000, monthlyEquivalentKurus: 1556000, savingKurus: 156000, installmentMonthlyKurus: 350000, maxInstallment: 4 },
  { monthLabel: "Nisan", startsAt: APR_START, priceKurus: 1050000, monthlyEquivalentKurus: 1167000, savingKurus: 117000, installmentMonthlyKurus: 350000, maxInstallment: 3 },
];

// endsAt/nextMonthLabel, komşu kademeden türetilir — elle tekrar yazılan iki
// tarihin birbirinden kayması riskini ortadan kaldırır.
const TIERS = RAW_TIERS.map((tier, i) => {
  const next = RAW_TIERS[i + 1];
  return {
    ...tier,
    nextMonthLabel: next ? next.monthLabel : null,
    endsAt: new Date((next ? next.startsAt.getTime() : MAY_START.getTime()) - 1),
  };
});

// Bugüne kadar DB'de durmuş olan ve 1 Ocak 2027 öncesi (ve enabled:false
// iken) geçerliliğini koruyan statik fiyat — "unavailable" fazında gelen
// eski/replay edilmiş bir isteği tanımak için kullanılır (bkz. isKnownSinavaKadarPriceKurus).
const LEGACY_PRICE_KURUS = 2790000;

// Saf karar fonksiyonu — hiçbir I/O yapmaz, test edilebilir. Üç fazdan
// birini döner: "legacy" (1 Ocak 2027'den önce ya da enabled:false — mevcut
// statik DB fiyatı aynen kullanılır, bu modül hiçbir şeye karışmaz),
// "tier" (bir kademe aktif), "unavailable" (1 Mayıs 2027 ve sonrası — satın
// alınamaz).
export function getSinavaKadarTier(now = new Date(), config = SINAVA_KADAR_2027) {
  if (!config.enabled) return { phase: "legacy" };
  if (now.getTime() < JAN_START.getTime()) return { phase: "legacy" };
  if (now.getTime() >= MAY_START.getTime()) return { phase: "unavailable" };
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (now.getTime() >= TIERS[i].startsAt.getTime()) {
      return { phase: "tier", tier: TIERS[i] };
    }
  }
  return { phase: "legacy" }; // teorik olarak ulaşılamaz (JAN_START kontrolü üstte)
}

// packagePricing.js ve order.controller.js'in kullandığı giriş noktası:
// verilen paket slug'ı + plan index bu kapsamın (YKS/LGS, planIndex 1)
// içindeyse getSinavaKadarTier sonucunu döner; değilse null — çağıran yer
// null'da hiçbir şeye dokunmadan kendi varsayılan davranışına devam eder.
export function getSinavaKadarOverride(slug, planIndex, now = new Date(), config = SINAVA_KADAR_2027) {
  if (!config.packageSlugs.includes(slug)) return null;
  if (planIndex === undefined || planIndex === null) return null;
  const idx = Number(planIndex);
  if (!Number.isInteger(idx) || idx !== config.planIndex) return null;
  return getSinavaKadarTier(now, config);
}

// Savunma amaçlı: order.controller.js'te "unavailable" fazında bir Sınava
// Kadar fiyatı (eski statik 27.900 ya da herhangi bir eski kademe tutarı)
// tekrar gönderilmeye çalışılırsa, bunu genel "doğrulanamadı" yerine ayrı ve
// anlaşılır bir hata mesajıyla reddedebilmek için.
export function isKnownSinavaKadarPriceKurus(claimedKurus) {
  if (claimedKurus === LEGACY_PRICE_KURUS) return true;
  return RAW_TIERS.some((t) => t.priceKurus === claimedKurus);
}

// GET /api/sinava-kadar-2027'nin döndürdüğü, ön yüzün tek okuduğu kozmetik
// özet. Ödeme tutarına ASLA karışmaz (o her zaman packagePricing.js'teki
// getSinavaKadarOverride çağrısından gelir) — burası yalnızca gösterim.
export function getSinavaKadarSnapshot(now = new Date(), config = SINAVA_KADAR_2027) {
  const status = getSinavaKadarTier(now, config);
  const base = {
    id: config.id,
    enabled: config.enabled,
    phase: status.phase,
    tier: null,
    monthlyPriceTL: config.monthlyPriceKurus / 100,
    examDates: config.examDates,
  };
  if (status.phase !== "tier") return base;
  const t = status.tier;
  return {
    ...base,
    tier: {
      monthLabel: t.monthLabel,
      nextMonthLabel: t.nextMonthLabel,
      endsAt: t.endsAt.toISOString(),
      priceTL: t.priceKurus / 100,
      monthlyEquivalentTL: t.monthlyEquivalentKurus / 100,
      savingTL: t.savingKurus / 100,
      installmentMonthlyTL: t.installmentMonthlyKurus / 100,
      maxInstallment: t.maxInstallment,
    },
  };
}
