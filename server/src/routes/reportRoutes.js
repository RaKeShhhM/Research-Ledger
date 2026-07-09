/**
 * reportRoutes.js
 * ---------------
 * POST /api/reports       -> generate a new report (calls AI service)
 * GET  /api/reports       -> list current user's report history
 * GET  /api/reports/:id   -> get one full report
 *
 * All routes require a valid JWT (requireAuth middleware).
 */

import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createReport,
  listReports,
  getReport,
  deleteReport,
  streamReport,
  exportPdf,
  shareReport,
  unshareReport,
} from "../controllers/reportController.js";

const router = express.Router();

router.use(requireAuth); // every route below this line requires login

router.post("/", createReport);
router.post("/stream", streamReport);
router.get("/", listReports);
router.get("/:id", getReport);
router.delete("/:id", deleteReport);
router.get("/:id/pdf", exportPdf);
router.post("/:id/share", shareReport);
router.delete("/:id/share", unshareReport);

export default router;