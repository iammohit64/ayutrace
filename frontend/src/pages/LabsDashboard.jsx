import React, { useState } from "react";
import { useWriteContract } from "wagmi";
import toast, { Toaster } from "react-hot-toast";
import {
  FlaskConical,
  FileCheck,
  Activity,
  History,
  User,
  LogOut,
  Loader2,
  TestTubeDiagonal,
  Hash,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { useContracts } from "../hooks/useContracts";
import { useAuthStore } from "../stores/useAuthStore";
import { useReportStore } from "../stores/useReportStore";

// ─── Nav config ──────────────────────────────────────────────────────────────
const NAV = [
  { id: "verify", label: "Append Verification", icon: FileCheck },
  { id: "history", label: "History", icon: History },
  { id: "profile", label: "Profile", icon: User },
];

// ─── Shared helpers ───────────────────────────────────────────────────────────
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "N/A";

const statusStyle = (s) => {
  switch (s?.toLowerCase()) {
    case "final":      return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    case "preliminary":return "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30";
    case "amended":    return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
    case "registered": return "bg-purple-500/20 text-purple-400 border border-purple-500/30";
    default:           return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
  }
};

// ─── Verify (the working core — unchanged logic) ──────────────────────────────
const VerifySection = ({ address, abi, isSupported }) => {
  const [batchId, setBatchId]   = useState("");
  const [dataCid, setDataCid]   = useState("");

  const { writeContract, isPending } = useWriteContract({
    mutation: {
      onSuccess: () => {
        toast.success("Verification data appended to batch!");
        setBatchId("");
        setDataCid("");
      },
      onError: (error) =>
        toast.error(error.shortMessage || "Transaction failed"),
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isSupported) return toast.error("Please connect to a supported network.");
    if (!batchId || !dataCid) return toast.error("Batch ID and IPFS CID are required.");
    writeContract({
      address,
      abi,
      functionName: "verifyBatch",
      args: [BigInt(batchId), dataCid],
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form */}
      <div className="lg:col-span-2 space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <FileCheck className="w-5 h-5 text-emerald-400" />
          Append Quality Report
        </h2>

        {!isSupported && (
          <div className="flex items-center gap-3 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl text-yellow-400 text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Connect to a supported network to submit on-chain.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">
                Target Batch ID
              </label>
              <div className="relative">
                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <input
                  type="number"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  className="w-full pl-10 pr-5 py-4 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono text-sm transition-colors disabled:opacity-50"
                  placeholder="e.g. 1"
                  disabled={isPending}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">
                Report IPFS CID
              </label>
              <input
                type="text"
                value={dataCid}
                onChange={(e) => setDataCid(e.target.value)}
                className="w-full px-5 py-4 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono text-sm transition-colors disabled:opacity-50"
                placeholder="ipfs://Qm..."
                disabled={isPending}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending || !isSupported}
            className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${
              isPending || !isSupported
                ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
            }`}
          >
            {isPending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Awaiting Wallet Signature...
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5" />
                Sign & Append Verification
              </>
            )}
          </button>
        </form>
      </div>

      {/* Logs panel */}
      <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-4">Verification Logs</h3>
        <div className="text-center py-8 text-slate-500 border border-dashed border-slate-800 rounded-xl text-sm">
          No recent verifications.
        </div>
      </div>
    </div>
  );
};

// ─── History (lazy: only fetches when tab is opened) ──────────────────────────
const HistorySection = ({ authenticatedFetch }) => {
  const { labRecords, fetchLabHistory } = useReportStore();
  const [loading, setLoading]           = useState(false);
  const [fetched, setFetched]           = useState(false);

  // Fetch once when this section first mounts
  React.useEffect(() => {
    if (fetched) return;
    setLoading(true);
    fetchLabHistory(authenticatedFetch)
      .catch(() => toast.error("Could not load lab history."))
      .finally(() => { setLoading(false); setFetched(true); });
  }, []);

  const reports = Array.isArray(labRecords) ? labRecords : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-10 w-10 text-emerald-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        <History className="w-5 h-5 text-emerald-400" />
        Lab Reports History
      </h2>

      {reports.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl">
          <TestTubeDiagonal className="h-12 w-12 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No lab reports yet</p>
          <p className="text-slate-600 text-sm mt-1">
            Verified reports will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800">
            <thead>
              <tr className="bg-slate-950/60">
                {["Test Type", "Status", "Issued Date", "MFG Report ID", "Harvest ID"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {reports.map((r, i) => (
                <tr
                  key={r.id || r._id || i}
                  className="hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-5 py-4 text-sm text-slate-200 font-medium whitespace-nowrap">
                    {r.testType}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusStyle(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-400 whitespace-nowrap">
                    {formatDate(r.issuedDate || r.date || r.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-sm font-mono text-slate-500 whitespace-nowrap">
                    {r.manufacturingReportId || "—"}
                  </td>
                  <td className="px-5 py-4 text-sm font-mono text-slate-500 whitespace-nowrap">
                    {r.harvestIdentifier || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ─── Profile (lazy: only fetches when tab is opened) ──────────────────────────
const ProfileSection = ({ user }) => {
  const { getProfile, profile } = useAuthStore();
  const [loading, setLoading]   = useState(false);
  const [fetched, setFetched]   = useState(false);

  React.useEffect(() => {
    if (fetched) return;
    setLoading(true);
    getProfile()
      .catch(() => toast.error("Could not load profile."))
      .finally(() => { setLoading(false); setFetched(true); });
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    getProfile()
      .catch(() => toast.error("Could not load profile."))
      .finally(() => setLoading(false));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-10 w-10 text-emerald-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <User className="w-5 h-5 text-emerald-400" />
          Laboratory Profile
        </h2>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-800 text-slate-300 border border-slate-700 rounded-xl hover:bg-slate-700 transition-colors"
        >
          <Loader2 className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Account info */}
      <div className="bg-slate-950/50 p-5 border border-slate-800 rounded-2xl">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          Account
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ["Full Name", user?.fullName],
            ["Email", user?.email],
            ["Role", user?.role],
            ["Organization", user?.organization || "—"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-slate-500 mb-1">{label}</p>
              <p className="text-white font-medium capitalize">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Lab details */}
      {profile ? (
        <>
          <div className="flex items-center gap-4">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
              <TestTubeDiagonal className="h-10 w-10 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-white">{profile.labName}</h4>
              <p className="text-sm text-slate-400">
                Rep:{" "}
                <span className="text-slate-200">{profile.authorizedRepresentative}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ["NABL Accreditation No.", profile.nablAccreditationNumber],
              ["PAN", profile.pan],
              ["GSTIN", profile.gstin],
              ["Accreditation Scope", profile.scopeOfNablAccreditation],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className="text-white font-mono text-sm bg-slate-950/60 px-3 py-2 border border-slate-800 rounded-xl">
                  {value}
                </p>
              </div>
            ))}
            <div className="md:col-span-2">
              <p className="text-xs text-slate-500 mb-1">Registered Address</p>
              <p className="text-white text-sm bg-slate-950/60 px-3 py-2 border border-slate-800 rounded-xl">
                {profile.registeredAddress}
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-10 border border-dashed border-slate-800 rounded-2xl text-slate-500 text-sm">
          No lab profile data found.
        </div>
      )}
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const LabsDashboard = () => {
  // ✅ Exact same hooks as the working new code — nothing extra on top
  const { user, logout, authenticatedFetch } = useAuthStore();
  const { address, abi, isSupported, chainLabel } = useContracts();

  const [activeSection, setActiveSection] = useState("verify");

  const renderSection = () => {
    switch (activeSection) {
      case "verify":
        return <VerifySection address={address} abi={abi} isSupported={isSupported} />;
      case "history":
        return <HistorySection authenticatedFetch={authenticatedFetch} />;
      case "profile":
        return <ProfileSection user={user} />;
      default:
        return <VerifySection address={address} abi={abi} isSupported={isSupported} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#1e293b",
            color: "#f8fafc",
            border: "1px solid #334155",
            borderRadius: "12px",
            fontSize: "14px",
          },
          success: { iconTheme: { primary: "#10b981", secondary: "#fff" } },
          error:   { iconTheme: { primary: "#ef4444", secondary: "#fff" } },
        }}
      />

      {/* ── Header (from working new code, unchanged) ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FlaskConical className="text-emerald-400 w-8 h-8" />
            Laboratory Terminal
          </h1>
          <p className="text-slate-400 mt-2">
            Authenticated as:{" "}
            <span className="text-slate-200">
              {user?.fullName}
              {user?.organization ? ` (${user.organization})` : ""}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          {/* Network badge — from working new code */}
          <div className="bg-slate-950 px-6 py-3 rounded-2xl border border-slate-800 flex items-center gap-3">
            <Activity
              className={`w-5 h-5 ${isSupported ? "text-emerald-400" : "text-yellow-400"}`}
            />
            <span className="text-sm text-slate-400">
              Network:{" "}
              <span className="text-white font-medium">
                {chainLabel || "Unknown"}
              </span>
            </span>
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-700 text-slate-300 text-sm font-medium hover:bg-slate-800 hover:text-red-400 hover:border-red-500/40 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-1">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider px-3 pb-2">
              Navigation
            </p>
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 text-left ${
                  activeSection === id
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Main panel */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-8">
          {renderSection()}
        </div>
      </div>
    </div>
  );
};

export default LabsDashboard;