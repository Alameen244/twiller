import { createOrderApi, verifyPaymentApi } from "../Apis/subscriptionApi";

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let scriptPromise = null;

const loadCheckoutScript = () => {
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error("CHECKOUT_SCRIPT_FAILED"));
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Payment is already captured here, so retry network/5xx errors safely (verify is idempotent)
const verifyWithRetry = async (payload) => {
  const maxAttempts = 3;
  for (let attempt = 1; ; attempt++) {
    try {
      return await verifyPaymentApi(payload);
    } catch (err) {
      const status = err.response?.status;
      const retryable = !status || status >= 500;
      if (!retryable || attempt >= maxAttempts) throw err;
      await wait(2000 * attempt);
    }
  }
};

export const startPlanCheckout = async ({ planId, prefill = {}, onPaymentFailed }) => {
  await loadCheckoutScript();
  const order = await createOrderApi(planId);

  return new Promise((resolve, reject) => {
    let settled = false;
    let paymentInProgress = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "Twiller",
      description: `${order.planName} plan - 30 days`,
      order_id: order.orderId,
      prefill: { name: prefill.name, email: prefill.email },
      theme: { color: "#1d9bf0" },
      handler: async (response) => {
        paymentInProgress = true;
        try {
          const data = await verifyWithRetry({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          done({ status: "paid", data });
        } catch (err) {
          done({
            status: "verify_failed",
            paymentId: response.razorpay_payment_id,
            error: err,
          });
        }
      },
      modal: {
        ondismiss: () => {
          if (!paymentInProgress) done({ status: "cancelled" });
        },
      },
    };

    if (typeof order.secondsLeftInWindow === "number" && order.secondsLeftInWindow > 0) {
      options.timeout = order.secondsLeftInWindow;
    }

    try {
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        onPaymentFailed?.(resp?.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });
};

export const getCheckoutErrorMessage = (err) => {
  if (err?.message === "CHECKOUT_SCRIPT_FAILED") {
    return "Could not load the payment window. Check your connection or ad blocker and try again.";
  }
  if (!err?.response) {
    return "Could not reach the server. It may be waking up, so please wait a few seconds and try again.";
  }
  return err.response.data?.message || "Something went wrong. Please try again.";
};
