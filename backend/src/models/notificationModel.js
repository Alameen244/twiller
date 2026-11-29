import mongoose from "mongoose";
import { NOTIFICATION_TTL_SECONDS } from "../constants/notificationKeywords.js";

const NotificationSchema = mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tweet: { type: mongoose.Schema.Types.ObjectId, ref: "Tweet", required: true },
  keyword: { type: String, required: true },
  content: { type: String, required: true },
  authorName: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, tweet: 1 }, { unique: true });
NotificationSchema.index({ tweet: 1 });
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: NOTIFICATION_TTL_SECONDS });

export default mongoose.model("Notification", NotificationSchema);  
