import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currencyCode: string = 'USD') {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    currencyDisplay: 'narrowSymbol'
  }).format(amount);

  const symbol = getCurrencySymbol(currencyCode);
  if (symbol) {
    if (formatted.startsWith(symbol)) {
      return symbol + ' ' + formatted.substring(symbol.length);
    }
    if (formatted.startsWith('-' + symbol)) {
      return '-' + symbol + ' ' + formatted.substring(symbol.length + 1);
    }
  }
  return formatted;
}

export function getCurrencySymbol(currencyCode: string = 'USD') {
  return (0).toLocaleString('en-US', {
    style: 'currency',
    currency: currencyCode,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).replace(/\d/g, '').trim();
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}
