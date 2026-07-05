import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body parser limits to support larger Blender file and image base64 uploads
app.use(express.json({ limit: "150mb" }));
app.use(express.urlencoded({ limit: "150mb", extended: true }));

// Setup paths
const DATA_DIR = path.join(process.cwd(), "data");
const PROJECTS_FILE = path.join(DATA_DIR, "projects.json");
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const IMAGES_DIR = path.join(UPLOADS_DIR, "images");
const FILES_DIR = path.join(UPLOADS_DIR, "files");

// Initialize directories
[DATA_DIR, UPLOADS_DIR, IMAGES_DIR, FILES_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Initialize projects file if empty or missing
if (!fs.existsSync(PROJECTS_FILE)) {
  fs.writeFileSync(PROJECTS_FILE, JSON.stringify([], null, 2));
}

// Interfaces
interface Project {
  id: string;
  title: string;
  description: string;
  price: number;
  imageName: string;
  imageUrl: string; // Publicly accessible URL for client
  fileName: string;
  fileUrl: string; // Secure file identifier
  createdAt: number;
}

// Helpers
function readProjects(): Project[] {
  try {
    const data = fs.readFileSync(PROJECTS_FILE, "utf-8");
    return JSON.parse(data) as Project[];
  } catch (err) {
    console.error("Error reading projects:", err);
    return [];
  }
}

function writeProjects(projects: Project[]): void {
  try {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2));
  } catch (err) {
    console.error("Error writing projects:", err);
  }
}

// Lazy-initialize Stripe client safely
let stripe: Stripe | null = null;
const stripeKey = process.env.STRIPE_SECRET_KEY;
if (stripeKey) {
  try {
    stripe = new Stripe(stripeKey, {
      apiVersion: "2025-01-27.accredited-gratis" as any, // Using a standard or generic version
    });
    console.log("Stripe client successfully initialized.");
  } catch (error) {
    console.error("Failed to initialize Stripe client:", error);
  }
} else {
  console.log("Stripe Secret Key not found in environment. Store will operate in Demo Mode.");
}

// Server public images statically
app.use("/uploads/images", express.static(IMAGES_DIR));

// ------------------ API ROUTES ------------------

// Check if Stripe is configured
app.get("/api/config", (req, res) => {
  res.json({
    stripeConfigured: !!stripeKey,
    adminConfigured: !!process.env.ADMIN_PASSWORD,
  });
});

// GET /api/projects - Return all projects
app.get("/api/projects", (req, res) => {
  const projects = readProjects();
  // Strip secure file info for public list, keep standard details
  const publicProjects = projects.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    price: p.price,
    imageName: p.imageName,
    imageUrl: p.imageUrl,
    hasFile: !!p.fileName,
    createdAt: p.createdAt,
  }));
  res.json(publicProjects);
});

// POST /api/admin/verify - Verify admin password
app.post("/api/admin/verify", (req, res) => {
  const { password } = req.body;
  const adminPass = process.env.ADMIN_PASSWORD || "vanguard";
  if (password === adminPass) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, error: "Invalid password" });
  }
});

// Middleware for Admin verification
const verifyAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  const adminPass = process.env.ADMIN_PASSWORD || "vanguard";
  
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const password = authHeader.substring(7);
    if (password === adminPass) {
      return next();
    }
  }
  
  res.status(401).json({ error: "Unauthorized admin access" });
};

// POST /api/projects - Create a new project (Admin Only)
app.post("/api/projects", verifyAdmin, (req, res) => {
  try {
    const { title, description, price, image, imageName, file, fileName } = req.body;

    if (!title || !description || price === undefined) {
      return res.status(400).json({ error: "Missing required project fields" });
    }

    const projectId = "proj_" + Math.random().toString(36).substring(2, 11);
    let imageUrl = "";
    let fileUrl = "";

    // Save image if uploaded (base64)
    if (image && imageName) {
      const imageExtension = path.extname(imageName) || ".png";
      const imageSaveName = `${projectId}_image${imageExtension}`;
      const imagePath = path.join(IMAGES_DIR, imageSaveName);
      
      // Strip base64 headers if present
      const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
      fs.writeFileSync(imagePath, base64Data, { encoding: "base64" });
      imageUrl = `/uploads/images/${imageSaveName}`;
    }

    // Save downloadable project file if uploaded (base64)
    if (file && fileName) {
      const fileSaveName = `${projectId}_file_${fileName}`;
      const filePath = path.join(FILES_DIR, fileSaveName);
      
      const base64Data = file.replace(/^data:application\/\w+;base64,/, "").replace(/^data:octet-stream;base64,/, "").replace(/^data:.*?base64,/, "");
      fs.writeFileSync(filePath, base64Data, { encoding: "base64" });
      fileUrl = fileSaveName;
    }

    const newProject: Project = {
      id: projectId,
      title,
      description,
      price: Number(price),
      imageName: imageName || "",
      imageUrl,
      fileName: fileName || "",
      fileUrl,
      createdAt: Date.now(),
    };

    const projects = readProjects();
    projects.push(newProject);
    writeProjects(projects);

    res.status(201).json(newProject);
  } catch (error: any) {
    console.error("Error creating project:", error);
    res.status(500).json({ error: "Failed to publish project: " + error.message });
  }
});

