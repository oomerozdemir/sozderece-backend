// KAMPANYA: yilbasi-2027
import prisma from "../utils/prisma.js";
import { YILBASI_KAMPANYASI, computeYilbasiKampanyasiStatus } from "../utils/yilbasiKampanyasi.js";

// Vitrindeki şerit/rozet/etiketlerin TEK veri kaynağı. Gerçek ödeme tutarı
// her zaman packagePricing.js üzerinden Package.plans[]'tan hesaplanır — bu
// endpoint ona hiç karışmaz, sadece AYNI alanları okuyup kozmetik bir özet
// döner. Karar mantığı (tutarlılık + aktiflik) computeYilbasiKampanyasiStatus
// içinde saf fonksiyon olarak test ediliyor, burada sadece DB'den okunuyor.
export const getYilbasiKampanyasiDurumu = async (req, res) => {
  try {
    const pkgs = await prisma.package.findMany({
      where: { slug: { in: YILBASI_KAMPANYASI.packageSlugs } },
    });
    const plans = YILBASI_KAMPANYASI.packageSlugs.map((slug) => {
      const pkg = pkgs.find((p) => p.slug === slug);
      return Array.isArray(pkg?.plans) ? pkg.plans[YILBASI_KAMPANYASI.planIndex] || null : null;
    });
    res.json({ success: true, campaign: computeYilbasiKampanyasiStatus(plans, YILBASI_KAMPANYASI) });
  } catch (err) {
    console.error("yilbasi-2027 kampanya durumu alınamadı:", err);
    res.json({ success: true, campaign: computeYilbasiKampanyasiStatus([], YILBASI_KAMPANYASI) });
  }
};
