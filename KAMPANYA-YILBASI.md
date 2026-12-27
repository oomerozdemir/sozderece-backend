# Yılbaşı 2027 Kampanyası (yilbasi-2027)

YKS Tam Kapsamlı Paket (`yks-kocluk-paketi`) ve LGS Koçluk Paketi (`lgs-kocluk-paketi`), "4 Hafta" planı: 3.890 TL → 3.590 TL, 24 Aralık 2026 10:00 – 31 Aralık 2026 23:59 (İstanbul).

## Tek kaynak

- **Fiyat ve tarihler**: `Package.plans[0]` (DB) — `campaignLabel`, `campaignStartsAt`, `campaignEndsAt`, `campaignUnitPrice`. Gerçek ödeme tutarı HER ZAMAN buradan hesaplanır (`utils/packagePricing.js`).
- **Kozmetik ayarlar** (şerit/rozet/form notu/sayaç gösterilsin mi): `utils/yilbasiKampanyasi.js` → `YILBASI_KAMPANYASI` (`enabled`, `showFormNote`, `showCountdown`).
- **Vitrin endpoint'i**: `GET /api/campaigns/yilbasi-2027` (`controllers/campaign.controller.js`) — YKS ve LGS'nin plan alanlarını okuyup tutarlılığını doğrular, tutarsızsa veya `enabled:false` ise kampanyayı pasif döner.

## Erken kapatmak için

`utils/yilbasiKampanyasi.js` içinde `YILBASI_KAMPANYASI.enabled = false` yap ve deploy et. Fiyatlar anında 3.890 TL'ye döner, şerit/rozet/form notu kaybolur. Kod/DB'ye dokunmaya gerek yok.

(Alternatif: `Package.plans[0].campaignEndsAt`'i geçmişe çekmek de aynı anlık etkiyi yapar ama iki paketi ayrı ayrı güncellemek gerekir — `enabled:false` tek dosyada tek satır olduğu için tercih edilmeli.)

## Kodu tamamen kaldırmak için

Tüm değişiklikler `// KAMPANYA: yilbasi-2027` yorumuyla işaretli — `grep -rn "KAMPANYA: yilbasi-2027"` ile bulunur. Kaldırılacaklar:

- `utils/yilbasiKampanyasi.js` (dosya)
- `controllers/campaign.controller.js` (dosya)
- `routes/public/campaign.routes.js` (dosya)
- `routes/index.js`: `campaignRoutes` import + `router.use("/", campaignRoutes)` satırları
- `controllers/contact.controller.js`: `isWithinYilbasiKampanyasiPenceresi` import + "Kaynak" satırı
- `test/yilbasiKampanyasi.test.js` (dosya)
- DB: `Package.plans[0]` (yks-kocluk-paketi, lgs-kocluk-paketi) içindeki `campaignLabel/campaignStartsAt/campaignEndsAt/campaignUnitPrice` alanları (silinmezse sorun olmaz — süre dolunca zaten pasif kalır, ama temizlik için admin panelden veya script'le temizlenebilir).

Frontend tarafı için aynı etiketle `sozderece-frontend/KAMPANYA-YILBASI.md`'ye bakın.
