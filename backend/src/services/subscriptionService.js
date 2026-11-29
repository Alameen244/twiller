import Subscription from '../models/subscriptionModel.js';
import { PLANS, PLAN_IDS } from '../constants/plans.js';

const ensureSubscription = async (userId, getInitialCount) => {
  let sub = await Subscription.findOne({ user: userId });

  if (!sub) {
    const initial = getInitialCount ? await getInitialCount() : 0;
    try {
      sub = await Subscription.findOneAndUpdate(
        { user: userId },
        {
          $setOnInsert: {
            user: userId,
            plan: PLAN_IDS.FREE,
            tweetsUsed: initial,
            startedAt: new Date(),
            expiresAt: null,
          },
        },
        { upsert: true, new: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      sub = await Subscription.findOne({ user: userId });
    }
  }

  // Downgrade expired paid plans to Free without resetting tweetsUsed
  if (sub.plan !== PLAN_IDS.FREE && sub.expiresAt && sub.expiresAt <= new Date()) {
    const downgraded = await Subscription.findOneAndUpdate(
      { user: userId, plan: { $ne: PLAN_IDS.FREE }, expiresAt: { $lte: new Date() } },
      { $set: { plan: PLAN_IDS.FREE, expiresAt: null } },
      { new: true }
    );
    sub = downgraded || (await Subscription.findOne({ user: userId }));
  }

  return sub;
};

export const reserveTweetSlot = async (userId, getInitialCount) => {
  const sub = await ensureSubscription(userId, getInitialCount);
  const plan = PLANS[sub.plan];

  const filter = { user: userId };
  if (plan.tweetLimit !== null) {
    filter.tweetsUsed = { $lt: plan.tweetLimit };
  }

  const updated = await Subscription.findOneAndUpdate(
    filter,
    { $inc: { tweetsUsed: 1 } },
    { new: true }
  );

  if (!updated) {
    return { allowed: false, plan, tweetsUsed: sub.tweetsUsed };
  }
  return { allowed: true, plan, tweetsUsed: updated.tweetsUsed };
};

// Refund a reserved slot only if tweet creation failed (never on tweet deletion)
export const releaseTweetSlot = async (userId) => {
  await Subscription.updateOne(
    { user: userId, tweetsUsed: { $gt: 0 } },
    { $inc: { tweetsUsed: -1 } }
  );
};

export const getSubscriptionSummary = async (userId, getInitialCount) => {
  const sub = await ensureSubscription(userId, getInitialCount);
  const plan = PLANS[sub.plan];
  const unlimited = plan.tweetLimit === null;

  return {
    plan: plan.id,
    planName: plan.name,
    tweetLimit: plan.tweetLimit,
    tweetsUsed: sub.tweetsUsed,
    tweetsRemaining: unlimited ? null : Math.max(plan.tweetLimit - sub.tweetsUsed, 0),
    startedAt: sub.startedAt,
    expiresAt: sub.expiresAt,
  };
};
