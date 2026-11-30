import { Component, Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Box, Button, Stack, Typography } from "@mui/material";
import { useAuth } from "./Context/AuthContext";
import AppLayout from "./Components/Layout/AppLayout";
import LoadingSpinner from "./Components/LoadingSpinner";

const CHUNK_RELOAD_KEY = "twiller-chunk-reload";

// Reload once if a new Vercel deployment invalidated an old hashed lazy chunk.
const lazyWithRetry = (importer) =>
  lazy(async () => {
    try {
      const mod = await importer();
      sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      return mod;
    } catch (err) {
      const alreadyReloaded = sessionStorage.getItem(CHUNK_RELOAD_KEY);
      if (!alreadyReloaded) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }
  });

const LandingPage = lazyWithRetry(() => import("./Pages/LandingPage"));
const FeedPage = lazyWithRetry(() => import("./Pages/FeedPage"));
const ExplorePage = lazyWithRetry(() => import("./Pages/ExplorePage"));
const ProfilePage = lazyWithRetry(() => import("./Pages/ProfilePage"));
const PlaceholderPage = lazyWithRetry(() => import("./Pages/PlaceholderPage"));
const SettingsPage = lazyWithRetry(() => import("./Pages/SettingsPage"));
const SettingsAccountPage = lazyWithRetry(() => import("./Pages/SettingsAccountPage"));
const SettingsAccountInfoPage = lazyWithRetry(() => import("./Pages/SettingsAccountInfoPage"));
const SettingsResetPasswordPage = lazyWithRetry(() => import("./Pages/SettingsResetPasswordPage"));
const ForgotPasswordPage = lazyWithRetry(() => import("./Pages/ForgotPasswordPage"));
const LoginOtpVerify = lazyWithRetry(() => import("./Components/LoginOtp/LoginOtpVerify"));
const SettingsLoginHistoryPage = lazyWithRetry(() => import("./Pages/SettingsLoginHistoryPage"));
const PlansPage = lazyWithRetry(() => import("./Pages/PlansPage"));
const NotificationsPage = lazyWithRetry(() => import("./Pages/NotificationsPage"));
const NotFoundPage = lazyWithRetry(() => import("./Pages/NotFoundPage"));

const PROTECTED_PATHS = [
  "/profile",
  "/explore",
  "/notifications",
  "/messages",
  "/bookmarks",
  "/plans",
  "/settings",
  "/settings/login-history",
  "/settings/account",
  "/settings/account/information",
  "/settings/account/reset-password",
];

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box minHeight="100dvh" display="grid" bgcolor="#000" color="#e7e9ea" sx={{ placeItems: "center", p: 3 }}>
          <Stack spacing={2} alignItems="center" textAlign="center" maxWidth={360}>
            <Typography variant="h6" fontWeight={700}>
              Something went wrong loading this page.
            </Typography>
            <Button
              variant="contained"
              onClick={() => window.location.reload()}
              sx={{ bgcolor: "#1d9bf0", borderRadius: 99, textTransform: "none", fontWeight: 700 }}
            >
              Reload page
            </Button>
          </Stack>
        </Box>
      );
    }
    return this.props.children;
  }
}

function PageFallback() {
  return (
    <Box minHeight="100vh" display="grid" sx={{ placeItems: "center" }}>
      <LoadingSpinner size={42} />
    </Box>
  );
}

function LazyOutlet() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Outlet />
    </Suspense>
  );
}

function UnknownRouteRedirect() {
  const location = useLocation();
  return (
    <Navigate
      to="/404"
      replace
      state={{ from: `${location.pathname}${location.search}` }}
    />
  );
}

function Shell() {
  const { user, isAuthReady, pendingLogin } = useAuth();
  if (!isAuthReady) return <PageFallback />;
  if (pendingLogin) {
    return (
      <Suspense fallback={<PageFallback />}>
        <LoginOtpVerify />
      </Suspense>
    );
  }
  if (!user) {
    return (
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          {PROTECTED_PATHS.map((p) => (
            <Route key={p} path={p} element={<Navigate to="/" replace />} />
          ))}
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<UnknownRouteRedirect />} />
        </Routes>
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route element={<LazyOutlet />}>
            <Route path="/" element={<FeedPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/messages" element={<PlaceholderPage titleKey="nav.messages" />} />
            <Route path="/bookmarks" element={<PlaceholderPage titleKey="nav.bookmarks" />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/login-history" element={<SettingsLoginHistoryPage />} />
            <Route path="/settings/account" element={<SettingsAccountPage />} />
            <Route path="/settings/account/information" element={<SettingsAccountInfoPage />} />
            <Route path="/settings/account/reset-password" element={<SettingsResetPasswordPage />} />
          </Route>
        </Route>
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<UnknownRouteRedirect />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteErrorBoundary>
        <Shell />
      </RouteErrorBoundary>
    </BrowserRouter>
  );
}
