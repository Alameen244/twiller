import mongoose from 'mongoose';

const PasswordResetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dayKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // IST YYYY-MM-DD
  method: { type: String, enum: ['email', 'phone'], required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

// Unique index enforces one reset per user per IST day atomically
PasswordResetSchema.index({ user: 1, dayKey: 1 }, { unique: true });

export default mongoose.model('PasswordReset', PasswordResetSchema);
