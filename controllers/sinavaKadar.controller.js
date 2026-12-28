// SINAVA-KADAR: 2027
import { getSinavaKadarSnapshot } from "../utils/sinavaKadar2027.js";

// Vitrindeki fiyat/karşılaştırma metinlerinin TEK veri kaynağı. Yılbaşı
// kampanyasının aksine burada DB okuması bile yok — kademe tarihleri baştan
// bilinen sabit takvim ayları olduğu için tamamen sunucu saatinden saf
// olarak hesaplanır (bkz. sinavaKadar2027.js). Gerçek ödeme tutarı ve azami
// taksit sayısı buna hiç karışmaz, her zaman packagePricing.js /
// order.controller.js üzerinden ayrıca hesaplanır — bu endpoint sadece
// kozmetik bir özet döner.
export const getSinavaKadarDurumu = async (_req, res) => {
  try {
    res.json({ success: true, sinavaKadar: getSinavaKadarSnapshot() });
  } catch (err) {
    console.error("sinava-kadar-2027 durumu alınamadı:", err);
    res.json({ success: true, sinavaKadar: { id: "sinava-kadar-2027", enabled: false, phase: "legacy", tier: null } });
  }
};
