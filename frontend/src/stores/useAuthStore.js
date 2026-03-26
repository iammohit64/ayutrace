import { create } from "zustand";
import toast from "react-hot-toast";
import { useReportStore } from "./useReportStore";

const API_BASE_URL = "http://localhost:5001";

const useAuthStore = create((set, get) => ({
  user: null,
  userType: null,
  accessToken: null,
  walletAddress: null,
  isLoading: false,
  profile: null,

  // ─── Derived: only true when user exists AND is approved ───────────────────
  // Use this everywhere you need to gate write/submit actions in the UI.
  // e.g.  const { isAuthenticated } = useAuthStore();
  //        <button disabled={!isAuthenticated}>Submit Report</button>
  isAuthenticated: false,

  // ─── Wallet ────────────────────────────────────────────────────────────────
  setWalletAddress: (address) => set({ walletAddress: address }),

  // ─── Login ─────────────────────────────────────────────────────────────────
  // ─── Login ─────────────────────────────────────────────────────────────────
  loginWithWallet: async (address) => {
    if (!address) return;
    set({ isLoading: true });

    try {
      // 1. MOCK DATABASE CHECK (Checks LocalStorage)
      const storedUser = localStorage.getItem(`ayurtrace_user_${address}`);
      
      if (storedUser) {
        const user = JSON.parse(storedUser);
        set({
          user,
          userType: user.role,
          walletAddress: address,
          isAuthenticated: user.status === "APPROVED", 
          isLoading: false,
        });

        if (user.status === "PENDING") {
          toast("Account awaiting admin approval.", { icon: "⏳" });
          return "PENDING";
        }

        toast.success(`Welcome back, ${user.fullName}!`);
        return "SUCCESS";
      }

      // 2. IF NOT IN LOCAL STORAGE -> Treat as New User
      set({ isLoading: false, user: null, isAuthenticated: false });
      return "USER_NOT_FOUND";

    } catch (error) {
      console.error("Login error:", error);
      set({ isLoading: false });
      return "ERROR";
    }
  },

  registerUser: async (formData, walletAddress) => {
    set({ isLoading: true });
    try {
      const newUser = {
        walletAddress,
        fullName: formData.fullName,
        email: formData.email,
        role: formData.role, // "originator", "processor", "verifier"
        organization: formData.organizationName || null,
        status: 'APPROVED', // Auto-approved so we can test dashboards
        joinedAt: new Date().toISOString(),
      };

      localStorage.setItem(`ayurtrace_user_${walletAddress}`, JSON.stringify(newUser));

      set({ 
        user: newUser, 
        userType: newUser.role,
        isAuthenticated: true, 
        walletAddress: walletAddress,
        isLoading: false 
      });

      return true;
    } catch (error) {
      console.error("Registration error:", error);
      set({ isLoading: false });
      return false;
    }
  },

  registerUser: async (formData, walletAddress) => {
    set({ isLoading: true });
    try {
      const newUser = {
        walletAddress,
        fullName: formData.fullName,
        email: formData.email,
        role: formData.role, 
        organization: formData.organizationName || null,
        // FOR TESTING: Set status to APPROVED immediately so you can see dashboards
        status: 'APPROVED', 
        joinedAt: new Date().toISOString(),
      };

      localStorage.setItem(`ayurtrace_user_${walletAddress}`, JSON.stringify(newUser));

      set({ 
        user: newUser, 
        isAuthenticated: true, 
        isAuthenticated: true, // 🔴 Auto-approve for testing
        isLoading: false 
      });

      return true;
    } catch (error) {
      console.error("Registration error:", error);
      set({ isLoading: false });
      return false;
    }
  },

  // ─── Logout ────────────────────────────────────────────────────────────────
  logout: async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      console.warn("Logout API failed");
    } finally {
      set({
        user: null,
        accessToken: null,
        isLoading: false,
        profile: null,
        userType: null,
        isAuthenticated: false, // 🔴 Reset on logout
        // walletAddress intentionally preserved — Wagmi controls disconnection
      });
      useReportStore.getState().clearQRData();
      toast.success("Logged out successfully.");
    }
  },

  // ─── Authenticated fetch (blocks PENDING users on mutating requests) ────────
  authenticatedFetch: async (url, options = {}) => {
    const { accessToken, user } = get();

    // Block write operations for PENDING users before even hitting the network
    const isWriteMethod = ["POST", "PUT", "PATCH", "DELETE"].includes(
      options.method?.toUpperCase()
    );
    if (isWriteMethod && user?.status === "PENDING") {
      toast.error("Your account is pending admin approval. You cannot submit data yet.", {
        duration: 5000,
        style: { background: "#ef4444", color: "#fff" },
      });
      return Promise.reject(new Error("Account pending approval"));
    }

    const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
    const headers = {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    };

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    try {
      const response = await fetch(fullUrl, { ...options, headers, credentials: "include" });

      if (response.status === 401) {
        get().logout();
        throw new Error("Session expired");
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return Promise.reject(errorData);
      }

      return response.json();
    } catch (error) {
      return Promise.reject(error);
    }
  },

  // ─── Profile ───────────────────────────────────────────────────────────────
  getProfile: async () => {
    try {
      const data = await get().authenticatedFetch("/api/auth/profile");
      // Sync status in case admin approved the user since last login
      set((state) => ({
        profile: data.profile,
        user: state.user ? { ...state.user, status: data.profile?.status ?? state.user.status } : state.user,
      }));
      return data;
    } catch (error) {
      console.error("Error getting profile:", error);
      throw error;
    }
  },

  // ─── Farmer history ────────────────────────────────────────────────────────
  getHarvestHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "farmer") return;

    const { setHarvestRecords } = useReportStore.getState();

    try {
      showInfo("Fetching harvest history...");
      const response = await authenticatedFetch("/api/harvests/history");

      const records = response?.data || response || [];
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || Date.now() + Math.random(),
        createdAt: record.createdAt || new Date().toISOString(),
        status: record.status || "completed",
      }));

      setHarvestRecords(formattedRecords);
      toast.dismiss();
      showInfo(`Loaded ${formattedRecords.length} harvest records.`);
      return formattedRecords;
    } catch (error) {
      console.error("Harvest history fetch error:", error);
      handleApiError(error, "Failed to fetch harvest history.");
      useReportStore.getState().setHarvestRecords([]);
      throw error;
    }
  },

  getQRHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "farmer") return;

    const { setQRHistory } = useReportStore.getState();

    try {
      showInfo("Fetching QR history...");
      const response = await authenticatedFetch("/api/harvests/qr-history");

      const qrHistory = response?.data || response || [];
      const safeQRHistory = Array.isArray(qrHistory) ? qrHistory : [];

      setQRHistory(safeQRHistory);
      toast.dismiss();
      showInfo(`Loaded ${safeQRHistory.length} QR codes.`);
      return safeQRHistory;
    } catch (error) {
      console.error("QR history fetch error:", error);
      handleApiError(error, "Failed to fetch QR history.");
      useReportStore.getState().setQRHistory([]);
      throw error;
    }
  },

  getFarmerHistory: async () => {
    const { userType } = get();
    if (userType !== "farmer") return { harvests: [], qrHistory: [] };

    try {
      const [harvests, qrHistory] = await Promise.all([
        get().getHarvestHistory(),
        get().getQRHistory(),
      ]);
      return { harvests, qrHistory };
    } catch (error) {
      console.error("Error fetching farmer history:", error);
      return { harvests: [], qrHistory: [] };
    }
  },

  // ─── Manufacturer history ──────────────────────────────────────────────────
  getManufacturingHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "manufacturer") return [];

    const { setManufacturingReports } = useReportStore.getState();

    try {
      showInfo("Fetching manufacturing history...");
      const response = await authenticatedFetch("/api/manufacturing_reports/history");

      let records = response?.data ?? (Array.isArray(response) ? response : []);
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || `temp_${Date.now()}_${Math.random()}`,
        createdAt: record.createdAt || new Date().toISOString(),
        date: record.effectiveDate || record.createdAt || new Date().toLocaleDateString(),
        hasQRTracking: !!record.qrTracking,
        qrCode: record.qrTracking?.qrCode || null,
        qrStatus: record.qrTracking?.status || null,
        isPublic: record.qrTracking?.isPublic || false,
        publicUrl: record.qrTracking?.publicUrl || null,
      }));

      setManufacturingReports(formattedRecords);
      toast.dismiss();
      showInfo(
        formattedRecords.length > 0
          ? `Loaded ${formattedRecords.length} manufacturing reports.`
          : "No manufacturing reports found."
      );
      return formattedRecords;
    } catch (error) {
      console.error("Failed to fetch manufacturing history:", error);
      handleApiError(error, "Failed to fetch manufacturing history.");
      useReportStore.getState().setManufacturingReports([]);
      throw error;
    }
  },

  getManufacturingQRHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "manufacturer") return [];

    try {
      showInfo("Fetching manufacturing QR history...");
      const response = await authenticatedFetch("/api/qr/manufacturer/history");
      const qrHistory = response?.data || [];
      toast.dismiss();
      showInfo(`Loaded ${qrHistory.length} QR codes.`);
      return qrHistory;
    } catch (error) {
      console.error("Manufacturing QR history fetch error:", error);
      handleApiError(error, "Failed to fetch manufacturing QR history.");
      return [];
    }
  },

  // ─── Lab history ───────────────────────────────────────────────────────────
  getLabHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "laboratory" && userType !== "lab") return;

    const { setLabReports } = useReportStore.getState();

    try {
      showInfo("Fetching lab reports history...");
      const response = await authenticatedFetch("/api/lab_reports/history");

      const records = response?.data || response || [];
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || Date.now() + Math.random(),
        createdAt: record.createdAt || new Date().toISOString(),
        date: record.issuedDate || record.createdAt || new Date().toLocaleDateString(),
        status: record.status || "final",
        testType: record.testType || "Unknown",
        harvestIdentifier: record.harvestIdentifier || "N/A",
      }));

      setLabReports(formattedRecords);
      toast.dismiss();
      showInfo(`Loaded ${formattedRecords.length} lab reports.`);
      return formattedRecords;
    } catch (error) {
      console.error("Lab history fetch error:", error);
      handleApiError(error, "Failed to fetch lab reports history.");
      useReportStore.getState().setLabReports([]);
      throw error;
    }
  },

  getLabQRHistory: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "laboratory" && userType !== "lab") return [];

    try {
      showInfo("Fetching lab QR history...");
      const response = await authenticatedFetch("/api/qr/lab/history");
      const qrHistory = response?.data || [];
      toast.dismiss();
      showInfo(`Loaded ${qrHistory.length} QR codes.`);
      return qrHistory;
    } catch (error) {
      console.error("Lab QR history fetch error:", error);
      handleApiError(error, "Failed to fetch lab QR history.");
      return [];
    }
  },

  // ─── Shared ────────────────────────────────────────────────────────────────
  getAvailableHarvests: async () => {
    const { authenticatedFetch, showInfo, handleApiError } = get();
    const { setAvailableHarvests } = useReportStore.getState();

    try {
      showInfo("Loading available harvests...");
      const response = await authenticatedFetch("/api/harvests/identifiers");
      const harvests = response?.data || [];
      setAvailableHarvests(harvests);
      toast.dismiss();
      return harvests;
    } catch (error) {
      console.error("Available harvests fetch error:", error);
      handleApiError(error, "Failed to fetch available harvests.");
      setAvailableHarvests([]);
      return [];
    }
  },

  // ─── Admin ─────────────────────────────────────────────────────────────────
  getAdminHarvestReports: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "admin") return [];

    try {
      showInfo("Fetching all harvest reports...");
      const response = await authenticatedFetch("/api/admin/harvests");
      const records = response?.data || response || [];
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || Date.now() + Math.random(),
        createdAt: record.createdAt || new Date().toISOString(),
        status: record.status || "completed",
      }));

      toast.dismiss();
      showInfo(`Loaded ${formattedRecords.length} harvest reports.`);
      return formattedRecords;
    } catch (error) {
      handleApiError(error, "Failed to fetch harvest reports.");
      throw error;
    }
  },

  getAdminManufacturingReports: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "admin") return [];

    try {
      showInfo("Fetching all manufacturing reports...");
      const response = await authenticatedFetch("/api/admin/manufacturing_reports");
      const records = response?.data || response || [];
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || Date.now() + Math.random(),
        createdAt: record.createdAt || new Date().toISOString(),
        date: record.effectiveDate || record.createdAt || new Date().toLocaleDateString(),
      }));

      toast.dismiss();
      showInfo(`Loaded ${formattedRecords.length} manufacturing reports.`);
      return formattedRecords;
    } catch (error) {
      handleApiError(error, "Failed to fetch manufacturing reports.");
      throw error;
    }
  },

  getAdminLabReports: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "admin") return [];

    try {
      showInfo("Fetching all lab reports...");
      const response = await authenticatedFetch("/api/admin/lab_reports");
      const records = response?.data || response || [];
      const safeRecords = Array.isArray(records) ? records : [];

      const formattedRecords = safeRecords.map((record) => ({
        ...record,
        id: record.id || record._id || Date.now() + Math.random(),
        createdAt: record.createdAt || new Date().toISOString(),
        date: record.issuedDate || record.createdAt || new Date().toLocaleDateString(),
        status: record.status || "final",
        testType: record.testType || "Unknown",
        harvestIdentifier: record.harvestIdentifier || "N/A",
      }));

      toast.dismiss();
      showInfo(`Loaded ${formattedRecords.length} lab reports.`);
      return formattedRecords;
    } catch (error) {
      console.error("Lab reports fetch error:", error);
      handleApiError(error, "Failed to fetch lab reports.");
      throw error;
    }
  },

  getAdminQRTrackers: async () => {
    const { authenticatedFetch, showInfo, handleApiError, userType } = get();
    if (userType !== "admin") return [];

    try {
      showInfo("Fetching all QR trackers...");
      const response = await authenticatedFetch("/api/qr/admin/all");
      const qrTrackers = response?.data || [];
      toast.dismiss();
      showInfo(`Loaded ${qrTrackers.length} QR trackers.`);
      return qrTrackers;
    } catch (error) {
      console.error("Admin QR trackers fetch error:", error);
      handleApiError(error, "Failed to fetch QR trackers.");
      return [];
    }
  },

  // ─── Toast helpers ─────────────────────────────────────────────────────────
  handleApiError: (error, defaultMessage = "An error occurred") => {
    const message = error.response?.data?.message || error.message || defaultMessage;
    toast.error(message, {
      duration: 4000,
      position: "top-right",
      style: { background: "#ef4444", color: "#fff" },
    });
  },

  showSuccess: (message) =>
    toast.success(message, {
      duration: 3000,
      position: "top-right",
      style: { background: "#10b981", color: "#fff" },
    }),

  showWarning: (message) =>
    toast(message, {
      duration: 4000,
      position: "top-right",
      style: { background: "#f59e0b", color: "#1f2937" },
    }),

  showInfo: (message) =>
    toast(message, {
      duration: 3000,
      position: "top-right",
      style: { background: "#3b82f6", color: "#ffffff" },
    }),

  showLoading: (message) =>
    toast.loading(message, {
      position: "top-right",
      style: { background: "#1e293b", color: "#fff" },
    }),

  setLoading: (loading) => set({ isLoading: loading }),
}));

export { useAuthStore };