/**
 * publicRoutes.js
 * ---------------
 * Deliberately separate from reportRoutes.js: everything in that file
 * requires a JWT (router.use(requireAuth)). This router has no auth at
 * all, by design, for the one feature that's meant to be public --
 * viewing a report someone has explicitly chosen to share.
 *
 * GET /api/public/reports/:shareId
 */

import express from "express";
import { getPublicReport } from "../controllers/reportController.js";

const router = express.Router();

router.get("/reports/:shareId", getPublicReport);

export default router;