import React, { useEffect, useState } from "react";
import { CheckCircle, Download, ArrowLeft, Loader2, AlertCircle, Sparkles } from "lucide-react";
import { Project } from "../types";

interface SuccessPageProps {
  onBackToShop: () => void;
}

export default function SuccessPage({ onBackToShop }: SuccessPageProps) {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    // Parse URL parameters
    const params = new URLSearchParams(window.location.search);
    const pId = params.get("projectId");
    const sId = params.get("session_id");
    const demo = params.get("demo") === "true";

    setProjectId(pId);
    setSessionId(sId);
    setIsDemo(demo);

    if (pId && sId) {
      fetchProjectDetails(pId);
    } else {
      setError("Missing payment parameters in request URL. Unable to verify purchase.");
      setLoading(false);
    }
  }, []);

  const fetchProjectDetails = async (pId: string) => {
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const list: Project[] = await res.json();
        const found = list.find((item) => item.id === pId);
        if (found) {
          setProject(found);
        } else {
          setError("The purchased project could not be found in our active catalog index.");
        }
      } else {
        setError("Catalog fetch failed during verification.");
      }
    } catch (err) {
      setError("Network error while validating checkout.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!projectId || !sessionId) return;
    setIsDownloading(true);
    
    // Redirect browser directly to the streaming download endpoint.
    // The browser will handle the attachment and initiate the file download.
    window.location.href = `/api/download/${projectId}?session_id=${sessionId}`;
    
    setTimeout(() => {
      setIsDownloading(false);
    }, 2000);
  };

  return (
    <div id="success-view-container" className="min-h-screen pt-32 pb-16 flex items-center justify-center px-6 relative z-10">
      <div className="w-full max-w-xl bg-black/70 backdrop-blur-md border border-white/10 p-10 rounded-2xl shadow-2xl text-center space-y-8">
        
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-white/40 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-white" />
            <span className="text-xs font-mono tracking-widest uppercase">VERIFYING COMPLETED PURCHASE...</span>
          </div>
        ) : error ? (
          <div className="space-y-6 py-6">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-red-500/10 border border-red-500/30 rounded-full text-red-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="font-podium text-2xl tracking-widest text-white uppercase">Verification Failed</h2>
              <p className="text-gray-400 text-sm max-w-sm mx-auto font-inter">
                {error}
              </p>
            </div>
            <button
              onClick={onBackToShop}
              className="px-6 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-white/90 transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Catalog
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Header Success Section */}
            <div className="space-y-4">
              <div className="relative inline-flex items-center justify-center w-16 h-16 bg-white/5 border border-white/10 rounded-full text-white">
                <CheckCircle className="w-8 h-8 text-white animate-pulse" />
                <Sparkles className="w-5 h-5 text-white/60 absolute -top-1 -right-1 animate-bounce" />
              </div>
              <div className="space-y-2">
                <h2 className="font-podium text-3xl tracking-widest text-white uppercase">
                  TRANSACTION SECURED
                </h2>
                <p className="text-green-400 text-xs font-mono tracking-wider uppercase">
                  {isDemo ? "[DEMO MODE] PAYMENT COMPLETED SUCCESSFULLY" : "PAYMENT COMPLETED SUCCESSFULLY"}
                </p>
              </div>
            </div>

            {/* Project Box Preview */}
            <div className="bg-white/3 border border-white/5 rounded-xl p-6 text-left space-y-4">
              <div className="flex gap-4 items-center">
                {project?.imageUrl ? (
                  <img
                    src={project.imageUrl}
                    alt=""
                    className="w-16 h-16 object-cover rounded-lg border border-white/10 bg-neutral-900 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 bg-neutral-900 border border-white/10 rounded-lg flex items-center justify-center text-white/20 shrink-0">
                    <Download className="w-6 h-6" />
                  </div>
                )}
                <div className="overflow-hidden">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-white/40">Ready for Download</span>
                  <h3 className="font-podium text-lg tracking-wide text-white truncate mt-0.5">
                    {project?.title}
                  </h3>
                  <p className="text-xs text-white/50 font-mono mt-0.5">
                    Format: .blend / .zip • Includes full high resolution textures
                  </p>
                </div>
              </div>
            </div>

            {/* Instruction Call to Action */}
            <div className="space-y-4">
              <button
                id="success-download-btn"
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full h-12 bg-white hover:bg-white/90 disabled:bg-white/50 text-black font-inter text-xs uppercase tracking-widest font-bold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    STREAMING FILE...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    DOWNLOAD BLENDER PROJECT
                  </>
                )}
              </button>

              <p className="text-white/30 text-[10px] font-mono leading-relaxed max-w-sm mx-auto uppercase tracking-wider">
                Your download link is encrypted and secured server-side. Click above to trigger the immediate browser download transfer.
              </p>
            </div>

            <div className="pt-4 border-t border-white/5 flex justify-center">
              <button
                onClick={onBackToShop}
                className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer font-mono tracking-widest uppercase"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to Storefront
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
