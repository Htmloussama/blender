import React, { useState, useEffect } from "react";
import { Lock, Image as ImageIcon, Upload, Trash2, Key, Loader2, FileUp, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";
import { Project } from "../types";

interface AdminPageProps {
  onBackToShop: () => void;
}

export default function AdminPage({ onBackToShop }: AdminPageProps) {
  // Authentication state
  const [password, setPassword] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageName, setImageName] = useState("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [projectFile, setProjectFile] = useState<File | null>(null);
  const [projectFileName, setProjectFileName] = useState("");
  const [projectFileBase64, setProjectFileBase64] = useState<string>("");

  // UI state
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Drag and drop states
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Load password from session to persist admin session during reload
  useEffect(() => {
    const savedPass = sessionStorage.getItem("vanguard_admin_pass");
    if (savedPass) {
      verifyPassword(savedPass);
    }
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setAuthError("Password cannot be empty.");
      return;
    }
    verifyPassword(password);
  };

  const verifyPassword = async (passToVerify: string) => {
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passToVerify }),
      });

      if (res.ok) {
        setIsAuthorized(true);
        sessionStorage.setItem("vanguard_admin_pass", passToVerify);
        fetchProjects(passToVerify);
      } else {
        setAuthError("Access Denied: Incorrect administrator password.");
        sessionStorage.removeItem("vanguard_admin_pass");
      }
    } catch (err) {
      setAuthError("Unable to connect to verification backend.");
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchProjects = async (authToken: string) => {
    setProjectsLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (err) {
      console.error("Failed to load catalog.", err);
    } finally {
      setProjectsLoading(false);
    }
  };

  // Convert File to Base64 String Helper
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Handle Image Selection
  const handleImageChange = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Selected file must be an image.");
      return;
    }
    try {
      setImageFile(file);
      setImageName(file.name);
      const b64 = await fileToBase64(file);
      setImageBase64(b64);
      setFormError("");
    } catch (err) {
      setFormError("Failed to parse image file.");
    }
  };

  // Handle Project File Selection (.blend, .zip, etc.)
  const handleProjectFileChange = async (file: File | null) => {
    if (!file) return;
    try {
      setProjectFile(file);
      setProjectFileName(file.name);
      const b64 = await fileToBase64(file);
      setProjectFileBase64(b64);
      setFormError("");
    } catch (err) {
      setFormError("Failed to parse project file.");
    }
  };

  // Publishing form submit
  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!title.trim() || !description.trim() || !price) {
      setFormError("Please fill out all project metadata fields.");
      return;
    }

    const priceNum = Number(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError("Price must be a valid positive number.");
      return;
    }

    const savedPass = sessionStorage.getItem("vanguard_admin_pass") || "";
    setIsPublishing(true);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${savedPass}`,
        },
        body: JSON.stringify({
          title,
          description,
          price: priceNum,
          image: imageBase64,
          imageName,
          file: projectFileBase64,
          fileName: projectFileName,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to save project.");
      }

      setFormSuccess("Project assets successfully published and registered in catalog!");
      // Reset form
      setTitle("");
      setDescription("");
      setPrice("");
      setImageFile(null);
      setImageName("");
      setImageBase64("");
      setProjectFile(null);
      setProjectFileName("");
      setProjectFileBase64("");
      
      // Reload list
      fetchProjects(savedPass);
    } catch (err: any) {
      setFormError(err.message || "An error occurred during publication.");
    } finally {
      setIsPublishing(false);
    }
  };

  // Delete project
  const handleDelete = async (projectId: string) => {
    if (!confirm("Are you sure you want to delete this project? This will permanently remove its image and file.")) {
      return;
    }

    const savedPass = sessionStorage.getItem("vanguard_admin_pass") || "";
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${savedPass}`,
        },
      });

      if (res.ok) {
        setFormSuccess("Project removed successfully from storefront.");
        fetchProjects(savedPass);
      } else {
        const errData = await res.json();
        setFormError(errData.error || "Failed to delete project.");
      }
    } catch (err) {
      setFormError("Could not delete project. Connection error.");
    }
  };

  // Image Drag/Drop Handlers
  const handleImageDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(true);
  };

  const handleImageDragLeave = () => {
    setIsDraggingImage(false);
  };

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleImageChange(e.dataTransfer.files[0]);
    }
  };

  // File Drag/Drop Handlers
  const handleFileDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleFileDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProjectFileChange(e.dataTransfer.files[0]);
    }
  };

  // ------------------ PASSWORD FORM GATE ------------------
  if (!isAuthorized) {
    return (
      <div id="admin-password-gate" className="min-h-screen pt-32 pb-16 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-black/70 backdrop-blur-md border border-white/10 p-8 rounded-2xl shadow-2xl space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-white/5 border border-white/10 rounded-full text-white">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-podium text-2xl tracking-widest text-white uppercase">
              VANGUARD DEPT SECURE GATE
            </h2>
            <p className="text-gray-400 text-xs tracking-wider uppercase font-mono">
              Access Restricted to Store Proprietor Only
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                Enter Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-pass-input"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 bg-white/5 border border-white/10 focus:border-white rounded-lg px-4 pl-10 text-sm text-white focus:outline-none transition-all font-mono"
                />
                <Key className="w-4 h-4 text-white/40 absolute left-3.5 top-3.5" />
              </div>
            </div>

            {authError && (
              <div className="p-3 bg-red-500/15 border border-red-500/30 rounded-lg text-red-200 text-xs font-mono flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              id="admin-verify-btn"
              type="submit"
              disabled={authLoading}
              className="w-full h-11 bg-white hover:bg-white/90 text-black font-inter text-xs uppercase tracking-widest font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  VERIFYING ACCESS...
                </>
              ) : (
                <>
                  UNLOCK DASHBOARD
                </>
              )}
            </button>
          </form>

          <button
            onClick={onBackToShop}
            className="w-full text-center text-xs text-white/40 hover:text-white transition-colors cursor-pointer font-mono tracking-widest uppercase"
          >
            ← BACK TO PUBLIC STORE
          </button>
        </div>
      </div>
    );
  }

  // ------------------ UNLOCKED ADMIN PANEL ------------------
  return (
    <div id="admin-dashboard" className="min-h-screen pt-28 pb-20 max-w-7xl mx-auto px-6 space-y-12 relative z-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-podium text-3xl tracking-wider text-white">OWNER PORTAL</h1>
          <p className="text-gray-400 text-xs tracking-widest font-mono uppercase mt-1">
            Configure, publish, and audit current catalog assets
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              sessionStorage.removeItem("vanguard_admin_pass");
              setIsAuthorized(false);
              setPassword("");
            }}
            className="px-4 py-2 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 text-xs text-gray-300 hover:text-red-400 font-mono tracking-wider rounded-lg transition-all cursor-pointer"
          >
            LOCK PORTAL
          </button>
          <button
            onClick={onBackToShop}
            className="px-4 py-2 bg-white text-black hover:bg-white/90 text-xs font-bold font-inter tracking-wider rounded-lg transition-all cursor-pointer"
          >
            PUBLIC STOREFRONT
          </button>
        </div>
      </div>

      {/* Main Grid: Form Left, List Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Publish Project Form (Left Column) */}
        <div className="lg:col-span-7 bg-black/60 backdrop-blur-md border border-white/10 p-8 rounded-2xl shadow-xl space-y-6">
          <h2 className="font-podium text-xl tracking-wider text-white border-b border-white/5 pb-3 uppercase">
            Publish New Project
          </h2>

          <form onSubmit={handlePublish} className="space-y-6">
            {/* Title & Price Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8 space-y-2">
                <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                  Project Title
                </label>
                <input
                  id="project-title-input"
                  type="text"
                  placeholder="e.g. Cinematic Cyberpunk Alley"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 bg-white/5 border border-white/10 focus:border-white rounded-lg px-4 text-sm text-white focus:outline-none transition-all"
                  required
                />
              </div>

              <div className="sm:col-span-4 space-y-2">
                <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                  Price (USD)
                </label>
                <div className="relative">
                  <input
                    id="project-price-input"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="29.99"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full h-11 bg-white/5 border border-white/10 focus:border-white rounded-lg px-4 text-sm text-white focus:outline-none transition-all font-mono"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Description Textarea */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                Description
              </label>
              <textarea
                id="project-desc-input"
                rows={4}
                placeholder="Details on geometry, poly count, lighting rigs, texture resolutions, and renderer configurations..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-white rounded-lg p-4 text-sm text-white focus:outline-none transition-all resize-none leading-relaxed"
                required
              />
            </div>

            {/* Image Zone (Drag and Drop / Pick File) */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                Cover Image Preview
              </label>
              <div
                id="image-dropzone"
                onDragOver={handleImageDragOver}
                onDragLeave={handleImageDragLeave}
                onDrop={handleImageDrop}
                className={`relative border-2 border-dashed rounded-xl p-6 transition-all duration-200 flex flex-col items-center justify-center text-center ${
                  isDraggingImage
                    ? "border-white bg-white/5"
                    : imageBase64
                    ? "border-green-500/40 bg-green-500/5"
                    : "border-white/10 hover:border-white/20 bg-white/2"
                }`}
              >
                {imageBase64 ? (
                  <div className="w-full space-y-4">
                    <div className="relative aspect-video w-full max-w-sm mx-auto overflow-hidden rounded-lg border border-white/10">
                      <img
                        id="image-preview"
                        src={imageBase64}
                        alt="Selection Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-center gap-2 text-xs text-green-400 font-mono">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{imageName} Ready</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImageName("");
                        setImageBase64("");
                      }}
                      className="text-[10px] uppercase tracking-wider font-mono text-red-400 hover:text-red-300 underline cursor-pointer"
                    >
                      Clear Image Choice
                    </button>
                  </div>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-white/40 mb-3" />
                    <p className="text-sm font-medium text-white mb-1">
                      Drag & Drop project cover image here
                    </p>
                    <p className="text-xs text-white/40 mb-4 font-mono">
                      Supports JPG, PNG, WEBP
                    </p>
                    <label className="px-4 py-2 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-md hover:bg-white/90 cursor-pointer select-none">
                      ADD IMAGE
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleImageChange(e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Project File Upload (Drag and Drop / Pick File) */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono tracking-widest text-white/50 block">
                Deliverable Blender/Project Asset File
              </label>
              <div
                id="file-dropzone"
                onDragOver={handleFileDragOver}
                onDragLeave={handleFileDragLeave}
                onDrop={handleFileDrop}
                className={`relative border-2 border-dashed rounded-xl p-6 transition-all duration-200 flex flex-col items-center justify-center text-center ${
                  isDraggingFile
                    ? "border-white bg-white/5"
                    : projectFileBase64
                    ? "border-green-500/40 bg-green-500/5"
                    : "border-white/10 hover:border-white/20 bg-white/2"
                }`}
              >
                {projectFileBase64 ? (
                  <div className="space-y-3">
                    <FileUp className="w-8 h-8 text-green-400 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-white">{projectFileName}</p>
                      <p className="text-xs text-white/40 font-mono">
                        {(projectFile?.size ? projectFile.size / (1024 * 1024) : 0).toFixed(2)} MB • File Ready
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProjectFile(null);
                        setProjectFileName("");
                        setProjectFileBase64("");
                      }}
                      className="text-[10px] uppercase tracking-wider font-mono text-red-400 hover:text-red-300 underline cursor-pointer"
                    >
                      Remove File Selection
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-white/40 mb-3" />
                    <p className="text-sm font-medium text-white mb-1">
                      Drag & Drop .blend or .zip file here
                    </p>
                    <p className="text-xs text-white/40 mb-4 font-mono">
                      This is the actual secure download file
                    </p>
                    <label className="px-4 py-2 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-md hover:bg-white/90 cursor-pointer select-none">
                      ADD FILE
                      <input
                        type="file"
                        accept=".blend,.zip"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleProjectFileChange(e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Error and Success states */}
            {formError && (
              <div className="p-4 bg-red-500/15 border border-red-500/30 rounded-lg text-red-200 text-xs font-mono flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="p-4 bg-green-500/15 border border-green-500/30 rounded-lg text-green-200 text-xs font-mono flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            {/* Action CTA Publish Button */}
            <button
              id="publish-project-btn"
              type="submit"
              disabled={isPublishing}
              className="w-full h-12 bg-white hover:bg-white/95 disabled:bg-white/50 text-black font-inter text-xs uppercase tracking-widest font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  UPLOADING AND PUBLISHING ASSETS...
                </>
              ) : (
                <>
                  PUBLISH PROJECT TO SHOP
                </>
              )}
            </button>
          </form>
        </div>

        {/* Existing Projects List Audit (Right Column) */}
        <div className="lg:col-span-5 bg-black/60 backdrop-blur-md border border-white/10 p-8 rounded-2xl shadow-xl flex flex-col justify-between">
          <div className="space-y-6">
            <h2 className="font-podium text-xl tracking-wider text-white border-b border-white/5 pb-3 uppercase">
              Current Listings ({projects.length})
            </h2>

            {projectsLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-white/40 gap-2">
                <Loader2 className="w-8 h-8 animate-spin" />
                <span className="text-xs font-mono tracking-widest">LOADING LIVE INDEX...</span>
              </div>
            ) : projects.length === 0 ? (
              <div className="py-12 text-center text-white/30 text-xs font-mono tracking-wider">
                NO ACTIVE PROJECTS DETECTED IN THE CATALOG.
              </div>
            ) : (
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    id={`admin-listing-${proj.id}`}
                    className="flex items-center justify-between p-3.5 bg-white/3 hover:bg-white/5 border border-white/5 hover:border-white/10 rounded-xl transition-all"
                  >
                    <div className="flex items-center gap-3.5 overflow-hidden">
                      {proj.imageUrl ? (
                        <img
                          src={proj.imageUrl}
                          alt=""
                          className="w-12 h-12 object-cover rounded-lg bg-neutral-900 border border-white/10 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 flex items-center justify-center bg-neutral-900 text-white/20 border border-white/10 rounded-lg shrink-0">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="overflow-hidden">
                        <h4 className="font-bold text-sm text-white truncate leading-tight">
                          {proj.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-white/50 font-mono">
                            ${proj.price.toFixed(2)}
                          </span>
                          <span className="text-[10px] text-white/30">•</span>
                          <span className="text-[10px] font-mono text-white/30">
                            {proj.hasFile ? "File Attached" : "No File"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      id={`delete-btn-${proj.id}`}
                      onClick={() => handleDelete(proj.id)}
                      className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-full border border-white/5 hover:border-red-500/20 transition-all cursor-pointer"
                      title="Delete Listing"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-white/5 mt-6 text-center text-[10px] font-mono text-white/30 tracking-widest uppercase">
            All changes update the secure storefront server-side in real-time
          </div>
        </div>

      </div>
    </div>
  );
}
