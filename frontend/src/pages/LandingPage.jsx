import React, { useEffect, useRef } from "react";
import { Waves, Leaf } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ConnectButton } from '@rainbow-me/rainbowkit'; // IMPORT RAINBOWKIT BUTTON
import { useAccount } from 'wagmi'; // IMPORT WAGMI HOOK
import { useAuthStore } from "../stores/useAuthStore";
import PublicQRGrid from "../components/PublicQRGrid";
import toast from "react-hot-toast";

const usePageTheme = (themeClass) => {
  useEffect(() => {
    document.body.classList.add(themeClass);
    return () => document.body.classList.remove(themeClass);
  }, [themeClass]);
};

const LandingPage = () => {
  const navigate = useNavigate();
  const scrollHandlerRef = useRef(null);
  const { isConnected, address } = useAccount(); // Get wallet status
  const { loginWithWallet, user } = useAuthStore();

  usePageTheme("landing-page-theme");

  // Handle Wallet Connection
  useEffect(() => {
    const handleAuth = async () => {
      if (isConnected && address && !user) {
        const status = await loginWithWallet(address);
        
        if (status === "SUCCESS") {
          // User exists, redirect based on role is handled in App.jsx or here
          // We'll let App.jsx GuestRoute logic handle standard redirects, 
          // or force it here if needed.
        } else if (status === "USER_NOT_FOUND") {
          // User connected but has no account -> Go to Signup to finish profile
          toast("Please complete your profile", { icon: "📝" });
          navigate("/signup");
        }
      }
    };

    handleAuth();
  }, [isConnected, address, user, loginWithWallet, navigate]);

  useEffect(() => {
    // Parallax and Animation Logic (Kept same as your original)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("fade-in-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    const elementsToAnimate = document.querySelectorAll(".fade-in-effect");
    elementsToAnimate.forEach((el) => observer.observe(el));

    const handleScroll = () => {
      const parallax = document.querySelector(".bg-parallax");
      if (parallax) {
        const yPos = -(window.pageYOffset * 0.2);
        parallax.style.transform = `translate3d(0, ${yPos}px, 0)`;
      }
    };

    scrollHandlerRef.current = handleScroll;
    window.addEventListener("scroll", scrollHandlerRef.current, { passive: true });
    handleScroll();

    return () => {
      if (scrollHandlerRef.current) window.removeEventListener("scroll", scrollHandlerRef.current);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <style>{`
        body.landing-page-theme { background-color: #020617; }
        .landing-page-theme .logo-icon { color: #34d399; }
        .fade-in-effect {
          opacity: 0;
          transform: translateY(30px);
          transition: opacity 0.8s ease-out, transform 0.8s ease-out;
        }
        .fade-in-effect.fade-in-visible { opacity: 1; transform: translateY(0); }
        .bg-parallax { will-change: transform; }
      `}</style>

      <div className="min-h-screen relative overflow-hidden">
        <div className="bg-parallax fixed top-0 left-0 w-full h-[120vh] z-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url('/6.jpg')` }} />
        <div className="fixed inset-0 z-1 bg-slate-950/70" />

        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-50 p-6 flex justify-between items-center bg-slate-950/20 backdrop-blur-md border-b border-slate-800/50">
          <div className="flex items-center gap-2">
            <Waves className="w-8 h-8 logo-icon" />
            <span className="font-bold text-xl text-white">AyurTrace</span>
          </div>
          
          {/* THE NEW CONNECT BUTTON */}
          <div className="flex items-center gap-4">
             <ConnectButton 
                showBalance={false}
                chainStatus="icon"
                accountStatus={{
                  smallScreen: 'avatar',
                  largeScreen: 'full',
                }}
             />
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10">
          <section className="min-h-screen flex flex-col justify-center items-center text-center px-4">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="p-5 bg-emerald-500/10 border border-emerald-400/20 inline-block fade-in-effect">
                <Leaf className="h-16 w-16 text-emerald-400" />
              </div>
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white leading-none fade-in-effect">
                Trace Your Herbs
                <span className="block bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                  From Farm to Shelf
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-slate-300 max-w-3xl mx-auto leading-relaxed fade-in-effect">
                Connect your wallet to access the supply chain dashboard and verifiable history.
              </p>
              
              {/* Optional: Add a large Connect Button in the hero section too */}
              <div className="flex justify-center pt-8 fade-in-effect">
                <ConnectButton label="Get Started / Connect Wallet" />
              </div>
            </div>
          </section>

          <section>
            <div className="container mx-auto px-4">
              <div className="text-center mb-16 fade-in-effect">
                <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
                  Explore Public Reports
                </h2>
                <div className="fade-in-effect">
                  <PublicQRGrid />
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  );
};

export default LandingPage;