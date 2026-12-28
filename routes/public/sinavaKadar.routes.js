// SINAVA-KADAR: 2027
import express from "express";
import { getSinavaKadarDurumu } from "../../controllers/sinavaKadar.controller.js";

const router = express.Router();

router.get("/sinava-kadar-2027", getSinavaKadarDurumu);

export default router;
