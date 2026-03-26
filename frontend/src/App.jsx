import React from "react";
import { Routes, Route, Navigate, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAccount } from "wagmi";
import { useAuthStore } from "./stores/useAuthStore";
import Navigation from "./components/common/Navigation";
import LandingPage from "./pages/LandingPage";
import SignupForm from "./components/auth/SignupForm";
import FarmerDashboard from "./pages/FarmerDashboard";
import ManufacturerDashboard from "./pages/ManufacturerDashboard";
import LabsDashboard from "./pages/LabsDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import { PublicQRTracker } from "./components/QRComponents";

// ─── Pages that should NOT show the top navbar ────────────────────────────────
const NO_NAV_PATHS = ["/"];

// ─── Route guard ──────────────────────────────────────────────────────────────
// Blocks access if:
//   • Wallet not connected
//   • User not loaded yet (still verifying)
//   • User is PENDING approval
const ProtectedRoute = () => {
  const { isConnected } = useAccount();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isConnected) return <Navigate to="/" replace />;

  // Wallet connected but backend verification still in flight
  if (isConnected && !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-slate-400 text-sm animate-pulse">Verifying access…</p>
      </div>
    );
  }

  // Logged in but awaiting admin approval
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-8 max-w-md text-center">
          <p className="text-amber-400 text-lg font-semibold mb-2">Account Pending Approval</p>
          <p className="text-slate-400 text-sm">
            Your registration has been submitted. An admin needs to approve your account
            before you can access the dashboard.
          </p>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

// ─── App ──────────────────────────────────────────────────────────────────────
const App = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isConnected, address } = useAccount();
  const { user, loginWithWallet, logout } = useAuthStore();

  const showNav = !NO_NAV_PATHS.includes(location.pathname);

  // Sync wallet → backend user on connect/disconnect
  React.useEffect(() => {
    const syncUser = async () => {
      if (isConnected && address && !user) {
        const status = await loginWithWallet(address);

        if (status === "USER_NOT_FOUND") {
          // New wallet — collect their details
          if (!location.pathname.startsWith("/track")) navigate("/signup");
        }
        // "SUCCESS" and "PENDING" both store the user object;
        // role redirect below handles SUCCESS, ProtectedRoute handles PENDING.
      }

      if (!isConnected && user) {
        logout();
        if (!location.pathname.startsWith("/track")) navigate("/");
      }
    };

    syncUser();
  }, [isConnected, address]); // eslint-disable-line react-hooks/exhaustive-deps

  // Role-based redirect after a successful login
  React.useEffect(() => {
    if (!user || user.status === "PENDING") return;

    const path = location.pathname;
    if (path !== "/" && path !== "/signup") return; // already on a dashboard

    const role = user.role?.toLowerCase();
    if (role === "admin") navigate("/admin", { replace: true });
    else if (role === "farmer") navigate("/farmer", { replace: true });
    else if (role === "manufacturer") navigate("/manufacturer", { replace: true });
    else if (role === "lab" || role === "laboratory") navigate("/labs", { replace: true });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {showNav && <Navigation />}

      <div className={showNav ? "pt-20" : ""}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/track/:qrCode" element={<PublicQRTracker />} />

          {/* Protected dashboards */}
          <Route element={<ProtectedRoute />}>
            <Route path="/farmer" element={<FarmerDashboard />} />
            <Route path="/manufacturer" element={<ManufacturerDashboard />} />
            <Route path="/labs" element={<LabsDashboard />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
};

export default App;