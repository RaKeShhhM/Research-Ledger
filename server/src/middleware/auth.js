/**
 * auth.js (middleware)
 * --------------------
 * Protects routes by requiring a valid JWT in the Authorization header:
 *     Authorization: Bearer <token>
 *
 * If valid, attaches the decoded user id to req.userId so downstream
 * route handlers know who's making the request.
 */

import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
