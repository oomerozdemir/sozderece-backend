import express from "express";

// 🔓 Public routes
import authRoutes from "./public/auth.routes.js";
import contactRoutes from "./public/contact.routes.js";
import orderRoutes from "./public/order.routes.js";
import userRoutes from "./public/user.routes.js";
import packageRoutes from "./public/package.routes.js";
import protectedRoutes from "./public/protected.routes.js";
import studentRoutes from "./public/student.routes.js";
import priceLockRoutes from "./public/priceLock.routes.js";
import onboardingRoutes from "./public/onboarding.routes.js";
import coachRoutes from "./public/coach.routes.js";
import headCoachRoutes from "./public/headCoach.routes.js";
import couponRoutes from "./public/coupon.routes.js";
import verificationRoutes from "./public/verification.routes.js";
import cartRoutes from "./public/cart.routes.js";
import ogretmenPrivateRoutes from "./public/teacher.private.routes.js";
import ogretmenlerPublicRoutes from "./public/teacher.public.routes.js";
import studentRequestRouter from "./public/studentRequest.routes.js";
import applicationRoutes from "./public/application.routes.js";
import settingsRoutes from "./public/settings.routes.js";
import campPageRoutes from "./public/campPage.routes.js";
import lgsApplicationRoutes from "./public/lgsApplication.routes.js";
import yksApplicationRoutes from "./public/yksApplication.routes.js";
import subscriptionRoutes from "./public/subscription.routes.js";
import trackingRoutes from "./public/tracking.routes.js";
import waitlistRoutes from "./public/waitlist.routes.js";
// KAMPANYA: yilbasi-2027
import campaignRoutes from "./public/campaign.routes.js";
// SINAVA-KADAR: 2027
import sinavaKadarRoutes from "./public/sinavaKadar.routes.js";


// 🔐 Admin routes
import adminRoutes from "./admin/adminRoutes.js";

const router = express.Router();

// Public API endpoints
router.use("/auth", authRoutes);
router.use("/contact", contactRoutes);
router.use("/", orderRoutes);
router.use("/users", userRoutes);
router.use("/packages", packageRoutes);
router.use("/", protectedRoutes); 
router.use("/v1/ogrenci", studentRoutes);
router.use("/coach", coachRoutes);
router.use("/coaches", coachRoutes);
router.use("/head-coach", headCoachRoutes);
router.use("/coupon", couponRoutes);
router.use("/price-locks", priceLockRoutes);
router.use("/onboarding", onboardingRoutes);
router.use("/verification", verificationRoutes);
router.use("/", cartRoutes);
router.use("/v1/ogretmen", ogretmenPrivateRoutes);
router.use("/v1/ogretmenler", ogretmenlerPublicRoutes);
router.use("/v1/student-requests", studentRequestRouter);
router.use("/v1/applications", applicationRoutes);
router.use("/settings", settingsRoutes);
router.use("/", campPageRoutes);
router.use("/", lgsApplicationRoutes);
router.use("/", yksApplicationRoutes);
router.use("/", subscriptionRoutes);
router.use("/", trackingRoutes);
router.use("/waitlist", waitlistRoutes);
// KAMPANYA: yilbasi-2027
router.use("/", campaignRoutes);
// SINAVA-KADAR: 2027
router.use("/", sinavaKadarRoutes);




// Admin API endpoints
router.use("/admin", adminRoutes);

export default router;
