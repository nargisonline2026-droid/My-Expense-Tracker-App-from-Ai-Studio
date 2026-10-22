import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currencyCode: string = 'USD') {
  try {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol'
    }).format(amount);

    const symbol = getCurrencySymbol(currencyCode);
    if (symbol && symbol !== currencyCode) {
      if (formatted.startsWith(symbol)) {
        return symbol + ' ' + formatted.substring(symbol.length);
      }
      if (formatted.startsWith('-' + symbol)) {
        return '-' + symbol + ' ' + formatted.substring(symbol.length + 1);
      }
    }
    return formatted;
  } catch (e) {
    // Graceful fallback for unsupported or invalid currency codes (e.g. crypto ALGO)
    const numberFormatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Math.abs(amount));
    
    const symbol = getCurrencySymbol(currencyCode);
    return amount < 0 ? `-${symbol} ${numberFormatted}` : `${symbol} ${numberFormatted}`;
  }
}

export function getCurrencySymbol(currencyCode: string = 'USD') {
  try {
    return (0).toLocaleString('en-US', {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).replace(/\d/g, '').trim();
  } catch (e) {
    // Return the code itself as a fallback symbol if the code is invalid/unsupported
    return currencyCode;
  }
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

/**
 * Formats currency specifically for PDF rendering (jsPDF standard Helvetica font).
 * Replaces non-standard or unsupported Unicode symbols like Bangladeshi Taka (৳ / \u09F3)
 * with universal symbols/abbreviations (e.g. 'Tk' or 'BDT') so characters do not corrupt.
 */
export function formatPdfCurrency(amount: number, currencyCode: string = 'USD'): string {
  const formatted = formatCurrency(amount, currencyCode);
  return formatted
    .replace(/-\u09F3\s*/g, '-Tk ')
    .replace(/-৳\s*/g, '-Tk ')
    .replace(/\u09F3\s*/g, 'Tk ')
    .replace(/৳\s*/g, 'Tk ')
    .trim();
}
