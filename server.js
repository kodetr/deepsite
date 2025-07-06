import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import bodyParser from "body-parser";

import { PROVIDERS } from "./utils/providers.js";

// Load environment variables from .env file
dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.APP_PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "dist")));

app.post("/api/ask-ai", async (req, res) => {
  const { prompt, html, previousPrompt, provider, ApiKey, Model, ApiUrl } = req.body;
  
  // Validasi input
  if (!prompt) {
    return res.status(400).json({
      ok: false,
      message: "Missing required field: prompt",
    });
  }

  const systemPrompt = `ONLY USE HTML, CSS AND JAVASCRIPT. No explanations, ONLY CODE. If you want to use ICON make sure to import the library first. Try to create the best UI possible by using only HTML, CSS and JAVASCRIPT. Use as much as you can TailwindCSS for the CSS, if you can't do something with TailwindCSS, then use custom CSS (make sure to import <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script> in the head). Also, try to ellaborate as much as you can, to create something unique. ALWAYS GIVE THE RESPONSE INTO A SINGLE HTML FILE`;

  // Hitung token
  let TOKENS_USED = prompt.length;
  if (previousPrompt) TOKENS_USED += previousPrompt.length;
  if (html) TOKENS_USED += html.length;

  // Pilih provider
  const DEFAULT_PROVIDER = PROVIDERS.deepseek;
  const selectedProvider = provider === "auto" || !PROVIDERS[provider] 
    ? DEFAULT_PROVIDER 
    : PROVIDERS[provider];

  // Validasi token
  if (provider !== "auto" && TOKENS_USED >= selectedProvider.max_tokens) {
    return res.status(400).json({
      ok: false,
      openSelectProvider: true,
      message: `Context is too long. ${selectedProvider.name} allows ${selectedProvider.max_tokens} max tokens.`,
    });
  }

  // Hanya proses untuk provider yang didukung
  if (!["local", "openrouter", "deepseek"].includes(selectedProvider.id)) {
    return res.status(400).json({
      ok: false,
      message: `Provider ${provider} is not supported.`,
    });
  }

  try {
    // Validasi API key untuk DeepSeek
    if (selectedProvider.id === "deepseek" && !ApiKey) {
      return res.status(400).json({
        ok: false,
        message: "DeepSeek API key is required",
      });
    }

    // Siapkan payload untuk DeepSeek
    const deepseekConfig = {
      model: Model,
      messages: [
        { role: "system", content: systemPrompt },
        ...(previousPrompt ? [{ role: "user", content: previousPrompt }] : []),
        ...(html ? [{ role: "assistant", content: `Current code: ${html}` }] : []),
        { role: "user", content: prompt }
      ],
      stream: false
    };

    // Kirim request ke DeepSeek API
    const response = await fetch(`${ApiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ApiKey}`
      },
      body: JSON.stringify(deepseekConfig)
    });

    const clonedResponse = response.clone();
    // Tangani error response TANPA membaca body
    if (!response.ok) {
      const errorText = await clonedResponse.text();
      // const errorText = await response.text();
      return res.status(response.status).json({
        ok: false,
        message: `DeepSeek API error: ${response.status} - ${errorText}`,
      });
    }

    // Setup streaming response
    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    // Proses streaming
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: false });
      const lines = buffer.split("\n");
      buffer = lines.pop() || ""; // Simpan incomplete line

      for (const line of lines) {
        const trimmed = line.trim();

        // Abaikan baris kosong, [DONE], dan komentar (yang diawali dengan ":")
        if (!trimmed || trimmed === "data: [DONE]" || trimmed.startsWith(":")) continue;

        try {
          const jsonStr = trimmed.replace(/^data:\s*/, "");
          const data = JSON.parse(jsonStr);
          const content = data.choices[0]?.delta?.content || "";
          res.write(content);
        } catch (e) {
          console.error("Stream parsing error:", e.message, "Data:", line);
        }
      }
    }

    // Tangani sisa data di buffer
    if (buffer.trim()) {
      try {
        const jsonStr = buffer.replace(/^data: /, "");
        const data = JSON.parse(jsonStr);
        const content = data.choices[0]?.delta?.content || "";
        res.write(content);
      } catch (e) {
        console.error("Final chunk parsing error:", e.message);
      }
    }

    res.end();
    
  } catch (error) {
    console.error("Server Error:", error);
    
    if (!res.headersSent) {
      res.status(500).json({
        ok: false,
        message: error.message.includes("DeepSeek API error")
          ? error.message
          : "Internal server error: " + error.message
      });
    } else {
      // Jika response sudah mulai dikirim, akhiri saja
      res.end();
    }
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});