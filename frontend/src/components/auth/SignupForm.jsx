import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "wagmi";
import toast from "react-hot-toast";
import { Leaf, FlaskConical, Factory, ShieldCheck } from "lucide-react";

import { useAuthStore } from "../../stores/useAuthStore";

const ROLES = [
  { id: "farmer", label: "Originator (Farmer/Creator)", icon: Leaf, desc: "Register raw materials on-chain" },
  { id: "lab", label: "Verifier (Lab/Auditor)", icon: FlaskConical, desc: "Upload quality & test reports" },
  { id: "manufacturer", label: "Processor (Manufacturer)", icon: Factory, desc: "Process and package final goods" },
  { id: "admin", label: "Protocol Admin", icon: ShieldCheck, desc: "Manage ecosystem verifications" },
];

const SignupForm = () => {
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const { registerUser } = useAuthStore();
  
  const [formData, setFormData] = useState({
    role: "farmer",
    fullName: "",
    organizationName: "",
    email: ""
  });

  // Security: If they disconnect their wallet on this screen, kick them out
  useEffect(() => {
    if (!isConnected) navigate("/");
  }, [isConnected, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address) return;

    if (!formData.fullName || !formData.email) {
      toast.error("Please fill all required fields");
      return;
    }

    const success = await registerUser(formData, address);
    if (success) {
      toast.success("Profile created on-chain!");
      // App.jsx will automatically detect the user change and redirect to the right dashboard
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">Initialize Profile</h2>
          <p className="text-slate-400">
            Link your identity to wallet <br/>
            <span className="font-mono text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded text-sm mt-2 inline-block">
              {address}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = formData.role === role.id;
              return (
                <div
                  key={role.id}
                  onClick={() => setFormData({ ...formData, role: role.id })}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' 
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Icon className="w-6 h-6 mb-2" />
                  <h3 className={`font-semibold ${isSelected ? 'text-emerald-400' : 'text-slate-200'}`}>
                    {role.label}
                  </h3>
                  <p className="text-xs mt-1 opacity-80">{role.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Details Form */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                placeholder="john@example.com"
              />
            </div>
            {formData.role !== 'farmer' && (
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={formData.organizationName}
                  onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  placeholder="Company/Lab Name"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20 mt-4"
          >
            Create On-Chain Identity
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignupForm;