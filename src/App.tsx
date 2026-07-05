import React, { useState, useEffect, useRef } from "react";
import { ArrowUpRight, HelpCircle } from "lucide-react";
import Navbar from "./components/Navbar";
import ShopGrid from "./components/ShopGrid";
import ProjectModal from "./components/ProjectModal";
import AdminPage from "./components/AdminPage";
import SuccessPage from "./components/SuccessPage";
import { Project } from "./types";
import { AnimatePresence, motion } from "motion/react";

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>("/");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  
  const projectsRef = useRef<HTMLDivElement | null>(null);

  // Sync state with standard browser navigation (back/forward keys)
  useEffect(() => {
    // Initial path load
    setCurrentPath(window.location.pathname);

    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setCurrentPath(path);
    // Always scroll to the top of the viewport on hard page change
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToProjects = () => {
    if (projectsRef.current) {
      projectsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Main page content renderer
  const renderContent = () => {
    switch (currentPath) {
      case "/admin":
        return (
          <motion.div
            key="admin-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35 }}
          >
            <AdminPage onBackToShop={() => navigate("/")} />
          </motion.div>
        );
      case "/success":
        return (
          <motion.div
            key="success-view"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <SuccessPage onBackToShop={() => navigate("/")} />
          </motion.div>
        );
      default:
        return (
          <motion.div
            key="shop-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="pt-24 pb-16"
          >
            {/* Immersive subtle branding header */}
            <div className="max-w-7xl mx-auto px-6 pt-16 pb-6 text-center space-y-4">
              <span className="text-[11px] uppercase tracking-[0.4em] font-mono text-white/45">High-Fidelity CG Store</span>
              <h1 className="font-podium text-5xl md:text-7xl lg:text-8xl tracking-widest text-white leading-none">
                VANGUARD
              </h1>
              <p className="text-gray-400 text-xs md:text-sm tracking-[0.25em] uppercase max-w-lg mx-auto font-mono">
                Cinematic Assets for the Modern Creative
              </p>
            </div>

            {/* Main store product showcase */}
            <ShopGrid
              onOpenDetails={(project) => setSelectedProject(project)}
              projectsRef={projectsRef}
            />
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden text-white bg-black">
      
      {/* 1. Cinematic Background Loop Video (Fixed viewport fills backdrop) */}
      <video
        id="bg-cinematic-video"
        className="fixed inset-0 w-full h-full object-cover z-0 pointer-events-none"
        autoPlay
        muted
        loop
        playsInline
      >
        <source
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260606_154941_df1a96e1-a06f-450c-bd02-d863414cc1a0.mp4"
          type="video/mp4"
        />
      </video>

      {/* 2. Dark Overlay Protection layer for content readability */}
      <div
        id="bg-protection-overlay"
        className="fixed inset-0 bg-gradient-to-b from-black/60 via-black/55 to-black/75 backdrop-blur-[1px] z-10 pointer-events-none"
      />

      {/* 3. Page content container (Navbar, shop views, footer) */}
      <div className="relative z-20 flex flex-col justify-between min-h-screen">
        
        {/* Navigation bar component */}
        <Navbar
          onNavigate={navigate}
          currentPath={currentPath}
          scrollToProjects={scrollToProjects}
        />

        {/* Dynamic SPA view router output */}
        <main className="flex-grow">
          <AnimatePresence mode="wait">
            {renderContent()}
          </AnimatePresence>
        </main>

        {/* Universal Footer */}
        <footer className="border-t border-white/5 py-10 bg-black/40 backdrop-blur-sm relative z-20 text-center text-xs text-white/30 font-mono tracking-widest uppercase">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <span className="text-[10px]">© 2026 VANGUARD Blender Department. All rights reserved.</span>
            <div className="flex gap-6 text-[10px]">
              <button onClick={() => navigate("/")} className="hover:text-white transition-colors cursor-pointer">Catalog</button>
              <button onClick={() => navigate("/admin")} className="hover:text-white transition-colors cursor-pointer">Proprietor Access</button>
            </div>
          </div>
        </footer>
      </div>

      {/* 4. Immersive product detail modal layer */}
      <AnimatePresence>
        {selectedProject && (
          <ProjectModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
