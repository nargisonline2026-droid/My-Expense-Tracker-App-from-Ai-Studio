import { ExchangeRate } from "../types";

const API_URL = "https://open.er-api.com/v6/latest/USD";

export const CurrencyService = {
  async fetchRates(): Promise<ExchangeRate[]> {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      
      if (data.result === "success") {
        const lastUpdated = new Date().toISOString();
        return Object.entries(data.rates).map(([code, rate]) => ({
          code,
          rate: rate as number,
          lastUpdated
        }));
      }
      throw new Error("Failed to fetch rates");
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
    
    return diffInHours > 24; // Refresh every 24 hours
  }
};
