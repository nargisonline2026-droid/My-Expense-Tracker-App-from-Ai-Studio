/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category, HouseholdMember } from "./types";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Housing', icon: 'Home', budget: 0, color: '#ef4444', isEssential: true },
  { id: '2', name: 'Groceries', icon: 'ShoppingBag', budget: 0, color: '#f97316', isEssential: true },
  { id: '3', name: 'Utilities', icon: 'Zap', budget: 0, color: '#eab308', isEssential: true },
  { id: '4', name: 'Transportation', icon: 'Car', budget: 0, color: '#84cc16', isEssential: true },
  { id: '5', name: 'Healthcare', icon: 'Activity', budget: 0, color: '#10b981', isEssential: true },
  { id: '6', name: 'Dining Out', icon: 'Utensils', budget: 0, color: '#06b6d4', isEssential: false },
  { id: '7', name: 'Entertainment', icon: 'Film', budget: 0, color: '#3b82f6', isEssential: false },
  { id: '8', name: 'Shopping', icon: 'Tag', budget: 0, color: '#22c55e', isEssential: false },
  { id: '9', name: 'Education', icon: 'Book', budget: 0, color: '#8b5cf6', isEssential: true },
  { id: '10', name: 'Travel', icon: 'Plane', budget: 0, color: '#a855f7', isEssential: false },
  { id: '11', name: 'Gifts', icon: 'Gift', budget: 0, color: '#d946ef', isEssential: false },
  { id: '12', name: 'Pet Care', icon: 'Dog', budget: 0, color: '#ec4899', isEssential: true },
  { id: '13', name: 'Personal Care', icon: 'Sparkles', budget: 0, color: '#f43f5e', isEssential: false },
  { id: '14', name: 'Subscription', icon: 'CreditCard', budget: 0, color: '#64748b', isEssential: false },
  { id: '15', name: 'Income', icon: 'TrendingUp', budget: 0, color: '#10b981', isEssential: true },
  { id: '16', name: 'Miscellaneous', icon: 'MoreHorizontal', budget: 0, color: '#94a3b8', isEssential: false },
];

export const DEFAULT_MEMBERS: HouseholdMember[] = [
  { id: 'm1', name: 'Self', color: '#3b82f6' },
];

export const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'CAD', symbol: 'CA$' },
  { code: 'AUD', symbol: 'A$' },
  { code: 'JPY', symbol: '¥' },
  { code: 'INR', symbol: '₹' },
];
