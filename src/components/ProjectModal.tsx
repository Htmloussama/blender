import React, { useState } from "react";
import { X, ShoppingCart, Image as ImageIcon, AlertTriangle, Loader2 } from "lucide-react";
import { Project } from "../types";
import { motion } from "motion/react";

interface ProjectModalProps {
  project: Project;
  onClose: () => void;
}

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create checkout session");
      }

      const { url } = await res.json();
      if (url) {
        // Redirect browser to Stripe checkout or simulated success route
        window.location.href = url;
      } else {
        throw new Error("No checkout URL returned from server.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      id="project-modal-container"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6"
    >
      {/* Dark Translucent Overlay backdrop */}
      <div
        id="modal-backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/85 backdrop-blur-md cursor-pointer"
      />

      {/* Modal Card Content Container */}
      <motion.div
        id={`project-modal-${project.id}`}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3 }}
        className="relative w-full max-w-4xl bg-neutral-950/90 border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-10 grid grid-cols-1 md:grid-cols-2"
      >
        {/* Close Button */}
        <button
          id="close-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 text-white/70 hover:text-white bg-black/50 p-2 rounded-full border border-white/10 transition-colors cursor-pointer"
          aria-label="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Full Image or Empty Box */}
        <div className="relative aspect-video md:aspect-auto w-full min-h-[250px] md:h-full bg-neutral-900 border-b md:border-b-0 md:border-r border-white/10 flex items-center justify-center overflow-hidden">
          {project.imageUrl ? (
            <img
              id={`modal-project-img-${project.id}`}
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-white/20 gap-3">
              <ImageIcon className="w-12 h-12" />
              <span className="text-sm font-mono uppercase tracking-wider">No Preview Available</span>
            </div>
          )}
        </div>

        {/* Right Side: Details & Actions */}
        <div className="p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-white/40">Blender File Asset</span>
              <h2 className="font-podium text-3xl tracking-wide text-white mt-1 leading-tight">
                {project.title}
              </h2>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs uppercase font-semibold text-white/60 tracking-[0.1em] font-mono">Project Overview</h4>
              <p className="text-gray-300 text-sm leading-relaxed font-inter">
                {project.description}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs uppercase font-semibold text-white/60 tracking-[0.1em] font-mono">Asset Details</h4>
              <div className="grid grid-cols-2 gap-4 text-xs font-mono py-2 border-y border-white/10 text-gray-400">
                <div>
                  <span className="text-white/40">Format:</span> .blend / .zip
                </div>
                <div>
                  <span className="text-white/40">Includes:</span> Materials, Textures
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {/* Price section */}
            <div className="flex justify-between items-baseline">
              <span className="text-xs uppercase tracking-[0.2em] font-mono text-white/60">Total Cost</span>
              <span className="font-podium text-3xl text-white">
                ${project.price.toFixed(2)}
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-500/15 border border-red-500/30 rounded-lg text-red-200 text-xs font-mono">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Buy Action Button */}
            <button
              id="initiate-checkout-btn"
              disabled={loading}
              onClick={handleCheckout}
              className="w-full h-12 flex items-center justify-center gap-2.5 bg-white hover:bg-white/90 text-black font-inter text-sm uppercase tracking-[0.15em] font-bold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  PREPARING CHECKOUT...
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  BUY & SECURE DOWNLOAD
                </>
              )}
            </button>

            <p className="text-center text-[10px] text-white/30 font-mono tracking-widest uppercase">
              Secure payments handled server-side via Stripe
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
