import React, { useState } from "react";
import { useWriteContract } from "wagmi";
import toast, { Toaster } from "react-hot-toast";
import {
  Upload,
  History,
  User,
  MapPin,
  Plus,
  Tag,
  LogOut,
  Loader2,
  Sprout,
  Database,
  Activity,
  UploadCloud,
} from "lucide-react";

import { useContracts } from "../hooks/useContracts";
import { useAuthStore } from "../stores/useAuthStore";
import QRScannerModal from "../components/QRScannerModal";

// ─── Reusable UI ──────────────────────────────────────────────────────────────

const Card = ({ children }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
    {children}
  </div>
);

const SectionTitle = ({ title }) => (
  <h3 className="text-xl text-white font-semibold border-b border-slate-700/50 pb-2">
    {title}
  </h3>
);

const LoadingSpinner = ({ message = "Loading..." }) => (
  <div className="flex items-center justify-center py-12">
    <div className="text-center">
      <Loader2 className="h-12 w-12 text-emerald-400 animate-spin mx-auto mb-4" />
      <p className="text-slate-400">{message}</p>
    </div>
  </div>
);

// ─── Upload Harvest Form ──────────────────────────────────────────────────────
// NOTE: onSubmit wired to parent — backend + on-chain logic lives there.

const UploadHarvestForm = ({ onSubmit, isSubmitting }) => {
  const [formData, setFormData] = useState({
    identifier: "",
    herbSpecies: "",
    harvestWeightKg: "",
    harvestSeason: "",
    location: "",
    notes: "",
    regulatoryTags: [],
    harvestProof: null,
  });
  const [tagInput, setTagInput] = useState("");

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData((prev) => ({ ...prev, [name]: files ? files[0] : value }));
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    if (formData.regulatoryTags.includes(trimmed)) { toast.error("Tag already exists!"); return; }
    setFormData((prev) => ({ ...prev, regulatoryTags: [...prev.regulatoryTags, trimmed] }));
    setTagInput("");
    toast.success(`Tag "${trimmed}" added!`);
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({ ...prev, regulatoryTags: prev.regulatoryTags.filter((t) => t !== tag) }));
  };

  const handleCaptureLocation = () => {
    const id = toast.loading("Getting your location...");
    if (!navigator.geolocation) { toast.dismiss(id); toast.error("Geolocation not supported."); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        setFormData((prev) => ({ ...prev, location: coords }));
        toast.dismiss(id);
        toast.success(`Location captured: ${coords}`);
      },
      () => { toast.dismiss(id); toast.error("Unable to retrieve location."); }
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.toLowerCase().substring(file.name.lastIndexOf("."));
    if (file.size > 10 * 1024 * 1024) { toast.error("Max file size is 10MB."); e.target.value = ""; return; }
    if (![".png", ".jpg", ".jpeg"].includes(ext)) { toast.error("PNG, JPG, or JPEG only."); e.target.value = ""; return; }
    toast.success(`"${file.name}" selected!`);
    setFormData((prev) => ({ ...prev, harvestProof: file }));
  };

  const validateForm = () => {
    const required = { identifier: "Harvest Identifier", herbSpecies: "Herb Species", harvestWeightKg: "Harvest Weight", harvestSeason: "Harvest Season", location: "Location", harvestProof: "Harvest Proof" };
    for (const [field, label] of Object.entries(required)) {
      if (!formData[field]) { toast.error(`${label} is required!`); return false; }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      await onSubmit(formData);
      setFormData({ identifier: "", herbSpecies: "", harvestWeightKg: "", harvestSeason: "", location: "", notes: "", regulatoryTags: [], harvestProof: null });
      setTagInput("");
      const fi = document.getElementById("harvestProof");
      if (fi) fi.value = "";
    } catch (err) {
      console.error("Submit error:", err);
    }
  };

  const inputCls = "mt-1 block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white transition-all focus:outline-none focus:border-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <SectionTitle title="New Harvest Record" />

      <div>
        <label htmlFor="identifier" className="block text-sm font-medium text-slate-400 mb-1">Harvest Identifier <span className="text-red-400">*</span></label>
        <input type="text" name="identifier" id="identifier" value={formData.identifier} onChange={handleChange} required disabled={isSubmitting} placeholder="e.g., HARV-TURMERIC-2024-001" className={inputCls} />
      </div>

      <div>
        <label htmlFor="herbSpecies" className="block text-sm font-medium text-slate-400 mb-1">Herb Species <span className="text-red-400">*</span></label>
        <input type="text" name="herbSpecies" id="herbSpecies" value={formData.herbSpecies} onChange={handleChange} required disabled={isSubmitting} placeholder="e.g., Turmeric, Ashwagandha" className={inputCls} />
      </div>

      <div>
        <label htmlFor="harvestWeightKg" className="block text-sm font-medium text-slate-400 mb-1">Harvest Weight (kg) <span className="text-red-400">*</span></label>
        <input type="number" name="harvestWeightKg" id="harvestWeightKg" value={formData.harvestWeightKg} onChange={handleChange} required disabled={isSubmitting} step="0.01" min="0" placeholder="e.g., 150.5" className={inputCls} />
      </div>

      <div>
        <label htmlFor="harvestSeason" className="block text-sm font-medium text-slate-400 mb-1">Harvest Season <span className="text-red-400">*</span></label>
        <input type="text" name="harvestSeason" id="harvestSeason" value={formData.harvestSeason} onChange={handleChange} required disabled={isSubmitting} placeholder="e.g., Summer 2024, Monsoon 2024" className={inputCls} />
      </div>

      <div>
        <label htmlFor="location" className="block text-sm font-medium text-slate-400 mb-1">Location (GPS) <span className="text-red-400">*</span></label>
        <div className="mt-1 flex gap-2">
          <input type="text" name="location" id="location" value={formData.location} readOnly required disabled={isSubmitting} placeholder="Click to capture location" className={`${inputCls} flex-1 cursor-not-allowed`} />
          <button type="button" onClick={handleCaptureLocation} disabled={isSubmitting} className="flex-shrink-0 px-4 py-3 bg-emerald-500 text-slate-950 rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
            <MapPin className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-slate-400 mb-1">Additional Notes</label>
        <textarea name="notes" id="notes" value={formData.notes} onChange={handleChange} disabled={isSubmitting} rows="3" placeholder="Any additional information..." className={`${inputCls} resize-vertical`} />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-400 mb-1">Regulatory Tags</label>
        <div className="flex gap-2">
          <input type="text" id="tagInput" value={tagInput} onChange={(e) => setTagInput(e.target.value)} disabled={isSubmitting} placeholder="e.g., Organic, FSSAI-Approved" className={`${inputCls} flex-1`} onKeyPress={(e) => e.key === "Enter" && handleAddTag(e)} />
          <button type="button" onClick={handleAddTag} disabled={isSubmitting || !tagInput.trim()} className="flex-shrink-0 px-4 py-3 bg-blue-600/30 text-blue-300 border border-blue-500 rounded-xl hover:bg-blue-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
            <Tag className="h-5 w-5" />
          </button>
        </div>
        {formData.regulatoryTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {formData.regulatoryTags.map((tag, i) => (
              <span key={i} onClick={() => !isSubmitting && handleRemoveTag(tag)} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600/20 text-blue-300 border border-blue-500/50 text-sm rounded-lg cursor-pointer hover:bg-blue-600/30">
                {tag} {!isSubmitting && <span className="text-blue-400">×</span>}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="harvestProof" className="block text-sm font-medium text-slate-400 mb-1">Harvest Proof (PNG/JPG) <span className="text-red-400">*</span></label>
        <input type="file" name="harvestProof" id="harvestProof" accept=".png,.jpg,.jpeg" onChange={handleFileChange} required disabled={isSubmitting} className="mt-1 block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-slate-950 hover:file:bg-emerald-400 file:transition-colors disabled:opacity-50" />
        <p className="mt-1 text-xs text-slate-500">Max 10MB</p>
        {formData.harvestProof && <p className="mt-1 text-xs text-emerald-400">✓ {formData.harvestProof.name}</p>}
      </div>

      <button type="submit" disabled={isSubmitting} className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${isSubmitting ? "bg-slate-800 text-slate-500 cursor-not-allowed" : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"}`}>
        {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Submitting…</> : <><Plus className="h-5 w-5" /> Submit Harvest Record</>}
      </button>
    </form>
  );
};

// ─── Harvest History ──────────────────────────────────────────────────────────
// NOTE: records populated by parent — no fetch logic here

const HarvestHistory = ({ records = [], isLoading = false }) => {
  const formatDate = (d) => {
    if (!d) return "N/A";
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  if (isLoading) return <LoadingSpinner message="Loading harvest history..." />;

  return (
    <div className="space-y-4">
      <SectionTitle title="Harvest Records History" />
      {records.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800">
            <thead>
              <tr className="text-slate-400">
                {["Herb Species", "Weight (kg)", "Season", "Date", "Status"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {records.map((r) => (
                <tr key={r.id || r._id || Math.random()} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-5 py-4 text-sm font-medium">{r.herbSpecies || r.herb || "N/A"}</td>
                  <td className="px-5 py-4 text-sm">{r.harvestWeightKg || r.weight || "N/A"}</td>
                  <td className="px-5 py-4 text-sm">{r.harvestSeason || r.season || "N/A"}</td>
                  <td className="px-5 py-4 text-sm">{formatDate(r.createdAt || r.date)}</td>
                  <td className="px-5 py-4 text-sm">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-yellow-600/30 text-yellow-400 capitalize">{r.status || "Pending"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl">
          <History className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-500 mb-1">No harvest records yet</p>
          <p className="text-slate-600 text-sm">Submit your first harvest record to get started.</p>
        </div>
      )}
    </div>
  );
};

// ─── On-Chain Panel ───────────────────────────────────────────────────────────
// Direct copy of doc5's working blockchain form — untouched.

const OnChainRegistration = ({ contractAddress, abi, isSupported, chainLabel }) => {
  const [dataCid, setDataCid] = useState("");

  const { writeContract, isPending } = useWriteContract({
    mutation: {
      onSuccess: () => { toast.success("Transaction sent to the network!"); setDataCid(""); },
      onError: (error) => toast.error(error.shortMessage || "Transaction failed"),
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isSupported) return toast.error("Please connect to a supported network.");
    if (!dataCid) return toast.error("IPFS CID is required.");
    writeContract({ address: contractAddress, abi, functionName: "registerBatch", args: [dataCid] });
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="Register Batch On-Chain" />

      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${isSupported ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"}`}>
        <Activity className={`w-4 h-4 flex-shrink-0 ${isSupported ? "text-emerald-400" : "text-red-400"}`} />
        <span className={`text-sm ${isSupported ? "text-emerald-300" : "text-red-300"}`}>
          {isSupported ? `Connected to ${chainLabel || "supported network"} — ready to write.` : "Unsupported network. Switch chains to register."}
        </span>
      </div>

      <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
        <p className="text-sm text-emerald-400 leading-relaxed">
          Enter the IPFS Content Identifier (CID) for this batch. A permanent cryptographic proof will be written to the <span className="font-mono">TraceCore</span> contract linking your wallet to this asset.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-2">Asset Metadata IPFS CID <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={dataCid}
            onChange={(e) => setDataCid(e.target.value)}
            className="w-full px-5 py-4 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:border-emerald-500 font-mono text-sm"
            placeholder="ipfs://QmYourHashHere..."
            disabled={isPending}
          />
        </div>

        <button
          type="submit"
          disabled={isPending || !isSupported}
          className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${
            isPending || !isSupported ? "bg-slate-800 text-slate-500 cursor-not-allowed" : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
          }`}
        >
          <UploadCloud className="w-6 h-6" />
          {isPending ? "Waiting for Wallet Approval..." : "Write to Blockchain"}
        </button>
      </form>
    </div>
  );
};

// ─── User Profile ─────────────────────────────────────────────────────────────
// NOTE: profile/user data passed in from parent — no fetch logic here

const UserProfile = ({ profile, user }) => {
  const fmt = (d) => d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "N/A";

  if (!user) return (
    <div className="text-center py-12">
      <User className="h-12 w-12 text-slate-600 mx-auto mb-3" />
      <p className="text-slate-500">Profile not available</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <SectionTitle title="Farmer Profile" />

      <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50">
        <h4 className="text-sm font-semibold text-slate-300 mb-3">Account Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: "Full Name",    value: user.fullName },
            { label: "Email",        value: user.email },
            { label: "Role",         value: user.role, capitalize: true },
            { label: "Member Since", value: fmt(user.createdAt) },
          ].map(({ label, value, capitalize }) => (
            <div key={label}>
              <p className="text-xs text-slate-500 font-medium mb-1">{label}</p>
              <p className={`text-white text-sm font-medium ${capitalize ? "capitalize" : ""}`}>{value || "N/A"}</p>
            </div>
          ))}
        </div>
      </div>

      {profile && (
        <>
          <div className="flex items-center gap-4">
            <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
              <User className="h-10 w-10 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-white">{profile.fpoName}</h4>
              <p className="text-sm text-slate-400">Rep: {profile.authorizedRepresentative}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "Reg. Number",   value: profile.regNumber },
              { label: "PAN",           value: profile.pan },
              { label: "GSTIN",         value: profile.gstin },
              { label: "Last Updated",  value: fmt(profile.updatedAt) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-950 px-4 py-3 rounded-xl border border-slate-800">
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className="text-white text-sm font-medium font-mono">{value || "N/A"}</p>
              </div>
            ))}
          </div>

          {profile.registeredAddress && (
            <div className="bg-slate-950 px-4 py-3 rounded-xl border border-slate-800">
              <p className="text-xs text-slate-500 mb-1">Registered Address</p>
              <p className="text-white text-sm">{profile.registeredAddress}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────

const FarmerDashboard = () => {
  const [activeSection, setActiveSection] = useState("history");
  const [modalQrData, setModalQrData] = useState(null);
  const [harvestRecords, setHarvestRecords] = useState([]);
  const [profile, setProfile] = useState(null);

  // Exactly as doc5 — just read user, no isLoading dependency
  const { user, logout } = useAuthStore();
  const { address: contractAddress, abi, isSupported, chainLabel } = useContracts();

  // On-chain auto-register after backend submit — mutation pattern from doc5
  const { writeContract: autoRegister, isPending: isAutoRegistering } = useWriteContract({
    mutation: {
      onSuccess: () => toast.success("Harvest identifier registered on-chain!"),
      onError: (err) => toast.error(err.shortMessage || "On-chain registration failed"),
    },
  });

  const handleUploadSubmit = async (formData) => {
    // TODO: wire to your submitReport / useReportStore when ready
    // Example shape:
    // const result = await submitReport({ reportType: "farmer", data: formData });
    // if (result?.qr) setModalQrData({ ...result.report, ...result.qr });
    // if (result?.report?.identifier && isSupported) {
    //   autoRegister({ address: contractAddress, abi, functionName: "registerBatch", args: [result.report.identifier] });
    // }
    toast.success("Form received — connect your report store here.");
  };

  const NAV_ITEMS = [
    { id: "history",  label: "History",           icon: History  },
    { id: "upload",   label: "Upload New Record",  icon: Upload   },
    { id: "onchain",  label: "Register On-Chain",  icon: Database },
    { id: "profile",  label: "Profile",            icon: User     },
  ];

  const renderSection = () => {
    switch (activeSection) {
      case "upload":   return <UploadHarvestForm onSubmit={handleUploadSubmit} isSubmitting={isAutoRegistering} />;
      case "history":  return <HarvestHistory records={harvestRecords} />;
      case "onchain":  return <OnChainRegistration contractAddress={contractAddress} abi={abi} isSupported={isSupported} chainLabel={chainLabel} />;
      case "profile":  return <UserProfile profile={profile} user={user} />;
      default:         return <HarvestHistory records={harvestRecords} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 9999 }}
        toastOptions={{
          duration: 3000,
          style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #475569", fontSize: "14px" },
          success: { iconTheme: { primary: "#10b981", secondary: "#fff" } },
          error:   { iconTheme: { primary: "#ef4444", secondary: "#fff" } },
        }}
      />

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        {/* Header — matches doc5 pattern exactly */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Sprout className="text-emerald-400 w-8 h-8" />
              Farmer Dashboard
            </h1>
            <p className="text-slate-400 mt-2">
              Authenticated as: <span className="text-slate-200">{user?.fullName}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Network badge — from doc5 */}
            <div className="bg-slate-950 px-5 py-3 rounded-2xl border border-slate-800 flex items-center gap-3">
              <Activity className={`w-4 h-4 ${isSupported ? "text-emerald-400" : "text-red-400"}`} />
              <span className="text-sm text-slate-400">
                Network: <span className="text-white font-medium">{chainLabel || "Unknown"}</span>
              </span>
              <div className={`w-2 h-2 rounded-full ${isSupported ? "bg-emerald-500" : "bg-red-500"}`} />
            </div>

            <button onClick={logout} className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-all">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setActiveSection(id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left text-sm font-medium transition-all ${
                    activeSection === id
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  }`}>
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <Card>{renderSection()}</Card>
          </div>
        </div>
      </div>

      {modalQrData && (
        <QRScannerModal qrData={modalQrData} onClose={() => setModalQrData(null)} />
      )}
    </div>
  );
};

export default FarmerDashboard;