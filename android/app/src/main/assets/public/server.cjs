var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
var ai = new import_genai.GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
});
var DEFAULT_MODEL = "gemini-3-flash-preview";
async function callGeminiWithRetry(fn, maxRetries = 3) {
  let lastError;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const isRateLimit = error.status === 429 || error.message && error.message.toLowerCase().includes("quota") || error.message && error.message.toLowerCase().includes("rate limit");
      if (isRateLimit && i < maxRetries) {
        const delay = Math.pow(2, i) * 1e3 + Math.random() * 1e3;
        console.warn(`Gemini rate limit hit. Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
app.post("/api/ai/categorize", async (req, res) => {
  try {
    const { description, categories } = req.body;
    const prompt = `Suggest a category for this transaction description: "${description}". 
      Available categories: ${categories.join(", ")}. 
      Return only the category name.`;
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt
    }));
    res.json({ category: response.text?.trim() });
  } catch (error) {
    console.error("AI Categorization failed:", error);
    if (error.status === 429 || error.message && error.message.toLowerCase().includes("quota")) {
      return res.status(429).json({
        error: "AI service quota exceeded. If this persists, consider upgrading to a paid Gemini API key in Settings > Secrets for higher limits."
      });
    }
    res.status(500).json({ error: "Failed to categorize" });
  }
});
app.post("/api/ai/month-review", async (req, res) => {
  try {
    const { month, data } = req.body;
    const prompt = `
      Analyze this financial snapshot for ${month}:
      ${JSON.stringify(data, null, 2)}
      
      Provide a professional, concise retrospective (max 150 words). 
      Include:
      1. A summary of the month's performance.
      2. One positive highlight.
      3. One actionable tip for next month based on the data.
      4. An "Anomaly detection" note if any category looks unusually high compared to typical budgets.
    `;
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt
    }));
    res.json({ review: response.text });
  } catch (error) {
    console.error("AI Month Review failed:", error);
    if (error.status === 429 || error.message && error.message.toLowerCase().includes("quota")) {
      return res.status(429).json({
        error: "AI service quota exceeded. Upgrading to a paid Gemini API key in Settings > Secrets provides higher rate limits."
      });
    }
    res.status(500).json({ error: "Failed to generate review" });
  }
});
app.post("/api/ai/forecast", async (req, res) => {
  try {
    const { transactions, categories, goals, recurring, monthCount = 6 } = req.body;
    const prompt = `
      Based on the following historical financial data, forecast budget allocations and income for the next ${monthCount} months.
      
      Historical Transactions (Income and Expenses, Last 100):
      ${JSON.stringify(transactions.slice(-100), null, 2)}
      
      Recurring Transactions (Regular income/expenses):
      ${JSON.stringify(recurring, null, 2)}
      
      Current Categories & Budgets:
      ${JSON.stringify(categories, null, 2)}
      
      User Goals:
      ${JSON.stringify(goals, null, 2)}

      Tasks:
      1. Predict average monthly income based on patterns in transactions (type: 'income') and recurring entries.
      2. Analyze if the predicted income shows a significant downward trend compared to the historical average of the provided income transactions.
      3. Predict average monthly spending for each expense category.
      4. If total expected spending exceeds predicted income, suggest specific budget cuts to meet User Goals.
      5. Recommend a monthly contribution for each goal to stay on track for their deadlines.
      6. Return the result in a clean JSON format matching this schema:
      {
        "predictedIncome": Number,
        "incomeTrendStatus": "stable" | "increasing" | "decreasing",
        "incomeTrendWarning": "String (Optional warning message if decreasing significantly)",
        "projections": [
          { "category": "String", "predictedSpend": Number, "recommendedBudget": Number, "reasoning": "String" }
        ],
        "goalStrategy": [
          { "goalName": "String", "recommendedMonthlyContribution": Number, "status": "String" }
        ],
        "overallAdvice": "String"
      }
      Only return the JSON.
    `;
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    }));
    const text = response.text;
    if (!text) {
      throw new Error("Empty response from AI model");
    }
    try {
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (parseError) {
      console.error("Failed to parse AI response:", text);
      throw new Error("Invalid response format from AI model");
    }
  } catch (error) {
    console.error("AI Forecast failed:", error);
    if (error.status === 429 || error.message && error.message.toLowerCase().includes("quota")) {
      return res.status(429).json({
        error: "AI service quota exceeded. Consider using a paid Gemini API key for higher limits."
      });
    }
    res.status(500).json({ error: "Failed to generate forecast" });
  }
});
app.post("/api/ai/anomalies", async (req, res) => {
  try {
    const { summary } = req.body;
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: `Analyze these recent transactions for any anomalies or unusual spending patterns (unusually high, duplicate entries, etc.):
      ${summary}
      
      Return a brief bulleted list of 1-3 anomalies found. If none, return "No significant anomalies detected."`
    }));
    res.json({ anomalies: response.text });
  } catch (error) {
    console.error("AI Anomalies failed:", error);
    if (error.status === 429 || error.message && error.message.toLowerCase().includes("quota")) {
      return res.status(429).json({ error: "AI service quota exceeded. Upgrading to a paid key is recommended for heavy usage." });
    }
    res.status(500).json({ error: "Failed to detect anomalies" });
  }
});
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
setupServer();
//# sourceMappingURL=server.cjs.map
