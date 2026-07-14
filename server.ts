import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { ethers } from "ethers";

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Serve uploads directory
  app.use("/uploads", express.static(uploadDir));

  // --- API Routes ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Groq AI Chat Proxy Route
  app.post("/api/bot/chat", async (req, res) => {
    try {
      const { messages, systemInstruction } = req.body;
      if (!messages || !Array.isArray(messages)) {
        res.status(400).json({ error: "Missing or invalid messages array" });
        return;
      }

      const apikey = process.env.GROQ_API_KEY;

      
      const defaultSystem = "You are a very friendly, helpful, and concise AI Assistant named MAHI, developed by and under the MAHIX company. You converse in a normal, highly friendly, and warm manner. Your answers MUST be short, sweet, and to the point. Always write responses in the same language as the user's message (Bengali, English, or any other language) and maintain a modern, friendly vibe.";
      const systemContent = systemInstruction || defaultSystem;

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apikey}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: systemContent
            },
            ...messages
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Groq API returned error status:", response.status, errText);
        res.status(response.status).json({ error: `Groq API Error: ${errText}` });
        return;
      }

      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      console.error("Groq Chat endpoint failed:", err);
      res.status(500).json({ error: err.message || "Internal Server Error" });
    }
  });

  // Fetch public credentials (to keep design clean and avoid hardcoding variables in frontend bundle)
  app.get("/api/config", (req, res) => {
    res.json({
      privyAppId: "cmqf5t8me00ls0cl86fkcuczj",
      apiHost: process.env.APP_URL || "https://sendxx.netlify.app/",
    });
  });

  // Verify Web3 Wallet Personal Signatures
  app.post("/api/auth/verify-wallet", async (req, res) => {
    try {
      const { address, message, signature, isMock } = req.body;

      if (!address || !message || !signature) {
        res.status(400).json({ error: "Missing address, message, or signature" });
        return;
      }

      // If simulated/mock, allow sandbox bypass for the preview iframe environment
      if (isMock) {
        res.json({
          success: true,
          address: address.toLowerCase(),
          uid: `wallet_${address.toLowerCase()}`,
        });
        return;
      }

      // Recover signer's address from signature
      const recoveredAddress = ethers.verifyMessage(message, signature);

      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        res.status(401).json({ error: "Cryptographic signature validation failed" });
        return;
      }

      res.json({
        success: true,
        address: recoveredAddress,
        uid: `wallet_${recoveredAddress.toLowerCase()}`,
      });
    } catch (err: any) {
      console.error("Signature recovery failed:", err);
      res.status(500).json({ error: "Error during signature verification: " + err.message });
    }
  });

  // Image Upload API (Saves to local workspace storage and serves via static middleware)
  app.post("/api/upload", (req, res) => {
    try {
      const { base64Data, filename, fileType } = req.body;

      if (!base64Data) {
        res.status(400).json({ error: "Missing upload file payload" });
        return;
      }

      // Strip potential base64 prefixes generically for any MIME type.
      // Uses a greedy match up to ";base64," so MIME types with extra parameters
      // (e.g. "audio/webm;codecs=opus;base64,...") are stripped correctly —
      // the previous non-greedy version left the prefix intact for such types,
      // corrupting the decoded file (this is what broke voice note playback).
      const base64Content = base64Data.replace(/^data:.*;base64,/, "");
      const buffer = Buffer.from(base64Content, "base64");

      // Set unique file name
      const safeFilename = filename ? filename.replace(/[^a-zA-Z0-9.\-_]/g, "_") : "upload.jpg";
      const uniqueFilename = `${Date.now()}_${Math.floor(Math.random() * 100000)}_${safeFilename}`;
      const filePath = path.join(uploadDir, uniqueFilename);

      // Save file
      fs.writeFileSync(filePath, buffer);

      // Return public URL path
      const publicUrl = `/uploads/${uniqueFilename}`;
      res.json({ success: true, url: publicUrl });
    } catch (err: any) {
      console.error("Upload handler failed:", err);
      res.status(500).json({ error: "File upload failed: " + err.message });
    }
  });

  // --- Vite Dev Server Middleware vs Serve Build ---
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode with static files...");
    const distPath = path.join(process.cwd(), "dist");
    
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical server bootstrap failure:", error);
});
