import { Transaction, Category, AppState, Goal } from "../types";

export async function getCategorizationSuggestion(description: string, categories: Category[]) {
  const finalDesc = (description || "").trim() || "general transaction";
  
  // Cache check
  const cacheKey = `cat-suggest-${finalDesc.toLowerCase().trim()}`;
  const cached = localStorage.getItem(cacheKey);
  if (cached) return cached;

  try {
    const response = await fetch("/api/ai/categorize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: finalDesc, categories: categories.map(c => c.name) }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to categorize");
    }
    
    const data = await response.json();
    if (data.category) {
      localStorage.setItem(cacheKey, data.category);
    }
    return data.category;
  } catch (error) {
    console.error("AI Categorization failed:", error);
    throw error;
  }
}

export async function parseTransactionDetails(notes: string, categories: Category[]) {
  if (!notes || !notes.trim()) return null;
  
  try {
    const response = await fetch("/api/ai/parse-transaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes, categories: categories.map(c => c.name) }),
    });
    
    if (!response.ok) {
      throw new Error("Failed to parse transaction");
    }
    
    const data = await response.json();
    if (data.error) throw new Error(data.error);
    
    return data;
  } catch (error) {
    console.error("AI parsing failed:", error);
    throw error;
  }
}

export interface DashboardAnalysis {
  review: string;
  anomalies: string | null;
  brief: string;
}

export async function getDashboardAnalysis(month: string, state: AppState): Promise<DashboardAnalysis> {
  const transactions = state.transactions.filter(t => t.date.startsWith(month));
  const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const savings = income - expenses;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  
  const topCategories = (state.categories || []).map(cat => {
    const total = transactions.filter(t => t.category === cat.name && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, total };
  }).sort((a, b) => b.total - a.total).slice(0, 5).filter(c => c.total > 0);

  const reviewData = { income, expenses, savings, savingsRate, topCategories };
  const scanSummary = (state.transactions || []).slice(-20).map(t => `${t.date}: ${t.amount} (${t.category})`).join('\n');

  try {
    const response = await fetch("/api/ai/dashboard-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, data: reviewData, summary: scanSummary }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate dashboard analysis");
    }
    
    const data = await response.json();
    return {
      review: data.review,
      anomalies: data.anomalies,
      brief: data.brief
    };
  } catch (error) {
    console.error("AI Dashboard Analysis error:", error);
    throw error;
  }
}

export async function getMonthReview(month: string, state: AppState) {
  const transactions = state.transactions.filter(t => t.date.startsWith(month));
  // ... (rest of data calculations)
  const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const savings = income - expenses;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  
  const topCategories = (state.categories || []).map(cat => {
    const total = transactions.filter(t => t.category === cat.name && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, total };
  }).sort((a, b) => b.total - a.total).slice(0, 5).filter(c => c.total > 0);

  const reviewData = { income, expenses, savings, savingsRate, topCategories };

  try {
    const response = await fetch("/api/ai/month-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, data: reviewData }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate review");
    }
    
    const data = await response.json();
    return data.review;
  } catch (error) {
    console.error("AI Month Review failed:", error);
    throw error;
  }
}

export async function getBriefInsight(month: string, state: AppState) {
  const transactions = state.transactions.filter(t => t.date.startsWith(month));
  const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const savings = income - expenses;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  
  const topCategories = (state.categories || []).map(cat => {
    const total = transactions.filter(t => t.category === cat.name && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, total };
  }).sort((a, b) => b.total - a.total).slice(0, 3).filter(c => c.total > 0);

  const reviewData = { income, expenses, savings, savingsRate, topCategories };

  try {
    const response = await fetch("/api/ai/brief-insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, data: reviewData }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate brief insight");
    }
    
    const data = await response.json();
    return data.insight;
  } catch (error) {
    console.error("AI Brief Insight failed:", error);
    throw error;
  }
}

export interface ForecastResult {
  predictedIncome: number;
  incomeTrendStatus: 'stable' | 'increasing' | 'decreasing';
  incomeTrendWarning?: string;
  projections: {
    category: string;
    predictedSpend: number;
    recommendedBudget: number;
    reasoning: string;
  }[];
  goalStrategy: {
    goalName: string;
    recommendedMonthlyContribution: number;
    status: string;
  }[];
  overallAdvice: string;
}

export async function getForecast(state: AppState): Promise<ForecastResult | null> {
  try {
    const response = await fetch("/api/ai/forecast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transactions: state.transactions,
        categories: state.categories,
        goals: state.goals,
        recurring: state.recurring
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Server error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error: any) {
    console.error("AI Forecast failed:", error);
    throw error;
  }
}

  export async function detectAnomalies(transactions: Transaction[]) {
  const summary = (transactions || []).slice(-20).map(t => `${t.date}: ${t.amount} (${t.category})`).join('\n');
  
  try {
    const response = await fetch("/api/ai/anomalies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary }),
    });
    
    if (!response.ok) {
       const errorData = await response.json();
       throw new Error(errorData.error || "Failed to detect anomalies");
    }
    
    const data = await response.json();
    return data.anomalies;
  } catch (error) {
    console.error("AI Anomaly detection failed:", error);
    throw error;
  }
}
