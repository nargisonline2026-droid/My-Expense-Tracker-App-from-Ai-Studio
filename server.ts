import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

/**
 * Model Selection: 
 * Using 'gemini-3-flash-preview' for general tasks.
 */
const DEFAULT_MODEL = "gemini-3-flash-preview";

// Helper for retrying Gemini calls with exponential backoff
async function callGeminiWithRetry(fn: () => Promise<any>, maxRetries = 3) {
  let lastError: any;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isRateLimit = error.status === 429 || 
                         (error.message && error.message.toLowerCase().includes("quota")) ||
                         (error.message && error.message.toLowerCase().includes("rate limit"));
      
      if (isRateLimit && i < maxRetries) {
        const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
        console.warn(`Gemini rate limit hit. Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

// API Routes
app.post("/api/ai/categorize", async (req, res) => {
  try {
    const { description, categories } = req.body;
    const prompt = `Suggest a category for this transaction description: "${description}". 
      Available categories: ${categories.join(', ')}. 
      Return only the category name.`;
    
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
    }));
    
    res.json({ category: response.text?.trim() });
  } catch (error: any) {
    console.error("AI Categorization failed:", error);
    if (error.status === 429 || (error.message && error.message.toLowerCase().includes("quota"))) {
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
      contents: prompt,
    }));

    res.json({ review: response.text });
  } catch (error: any) {
    console.error("AI Month Review failed:", error);
    if (error.status === 429 || (error.message && error.message.toLowerCase().includes("quota"))) {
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
        responseMimeType: "application/json",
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
  } catch (error: any) {
    console.error("AI Forecast failed:", error);
    if (error.status === 429 || (error.message && error.message.toLowerCase().includes("quota"))) {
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
      
      Return a brief bulleted list of 1-3 anomalies found. If none, return "No significant anomalies detected."`,
    }));
    res.json({ anomalies: response.text });
  } catch (error: any) {
    console.error("AI Anomalies failed:", error);
    if (error.status === 429 || (error.message && error.message.toLowerCase().includes("quota"))) {
      return res.status(429).json({ error: "AI service quota exceeded. Upgrading to a paid key is recommended for heavy usage." });
    }
    res.status(500).json({ error: "Failed to detect anomalies" });
  }
});

app.post("/api/ai/scan-receipt", async (req, res) => {
  try {
    const { image, mimeType } = req.body;
    
    const prompt = `Extract financial data from this receipt image. 
      Return ONLY a JSON object with: 
      "merchantName", "amount" (number), "date" (YYYY-MM-DD), "category" (Food, Transport, Utilities, Entertainment, Housing, Health, Shopping, Salary, Other), and "notes".`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: image, mimeType: mimeType || "image/jpeg" } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
      }
    }));

    const text = response.text;
    if (!text) throw new Error("Empty AI response");
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("AI Receipt Scan failed:", error);
    if (error.status === 429 || (error.message && error.message.toLowerCase().includes("quota"))) {
      return res.status(429).json({ error: "AI service quota exceeded. High-volume receipt scanning may require a paid Gemini API key." });
    }
    res.status(500).json({ error: "Failed to scan receipt" });
  }
});

// Vite middleware for development
async function setupServer() {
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

setupServer();
