import { isPlanCampaignActive } from "./packagePricing.js";

// KAMPANYA: yilbasi-2027
// Yılbaşı 2027 kampanyasının TEK ayarı. Tarih ve tutar burada YOK — bunlar
// zaten packagePricing.js'in otorite kaynağı olan Package.plans[] alanında
// (DB'de) duruyor; buradaki üç alan sadece kozmetik/gösterim anahtarları.
// Kampanyayı erken kapatmak için enabled:false yeterli (kod/deploy gerekmez).
export const YILBASI_KAMPANYASI = {
  id: "yilbasi-2027",
  enabled: true,
  packageSlugs: ["yks-kocluk-paketi", "lgs-kocluk-paketi"],
  planIndex: 0, // "4 Hafta"
  showFormNote: false,
  showCountdown: false,
};

// contact.controller.js'teki "Kaynak: Yılbaşı" e-posta etiketi gibi, Package
// tablosuna hiç dokunmayan tamamen kozmetik kullanımlar için. Para/ödeme
// hesaplamasına ASLA karışmaz (o her zaman Package.plans[]'tan okunur) —
// burada DB'deki plans[0] ile BİREBİR aynı tutulmalı, aksi halde sadece bu
// e-posta etiketi yanlış pencerede görünür (ödeme tutarını etkilemez).
export const YILBASI_KAMPANYASI_PENCERESI = {
  startsAt: new Date("2026-12-24T07:00:00.000Z"),
  endsAt: new Date("2027-01-04T20:59:59.000Z"),
};

export function isWithinYilbasiKampanyasiPenceresi(now = new Date()) {
  return now >= YILBASI_KAMPANYASI_PENCERESI.startsAt && now <= YILBASI_KAMPANYASI_PENCERESI.endsAt;
}

function inactiveStatus(config, extra = {}) {
  return {
    id: config.id,
    enabled: config.enabled,
    active: false,
    consistent: false,
    showFormNote: config.showFormNote,
    showCountdown: config.showCountdown,
    ...extra,
  };
}

// Saf karar fonksiyonu — hiçbir I/O yapmaz, test edilebilirlik için
// campaign.controller.js'in DB okumasından kasıtlı olarak ayrıldı. `plans`,
// config.packageSlugs ile AYNI SIRADA, her paketin ilgili plan index'indeki
// (ör. "4 Hafta") plan nesnelerinin dizisidir (bulunamayanlar null geçilir).
export function computeYilbasiKampanyasiStatus(plans, config = YILBASI_KAMPANYASI) {
  if (!config.enabled) return inactiveStatus(config);
  if (!Array.isArray(plans) || plans.length !== config.packageSlugs.length || plans.some((p) => !p)) {
    return inactiveStatus(config);
  }

  const [first, ...rest] = plans;
  const consistent = rest.every(
    (p) =>
      p.campaignStartsAt === first.campaignStartsAt &&
      p.campaignEndsAt === first.campaignEndsAt &&
      p.campaignUnitPrice === first.campaignUnitPrice &&
      p.unitPrice === first.unitPrice
  );
  if (!consistent) {
    console.error(`⚠️ ${config.id} kampanyası: paketler arası plan alanları tutarsız, kampanya pasif gösteriliyor.`);
    return inactiveStatus(config, { consistent: false });
  }

  const active = plans.every(isPlanCampaignActive);
  if (!active) return inactiveStatus(config, { consistent: true });

  const oldPriceTL = first.unitPrice != null ? Math.round(first.unitPrice / 100) : null;
  const newPriceTL = Math.round(first.campaignUnitPrice / 100);
  const remainingSeconds = Math.max(0, Math.round((new Date(first.campaignEndsAt).getTime() - Date.now()) / 1000));

  return {
    id: config.id,
    enabled: true,
    consistent: true,
    active: true,
    label: first.campaignLabel || "Yeni yıl fiyatı",
    startsAt: first.campaignStartsAt,
    endsAt: first.campaignEndsAt,
    oldPriceTL,
    newPriceTL,
    remainingSeconds,
    showFormNote: config.showFormNote,
    showCountdown: config.showCountdown,
  };
}
