/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TransactionType = 'income' | 'expense' | 'cash';

export interface Comment {
  id: string;
  text: string;
  author: string;
  timestamp: number;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  category: string;
  memberId: string;
  notes: string;
  type: TransactionType;
  paidById: string;
  currency?: string;
  comments: Comment[];
  isRecurring?: boolean;
  tags?: string[];
  taxAmount?: number;
  taxRateId?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  budget: number;
  color: string;
  isEssential: boolean;
}

export type GoalType = 'savings' | 'debt' | 'sinking';

export interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline: string;
  type: GoalType;
  interestRate?: number;
  minPayment?: number;
  contributions: {
    amount: number;
    date: string;
    notes: string;
  }[];
}

export interface Asset {
  id: string;
  name: string;
  type: 'cash' | 'checking' | 'savings' | 'investment' | 'retirement' | 'real_estate' | 'vehicle' | 'other';
  value: number;
}

export interface Liability {
  id: string;
  name: string;
  type: 'credit_card' | 'mortgage' | 'auto_loan' | 'student_loan' | 'personal_loan' | 'other';
  value: number;
}

export interface NetWorthSnapshot {
  id: string;
  date: string; // YYYY-MM
  assets: Asset[];
  liabilities: Liability[];
}

export interface RecurringTransaction {
  id: string;
  name: string;
  amount: number;
  frequency: 'monthly' | 'yearly';
  category: string;
  nextDate: string;
  memberId: string;
}

export interface HouseholdMember {
  id: string;
  name: string;
  color: string;
}

export interface TaxRate {
  id: string;
  name: string;
  rate: number; // percentage
}

export interface AppSettings {
  currency: string;
  theme: 'light' | 'dark';
  language?: string;
  driveAutoSync?: boolean;
  members: HouseholdMember[];
  lastUsedCurrency?: string;
  taxRates?: TaxRate[];
  firebaseSyncDisabled?: boolean;
  budgetAlertsEnabled?: boolean;
  pushNotificationsEnabled?: boolean;
  emailAlertsEnabled?: boolean;
  dailyRemindersEnabled?: boolean;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  backupSchedule?: 'none' | 'daily' | 'weekly';
  backupTime?: string;
  lastScheduledBackupTime?: number;
}

export interface TaxReminder {
  id: string;
  title: string;
  dueDate: string;
  amount?: number;
  isPaid: boolean;
}

export interface ExchangeRate {
  code: string;
  rate: number;
  lastUpdated: string;
}

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

export interface Loan {
  id: string;
  personName: string;
  totalAmount: number;
  type: 'LENT' | 'BORROWED';
  date: string;
  dueDate: string;
  isSettled: boolean;
  notes?: string;
}

export interface LoanRepayment {
  id: string;
  loanId: string;
  amount: number;
  date: string;
}

export interface AppState {
  transactions: Transaction[];
  categories: Category[];
  loans: Loan[];
  loanRepayments: LoanRepayment[];
  goals: Goal[];
  recurring: RecurringTransaction[];
  netWorthSnapshots: NetWorthSnapshot[];
  taxReminders?: TaxReminder[];
  exchangeRates?: ExchangeRate[];
  settings: AppSettings;
  tags: string[];
}
