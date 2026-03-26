import React, { useEffect } from 'react';
import { ArrowRight, Wallet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../../stores/useAuthStore';
import toast from 'react-hot-toast';

// Schema only requires name now
const personalDetailsSchema = z.object({
  name: z.string().min(1, "Full Name is required."),
});

const PersonalDetailsStep = ({ onNext }) => {
  const { connectWallet, walletAddress } = useAuthStore();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(personalDetailsSchema),
  });

  // Auto-connect wallet on mount if not connected
  useEffect(() => {
    if (!walletAddress) {
      connectWallet();
    }
  }, [walletAddress]);

  const onSubmit = (data) => {
    if (!walletAddress) {
      toast.error("Please connect your wallet first!");
      connectWallet();
      return;
    }
    // Pass walletAddress along with name to the next step
    onNext({ ...data, walletAddress });
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xl text-white font-semibold">Step 1: Identity</h3>
      
      {/* Wallet Connection Display */}
      <div className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
        <label className="block text-sm font-medium text-slate-400 mb-2">Connected Wallet</label>
        <div className="flex items-center text-emerald-400 font-mono text-sm break-all">
          <Wallet className="h-4 w-4 mr-2 flex-shrink-0" />
          {walletAddress || "Not Connected"}
        </div>
        {!walletAddress && (
          <button 
            type="button" 
            onClick={connectWallet}
            className="mt-3 text-xs text-[#34d399] hover:underline"
          >
            Reconnect Wallet
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Full Name Field */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-1">Full Name / Organization Name</label>
          <input
            type="text"
            id="name"
            {...register("name")}
            className="mt-1 block w-full px-4 py-3 bg-slate-700/50 border border-slate-600 text-white shadow-sm transition-all duration-300 hover:border-[#34d399] focus:border-[#34d399] focus:ring-1 focus:ring-[#34d399] focus:outline-none"
            placeholder="Enter your name"
          />
          {errors.name && <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>}
        </div>
        
        {/* Next Step Button */}
        <button
          type="submit"
          className="w-full flex items-center justify-center px-4 py-3 border border-[#34d399] bg-[#10b981] text-white font-semibold transition-all duration-300 hover:bg-transparent hover:border-[#34d399] hover:text-[#34d399] active:scale-[0.98] cursor-pointer"
        >
          Next Step <ArrowRight className="h-4 w-4 ml-2" />
        </button>
      </form>
    </div>
  );
};

export default PersonalDetailsStep;