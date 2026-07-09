/**
 * server.js
 * ---------
 * The Express app entry point. Wires together MongoDB, middleware,
 * and routes. Run with `npm run dev` (auto-restarts on changes).
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDB } from "./src/config/db.js";
import authRoutes from "./src/routes/authRoutes.js";
import reportRoutes from "./src/routes/reportRoutes.js";
import publicRoutes from "./src/routes/publicRoutes.js";

dotenv.config();

const app = express();

app.use(cors());          // allows the React frontend (Phase 4) to call this API
app.use(express.json());  // parses JSON request bodies

app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/public", publicRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});