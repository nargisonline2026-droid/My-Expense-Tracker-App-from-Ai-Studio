import { AppState } from "../types";
import { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } from "../constants";

const STORAGE_KEY = 'myexpense_data';

export const StorageService = {
  save(state: AppState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },
  
  load(): AppState {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return {
        transactions: [],
        categories: DEFAULT_CATEGORIES,
        loans: [],
        loanRepayments: [],
        goals: [],
        recurring: [],
        netWorthSnapshots: [],
        taxReminders: [],
        exchangeRates: [],
        settings: {
          currency: 'BDT',
          theme: 'light',
          members: DEFAULT_MEMBERS,
          taxRates: [],
        },
        tags: []
      };
    }
    const parsed = JSON.parse(data);
    return {
      transactions: parsed.transactions || [],
      categories: parsed.categories || DEFAULT_CATEGORIES,
      loans: parsed.loans || [],
      loanRepayments: parsed.loanRepayments || [],
      goals: parsed.goals || [],
      recurring: parsed.recurring || [],
      netWorthSnapshots: parsed.netWorthSnapshots || [],
      taxReminders: parsed.taxReminders || [],
      exchangeRates: parsed.exchangeRates || [],
      settings: {
        currency: 'BDT',
        theme: 'light',
        members: DEFAULT_MEMBERS,
        taxRates: [],
        ...parsed.settings
      },
      tags: parsed.tags || []
    };
  },

  exportJSON(state: AppState) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myexpense_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  },
  
  importJSON(file: File): Promise<AppState> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          resolve(data);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }
};
