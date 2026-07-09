/**
 * authRoutes.js
 * -------------
 * POST /api/auth/register
 * POST /api/auth/login
 */

import express from "express";
import { register, login } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

export default router;
