import React from "react";
import { Image as ImageIcon, ArrowUpRight, DollarSign } from "lucide-react";
import { Project } from "../types";

interface ProjectCardProps {
  key?: string;
  project: Project;
  onOpenDetails: (project: Project) => void;
}

export default function ProjectCard({ project, onOpenDetails }: ProjectCardProps) {
  return (
    <div
      id={`project-card-${project.id}`}
      className="group relative flex flex-col justify-between bg-black/40 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden hover:border-white/30 transition-all duration-300 transform hover:translate-y-[-4px]"
    >
      <div>
        {/* Project Image View */}
        <div className="relative aspect-video w-full bg-neutral-900 flex items-center justify-center overflow-hidden border-b border-white/5">
          {project.imageUrl ? (
            <img
              id={`project-image-${project.id}`}
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-white/20 gap-2">
              <ImageIcon className="w-8 h-8" />
              <span className="text-xs font-mono uppercase tracking-wider">No Preview Set</span>
            </div>
          )}

          {/* Quick-View Indicator */}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <button
              onClick={() => onOpenDetails(project)}
              className="flex items-center gap-1.5 px-4 py-2 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-full transform scale-90 group-hover:scale-100 transition-all duration-300 cursor-pointer"
            >
              DETAILS
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Card Details */}
        <div className="p-6">
          <div className="flex justify-between items-start gap-2 mb-2">
            <h3 className="font-podium text-lg tracking-wider text-white group-hover:text-white transition-colors">
              {project.title}
            </h3>
            <span className="font-podium text-xl text-white tracking-wide shrink-0">
              ${project.price.toFixed(2)}
            </span>
          </div>

          <p className="text-gray-400 text-sm line-clamp-2 leading-relaxed font-inter">
            {project.description}
          </p>
        </div>
      </div>

      {/* Action CTA */}
      <div className="p-6 pt-0">
        <button
          onClick={() => onOpenDetails(project)}
          className="w-full h-11 flex items-center justify-center gap-2 bg-white/5 hover:bg-white text-white hover:text-black font-inter text-xs uppercase tracking-[0.15em] font-semibold border border-white/10 group-hover:border-white/30 rounded-lg transition-all duration-300 cursor-pointer"
        >
          GET PROJECT
        </button>
      </div>
    </div>
  );
}
