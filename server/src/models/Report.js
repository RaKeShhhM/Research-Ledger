/**
 * Report.js
 * ---------
 * Stores each generated research report, linked to the user who
 * created it. This is what powers the "History" / dashboard feature.
 */

import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    topic: { type: String, required: true, trim: true },
    content: { type: String, required: true }, // the markdown report itself

    // Phase 5: share links. shareId is only set once a user shares the
    // report -- sparse + unique so multiple un-shared reports (shareId:
    // null) don't collide on the unique index.
    shareId: { type: String, unique: true, sparse: true },
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Report", reportSchema);