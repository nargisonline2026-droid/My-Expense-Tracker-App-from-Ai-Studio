import { ExchangeRate } from "../types";

const PROXY_API = "/api/currency";

export const CurrencyService = {
  async fetchRates(): Promise<ExchangeRate[]> {
    try {
      const response = await fetch(PROXY_API);
      if (!response.ok) throw new Error("API proxy failed");
      const data = await response.json();
      
      // Handle open.er-api.com format
      if (data && data.result === "success" && data.rates) {
        const lastUpdated = new Date(data.time_last_update_utc || Date.now()).toISOString();
        return Object.entries(data.rates).map(([code, rate]) => ({
          code: code.toUpperCase(),
          rate: rate as number,
          lastUpdated
        }));
      }
      
      // Handle fallback API format
      if (data && data.usd) {
        const lastUpdated = new Date().toISOString();
        return Object.entries(data.usd).map(([code, rate]) => ({
          code: code.toUpperCase(),
          rate: rate as number,
          lastUpdated
        }));
      }
      
      throw new Error("Invalid format from API proxy");
    } catch (error) {
      console.error("Currency fetch error:", error);
      throw error;
    }
  },

  shouldRefresh(rates: ExchangeRate[] | undefined): boolean {
    if (!rates || rates.length === 0) return true;
    
    const lastUpdated = new Date(rates[0].lastUpdated);
    const now = new Date();
    const diffInHours = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60);
    
    return diffInHours > 1; // Refresh every 1 hour
  }
};
