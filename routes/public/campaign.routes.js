// KAMPANYA: yilbasi-2027
import express from "express";
import { getYilbasiKampanyasiDurumu } from "../../controllers/campaign.controller.js";

const router = express.Router();

router.get("/campaigns/yilbasi-2027", getYilbasiKampanyasiDurumu);

export default router;
