import { useCallback, useEffect, useState } from "react";
import { Box, Button, Dialog, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { getMySubscriptionApi, getPlansApi } from "../Apis/subscriptionApi";
import {
  startPlanCheckout,
  getCheckoutErrorMessage,
} from "../helper/razorpayCheckout";
import { useAuth } from "../Context/AuthContext";
import LoadingSpinner from "../Components/LoadingSpinner";
import { modalDialogStyles } from "../Components/Plans/plansConstants";
import PlansHeader from "../Components/Plans/PlansHeader";
import PaymentWindowNotice from "../Components/Plans/PaymentWindowNotice";
import CurrentPlanSummary from "../Components/Plans/CurrentPlanSummary";
import PlanCard from "../Components/Plans/PlanCard";

export default function PlansPage({ open = true, onClose }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [plans, setPlans] = useState([]);
  const [paymentWindow, setPaymentWindow] = useState(null);
  const [mySub, setMySub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payingPlan, setPayingPlan] = useState(null);
  const { user } = useAuth();

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, subRes] = await Promise.allSettled([
        getPlansApi(),
        getMySubscriptionApi(),
      ]);

      if (plansRes.status === "fulfilled") {
        setPlans(plansRes.value.plans || []);
        setPaymentWindow(plansRes.value.paymentWindow || null);
      } else {
        console.error(plansRes.reason);
        toast.error(i18n.t("plans.couldNotLoad"));
      }

      if (subRes.status === "fulfilled") {
        setMySub(subRes.value);
      } else {
        console.error(subRes.reason);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const id = setInterval(() => {
      getPlansApi()
        .then((d) => setPaymentWindow(d.paymentWindow))
        .catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const handleChoose = async (plan) => {
    if (payingPlan) return;
    setPayingPlan(plan.id);
    try {
      const result = await startPlanCheckout({
        planId: plan.id,
        prefill: { name: user?.displayName, email: user?.email },
        onPaymentFailed: (message) => toast.error(message),
      });

      if (result.status === "paid") {
        toast.success(
          result.data?.invoiceEmailSent
            ? t("plans.activatedInvoiceSent", { plan: plan.name })
            : t("plans.activatedInvoiceFailed", { plan: plan.name }),
        );
        await loadAll();
      } else if (result.status === "cancelled") {
        toast.info(t("plans.paymentCancelled"));
      } else if (result.status === "verify_failed") {
        toast.error(
          t("plans.paymentPendingConfirm", { paymentId: result.paymentId }),
          { autoClose: false },
        );
        loadAll();
      }
    } catch (err) {
      toast.error(getCheckoutErrorMessage(err));
      loadAll();
    } finally {
      setPayingPlan(null);
    }
  };

  const isOpenNow = paymentWindow?.isOpenNow;

  return (
    <Dialog
      open={open}
      onClose={payingPlan ? undefined : handleClose}
      disableEnforceFocus
      maxWidth="lg"
      fullWidth
      PaperProps={{ sx: modalDialogStyles }}
      BackdropProps={{
        sx: {
          bgcolor: "rgba(0, 0, 0, 0.8)",
          backdropFilter: "blur(8px)",
        },
      }}
    >
      <PlansHeader onClose={handleClose} />

      {loading ? (
        <Box textAlign="center" py={8}>
          <LoadingSpinner />
          <Typography color="text.secondary" mt={2}>
            {t("plans.loadingPlans")}
          </Typography>
        </Box>
      ) : plans.length === 0 ? (
        <Box textAlign="center" py={6}>
          <Typography color="text.secondary" mb={2}>
            {t("plans.couldNotLoad")}
          </Typography>
          <Button
            variant="outlined"
            onClick={loadAll}
            sx={{
              borderRadius: 99,
              textTransform: "none",
              fontWeight: 700,
              color: "#1d9bf0",
              borderColor: "#536471",
            }}
          >
            {t("common.retry")}
          </Button>
        </Box>
      ) : (
        <>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{ mb: 3 }}
          >
            {paymentWindow && (
              <PaymentWindowNotice
                isOpenNow={isOpenNow}
                label={paymentWindow.label}
              />
            )}
            <CurrentPlanSummary mySub={mySub} />
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                lg: "repeat(4, 1fr)",
              },
              gap: 2,
            }}
          >
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrent={mySub?.plan === plan.id}
                isOpenNow={isOpenNow}
                payingPlan={payingPlan}
                onChoose={handleChoose}
              />
            ))}
          </Box>

          {paymentWindow?.label && (
            <Typography
              fontSize={12}
              color="#71767b"
              textAlign="center"
              sx={{ mt: 3, lineHeight: 1.6 }}
            >
              {t("plans.footerNotice", { label: paymentWindow.label })}
            </Typography>
          )}
        </>
      )}
    </Dialog>
  );
}
