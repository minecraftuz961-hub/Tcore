const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;

const providers = {
  openai: {
    name: "ChatGPT",
    key: () => process.env.OPENAI_API_KEY,
    model: () => process.env.OPENAI_MODEL || "gpt-4o-mini",
    async generate(messages, model, key) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, messages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "OpenAI so‘rovi bajarilmadi.");
      return data.choices?.[0]?.message?.content;
    },
  },
  gemini: {
    name: "Gemini",
    key: () => process.env.GEMINI_API_KEY,
    model: () => process.env.GEMINI_MODEL || "gemini-2.0-flash",
    async generate(messages, model, key) {
      const contents = messages.map(({ role, content }) => ({
        role: role === "assistant" ? "model" : "user",
        parts: [{ text: content }],
      }));
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Gemini so‘rovi bajarilmadi.");
      return data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
    },
  },
  claude: {
    name: "Claude",
    key: () => process.env.ANTHROPIC_API_KEY,
    model: () => process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
    async generate(messages, model, key) {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, max_tokens: 2048, messages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Claude so‘rovi bajarilmadi.");
      return data.content?.map((part) => part.text || "").join("");
    },
  },
};

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
        reject(new Error("So‘rov hajmi juda katta."));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("So‘rov JSON formatida bo‘lishi kerak."));
      }
    });
    request.on("error", reject);
  });
}

function validateChatRequest(body) {
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    throw new Error(`Xabarlar soni 1 dan ${MAX_MESSAGES} gacha bo‘lishi kerak.`);
  }
  if (!["openai", "gemini", "claude", "all"].includes(body.provider)) {
    throw new Error("Tanlangan AI provayderi noto‘g‘ri.");
  }
  for (const message of body.messages) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      message.content.length === 0 ||
      message.content.length > MAX_MESSAGE_LENGTH
    ) {
      throw new Error("Xabar formati noto‘g‘ri yoki matn juda uzun.");
    }
  }
  if (body.messages.at(-1).role !== "user") {
    throw new Error("Oxirgi xabar foydalanuvchidan bo‘lishi kerak.");
  }
}

async function handleChat(request, response) {
  let body;
  try {
    body = await readJson(request);
    validateChatRequest(body);
  } catch (error) {
    response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: error.message }));
    return;
  }

  const selected = body.provider === "all" ? Object.keys(providers) : [body.provider];
  const results = await Promise.all(
    selected.map(async (id) => {
      const provider = providers[id];
      const key = provider.key();
      if (!key) {
        return { id, name: provider.name, error: `${provider.name} uchun API kaliti sozlanmagan.` };
      }
      try {
        const answer = await provider.generate(body.messages, provider.model(), key);
        if (typeof answer !== "string" || answer.length === 0) {
          throw new Error(`${provider.name} bo‘sh javob qaytardi.`);
        }
        return { id, name: provider.name, answer };
      } catch (error) {
        console.error(`${provider.name} API xatosi:`, error.message);
        return {
          id,
          name: provider.name,
          error: error instanceof TypeError
            ? `${provider.name} xizmatiga ulanib bo‘lmadi.`
            : error.message,
        };
      }
    }),
  );

  const hasAnswer = results.some((result) => result.answer);
  response.writeHead(hasAnswer ? 200 : 502, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({ results }));
}

function serveStatic(request, response) {
  const pathname = new URL(request.url, "http://localhost").pathname;
  const files = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/style.css": ["style.css", "text/css; charset=utf-8"],
    "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  };
  if (pathname === "/health") {
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }
  const file = files[pathname];
  if (!file) {
    response.writeHead(404);
    response.end("Topilmadi");
    return;
  }
  response.writeHead(200, {
    "Content-Type": file[1],
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  fs.createReadStream(path.join(PUBLIC_DIR, file[0])).pipe(response);
}

const server = http.createServer((request, response) => {
  if (request.method === "POST" && request.url === "/api/chat") {
    void handleChat(request, response);
    return;
  }
  if (request.method === "GET") {
    serveStatic(request, response);
    return;
  }
  response.writeHead(405, { Allow: "GET, POST" });
  response.end("Method not allowed");
});

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Tcore ishlayapti: http://localhost:${PORT}`);
  });
}

module.exports = { server, validateChatRequest };
