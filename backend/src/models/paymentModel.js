import mongoose from 'mongoose';
import { PLAN_IDS } from '../constants/plans.js';

const PaymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    plan: { type: String, enum: Object.values(PLAN_IDS), required: true },
    amountInr: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    orderId: { type: String, required: true, unique: true },
    paymentId: { type: String, default: null },
    signature: { type: String, default: null },
    status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' },
    invoiceNumber: { type: String, unique: true, sparse: true },
    invoiceEmailSent: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', PaymentSchema);
