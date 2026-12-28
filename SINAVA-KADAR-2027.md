# Sınava Kadar 2027 — Aya Göre Düşen Fiyat (sinava-kadar-2027)

YKS Tam Kapsamlı Paket (`yks-kocluk-paketi`) ve LGS Koçluk Paketi (`lgs-kocluk-paketi`), "Sınava Kadar"/"LGS'ye Kadar" planı: 1 Ocak 2027'den 30 Nisan 2027 23:59'a (İstanbul) kadar aya göre düşen fiyat (21.000 → 17.500 → 14.000 → 10.500 TL, sırasıyla 6/5/4/3 azami taksit). 1 Mayıs 2027'den itibaren bu seçenek satın alınamaz. 31 Aralık 2026 23:59'a kadar (ve bu dosyadaki `enabled:false` yapılırsa her zaman) eski statik 27.900 TL / üstü çizili 32.900 TL davranışı aynen çalışır.

## Tek kaynak

- **Tarihler, fiyatlar, taksit sınırları**: `utils/sinavaKadar2027.js` — DB'ye hiç yazılmaz (yılbaşı kampanyasından farklı olarak). Kademe tarihleri baştan bilinen sabit takvim ayları olduğu için tek kaynak bu dosyadaki sabit tablo (`RAW_TIERS`) + saf fonksiyonlardır (`getSinavaKadarTier`, `getSinavaKadarOverride`, `getSinavaKadarSnapshot`).
- **Gerçek ödeme tutarı ve azami taksit**: HER ZAMAN `utils/packagePricing.js` (`computeUnitPriceForPackage`, `getAllValidUnitPrices`) ve `controllers/order.controller.js#prepareOrder` üzerinden hesaplanır/doğrulanır — `getSinavaKadarOverride` ile entegre, DB'deki statik `unitPrice` (27.900 TL) yerine aktif kademenin fiyatı kullanılır.
- **PayTR taksit sınırı**: `prepareOrder`, fiyat kademeyle eşleştiğinde `utils/paytrRecurring.js#getClassicIframeToken`'a `maxInstallment` parametresini geçer; diğer TÜM siparişlerde (bu planın dışındakiler) davranış eskisi gibi "0" (sınır yok, PayTR mağaza ayarı geçerli) kalır.
- **Vitrin endpoint'i** (kozmetik, ödemeye karışmaz): `GET /api/sinava-kadar-2027` (`controllers/sinavaKadar.controller.js`) — DB okumaz, tamamen sunucu saatinden hesaplar.

## Erken kapatmak için

`utils/sinavaKadar2027.js` içinde `SINAVA_KADAR_2027.enabled = false` yap ve deploy et. Tüm kademeler devre dışı kalır, fiyat her zaman eski statik DB değerine (27.900 TL) döner, vitrindeki yeni UI'lar kaybolur. Kademe tarihlerini/fiyatlarını değiştirmek için `RAW_TIERS` dizisini düzenleyip deploy et (DB'ye dokunmaya gerek yok).

## Kodu tamamen kaldırmak için

Tüm değişiklikler `// SINAVA-KADAR: 2027` yorumuyla işaretli — `grep -rn "SINAVA-KADAR: 2027"` ile bulunur. Kaldırılacaklar:

- `utils/sinavaKadar2027.js` (dosya)
- `controllers/sinavaKadar.controller.js` (dosya)
- `routes/public/sinavaKadar.routes.js` (dosya)
- `routes/index.js`: `sinavaKadarRoutes` import + `router.use("/", sinavaKadarRoutes)` satırları
- `utils/packagePricing.js`: `getSinavaKadarOverride` import + `computeUnitPriceForPackage`/`getAllValidUnitPrices` içindeki ilgili bloklar
- `controllers/order.controller.js`: `SINAVA_KADAR_2027`/`getSinavaKadarOverride`/`isKnownSinavaKadarPriceKurus` import'u, `sinavaKadarMaxInstallment` hesaplaması, özel hata mesajı bloğu
- `utils/paytrRecurring.js`: `getClassicIframeToken`'daki `maxInstallment` parametresi (not: kaldırılırsa `max_installment` yine her zaman "0" olur, davranış değişmez)
- `test/sinavaKadar2027.test.js` (dosya)

Frontend tarafı için aynı etiketle `sozderece-frontend/SINAVA-KADAR-2027.md`'ye bakın.
