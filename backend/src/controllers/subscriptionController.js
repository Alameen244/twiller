import crypto from 'crypto';
import User from '../models/userModel.js';
import Tweet from '../models/tweetModel.js';
import Payment from '../models/paymentModel.js';
import Subscription from '../models/subscriptionModel.js';
import { PLANS, PAID_PLAN_IDS } from '../constants/plans.js';
import { TIME_WINDOWS } from '../constants/timeWindows.js';
import { isWithinTimeWindow } from '../utils/timeWindow.js';
import { getISTMinutesOfDay } from '../utils/istDate.js';
import { getSubscriptionSummary } from '../services/subscriptionService.js';
import { getRazorpay } from '../config/razorpay.js';
import { sendInvoiceEmail } from '../services/emailService.js';

const EMAIL_COLLATION = { locale: 'en', strength: 2 };
const getRequestingUser = (req) =>
    User.findOne({ email: req.firebaseUser.email }).collation(EMAIL_COLLATION);

const countUserTweets = (userId) => () => Tweet.countDocuments({ author: userId });

const secondsLeftInPaymentWindow = () => {
    const now = new Date();
    if (!isWithinTimeWindow(TIME_WINDOWS.PAYMENT, now)) return null;
    const minutes = getISTMinutesOfDay(now);
    return Math.max((TIME_WINDOWS.PAYMENT.endHour * 60 - minutes) * 60 - now.getUTCSeconds(), 0);
};

const isValidSignature = (orderId, paymentId, signature) => {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) throw new Error('RAZORPAY_KEYS_MISSING');

    const expected = crypto
        .createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

    const a = Buffer.from(expected);
    const b = Buffer.from(String(signature));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const makeInvoiceNumber = (paymentDocId, date) => {
    const day = date
        .toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        .replace(/-/g, '');
    return `INV-${day}-${paymentDocId.toString().slice(-6).toUpperCase()}`;
};

export const getPlans = async (req, res) => {
    try {
        return res.status(200).json({
            plans: Object.values(PLANS).map((p) => ({
                id: p.id,
                name: p.name,
                priceInr: p.priceInr,
                tweetLimit: p.tweetLimit,
                periodDays: p.periodDays,
            })),
            paymentWindow: {
                label: TIME_WINDOWS.PAYMENT.label,
                isOpenNow: isWithinTimeWindow(TIME_WINDOWS.PAYMENT),
            },
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load plans' });
    }
};

export const getMySubscription = async (req, res) => {
    try {
        const user = await getRequestingUser(req);
        if (!user) return res.status(401).json({ message: 'User not found' });

        const summary = await getSubscriptionSummary(user._id, countUserTweets(user._id));
        return res.status(200).json(summary);
    } catch (error) {
        return res.status(500).json({ message: 'Could not load subscription' });
    }
};

export const createOrder = async (req, res) => {
    try {
        const { plan: planId } = req.body;

        if (!PAID_PLAN_IDS.includes(planId)) {
            return res.status(400).json({ message: 'Please choose a valid paid plan', code: 'INVALID_PLAN' });
        }

        const user = await getRequestingUser(req);
        if (!user) return res.status(401).json({ message: 'User not found' });

        if (!isWithinTimeWindow(TIME_WINDOWS.PAYMENT)) {
            return res.status(403).json({
                message: `Payments are only allowed between ${TIME_WINDOWS.PAYMENT.label}. Please try again during that time.`,
                code: 'PAYMENT_WINDOW_CLOSED',
            });
        }

        const plan = PLANS[planId];

        const order = await getRazorpay().orders.create({
            amount: plan.priceInr * 100,
            currency: 'INR',
            receipt: `${Date.now()}_${user._id.toString().slice(-8)}`,
            notes: { userId: user._id.toString(), plan: plan.id },
        });

        await Payment.create({
            user: user._id,
            plan: plan.id,
            amountInr: plan.priceInr,
            orderId: order.id,
            status: 'created',
        });

        return res.status(201).json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            plan: plan.id,
            planName: plan.name,
            priceInr: plan.priceInr,
            secondsLeftInWindow: secondsLeftInPaymentWindow(),
        });
    } catch (error) {
        if (error.message === 'RAZORPAY_KEYS_MISSING') {
            return res.status(500).json({ message: 'Payment service is not configured', code: 'PAYMENT_NOT_CONFIGURED' });
        }
        console.error('createOrder failed:', error?.error?.description || error.message);
        return res.status(502).json({ message: 'Could not start the payment. Please try again.', code: 'ORDER_FAILED' });
    }
};