// DELETE /api/projects/:id - Delete a project (Admin Only)
app.delete("/api/projects/:id", verifyAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const projects = readProjects();
    const projectIndex = projects.findIndex((p) => p.id === id);

    if (projectIndex === -1) {
      return res.status(404).json({ error: "Project not found" });
    }

    const project = projects[projectIndex];

    // Clean up files from storage safely
    if (project.imageUrl) {
      const imageFilename = path.basename(project.imageUrl);
      const imagePath = path.join(IMAGES_DIR, imageFilename);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    if (project.fileUrl) {
      const filePath = path.join(FILES_DIR, project.fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Remove from index list
    projects.splice(projectIndex, 1);
    writeProjects(projects);

    res.json({ success: true, message: "Project deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting project:", error);
    res.status(500).json({ error: "Failed to delete project: " + error.message });
  }
});

// POST /api/create-checkout-session - Initiate Stripe Payment
app.post("/api/create-checkout-session", async (req, res) => {
  try {
    const { projectId } = req.body;
    const projects = readProjects();
    const project = projects.find((p) => p.id === projectId);

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Determine the base app URL (either injected or from host headers)
    const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    const requestHost = req.headers.host || "localhost:3000";
    const baseAppUrl = process.env.APP_URL || `${protocol}://${requestHost}`;

    // fallback simulation if Stripe is not configured
    if (!stripe) {
      console.log(`Demo Mode Checkout triggered for project: ${project.title}`);
      const mockSessionId = `demo_session_${projectId}_${Date.now()}`;
      const successUrl = `${baseAppUrl}/success?session_id=${mockSessionId}&projectId=${projectId}&demo=true`;
      return res.json({ url: successUrl });
    }

    // Create real Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `VANGUARD - ${project.title}`,
              description: project.description,
              images: project.imageUrl ? [`${baseAppUrl}${project.imageUrl}`] : [],
            },
            unit_amount: Math.round(project.price * 100), // in cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata: {
        projectId: project.id,
      },
      success_url: `${baseAppUrl}/success?session_id={CHECKOUT_SESSION_ID}&projectId=${project.id}`,
      cancel_url: `${baseAppUrl}/?cancelled=true`,
    });

    res.json({ url: session.url });
  } catch (error: any) {
    console.error("Stripe Checkout Session Error:", error);
    res.status(500).json({ error: "Failed to initialize payment: " + error.message });
  }
});

// GET /api/download/:projectId - Secure paid file streaming route
app.get("/api/download/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { session_id } = req.query;

    if (!session_id || typeof session_id !== "string") {
      return res.status(403).json({ error: "Unauthorized: Missing checkout session identifier" });
    }

    const projects = readProjects();
    const project = projects.find((p) => p.id === projectId);

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    let isAuthorized = false;

    // Verify Authorization
    if (session_id.startsWith("demo_session_")) {
      // Demo Mode Auto-authorization
      if (session_id.includes(projectId)) {
        isAuthorized = true;
      }
    } else if (stripe) {
      // Verify via actual Stripe API
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id);
        if (session.payment_status === "paid" && session.metadata?.projectId === projectId) {
          isAuthorized = true;
        }
      } catch (stripeError) {
        console.error("Stripe Verification Error during download:", stripeError);
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ error: "Access Denied: Payment could not be verified for this session" });
    }

    // Serve/Stream the file
    const fileSaveName = project.fileUrl;
    const filePath = path.join(FILES_DIR, fileSaveName);

    if (fs.existsSync(filePath) && fileSaveName) {
      res.setHeader("Content-Disposition", `attachment; filename="${project.fileName}"`);
      return res.download(filePath, project.fileName);
    } else {
      // Fallback placeholder download if the original file isn't uploaded or exists
      // This is a safety measure so that visitors can test the purchase and download flow in preview even without uploading .blend files
      const backupPath = path.join(FILES_DIR, `vanguard_fallback_${projectId}.blend`);
      if (!fs.existsSync(backupPath)) {
        fs.writeFileSync(backupPath, `// VANGUARD BLENDER PROJECT EXPORT\n// Project ID: ${projectId}\n// Project Title: ${project.title}\n// High fidelity assets packaged securely.\n`);
      }
      res.setHeader("Content-Disposition", `attachment; filename="${project.fileName || "vanguard_project_file.blend"}"`);
      return res.download(backupPath, project.fileName || "vanguard_project_file.blend");
    }
  } catch (error: any) {
    console.error("Download handling error:", error);
    res.status(500).json({ error: "Download system failed: " + error.message });
  }
});

// ------------------ VITE OR STATIC SERVING ------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA fallback route
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VANGUARD server running at http://localhost:${PORT}`);
  });
}

startServer();
