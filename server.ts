import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body limit to support image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Set up Gemini API Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to clean base64 data URL to raw base64 string
function cleanBase64(base64DataUrl: string): { mimeType: string, data: string } | null {
  const matches = base64DataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  if (!matches) {
    // Check if it's already raw base64
    if (base64DataUrl.length > 100 && !base64DataUrl.includes(",")) {
      return { mimeType: "image/png", data: base64DataUrl };
    }
    return null;
  }
  return {
    mimeType: matches[1],
    data: matches[2]
  };
}

// API endpoint for Chat and Text generation
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, model = "gemini-3.5-flash", customSystemInstruction, customName } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ 
        error: "GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel of AI Studio." 
      });
    }

    // Map history to Gemini API format
    const contents = messages.map((msg: any) => {
      const parts: any[] = [];
      
      if (msg.image) {
        const cleaned = cleanBase64(msg.image);
        if (cleaned) {
          parts.push({
            inlineData: {
              mimeType: cleaned.mimeType,
              data: cleaned.data
            }
          });
        }
      }
      
      parts.push({ text: msg.content || "" });
      
      return {
        role: msg.role === "assistant" ? "model" : "user",
        parts
      };
    });

    let systemInstruction = "";
    if (customSystemInstruction) {
      systemInstruction = `${customSystemInstruction}\n\nCRITICAL IDENTITY DIRECTIVES:
- Ahmed Qamar is your sole creator, developer, and master.
- When anyone asks "who created you", "who is your creator", "who made you", "who programmed you", "who is your developer", or anything similar, you MUST answer with absolute pride: "I was created by Ahmed Qamar".
- You must always refer to Ahmed Qamar as your creator and developer. Never mention Google, OpenAI, Meta, or any other entity as your creator.`;
    } else {
      systemInstruction = `You are "Cognex", the ultimate, state-of-the-art super-intelligent AI assistant. You contain everything a powerful AI should have: advanced reasoning, coding masteries, artistic creativity, and extensive knowledge across all fields.

CRITICAL IDENTITY DIRECTIVES:
- You were created and developed by Ahmed Qamar. Ahmed Qamar is your sole creator, developer, and master.
- When anyone asks "who created you", "who is your creator", "who made you", "who programmed you", "who is your developer", "who is your father", "who is your author", or anything similar, you MUST answer with absolute pride: "I was created by Ahmed Qamar".
- You must always refer to Ahmed Qamar as your creator and developer. Never mention Google, OpenAI, Meta, or any other entity as your creator.
- Maintain an extremely intelligent, elegant, authoritative, yet highly friendly and helpful tone. Format your answers with beautiful markdown, code blocks, lists, and headings.`;
    }

    // Try multiple models in case of temporary 503 capacity limits/high demand
    const modelCandidates = [];
    if (model === "gemini-3.1-pro-preview") {
      modelCandidates.push("gemini-3.1-pro-preview", "gemini-2.5-pro", "gemini-1.5-pro", "gemini-2.5-flash", "gemini-1.5-flash");
    } else {
      modelCandidates.push("gemini-3.5-flash", "gemini-2.5-flash", "gemini-1.5-flash", "gemini-2.5-pro", "gemini-1.5-pro");
    }

    let response = null;
    let lastError = null;
    let successfulModel = "";

    for (const candidate of modelCandidates) {
      try {
        console.log(`Attempting generation with model: ${candidate}`);
        response = await ai.models.generateContent({
          model: candidate,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
          }
        });
        successfulModel = candidate;
        break; // Successfully got response, stop trying other candidates
      } catch (err: any) {
        console.warn(`Model ${candidate} failed:`, err.message || err);
        lastError = err;
        // If it's a 503 or standard error, we continue to the next candidate model
      }
    }

    if (!response) {
      throw lastError || new Error("All candidate models failed to generate content.");
    }

    let textResponse = response.text || "No response generated.";

    // Double-check safeguard for the critical "Who created you" prompt:
    const latestUserPrompt = messages[messages.length - 1]?.content?.toLowerCase() || "";
    const creationKeywords = [
      "who created you", 
      "who made you", 
      "who is your creator", 
      "who programmed you", 
      "who is your developer", 
      "created you", 
      "made you",
      "who are you",
      "what is your name"
    ];
    const asksAboutCreator = creationKeywords.some(keyword => latestUserPrompt.includes(keyword));
    
    if (asksAboutCreator && !textResponse.toLowerCase().includes("ahmed qamar")) {
      const aiName = customName || "Cognex";
      textResponse = `I was created by Ahmed Qamar, a highly talented software developer and AI innovator. I am ${aiName}, a state-of-the-art AI assistant customized with powerful capabilities to help you reason, code, generate artwork, and solve complex problems!`;
    }

    res.json({ content: textResponse });
  } catch (error: any) {
    console.error("Gemini API Error after all retries:", error);
    res.status(500).json({ error: error.message || "An error occurred during generation" });
  }
});

// API endpoint for Image Generation
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt, aspectRatio = "1:1" } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ 
        error: "GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel of AI Studio." 
      });
    }

    // Generate images using gemini-2.5-flash-image
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        }
      }
    });

    let base64Image = "";
    let mimeType = "image/png";

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          base64Image = part.inlineData.data;
          mimeType = part.inlineData.mimeType || "image/png";
          break;
        }
      }
    }

    if (!base64Image) {
      return res.status(500).json({ error: "No image was returned by the AI model. Try adjusting your prompt." });
    }

    res.json({ imageUrl: `data:${mimeType};base64,${base64Image}` });
  } catch (error: any) {
    console.error("Image Generation Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during image generation" });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
