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
  const { prompt, html, previousPrompt, provider } = req.body;
  if (!prompt) {
    return res.status(400).json({
      ok: false,
      message: "Missing required fields",
    });
  }

  let systemPrompt = `ONLY USE HTML, CSS AND JAVASCRIPT. No explanations, ONLY CODE. If you want to use ICON make sure to import the library first. Try to create the best UI possible by using only HTML, CSS and JAVASCRIPT. Use as much as you can TailwindCSS for the CSS, if you can't do something with TailwindCSS, then use custom CSS (make sure to import <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script> in the head). Also, try to ellaborate as much as you can, to create something unique. ALWAYS GIVE THE RESPONSE INTO A SINGLE HTML FILE`;

  let TOKENS_USED = prompt?.length;
  if (previousPrompt) TOKENS_USED += previousPrompt.length;
  if (html) TOKENS_USED += html.length;

  const DEFAULT_PROVIDER = PROVIDERS.deepseek;
  const selectedProvider =
    provider === "auto"
      ? DEFAULT_PROVIDER
      : PROVIDERS[provider] ?? DEFAULT_PROVIDER;

  if (provider !== "auto" && TOKENS_USED >= selectedProvider.max_tokens) {
    return res.status(400).json({
      ok: false,
      openSelectProvider: true,
      message: `Context is too long. ${selectedProvider.name} allow ${selectedProvider.max_tokens} max tokens.`,
    });
  }

  if (["local", "openrouter", "deepseek"].includes(selectedProvider.id)) {
    try {
      const { ApiKey, Model } = req.body;
      const ApiUrl = selectedProvider.id === "deepseek" 
        ? "https://api.deepseek.com/v1" 
        : req.body.ApiUrl;

      if (selectedProvider.id === "deepseek") {
        if (!ApiKey) {
          return res.status(400).json({
            ok: false,
            message: "DeepSeek API key is required",
          });
        }
        if (!Model) {
          req.body.Model = "deepseek-chat";
        }
      }

      const deepseekConfig = {
        // model: "deepseek-chat",
        model: "deepseek-reasoner",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          ...(previousPrompt
            ? [
                {
                  role: "user",
                  content: previousPrompt,
                },
              ]
            : []),
          ...(html
            ? [
                {
                  role: "assistant",
                  content: `The current code is: ${html}.`,
                },
              ]
            : []),
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: false
      };

      const response = await fetch(`https://api.deepseek.com/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer sk-1bb1b395687a49ddb1d24f95bbc0c23e"
        },
        body: JSON.stringify(deepseekConfig)
      });

      // Perbaikan utama: cek status sebelum membaca body
      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`DeepSeek API Error: ${response.status} - ${errorBody}`);
      }

      res.setHeader("Content-Type", "text/plain");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        let lines = buffer.split('\n');
        buffer = lines.pop(); // Simpan data yang belum selesai

        for (const line of lines) {
          if (!line.trim() || line.includes('[DONE]')) continue;
          
          try {
            const json = line.replace(/^data: /, '');
            const message = JSON.parse(json);
            const content = message?.choices?.[0]?.delta?.content || '';
            if (content) res.write(content);
          } catch (e) {
            console.error('Error parsing chunk:', e.message, 'Data:', line);
          }
        }
      }
      
      // Tangani sisa buffer
      if (buffer.trim()) {
        try {
          const json = buffer.replace(/^data: /, '');
          const message = JSON.parse(json);
          const content = message?.choices?.[0]?.delta?.content || '';
          if (content) res.write(content);
        } catch (e) {
          console.error('Error parsing final chunk:', e.message);
        }
      }
      
      res.end();
    } catch (error) {
      console.error('Server Error:', error);
      if (!res.headersSent) {
        res.status(500).json({
          ok: false,
          message: error.message.replace('DeepSeek API Error: ', '') || "Internal server error",
        });
      } else {
        res.end();
      }
    }
  } else {
    res.status(400).json({
      ok: false,
      message: `Provider ${provider} is not supported.`,
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});