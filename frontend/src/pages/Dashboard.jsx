import React from "react";
import { useAuthStore } from "../stores/useAuthStore";
import { Navigate } from "react-router-dom";
import { AlertCircle, Clock } from "lucide-react";

// Import your existing dashboard components
// We are treating them as components now instead of standalone pages
import FarmerDashboard from "./FarmerDashboard";
import ManufacturerDashboard from "./ManufacturerDashboard";
import LabsDashboard from "./LabsDashboard";
import AdminDashboard from "./AdminDashboard";

const PendingApprovalView = () => (
  <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
    <div className="bg-slate-900 border border-amber-500/30 p-8 rounded-2xl max-w-md text-center shadow-lg shadow-amber-500/10">
      <Clock className="w-16 h-16 text-amber-500 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-white mb-2">Application Pending</h2>
      <p className="text-slate-400">
        Your wallet has been registered. An administrator must verify your credentials before you can access the network and submit data.
      </p>
    </div>
  </div>
);

const Dashboard = () => {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace />;
  }

  // If they are not an admin and not approved yet, lock them out of the main UI
  if (user.role !== 'admin' && user.status === 'PENDING') {
    return <PendingApprovalView />;
  }

  // Dynamic Rendering based on role
  switch (user.role) {
    case "farmer":
      return <FarmerDashboard />;
    case "manufacturer":
      return <ManufacturerDashboard />;
    case "lab":
      return <LabsDashboard />;
    case "admin":
      return <AdminDashboard />;
    default:
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
          <div className="text-center text-red-400">
            <AlertCircle className="w-12 h-12 mx-auto mb-2" />
            <p>Invalid role detected.</p>
          </div>
        </div>
      );
  }
};

export default Dashboard;