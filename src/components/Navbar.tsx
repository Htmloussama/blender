import React, { useState } from "react";
import { Menu, X, Lock, ShoppingCart, LayoutGrid } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface NavbarProps {
  onNavigate: (path: string) => void;
  currentPath: string;
  scrollToProjects: () => void;
}

export default function Navbar({ onNavigate, currentPath, scrollToProjects }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (path: string, scroll = false) => {
    setMobileMenuOpen(false);
    onNavigate(path);
    if (scroll) {
      setTimeout(() => {
        scrollToProjects();
      }, 100);
    }
  };

  return (
    <header id="vanguard-navbar" className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-black/30 backdrop-blur-md border-b border-white/5">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand Name */}
        <button
          id="nav-logo"
          onClick={() => handleLinkClick("/")}
          className="font-podium text-2xl md:text-3xl tracking-widest text-white hover:text-white/80 transition-colors cursor-pointer flex items-center gap-2"
        >
          VANGUARD
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          <button
            id="nav-shop"
            onClick={() => handleLinkClick("/", true)}
            className="font-inter text-xs uppercase tracking-[0.2em] text-gray-300 hover:text-white hover:translate-y-[-1px] transition-all cursor-pointer"
          >
            PROJECTS
          </button>
          
          <button
            id="nav-admin"
            onClick={() => handleLinkClick("/admin")}
            className={`font-inter text-xs uppercase tracking-[0.2em] flex items-center gap-1.5 px-4 py-2 rounded border transition-all cursor-pointer ${
              currentPath === "/admin"
                ? "bg-white text-black border-white"
                : "text-gray-400 border-white/10 hover:border-white/30 hover:text-white"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            ADMIN
          </button>
        </nav>

        {/* Mobile Menu Toggle Button */}
        <button
          id="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden text-white p-2 hover:bg-white/5 rounded-full transition-colors cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Fullscreen Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-menu-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 top-20 bg-black/95 backdrop-blur-lg z-40 flex flex-col justify-center items-center p-6 md:hidden"
          >
            <nav className="flex flex-col items-center gap-10 text-center">
              <motion.button
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                onClick={() => handleLinkClick("/", true)}
                className="font-podium text-3xl tracking-widest text-white hover:text-white/80 transition-colors"
              >
                PROJECTS
              </motion.button>

              <motion.button
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                onClick={() => handleLinkClick("/admin")}
                className="font-podium text-3xl tracking-widest text-gray-400 hover:text-white transition-colors flex items-center gap-2 justify-center"
              >
                <Lock className="w-6 h-6" />
                ADMIN PANEL
              </motion.button>
            </nav>

            <div className="absolute bottom-10 text-center text-xs text-white/40 tracking-[0.15em] font-mono">
              VANGUARD BLENDER DEPT
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
