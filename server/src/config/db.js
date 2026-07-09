/**
 * db.js
 * -----
 * Connects to MongoDB Atlas (free tier) using Mongoose.
 * Kept in its own file so server.js stays focused on wiring routes.
 */

import mongoose from "mongoose";

export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1); // no point running the server without a DB
  }
}
