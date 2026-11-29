import mongoose from 'mongoose';
import { PLAN_IDS } from '../constants/plans.js';

const SubscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  plan: { type: String, enum: Object.values(PLAN_IDS), default: PLAN_IDS.FREE },
  // Stored as a counter so deleting a tweet doesn't restore quota
  tweetsUsed: { type: Number, default: 0, min: 0 },
  startedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null },
});

export default mongoose.model('Subscription', SubscriptionSchema);
