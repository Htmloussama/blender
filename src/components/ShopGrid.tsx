import React, { useEffect, useState } from "react";
import { Loader2, LayoutGrid, Info, HelpCircle } from "lucide-react";
import { Project } from "../types";
import ProjectCard from "./ProjectCard";

interface ShopGridProps {
  onOpenDetails: (project: Project) => void;
  projectsRef: React.RefObject<HTMLDivElement | null>;
}

export default function ShopGrid({ onOpenDetails, projectsRef }: ShopGridProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) {
        throw new Error("Failed to load project catalog from server.");
      }
      const data = await res.json();
      setProjects(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not load the Blender project list.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="vanguard-shop-section"
      ref={projectsRef}
      className="max-w-7xl mx-auto px-6 py-24 space-y-12 relative z-10"
    >
      {/* Introduction text */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs uppercase font-mono tracking-[0.3em] text-white/40">Premium Asset Catalog</span>
        <h2 className="font-podium text-4xl md:text-5xl tracking-widest text-white uppercase">
          OUR PROJECTS
        </h2>
        <div className="h-[2px] w-12 bg-white/20 mx-auto my-4" />
        <p className="font-inter text-gray-400 text-sm leading-relaxed tracking-wider">
          Production-grade Blender scenes, lighting rigs, material libraries, and full environment sets designed for professional CGI artists.
        </p>
      </div>

      {/* Grid states */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center text-white/40 gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-white" />
          <span className="text-xs font-mono tracking-widest uppercase">SYNCING CATALOG INDEX...</span>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl max-w-md mx-auto text-center space-y-3">
          <Info className="w-6 h-6 text-red-400 mx-auto" />
          <p className="text-white text-sm font-medium">{error}</p>
          <button
            onClick={fetchProjects}
            className="text-xs font-mono text-white/60 hover:text-white underline uppercase cursor-pointer"
          >
            Retry Catalog Sync
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="border border-white/5 bg-black/30 backdrop-blur-md rounded-2xl p-16 text-center max-w-lg mx-auto space-y-4">
          <LayoutGrid className="w-10 h-10 text-white/20 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-white font-medium text-sm">No projects published yet</h3>
            <p className="text-gray-400 text-xs font-inter max-w-xs mx-auto">
              Our master digital inventory is currently being prepared. Check back shortly for initial project file releases!
            </p>
          </div>
          <div className="pt-2 text-[10px] text-white/30 font-mono tracking-widest uppercase">
            Admin? Enter `/admin` to establish a new project listing
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </div>
      )}
    </section>
  );
}
