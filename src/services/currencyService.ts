import { ExchangeRate } from "../types";

const PRIMARY_API = "https://open.er-api.com/v6/latest/USD";
const FALLBACK_API = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";

export const CurrencyService = {
  async fetchRates(): Promise<ExchangeRate[]> {
    try {
      try {
        const response = await fetch(PRIMARY_API);
        if (!response.ok) throw new Error("Primary API failed");
        const data = await response.json();
        
        if (data && data.result === "success") {
          const lastUpdated = new Date(data.time_last_update_utc).toISOString();
          return Object.entries(data.rates).map(([code, rate]) => ({
            code: code.toUpperCase(),
            rate: rate as number,
            lastUpdated
          }));
        }
      } catch (primaryError) {
        console.warn("Primary API failed, trying fallback...", primaryError);
        const response = await fetch(FALLBACK_API);
        const data = await response.json();
        
        if (data && data.usd) {
          const lastUpdated = new Date().toISOString();
          const rates = Object.entries(data.usd).map(([code, rate]) => ({
            code: code.toUpperCase(),
            rate: rate as number,
            lastUpdated
          }));
          return rates;
        }
      }
      throw new Error("Failed to fetch rates from all sources");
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
