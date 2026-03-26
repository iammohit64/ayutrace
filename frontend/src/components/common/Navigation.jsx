import React from 'react';
import { Link } from 'react-router-dom';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Waves } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

const Navigation = ({ currentView, setCurrentView }) => {
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    setCurrentView('login');
  };

  const handleSwitchView = () => {
    if (currentView === 'login' || currentView === 'signup') {
      setCurrentView('public');
    } else {
      setCurrentView('login');
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 p-4 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto flex justify-between items-center">

        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <Waves className="w-8 h-8 text-emerald-400" />
          <span className="font-bold text-xl text-white">AyurTrace</span>
        </Link>

        {/* Right side controls */}
        <div className="flex items-center gap-3">
          {/* Wallet connection + chain switching — always visible */}
          <ConnectButton chainStatus="full" showBalance={false} />

          {/* View controls — only shown when view state is being managed */}
          {setCurrentView && (
            <>
              {currentView !== 'login' && currentView !== 'signup' && (
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-slate-800/80 backdrop-blur-sm border border-slate-700/50 rounded-lg text-white hover:bg-slate-700/80 transition-colors text-sm"
                >
                  Logout
                </button>
              )}
              <button
                onClick={handleSwitchView}
                className="px-4 py-2 bg-blue-600/80 backdrop-blur-sm border border-blue-500/30 rounded-lg text-white hover:bg-blue-700/80 transition-colors text-sm"
              >
                {currentView === 'login' || currentView === 'signup' ? 'View Public' : 'Switch View'}
              </button>
            </>
          )}
        </div>

      </div>
    </nav>
  );
};

export default Navigation;