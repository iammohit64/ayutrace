import React from "react";
import { Waves, Wallet } from "lucide-react";
import { useAuthStore } from "../stores/useAuthStore";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const LoginScreen = () => {
  const { connectWallet, login, setLoading, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleWalletLogin = async () => {
    toast.dismiss();
    
    // 1. Connect MetaMask
    const address = await connectWallet();
    if (!address) return;

    const loadingToast = toast.loading("Verifying Identity...");
    
    try {
      // 2. Login with Wallet Address
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address }),
        credentials: "include",
      });

      const data = await res.json();

      if (res.status === 404) {
        toast.dismiss(loadingToast);
        toast.error("Account not found. Redirecting to Signup...", { duration: 3000 });
        setTimeout(() => navigate("/signup"), 2000);
        return;
      }

      if (!res.ok) throw new Error(data.message || "Login failed");

      // 3. Success
      toast.dismiss(loadingToast);
      login(data.user, data.accessToken);

      setTimeout(() => {
        toast.dismiss();
        switch (data.user.role.toLowerCase()) {
          case "farmer": navigate("/farmer"); break;
          case "manufacturer": navigate("/manufacturer"); break;
          case "lab": case "laboratory": navigate("/labs"); break;
          case "admin": navigate("/admin-dashboard"); break;
          default: navigate("/");
        }
      }, 1000);

    } catch (error) {
      toast.dismiss(loadingToast);
      console.error("Login error:", error);
      toast.error(error.message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full mx-4">
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-700/50 p-8 shadow-2xl text-center">
          
          <div className="flex justify-center mb-8">
            <div className="p-4 bg-emerald-500/20 rounded-full">
              <Waves className="h-10 w-10 text-[#34d399]" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-white mb-2">AyurTrace Login</h2>
          <p className="text-slate-400 mb-8">Secure Blockchain Authentication</p>

          <button
            onClick={handleWalletLogin}
            disabled={isLoading}
            className="w-full flex items-center justify-center px-6 py-4 border border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b] font-bold text-lg rounded-xl transition-all duration-300 hover:bg-[#f59e0b] hover:text-white active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <span className="animate-pulse">Connecting...</span>
            ) : (
              <>
                <Wallet className="mr-3 h-6 w-6" />
                Connect Wallet
              </>
            )}
          </button>

          <div className="mt-8 text-slate-500 text-sm">
            Don't have an account? <br/>
            <button 
              onClick={() => navigate("/signup")} 
              className="text-[#34d399] hover:underline mt-2 font-medium"
            >
              Connect Wallet to Sign Up
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;