// Keep verify open past 11:00 AM so a 10:59 checkout can still finish
export const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: 'Missing payment details', code: 'INVALID_PAYMENT_DATA' });
        }

        const user = await getRequestingUser(req);
        if (!user) return res.status(401).json({ message: 'User not found' });

        const payment = await Payment.findOne({ orderId: razorpay_order_id, user: user._id });
        if (!payment) {
            return res.status(404).json({ message: 'Order not found', code: 'ORDER_NOT_FOUND' });
        }

        if (!isValidSignature(payment.orderId, razorpay_payment_id, razorpay_signature)) {
            return res.status(400).json({ message: 'Payment verification failed', code: 'INVALID_SIGNATURE' });
        }

        if (payment.status === 'paid') {
            const summary = await getSubscriptionSummary(user._id, countUserTweets(user._id));
            return res.status(200).json({
                message: 'Payment already verified',
                alreadyProcessed: true,
                invoiceNumber: payment.invoiceNumber,
                subscription: summary,
            });
        }

        // Atomic transition prevents double activation on retries
        const paidAt = new Date();
        const claimed = await Payment.findOneAndUpdate(
            { _id: payment._id, status: 'created' },
            {
                $set: {
                    status: 'paid',
                    paymentId: razorpay_payment_id,
                    signature: razorpay_signature,
                    paidAt,
                    invoiceNumber: makeInvoiceNumber(payment._id, paidAt),
                },
            },
            { new: true }
        );

        if (!claimed) {
            const summary = await getSubscriptionSummary(user._id, countUserTweets(user._id));
            return res.status(200).json({
                message: 'Payment already verified',
                alreadyProcessed: true,
                invoiceNumber: payment.invoiceNumber,
                subscription: summary,
            });
        }

        const plan = PLANS[claimed.plan];
        const expiresAt = new Date(paidAt.getTime() + plan.periodDays * 24 * 60 * 60 * 1000);

        try {
            await Subscription.findOneAndUpdate(
                { user: user._id },
                { $set: { plan: plan.id, tweetsUsed: 0, startedAt: paidAt, expiresAt } },
                { upsert: true }
            );
        } catch (activationError) {
            // Revert claim if activation fails so the user can retry
            await Payment.updateOne(
                { _id: claimed._id },
                { $set: { status: 'created' }, $unset: { invoiceNumber: '' } }
            );
            throw activationError;
        }

        let invoiceEmailSent = false;
        try {
            await sendInvoiceEmail({
                to: user.email,
                name: user.displayName || user.username || 'there',
                invoiceNumber: claimed.invoiceNumber,
                planName: plan.name,
                amountInr: claimed.amountInr,
                tweetLimit: plan.tweetLimit,
                paymentId: claimed.paymentId,
                orderId: claimed.orderId,
                paidAt,
                expiresAt,
            });
            await Payment.updateOne({ _id: claimed._id }, { $set: { invoiceEmailSent: true } });
            invoiceEmailSent = true;
        } catch (emailError) {
            console.error('Invoice email failed:', emailError.message);
        }

        const summary = await getSubscriptionSummary(user._id, countUserTweets(user._id));
        return res.status(200).json({
            message: `${plan.name} plan activated`,
            alreadyProcessed: false,
            invoiceNumber: claimed.invoiceNumber,
            invoiceEmailSent,
            subscription: summary,
        });
    } catch (error) {
        if (error.message === 'RAZORPAY_KEYS_MISSING') {
            return res.status(500).json({ message: 'Payment service is not configured', code: 'PAYMENT_NOT_CONFIGURED' });
        }
        console.error('verifyPayment failed:', error.message);
        return res.status(500).json({ message: 'Could not verify the payment', code: 'VERIFY_FAILED' });
    }
};
