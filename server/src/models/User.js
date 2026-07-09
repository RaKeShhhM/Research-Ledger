/**
 * User.js
 * -------
 * The user account schema. Passwords are hashed with bcrypt before
 * saving -- we never store plain-text passwords.
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // stored as a bcrypt hash
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

// Runs automatically before every save -- hashes the password if it's
// new or has changed, so we never accidentally store it in plain text.
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method: compares a plain-text login attempt against the stored hash.
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model("User", userSchema);
