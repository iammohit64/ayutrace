import React, { useState } from "react";
import { useWriteContract } from "wagmi";
import { keccak256, toBytes } from "viem";
import toast, { Toaster } from "react-hot-toast";
import {
  ShieldCheck,
  UserPlus,
  Activity,
  Key,
  History,
  User,
  Users,
  Factory,
  FlaskConical,
  LogOut,
  Loader2,
  Search,
  Calendar,
  MapPin,
  FileText,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import { useContracts } from "../hooks/useContracts";
import { useAuthStore } from "../stores/useAuthStore";

// ─── Constants ────────────────────────────────────────────────────────────────
const ROLE_HASHES = {
  ORIGINATOR_ROLE: keccak256(toBytes("ORIGINATOR_ROLE")),
  VERIFIER_ROLE:   keccak256(toBytes("VERIFIER_ROLE")),
  PROCESSOR_ROLE:  keccak256(toBytes("PROCESSOR_ROLE")),
  ADMIN_ROLE:      keccak256(toBytes("ADMIN_ROLE")),
};

const NAV = [
  { id: "authorize", label: "Grant Authorization", icon: Key },
  { id: "history",   label: "All Reports",         icon: History },
  { id: "profile",   label: "Profile",             icon: User },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A";

// Safe fetch — reads store state directly, never via reactive prop
// This prevents any 401 from calling logout() and triggering auth guard
const safeFetch = async (path) => {
  const { accessToken } = useAuthStore.getState();
  const res = await fetch(`http://localhost:5000${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    credentials: "include",
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
};

// ─── Authorize Section (working new code — zero changes) ─────────────────────
const AuthorizeSection = ({ address, abi, isSupported }) => {
  const [targetAddress, setTargetAddress] = useState("");
  const [selectedRole, setSelectedRole]   = useState("ORIGINATOR_ROLE");

  const { writeContract, isPending } = useWriteContract({
    mutation: {
      onSuccess: () => {
        toast.success("Participant successfully authorized on-chain!");
        setTargetAddress("");
      },
      onError: (error) => toast.error(error.shortMessage || "Authorization failed"),
    },
  });

  const handleAuthorize = (e) => {
    e.preventDefault();
    if (!isSupported) return toast.error("Please connect to a supported network.");
    if (!targetAddress || !targetAddress.startsWith("0x") || targetAddress.length !== 42)
      return toast.error("Please enter a valid Ethereum address.");
    writeContract({
      address,
      abi,
      functionName: "authorizeParticipant",
      args: [targetAddress, ROLE_HASHES[selectedRole]],
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form */}
      <div className="lg:col-span-2 space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Key className="w-5 h-5 text-emerald-400" />
          Grant On-Chain Authorization
        </h2>

        {!isSupported && (
          <div className="flex items-center gap-3 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl text-yellow-400 text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Connect to a supported network to authorize participants.
          </div>
        )}

        <form onSubmit={handleAuthorize} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              Participant Wallet Address
            </label>
            <input
              type="text"
              value={targetAddress}
              onChange={(e) => setTargetAddress(e.target.value)}
              className="w-full px-5 py-4 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono text-sm transition-colors disabled:opacity-50"
              placeholder="0x..."
              disabled={isPending}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              Access Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-5 py-4 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
              disabled={isPending}
            >
              <option value="ORIGINATOR_ROLE">Originator (Farmer / Creator)</option>
              <option value="VERIFIER_ROLE">Verifier (Lab / Auditor)</option>
              <option value="PROCESSOR_ROLE">Processor (Manufacturer)</option>
              <option value="ADMIN_ROLE">Co-Administrator</option>
            </select>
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
                Executing Admin Transaction...
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Authorize Wallet
              </>
            )}
          </button>
        </form>
      </div>

      {/* Pending panel */}
      <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-3">Pending Approvals</h3>
        <p className="text-xs text-slate-500 mb-4">
          Addresses registered on the backend that lack an on-chain role will appear here.
        </p>
        <div className="text-center py-8 text-slate-500 border border-dashed border-slate-800 rounded-xl text-sm">
          No pending requests found.
        </div>
      </div>
    </div>
  );
};

// ─── Expandable row ───────────────────────────────────────────────────────────
const ExpandableRow = ({ report, isExpanded, onToggle }) => {
  const typeBadge = {
    Harvest:       <span className="flex items-center gap-1 text-green-400"><Users className="h-3.5 w-3.5" />Harvest</span>,
    Manufacturing: <span className="flex items-center gap-1 text-blue-400"><Factory className="h-3.5 w-3.5" />Manufacturing</span>,
    Lab:           <span className="flex items-center gap-1 text-purple-400"><FlaskConical className="h-3.5 w-3.5" />Lab</span>,
  };

  const statusCls = (s) => {
    switch (s?.toLowerCase()) {
      case "completed": case "final":     return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
      case "in-progress":                 return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
      case "cancelled":                   return "bg-red-500/20 text-red-400 border border-red-500/30";
      default:                            return "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30";
    }
  };

  const identifier = report.identifier || report.batchId || "—";
  const detail     = report.herbSpecies || report.herbUsed || report.testType || "—";

  return (
    <>
      <tr className="hover:bg-slate-800/40 transition-colors border-b border-slate-800/60">
        <td className="px-5 py-4 text-sm whitespace-nowrap">{typeBadge[report.type]}</td>
        <td className="px-5 py-4 text-sm font-mono text-slate-200 whitespace-nowrap">{identifier}</td>
        <td className="px-5 py-4 text-sm text-slate-300 whitespace-nowrap">{detail}</td>
        <td className="px-5 py-4 whitespace-nowrap">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusCls(report.status)}`}>
            {report.status}
          </span>
        </td>
        <td className="px-5 py-4 whitespace-nowrap">
          <button
            onClick={onToggle}
            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-800 border border-slate-700 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors"
          >
            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {isExpanded ? "Hide" : "Details"}
          </button>
        </td>
      </tr>

      {isExpanded && (
        <tr>
          <td colSpan={5} className="p-0">
            <div className="px-6 py-4 bg-slate-950/50 border-t border-slate-800 text-sm text-slate-300 grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.type === "Harvest" && (
                <>
                  <p><span className="text-slate-500">Weight:</span> <span className="text-white ml-1">{report.harvestWeightKg} kg</span></p>
                  <p><MapPin className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Location:</span> <span className="text-white ml-1">{report.location}</span></p>
                  <p><Calendar className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Season:</span> <span className="text-white ml-1">{report.harvestSeason}</span></p>
                  <p><FileText className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Report ID:</span> <span className="text-white ml-1 font-mono text-xs">{report.id}</span></p>
                </>
              )}
              {report.type === "Manufacturing" && (
                <>
                  <p><span className="text-slate-500">Qty Used:</span> <span className="text-white ml-1">{report.quantityUsedKg} kg</span></p>
                  <p><Calendar className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Effective:</span> <span className="text-white ml-1">{fmtDate(report.effectiveDate)}</span></p>
                  <p><Calendar className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Expiry:</span> <span className="text-white ml-1">{fmtDate(report.expiryDate)}</span></p>
                  <p><FileText className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Report ID:</span> <span className="text-white ml-1 font-mono text-xs">{report.id}</span></p>
                </>
              )}
              {report.type === "Lab" && (
                <>
                  <p><span className="text-slate-500">Test Result:</span> <span className="text-white ml-1">{report.testResult}</span></p>
                  <p><FileText className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">MFG Report:</span> <span className="text-white ml-1 font-mono text-xs">{report.manufacturingReportId}</span></p>
                  <p><Calendar className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Issued:</span> <span className="text-white ml-1">{fmtDate(report.issuedDate)}</span></p>
                  <p><FileText className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Report ID:</span> <span className="text-white ml-1 font-mono text-xs">{report.id}</span></p>
                </>
              )}
              <p><Calendar className="h-3.5 w-3.5 inline mr-1 text-slate-500" /><span className="text-slate-500">Created:</span> <span className="text-white ml-1">{fmtDate(report.createdAt)}</span></p>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

// ─── History Section (lazy, self-contained, uses safeFetch) ──────────────────
const HistorySection = () => {
  const [allReports,   setAllReports]   = useState([]);
  const [counts,       setCounts]       = useState({ harvest: 0, manufacturing: 0, lab: 0 });
  const [typeFilter,   setTypeFilter]   = useState("all");
  const [searchTerm,   setSearchTerm]   = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading,      setLoading]      = useState(false);
  const [fetched,      setFetched]      = useState(false);
  const [expandedIds,  setExpandedIds]  = useState([]);
  const [page,         setPage]         = useState(1);
  const PER_PAGE = 10;

  React.useEffect(() => {
    if (fetched) return;
    setLoading(true);
    Promise.allSettled([
      safeFetch("/api/admin/harvests"),
      safeFetch("/api/admin/manufacturing_reports"),
      safeFetch("/api/admin/lab_reports"),
    ])
      .then(([hRes, mRes, lRes]) => {
        const h = (hRes.status === "fulfilled" ? hRes.value?.data || [] : []).map((r) => ({ ...r, type: "Harvest" }));
        const m = (mRes.status === "fulfilled" ? mRes.value?.data || [] : []).map((r) => ({ ...r, type: "Manufacturing" }));
        const l = (lRes.status === "fulfilled" ? lRes.value?.data || [] : []).map((r) => ({ ...r, type: "Lab" }));
        const combined = [...h, ...m, ...l].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setAllReports(combined);
        setCounts({ harvest: h.length, manufacturing: m.length, lab: l.length });
        if (combined.length > 0) toast.success(`Loaded ${combined.length} reports`);
      })
      .catch(() => toast.error("Failed to load reports"))
      .finally(() => { setLoading(false); setFetched(true); });
  }, []);

  const filtered = allReports.filter((r) => {
    const matchType   = typeFilter === "all" || r.type.toLowerCase() === typeFilter;
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    const matchSearch = !searchTerm || Object.values(r).some((v) => String(v).toLowerCase().includes(searchTerm.toLowerCase()));
    return matchType && matchStatus && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const toggleExpand = (id) =>
    setExpandedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-10 w-10 text-emerald-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <History className="w-5 h-5 text-emerald-400" />
          All Reports
          <span className="text-sm font-normal text-slate-500">({filtered.length})</span>
        </h2>
        <button
          onClick={() => { setFetched(false); }}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-800 text-slate-300 border border-slate-700 rounded-xl hover:bg-slate-700 transition-colors"
        >
          <Loader2 className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Stat chips */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all",           label: `All (${allReports.length})`,                  color: "emerald" },
          { id: "harvest",       label: `Harvest (${counts.harvest})`,                 color: "green"   },
          { id: "manufacturing", label: `Manufacturing (${counts.manufacturing})`,      color: "blue"    },
          { id: "lab",           label: `Lab (${counts.lab})`,                         color: "purple"  },
        ].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => { setTypeFilter(id); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
              typeFilter === id
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by ID, herb, test type..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in-progress">In Progress</option>
          <option value="final">Final</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {paginated.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl">
          <History className="h-12 w-12 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No reports match your filters</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800">
              <thead>
                <tr className="bg-slate-950/60">
                  {["Type", "Identifier / Batch ID", "Details", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((r) => (
                  <ExpandableRow
                    key={r.id || r._id}
                    report={r}
                    isExpanded={expandedIds.includes(r.id || r._id)}
                    onToggle={() => toggleExpand(r.id || r._id)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-slate-800 border border-slate-700 text-slate-300 rounded-xl disabled:opacity-40 hover:bg-slate-700 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-slate-800 border border-slate-700 text-slate-300 rounded-xl disabled:opacity-40 hover:bg-slate-700 transition-colors"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── Profile Section (lazy, self-contained, reads store directly) ─────────────
const ProfileSection = () => {
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const load = () => {
    setLoading(true);
    // Call getProfile without touching isLoading in useAuthStore
    useAuthStore.getState().getProfile()
      .catch(() => toast.error("Could not load profile."))
      .finally(() => { setLoading(false); setFetched(true); });
  };

  React.useEffect(() => {
    if (!fetched) load();
  }, []);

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
          Admin Profile
        </h2>
        <button
          onClick={load}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-800 text-slate-300 border border-slate-700 rounded-xl hover:bg-slate-700 transition-colors"
        >
          <Loader2 className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="bg-slate-950/50 p-5 border border-slate-800 rounded-2xl">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Account</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ["Full Name",    user?.fullName],
            ["Email",        user?.email],
            ["Role",         "Administrator"],
            ["Member Since", fmtDate(user?.createdAt)],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-slate-500 mb-1">{label}</p>
              <p className="text-white font-medium">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
          <ShieldCheck className="h-10 w-10 text-emerald-400" />
        </div>
        <div>
          <h4 className="text-xl font-bold text-white">System Administrator</h4>
          <p className="text-sm text-slate-400">Full platform access</p>
          {profile?.id && <p className="text-xs text-slate-600 mt-0.5 font-mono">ID: {profile.id}</p>}
        </div>
      </div>

      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
        <p className="text-sm font-semibold text-emerald-300 mb-2">Administrator Privileges</p>
        <ul className="text-sm text-slate-400 space-y-1 list-disc list-inside">
          <li>View all harvest, manufacturing, and lab reports</li>
          <li>Grant on-chain roles to participants</li>
          <li>Access complete system analytics</li>
          <li>Full user management capabilities</li>
        </ul>
      </div>
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const AdminDashboard = () => {
  // ✅ Exact same hooks as working new code — nothing extra
  const { user, logout }               = useAuthStore();
  const { address, abi, isSupported, chainLabel } = useContracts();

  const [activeSection, setActiveSection] = useState("authorize");

  const renderSection = () => {
    switch (activeSection) {
      case "authorize": return <AuthorizeSection address={address} abi={abi} isSupported={isSupported} />;
      case "history":   return <HistorySection />;
      case "profile":   return <ProfileSection />;
      default:          return <AuthorizeSection address={address} abi={abi} isSupported={isSupported} />;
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
            <ShieldCheck className="text-emerald-400 w-8 h-8" />
            Protocol Control Center
          </h1>
          <p className="text-slate-400 mt-2">
            Authenticated as:{" "}
            <span className="text-slate-200">System Administrator</span>
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          <div className="bg-slate-950 px-6 py-3 rounded-2xl border border-slate-800 flex items-center gap-3">
            <Activity className={`w-5 h-5 ${isSupported ? "text-emerald-400" : "text-yellow-400"}`} />
            <span className="text-sm text-slate-400">
              Network: <span className="text-white font-medium">{chainLabel || "Unknown"}</span>
            </span>
          </div>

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

export default AdminDashboard;