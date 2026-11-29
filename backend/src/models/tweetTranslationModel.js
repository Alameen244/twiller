import mongoose from "mongoose";

const TweetTranslationSchema = new mongoose.Schema({
  tweet: { type: mongoose.Schema.Types.ObjectId, ref: "Tweet", required: true },
  language: { type: String, required: true },
  text: { type: String, required: true },
  changed: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

TweetTranslationSchema.index({ tweet: 1, language: 1 }, { unique: true });

export default mongoose.model("TweetTranslation", TweetTranslationSchema);
