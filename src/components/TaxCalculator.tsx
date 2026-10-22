import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, formatPdfCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  Calculator, 
  Info, 
  Receipt, 
  TrendingDown, 
  TrendingUp, 
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Search,
  X,
  Plus,
  ArrowUpRight,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Calendar,
  Trash2,
  Clock,
  ChevronDown,
  PieChart,
  Briefcase,
  Building,
  Home,
  Percent,
  Share2
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from 'recharts';

// Country & Currency Data
const COUNTRIES = [
  { id: 'BD', name: 'Bangladesh', code: 'BDT', symbol: '৳', flag: '🇧🇩' },
  { id: 'IN', name: 'India', code: 'INR', symbol: '₹', flag: '🇮🇳' },
  { id: 'PK', name: 'Pakistan', code: 'PKR', symbol: '₨', flag: '🇵🇰' },
  { id: 'US', name: 'USA', code: 'USD', symbol: '$', flag: '🇺🇸' },
  { id: 'GB', name: 'UK', code: 'GBP', symbol: '£', flag: '🇬🇧' },
];

// Status / Category of Taxpayers for different countries
const COUNTRY_STATUSES: Record<string, { label: string; value: string; exemption: number }[]> = {
  BD: [
    { label: 'Male', value: 'MALE', exemption: 350000 },
    { label: 'Female / Senior (65+)', value: 'FEMALE_SENIOR', exemption: 400000 },
    { label: 'Disabled Person', value: 'DISABLED', exemption: 475000 },
    { label: 'Freedom Fighter', value: 'FREEDOM_FIGHTER', exemption: 500000 },
  ],
  IN: [
    { label: 'Individual / Salaried (<60)', value: 'INDIVIDUAL', exemption: 300000 },
    { label: 'Senior Citizen (60-80)', value: 'SENIOR', exemption: 300000 },
    { label: 'Super Senior (80+)', value: 'SUPER_SENIOR', exemption: 300000 },
  ],
  PK: [
    { label: 'Salaried Individual', value: 'SALARIED', exemption: 600000 },
    { label: 'Non-Salaried Person', value: 'NON_SALARIED', exemption: 600000 },
  ],
  US: [
    { label: 'Single Filer', value: 'SINGLE', exemption: 14600 },
    { label: 'Married Joint Filer', value: 'MARRIED_JOINT', exemption: 29200 },
    { label: 'Head of Household', value: 'HEAD_HOUSEHOLD', exemption: 21900 },
  ],
  GB: [
    { label: 'Standard Personal Allowance', value: 'STANDARD', exemption: 12570 },
    { label: 'Blind Person\'s Allowance', value: 'BLIND', exemption: 15440 },
  ]
};

// Slabs for tax calculation for different countries
const COUNTRY_SLABS: Record<string, { limit: number; rate: number }[]> = {
  BD: [
    { limit: 100000, rate: 5 },
    { limit: 400000, rate: 10 },
    { limit: 500000, rate: 15 },
    { limit: 500000, rate: 20 },
    { limit: 2000000, rate: 25 },
    { limit: Infinity, rate: 30 },
  ],
  IN: [
    { limit: 300000, rate: 5 },     // 3L-6L
    { limit: 300000, rate: 10 },    // 6L-9L
    { limit: 300000, rate: 15 },    // 9L-12L
    { limit: 300000, rate: 20 },    // 12L-15L
    { limit: Infinity, rate: 30 },  // 15L+
  ],
  PK: [
    { limit: 600000, rate: 2.5 },   // 600k-1.2m
    { limit: 1200000, rate: 12.5 }, // 1.2m-2.4m
    { limit: 1200000, rate: 22.5 }, // 2.4m-3.6m
    { limit: 2400000, rate: 27.5 }, // 3.6m-6.0m
    { limit: Infinity, rate: 35 },  // 6.0m+
  ],
  US: [
    { limit: 11600, rate: 10 },
    { limit: 35550, rate: 12 },
    { limit: 53425, rate: 22 },
    { limit: 91150, rate: 24 },
    { limit: 52275, rate: 32 },
    { limit: 365400, rate: 35 },
    { limit: Infinity, rate: 37 },
  ],
  GB: [
    { limit: 37700, rate: 20 },
    { limit: 74870, rate: 40 },
    { limit: Infinity, rate: 45 },
  ]
};

// SVG-like Pure CSS flag component for beautiful rendering
function CountryFlag({ countryId, className }: { countryId: string; className?: string }) {
  if (countryId === 'BD') {
    return (
      <div className={cn("w-6 h-4 bg-[#006a4e] rounded-sm relative overflow-hidden shadow-sm flex items-center justify-center shrink-0", className)}>
        <div className="w-2.5 h-2.5 bg-[#f42a41] rounded-full absolute" />
      </div>
    );
  }
  if (countryId === 'IN') {
    return (
      <div className={cn("w-6 h-4 flex flex-col rounded-sm overflow-hidden shadow-sm relative shrink-0", className)}>
        <div className="flex-1 bg-[#ff9933]" />
        <div className="flex-1 bg-white flex items-center justify-center relative">
          <div className="w-1.5 h-1.5 border border-blue-800 rounded-full" />
        </div>
        <div className="flex-1 bg-[#138808]" />
      </div>
    );
  }
  if (countryId === 'PK') {
    return (
      <div className={cn("w-6 h-4 bg-[#115c30] rounded-sm relative overflow-hidden shadow-sm flex items-center shrink-0", className)}>
        <div className="w-1.5 h-full bg-white" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-white relative">
            <div className="w-1.5 h-1.5 rounded-full bg-[#115c30] absolute left-0.5" />
          </div>
        </div>
      </div>
    );
  }
  if (countryId === 'US') {
    return (
      <div className={cn("w-6 h-4 bg-[#b22234] rounded-sm relative overflow-hidden shadow-sm flex flex-col justify-between py-px shrink-0", className)}>
        <div className="h-0.5 bg-white w-full" />
        <div className="h-0.5 bg-white w-full" />
        <div className="h-0.5 bg-white w-full" />
        <div className="absolute top-0 left-0 w-2.5 h-2 bg-[#3c3b6e] flex items-center justify-center">
          <span className="text-[4px] text-white font-bold leading-none scale-75">*</span>
        </div>
      </div>
    );
  }
  if (countryId === 'GB') {
    return (
      <div className={cn("w-6 h-4 bg-[#00247d] rounded-sm relative overflow-hidden shadow-sm flex items-center justify-center shrink-0", className)}>
        <div className="absolute w-full h-0.5 bg-white" />
        <div className="absolute h-full w-0.5 bg-white" />
        <div className="absolute w-full h-0.5 bg-[#cf142b] scale-y-50" />
        <div className="absolute h-full w-0.5 bg-[#cf142b] scale-x-50" />
      </div>
    );
  }
  return <div className="w-6 h-4 bg-surface-300 rounded-sm shrink-0" />;
}

// Separate helper for computing comparative tax
const calculateTaxForCountry = (countryId: string, grossIncome: number, investmentsTotal: number) => {
  const slabs = COUNTRY_SLABS[countryId] || [];
  const statuses = COUNTRY_STATUSES[countryId] || [];
  const firstStatus = statuses[0];
  const exemptionLimit = firstStatus ? firstStatus.exemption : 300000;

  let exempted = 0;
  let standardDeduction = 0;

  if (countryId === 'BD') {
    exempted = Math.min(grossIncome / 3, 450000);
  } else if (countryId === 'IN') {
    standardDeduction = 75000;
  } else if (countryId === 'US') {
    standardDeduction = 14600;
  } else if (countryId === 'GB') {
    standardDeduction = 12570;
  }

  const taxable = Math.max(0, grossIncome - exempted - standardDeduction);
  let tempTaxable = taxable;
  let taxPayable = 0;

  // Exempt slab
  const exemptAmount = Math.min(tempTaxable, exemptionLimit);
  tempTaxable -= exemptAmount;

  // Next slabs
  for (const slab of slabs) {
    if (tempTaxable <= 0) break;
    const amountInSlab = Math.min(tempTaxable, slab.limit);
    taxPayable += (amountInSlab * slab.rate) / 100;
    tempTaxable -= amountInSlab;
  }

  // Rebate if BD
  let rebate = 0;
  if (countryId === 'BD') {
    rebate = Math.min(taxable * 0.03, investmentsTotal * 0.15, 1000000);
  }
  let netTax = Math.max(0, taxPayable - rebate);

  // Minimum tax if BD
  if (countryId === 'BD' && netTax > 0 && netTax < 5000) {
    netTax = 5000;
  }

  // Surcharge & Cess
  let surcharge = 0;
  if (countryId === 'BD' && grossIncome > 4000000) {
    surcharge = netTax * 0.10;
  } else if (countryId === 'IN' && grossIncome > 5000000) {
    surcharge = netTax * 0.10;
  }

  let cess = 0;
  if (countryId === 'BD' || countryId === 'IN') {
    cess = (netTax + surcharge) * 0.04;
  }

  return netTax + surcharge + cess;
};

interface InvestmentState {
  savingsCertificate: string;
  lifeInsurance: string;
  dps: string;
  shareMarket: string;
  rpf: string;
  others: string;
}

export function TaxCalculator() {
  const { settings, taxReminders, addTaxReminder, updateTaxReminder, deleteTaxReminder, updateSettings, addToast } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Multi-Country Setup States
    const [selectedCountryId, setSelectedCountryId] = useState<string>(() => {
    const currencyToCountryMap: Record<string, string> = {
      'BDT': 'BD',
      'INR': 'IN',
      'PKR': 'PK',
      'USD': 'US',
      'GBP': 'GB',
    };
    return currencyToCountryMap[settings.currency || 'USD'] || 'BD';
  });
  const [statusValue, setStatusValue] = useState<string>('MALE');
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState('2026-27');
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);



  const handleCountryChange = (countryId: string) => {
    setSelectedCountryId(countryId);
  };

  // Basic State
  const [step, setStep] = useState(1);
  const [incomeType, setIncomeType] = useState<'salary' | 'business' | 'rental' | 'other'>('salary');
  
  // Income Sources
  const [grossSalary, setGrossSalary] = useState<string>('');
  const [otherIncome, setOtherIncome] = useState<string>('');
  const [houseIncome, setHouseIncome] = useState<string>('');
  const [sourceTax, setSourceTax] = useState<string>('');
  
  // Delete Reminder State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [reminderToDelete, setReminderToDelete] = useState<string | null>(null);

  // Investment State
  const [investments, setInvestments] = useState<InvestmentState>({
    savingsCertificate: '',
    lifeInsurance: '',
    dps: '',
    shareMarket: '',
    rpf: '',
    others: ''
  });

  // Reminder State
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [newReminder, setNewReminder] = useState({ title: '', dueDate: '', amount: '' });

  // Reset category state when country changes
  useEffect(() => {
    const statuses = COUNTRY_STATUSES[selectedCountryId] || [];
    if (statuses.length > 0) {
      setStatusValue(statuses[0].value);
    }
  }, [selectedCountryId]);

  const upcomingReminders = useMemo(() => {
     if (!taxReminders) return [];
     const now = new Date();
     const sevenDaysFromNow = new Date();
     sevenDaysFromNow.setDate(now.getDate() + 7);
     
     return taxReminders.filter(r => {
        if (r.isPaid) return false;
        const due = new Date(r.dueDate);
        return due >= now && due <= sevenDaysFromNow;
     });
  }, [taxReminders]);

  // Derived Calculations
  const calculations = useMemo(() => {
    const salary = parseFloat(grossSalary) || 0;
    const other = parseFloat(otherIncome) || 0;
    const house = parseFloat(houseIncome) || 0;
    const totalGross = salary + other + house;

    const sTax = parseFloat(sourceTax) || 0;
    
    // Actual Investment Calculation (Applying caps: 5L for Savings Cert, 1.2L for DPS)
    const scVal = Math.min(parseFloat(investments.savingsCertificate) || 0, 500000);
    const dpsVal = Math.min(parseFloat(investments.dps) || 0, 120000);
    const actualInvestment = scVal + dpsVal + (parseFloat(investments.lifeInsurance) || 0) + 
                             (parseFloat(investments.shareMarket) || 0) + (parseFloat(investments.rpf) || 0) + 
                             (parseFloat(investments.others) || 0);

    const statuses = COUNTRY_STATUSES[selectedCountryId] || [];
    const statusObj = statuses.find(s => s.value === statusValue) || statuses[0];
    const exemptionLimit = statusObj ? statusObj.exemption : 350000;

    let exemptedIncome = 0;
    let standardDeduction = 0;

    if (selectedCountryId === 'BD') {
      exemptedIncome = Math.min(totalGross / 3, 450000);
    } else if (selectedCountryId === 'IN') {
      standardDeduction = 75000;
    } else if (selectedCountryId === 'US') {
      standardDeduction = 14600;
    } else if (selectedCountryId === 'GB') {
      standardDeduction = 12570;
    }

    const taxableIncome = Math.max(0, totalGross - exemptedIncome - standardDeduction);
    
    let tempTaxable = taxableIncome;
    let totalTaxPayable = 0;
    const slabBreakdown: { label: string; tax: number; amount: number; rate: number; limit: number }[] = [];

    // First Slab (0%)
    const amountInFirst = Math.min(tempTaxable, exemptionLimit);
    slabBreakdown.push({ label: 'Basic Exemption', tax: 0, amount: amountInFirst, rate: 0, limit: exemptionLimit });
    tempTaxable -= amountInFirst;

    // Remaining Slabs
    const slabs = COUNTRY_SLABS[selectedCountryId] || [];
    for (const slab of slabs) {
      if (tempTaxable <= 0) break;
      const amountInSlab = Math.min(tempTaxable, slab.limit);
      const taxInSlab = (amountInSlab * slab.rate) / 100;
      totalTaxPayable += taxInSlab;
      slabBreakdown.push({ 
        label: slab.limit === Infinity ? 'Higher Slabs' : `Next ${slab.limit.toLocaleString()}`, 
        tax: taxInSlab, 
        amount: amountInSlab, 
        rate: slab.rate,
        limit: slab.limit
      });
      tempTaxable -= amountInSlab;
    }

    // Tax Rebate (Bangladesh only)
    let rebate = 0;
    if (selectedCountryId === 'BD') {
      rebate = Math.min(
        taxableIncome * 0.03,
        actualInvestment * 0.15,
        1000000
      );
    }

    // Net Tax
    let netTaxPayable = Math.max(0, totalTaxPayable - rebate);
    
    // Bangladesh minimum tax condition
    if (selectedCountryId === 'BD' && netTaxPayable > 0 && netTaxPayable < 5000) {
      netTaxPayable = 5000;
    }

    // Surcharge (10% if income > threshold)
    let surcharge = 0;
    if (selectedCountryId === 'BD' && totalGross > 4000000) {
      surcharge = netTaxPayable * 0.10;
    } else if (selectedCountryId === 'IN' && totalGross > 5000000) {
      surcharge = netTaxPayable * 0.10;
    }

    // Cess (4% for Bangladesh & India)
    let cess = 0;
    if (selectedCountryId === 'BD' || selectedCountryId === 'IN') {
      cess = (netTaxPayable + surcharge) * 0.04;
    }

    const totalTaxPlusSurcharges = netTaxPayable + surcharge + cess;
    const finalTaxWithReturn = Math.max(0, totalTaxPlusSurcharges - sTax);
    const monthlyTds = finalTaxWithReturn / 12;

    return {
      salary,
      other,
      house,
      totalGross,
      exemptedIncome,
      standardDeduction,
      taxableIncome,
      actualInvestment,
      totalTaxPayable,
      rebate,
      netTaxPayable,
      surcharge,
      cess,
      totalTaxPlusSurcharges,
      finalTaxWithReturn,
      monthlyTds,
      slabBreakdown
    };
  }, [grossSalary, otherIncome, houseIncome, sourceTax, selectedCountryId, statusValue, investments]);

  // Country Currency Configuration Helper
  const countryConfig = useMemo(() => {
    return COUNTRIES.find(c => c.id === selectedCountryId) || COUNTRIES[0];
  }, [selectedCountryId]);

  // Comparative Chart Data
  const comparativeChartData = useMemo(() => {
    return COUNTRIES.map(c => {
      const taxPayable = calculateTaxForCountry(c.id, calculations.totalGross, calculations.actualInvestment);
      return {
        id: c.id,
        name: c.name,
        code: c.code,
        tax: Math.round(taxPayable),
        symbol: c.symbol
      };
    });
  }, [calculations.totalGross, calculations.actualInvestment]);

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text('Tax Calculation Report', 14, 20);
      
      const detailsData = [
        ['Total Gross Salary', formatPdfCurrency(calculations.totalGross, countryConfig.code)],
        ['Total Investment', formatPdfCurrency(calculations.actualInvestment, countryConfig.code)],
        ['Taxable Income', formatPdfCurrency(calculations.taxableIncome, countryConfig.code)],
        ['Gross Tax', formatPdfCurrency(calculations.totalTaxPayable, countryConfig.code)],
        ['Investment Rebate', formatPdfCurrency(calculations.rebate, countryConfig.code)],
        ['Net Tax Payable', formatPdfCurrency(calculations.netTaxPayable, countryConfig.code)],
      ];

      autoTable(doc, {
        startY: 30,
        head: [['Metric', 'Amount']],
        body: detailsData,
        theme: 'striped',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [124, 77, 255] }
      });

      doc.save(`tax_report_${countryConfig.code}_${new Date().getTime()}.pdf`);
      addToast?.('PDF Statement Downloaded Successfully!', 'success');
    } catch (error) {
      console.error('PDF generation error:', error);
      addToast?.('Failed to generate PDF', 'error');
    }
  };

  const handleShareLink = async () => {
    try {
      // In a real app, you might save state to backend and generate a shortlink
      // For now, we copy the current URL to clipboard
      await navigator.clipboard.writeText(window.location.href);
      addToast?.('Shareable link copied to clipboard!', 'success');
    } catch (err) {
      console.error('Failed to copy text: ', err);
      addToast?.('Failed to copy link', 'error');
    }
  };

  return (
    <div id="tax-calculator-view" className="max-w-6xl mx-auto font-sans pb-24 md:pb-8 pt-4 px-4 bg-surface-50 dark:bg-surface-900 min-h-screen">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Step-by-Step interactive Wizard (Responsive Span) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-surface-100 dark:bg-surface-800 p-4 sm:p-5 rounded-2xl border border-surface-300 dark:border-surface-700 shadow-sm space-y-4 bg-white dark:bg-surface-900">
            
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 dark:border-surface-800 pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#7C4DFF] bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20 px-2.5 py-0.5 rounded-full border border-[#7C4DFF]/15">Tax & Revenue Suite</span>
                </div>
                <h2 className="text-2xl font-black text-surface-900 dark:text-white tracking-tight">Global Tax Planner</h2>
                <p className="text-xs font-semibold text-surface-450">Multi-country compliant accurate estimations</p>
              </div>

              {/* Country Selection & Alerts Panel */}
              <div className="flex items-center gap-2.5 self-start sm:self-center">
                <button 
                  onClick={() => setIsReminderModalOpen(true)} 
                  className="relative w-11 h-11 rounded-xl bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 hover:bg-surface-100 dark:bg-surface-800 dark:hover:bg-surface-700 flex items-center justify-center transition-colors cursor-pointer"
                  title="Tax Reminders"
                >
                  <Bell size={18} className="text-surface-800 dark:text-surface-200" />
                  {upcomingReminders.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-danger text-white text-[9px] font-black rounded-full border-2 border-white flex items-center justify-center animate-pulse">
                      {upcomingReminders.length}
                    </span>
                  )}
                </button>

                {/* Country Selector Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      setIsCountryDropdownOpen(!isCountryDropdownOpen);
                      setIsYearDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl hover:bg-surface-100 dark:bg-surface-800 dark:hover:bg-surface-700 transition-all cursor-pointer shadow-sm text-xs font-bold"
                  >
                    <CountryFlag countryId={selectedCountryId} />
                    <span className="text-surface-800 dark:text-surface-100 font-extrabold">{countryConfig.name}</span>
                    <ChevronDown size={14} className="text-surface-400" />
                  </button>

                  <AnimatePresence>
                    {isCountryDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-surface-200 dark:divide-surface-700">
                        {COUNTRIES.map((c) => (
                          <button 
                             key={c.id}
                             onClick={() => {
                               handleCountryChange(c.id);
                               setIsCountryDropdownOpen(false);
                             }}
                             className={cn(
                               "w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-surface-50 dark:bg-surface-800 dark:hover:bg-surface-700 cursor-pointer transition-colors text-left",
                               selectedCountryId === c.id ? "bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 text-[#7C4DFF]" : ""
                             )}
                          >
                             <div className="flex items-center gap-2.5">
                                <CountryFlag countryId={c.id} />
                                <span className="text-xs font-extrabold text-surface-900 dark:text-white">{c.name}</span>
                             </div>
                             <span className="text-[10px] font-black text-surface-400">{c.code}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Stepper Header (Highly responsive, fluid) */}
            <div className="bg-surface-50/50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-200 dark:border-surface-800">
              <div className="flex items-center justify-between relative max-w-lg mx-auto">
                <div className="absolute left-0 top-4 w-full h-0.5 bg-surface-200 -z-10" />
                <div className="absolute left-0 top-4 h-0.5 bg-[#7C4DFF] -z-10 transition-all duration-300" style={{ width: `${((step - 1) / 3) * 100}%` }} />
                
                {[
                  { s: 1, label: 'Income' },
                  { s: 2, label: 'Deductions' },
                  { s: 3, label: 'Result' },
                  { s: 4, label: 'Summary' }
                ].map((item) => (
                  <button 
                    key={item.s}
                    onClick={() => setStep(item.s)}
                    className="flex flex-col items-center gap-1.5 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <div className={cn(
                      "w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-black transition-all shadow-sm border-2",
                      step === item.s 
                        ? "bg-[#7C4DFF] text-white border-[#7C4DFF] scale-110" 
                        : step > item.s 
                          ? "bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20 text-[#7C4DFF] border-[#7C4DFF]/20" 
                          : "bg-white dark:bg-surface-800 text-surface-400 border-surface-300 dark:border-surface-700"
                    )}>
                      {item.s}
                    </div>
                    <span className={cn("text-[9px] font-black tracking-wider uppercase", step >= item.s ? "text-[#7C4DFF]" : "text-surface-450")}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step Content Wrapper */}
            <div className="min-h-[300px]">
              
              {/* STEP 1: Income Details */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-black text-[#7C4DFF] flex items-center gap-2">
                      <Receipt size={18} /> 1. Income Configuration
                    </h3>
                    <p className="text-xs text-surface-700 dark:text-surface-400 font-semibold mt-0.5">Define your global tax bracket status and income categories</p>
                  </div>

                  {/* Financial Year Selector & Category Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 relative">
                      <label className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest">Assessment Year</label>
                      <button 
                        onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                        className="w-full flex items-center justify-between p-3.5 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl hover:border-surface-400 dark:hover:border-surface-500 transition-all cursor-pointer shadow-sm text-xs font-bold"
                      >
                        <div className="flex items-center gap-2 text-surface-800 dark:text-surface-100">
                          <Calendar size={15} className="text-surface-450" />
                          <span>FY {selectedYear}</span>
                        </div>
                        <ChevronDown size={14} className="text-surface-400" />
                      </button>

                      <AnimatePresence>
                        {isYearDropdownOpen && (
                          <div className="absolute left-0 right-0 mt-1 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-surface-200 dark:divide-surface-700">
                            {YEARS.map((y) => (
                              <button 
                                key={y.value}
                                onClick={() => {
                                  setSelectedYear(y.value);
                                  setIsYearDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full text-left px-4 py-2.5 hover:bg-surface-50 dark:bg-surface-800 dark:hover:bg-surface-700 text-xs font-bold block",
                                  selectedYear === y.value ? "bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 text-[#7C4DFF]" : ""
                                )}
                              >
                                {y.label} <span className="text-[10px] font-medium text-surface-400">{y.desc}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest">Taxpayer Status</label>
                      <div className="relative">
                        <select 
                          value={statusValue} 
                          onChange={(e) => setStatusValue(e.target.value)}
                          className="w-full p-3.5 bg-white dark:bg-surface-800 text-surface-900 dark:text-white dark:text-white border border-surface-300 dark:border-surface-600 rounded-xl hover:border-surface-400 dark:hover:border-surface-500 transition-all cursor-pointer shadow-sm text-xs font-bold outline-none appearance-none pr-8"
                        >
                          {(COUNTRY_STATUSES[selectedCountryId] || []).map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label} (Exempt: {countryConfig.symbol}{st.exemption.toLocaleString()})
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Active Income Source Tabs (Slick UI) */}
                  <div className="space-y-2.5">
                    <label className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest">Primary Source Highlight</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { type: 'salary', label: 'Salary', icon: Briefcase },
                        { type: 'business', label: 'Business', icon: Building },
                        { type: 'rental', label: 'Rental', icon: Home },
                        { type: 'other', label: 'Other', icon: Calculator },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.type}
                            type="button"
                            onClick={() => setIncomeType(tab.type as any)}
                            className={cn(
                              "p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer",
                              incomeType === tab.type 
                                ? "border-[#7C4DFF] bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 text-[#7C4DFF] shadow-sm font-black scale-[1.01]" 
                                : "border-surface-300 dark:border-surface-700 bg-white hover:bg-surface-50 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300"
                            )}
                          >
                            <Icon size={16} />
                            <span className="text-[10px] font-black uppercase tracking-wider">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-surface-800 dark:text-surface-200">
                        {incomeType === 'salary' ? 'Annual Gross Salary' : 
                         incomeType === 'business' ? 'Annual Business Income' : 
                         incomeType === 'rental' ? 'Annual Rental Income' : 'Annual Main Income'} ({countryConfig.code})
                      </label>
                      <div className="relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-surface-800 dark:text-surface-100 transition-colors group-focus-within:text-[#7C4DFF]">
                          {countryConfig.symbol}
                        </span>
                        <input 
                          type="number" 
                          value={grossSalary} 
                          onChange={(e) => setGrossSalary(e.target.value)}
                          className="w-full pl-9 pr-4 py-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl text-sm font-bold text-surface-900 dark:text-white focus:border-[#7C4DFF] focus:ring-4 focus:ring-[#7C4DFF]/10 outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                          placeholder="e.g. 720,000"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-surface-800 dark:text-surface-200">Other Secondary Income ({countryConfig.code})</label>
                      <div className="relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-surface-800 dark:text-surface-100">
                          {countryConfig.symbol}
                        </span>
                        <input 
                          type="number" 
                          value={otherIncome} 
                          onChange={(e) => setOtherIncome(e.target.value)}
                          className="w-full pl-9 pr-4 py-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl text-sm font-bold text-surface-900 dark:text-white focus:border-[#7C4DFF] focus:ring-4 focus:ring-[#7C4DFF]/10 outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-surface-800 dark:text-surface-200">House Property / Rent ({countryConfig.code})</label>
                      <div className="relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-surface-800 dark:text-surface-100">
                          {countryConfig.symbol}
                        </span>
                        <input 
                          type="number" 
                          value={houseIncome} 
                          onChange={(e) => setHouseIncome(e.target.value)}
                          className="w-full pl-9 pr-4 py-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl text-sm font-bold text-surface-900 dark:text-white focus:border-[#7C4DFF] focus:ring-4 focus:ring-[#7C4DFF]/10 outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-surface-800 dark:text-surface-200">Source Tax Deducted / AIT / TDS ({countryConfig.code})</label>
                      <div className="relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-surface-800 dark:text-surface-100">
                          {countryConfig.symbol}
                        </span>
                        <input 
                          type="number" 
                          value={sourceTax} 
                          onChange={(e) => setSourceTax(e.target.value)}
                          className="w-full pl-9 pr-4 py-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-xl text-sm font-bold text-surface-900 dark:text-white focus:border-[#7C4DFF] focus:ring-4 focus:ring-[#7C4DFF]/10 outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Summary Micro Bar Info */}
                  {calculations.totalGross > 0 && (
                    <div className="bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 border border-[#7C4DFF]/10 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#7C4DFF]">Consolidated Base</span>
                        <p className="text-sm font-bold text-surface-800 dark:text-surface-100">Total Gross Computed: <span className="text-[#7C4DFF] font-black">{countryConfig.symbol}{calculations.totalGross.toLocaleString()}</span></p>
                      </div>
                      <Sparkles size={20} className="text-[#7C4DFF] shrink-0" />
                    </div>
                  )}

                  {/* Nav Actions */}
                  <div className="flex justify-end pt-3">
                    <button 
                      onClick={() => setStep(2)}
                      className="px-6 py-3.5 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 cursor-pointer active:scale-98"
                    >
                      Next: Deductions <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Deductions & Allowable Investment */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-black text-[#7C4DFF] flex items-center gap-2">
                      <Percent size={18} /> 2. Tax Deductions & Investments
                    </h3>
                    <p className="text-xs text-surface-700 dark:text-surface-400 font-semibold mt-0.5">Record rebates & savings to optimize tax liabilities</p>
                  </div>

                  {selectedCountryId !== 'BD' ? (
                    <div className="bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-2xl p-6 text-center space-y-3">
                      <div className="w-12 h-12 bg-[#7C4DFF]/15 text-[#7C4DFF] rounded-full flex items-center justify-center mx-auto">
                        <Info size={22} />
                      </div>
                      <div className="max-w-md mx-auto space-y-1">
                        <h4 className="text-sm font-bold text-surface-900 dark:text-white">Standard Deduction Applied</h4>
                        <p className="text-xs text-surface-700 dark:text-surface-400 leading-relaxed">
                          For {countryConfig.name}, standard deductions of <span className="font-extrabold text-[#7C4DFF]">{countryConfig.symbol}{calculations.standardDeduction.toLocaleString()}</span> are automatically applied as per local statutes. Individual investment sliders are specific to Bangladesh (Section 6).
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <InvestmentInput 
                        label="Savings Certificate"
                        value={investments.savingsCertificate}
                        onChange={(val) => setInvestments(p => ({ ...p, savingsCertificate: val }))}
                        cap="Cap: ৳ 500,000"
                        max={500000}
                        symbol={countryConfig.symbol}
                      />
                      <InvestmentInput 
                        label="Deposit Pension (DPS)"
                        value={investments.dps}
                        onChange={(val) => setInvestments(p => ({ ...p, dps: val }))}
                        cap="Cap: ৳ 120,000"
                        max={120000}
                        symbol={countryConfig.symbol}
                      />
                      <InvestmentInput 
                        label="Life Insurance Premium"
                        value={investments.lifeInsurance}
                        onChange={(val) => setInvestments(p => ({ ...p, lifeInsurance: val }))}
                        max={300000}
                        symbol={countryConfig.symbol}
                      />
                      <InvestmentInput 
                        label="Share Market / Stocks"
                        value={investments.shareMarket}
                        onChange={(val) => setInvestments(p => ({ ...p, shareMarket: val }))}
                        max={500000}
                        symbol={countryConfig.symbol}
                      />
                    </div>
                  )}

                  {/* Summary Badge for investments */}
                  {selectedCountryId === 'BD' && calculations.actualInvestment > 0 && (
                    <div className="bg-[#10B981]/5 dark:bg-[#10B981]/10 border border-[#10B981]/15 dark:border-[#10B981]/30 rounded-xl p-4 flex justify-between items-center text-xs">
                      <span className="font-bold text-surface-700 dark:text-surface-300">Total Eligible Investment:</span>
                      <span className="font-black text-success text-sm">{countryConfig.symbol}{calculations.actualInvestment.toLocaleString()}</span>
                    </div>
                  )}

                  {/* Nav Actions */}
                  <div className="flex justify-between pt-3">
                    <button 
                      onClick={() => setStep(1)}
                      className="px-5 py-3.5 bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
                    >
                      Back
                    </button>
                    <button 
                      onClick={() => setStep(3)}
                      className="px-6 py-3.5 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 cursor-pointer active:scale-98"
                    >
                      Calculate Tax <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Tax Result Dashboard */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-black text-success flex items-center gap-2">
                      <ShieldCheck size={18} /> 3. Tax Result Analysis
                    </h3>
                    <p className="text-xs text-surface-700 dark:text-surface-400 font-semibold mt-0.5">Analysis and net tax liabilities after relief parameters</p>
                  </div>

                  {/* Big Green Outcome Card */}
                  <div className="bg-gradient-to-br from-[#10B981] to-[#059669] rounded-2xl p-6 text-white relative overflow-hidden shadow-lg shadow-success/15">
                    <div className="relative z-10 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/80">Estimated Tax Liability</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-black tabular-nums">
                          {countryConfig.symbol}{calculations.finalTaxWithReturn.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                        </span>
                        <span className="text-sm font-bold opacity-85">{countryConfig.code}</span>
                      </div>
                      <p className="text-[10px] font-semibold opacity-75">
                        Year: FY {selectedYear} • {countryConfig.name} compliant rules
                      </p>
                    </div>
                    
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none hidden sm:block">
                      <Calculator size={100} strokeWidth={1} />
                    </div>
                  </div>

                  {/* Micro Summary Panel */}
                  <div className="grid grid-cols-3 gap-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-2xl p-4 text-center">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black uppercase tracking-widest text-surface-450">Gross Base</span>
                      <p className="text-xs font-black text-surface-800 dark:text-surface-100">{countryConfig.symbol}{calculations.totalGross.toLocaleString()}</p>
                    </div>
                    <div className="space-y-1 border-x border-surface-300 dark:border-surface-700">
                      <span className="text-[9px] font-black uppercase tracking-widest text-surface-450">Investments</span>
                      <p className="text-xs font-black text-surface-800 dark:text-surface-100">{countryConfig.symbol}{calculations.actualInvestment.toLocaleString()}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black uppercase tracking-widest text-surface-450">Taxable Net</span>
                      <p className="text-xs font-black text-surface-800 dark:text-surface-100">{countryConfig.symbol}{calculations.taxableIncome.toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Bracket Info & Warning alerts */}
                  <div className="bg-blue-50 border border-blue-150 rounded-2xl p-4 flex gap-3.5 items-start">
                    <div className="p-2 bg-blue-100 text-blue-700 rounded-xl shrink-0">
                      <PieChart size={18} />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-black text-blue-900 uppercase tracking-wider">Tax Bracket Bracket</h4>
                      <p className="text-xs font-bold text-blue-850 leading-relaxed">
                        Your income places you in the <span className="font-extrabold text-blue-700">{calculations.taxableIncome > 0 ? Math.max(0, ...calculations.slabBreakdown.filter(s => s.amount > 0).map(s => s.rate)) : 0}%</span> marginal tax bracket as per current assessment parameters.
                      </p>
                    </div>
                  </div>

                  {/* Standard details */}
                  <div className="bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-2xl p-4 space-y-2.5 text-xs text-surface-700 dark:text-surface-300 font-bold">
                    <div className="flex justify-between">
                      <span>Base Income Tax:</span>
                      <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.netTaxPayable.toLocaleString()}</span>
                    </div>
                    {calculations.surcharge > 0 && (
                      <div className="flex justify-between">
                        <span>Surcharge (High Income Wealth):</span>
                        <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.surcharge.toLocaleString()}</span>
                      </div>
                    )}
                    {calculations.cess > 0 && (
                      <div className="flex justify-between">
                        <span>Health & Education Cess (4%):</span>
                        <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.cess.toLocaleString()}</span>
                      </div>
                    )}
                    {parseFloat(sourceTax) > 0 && (
                      <div className="flex justify-between text-success">
                        <span>Source Tax (TDS) Credit:</span>
                        <span>- {countryConfig.symbol}{parseFloat(sourceTax).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Nav Actions */}
                  <div className="flex justify-between pt-3">
                    <button 
                      onClick={() => setStep(2)}
                      className="px-5 py-3.5 bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
                    >
                      Back
                    </button>
                    <button 
                      onClick={() => setStep(4)}
                      className="px-6 py-3.5 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 cursor-pointer active:scale-98"
                    >
                      Full Report Summary <FileText size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: Full Report Summary & Comparative Matrix */}
              {step === 4 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-black text-[#7C4DFF] flex items-center gap-2">
                      <FileText size={18} /> 4. Consolidated Summary Report
                    </h3>
                    <p className="text-xs text-surface-700 dark:text-surface-400 font-semibold mt-0.5">Download, export, and benchmark with global indicators</p>
                  </div>

                  {/* Breakdown Table */}
                  <div className="space-y-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 p-5 rounded-2xl shadow-sm">
                    <h4 className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest">Tax Ledger Details</h4>
                    
                    <div className="space-y-2.5 text-xs text-surface-700 dark:text-surface-300 font-bold divide-y divide-surface-200 dark:divide-surface-700">
                      <div className="flex justify-between items-center py-2">
                        <span>Gross Salary Base</span>
                        <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.salary.toLocaleString()}</span>
                      </div>
                      {calculations.other > 0 && (
                        <div className="flex justify-between items-center py-2">
                          <span>Secondary Income</span>
                          <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.other.toLocaleString()}</span>
                        </div>
                      )}
                      {calculations.house > 0 && (
                        <div className="flex justify-between items-center py-2">
                          <span>Rental Income Assets</span>
                          <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.house.toLocaleString()}</span>
                        </div>
                      )}
                      {calculations.exemptedIncome > 0 && (
                        <div className="flex justify-between items-center py-2 text-success">
                          <span>Exempted Salary Segment</span>
                          <span>- {countryConfig.symbol}{calculations.exemptedIncome.toLocaleString()}</span>
                        </div>
                      )}
                      {calculations.standardDeduction > 0 && (
                        <div className="flex justify-between items-center py-2 text-success">
                          <span>Standard Statutory Deduction</span>
                          <span>- {countryConfig.symbol}{calculations.standardDeduction.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-2 font-black text-surface-800 dark:text-surface-100">
                        <span>Net Taxable Income</span>
                        <span>{countryConfig.symbol}{calculations.taxableIncome.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center py-2">
                        <span>Income Tax Slab Base</span>
                        <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.netTaxPayable.toLocaleString()}</span>
                      </div>
                      {calculations.cess > 0 && (
                        <div className="flex justify-between items-center py-2">
                          <span>Statutory Surcharges & Cess</span>
                          <span className="text-surface-900 dark:text-white font-black">{countryConfig.symbol}{calculations.cess.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-2.5 text-sm font-black text-success border-t-2 border-dashed border-surface-300 dark:border-surface-700">
                        <span>Net Final Tax Payable</span>
                        <span>{countryConfig.symbol}{calculations.finalTaxWithReturn.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Comparative Matrix (Recharts) */}
                  <div className="space-y-3 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 p-5 rounded-2xl shadow-sm">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest">Global Comparison Chart</h4>
                      <span className="text-[9.5px] font-black text-success bg-success/10 px-2 py-0.5 rounded uppercase">Compliant Index</span>
                    </div>
                    <p className="text-[11px] text-surface-450 font-semibold -mt-1.5">How your income gets taxed comparatively across countries (Equivalent currency values):</p>
                    
                    <div className="h-56 w-full pt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={comparativeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                          <XAxis dataKey="code" tickLine={false} axisLine={false} style={{ fontSize: 10, fontWeight: 700 }} />
                          <YAxis tickLine={false} axisLine={false} style={{ fontSize: 9 }} />
                          <Tooltip 
                            formatter={(value: any) => [`${value.toLocaleString()}`, 'Total Tax']}
                            contentStyle={{ fontSize: '11px', borderRadius: '12px', border: '1px solid #e0e0e0', fontWeight: 'bold' }}
                          />
                          <Bar dataKey="tax" radius={[6, 6, 0, 0]}>
                            {comparativeChartData.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={entry.code === countryConfig.code ? '#7C4DFF' : '#E0E0E0'} 
                                onClick={() => handleCountryChange(entry.id)}
                                className="cursor-pointer hover:opacity-85 transition-opacity"
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 text-center pt-2">
                      {comparativeChartData.map((item) => (
                        <button
                          key={item.code}
                          onClick={() => handleCountryChange(item.id)}
                          className={cn(
                            "p-2 rounded-lg border transition-all cursor-pointer",
                            selectedCountryId === item.id 
                              ? "border-[#7C4DFF] bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 text-[#7C4DFF]" 
                              : "border-surface-200 dark:border-surface-700 bg-white hover:bg-surface-50 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-400"
                          )}
                        >
                          <span className="block text-[10px] font-black">{item.code}</span>
                          <span className="block text-[9px] font-black mt-0.5 truncate">{item.symbol} {item.tax.toLocaleString()}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Actions & Disclaimer */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button 
                      onClick={handleExportPDF}
                      className="flex-1 py-3.5 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 hover:border-[#7C4DFF] text-[#7C4DFF] rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-98"
                    >
                      <FileText size={15} /> Save Report Statement
                    </button>
                    <button 
                      onClick={handleShareLink}
                      className="flex-1 py-3.5 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/20 cursor-pointer active:scale-98"
                    >
                      <Share2 size={15} /> Share Link
                    </button>
                  </div>
                </div>
              )}

            </div>

          </div>
        </div>

        {/* Right Side: Quick floating estimate summary + Reminders Manager */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Floating Live Indicator Widget (Always Visible on desktop, extremely helpful!) */}
          <div className="bg-surface-100 dark:bg-surface-800 p-5 rounded-2xl border border-surface-300 dark:border-surface-700 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest flex items-center gap-2">
              <Calculator size={15} className="text-[#7C4DFF]" /> Live Assessment
            </h3>

            <div className="space-y-3.5 pt-1">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-surface-400 tracking-wider">Dynamic Estimated Payable</span>
                <p className="text-2xl font-black text-[#7C4DFF] tabular-nums">
                  {countryConfig.symbol}{calculations.finalTaxWithReturn.toLocaleString()}
                </p>
              </div>

              <div className="space-y-2.5 text-[11px] font-bold text-surface-700 dark:text-surface-300 divide-y divide-surface-200 dark:divide-surface-700">
                <div className="flex justify-between py-1.5">
                  <span>Gross Income:</span>
                  <span className="text-surface-900 dark:text-surface-100">{countryConfig.symbol}{calculations.totalGross.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Standard Deduction/Exempt:</span>
                  <span className="text-surface-900 dark:text-surface-100">{countryConfig.symbol}{(calculations.exemptedIncome + calculations.standardDeduction).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Eligible Deductions:</span>
                  <span className="text-surface-900 dark:text-surface-100">{countryConfig.symbol}{calculations.actualInvestment.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Taxable income Base:</span>
                  <span className="text-surface-900 dark:text-surface-100">{countryConfig.symbol}{calculations.taxableIncome.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tax Reminders Manager Panel (Interactive dashboard widget) */}
          <div className="bg-surface-100 dark:bg-surface-800 p-5 rounded-2xl border border-surface-300 dark:border-surface-700 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black text-surface-700 dark:text-surface-400 uppercase tracking-widest flex items-center gap-2">
                <Clock size={15} className="text-[#7C4DFF]" /> Deadlines & Reminders
              </h3>
              <button 
                onClick={() => setIsReminderModalOpen(true)}
                className="p-1 text-[#7C4DFF] hover:bg-[#7C4DFF]/5 dark:bg-[#7C4DFF]/15 rounded-lg transition-all text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
              >
                <Plus size={12} strokeWidth={3} /> Add New
              </button>
            </div>

            {/* List Reminders */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto scrollbar-hide pr-1">
              {!taxReminders || taxReminders.length === 0 ? (
                <div className="text-center py-6 text-surface-400 space-y-1.5">
                  <Calendar size={24} strokeWidth={1.5} className="mx-auto opacity-40 text-surface-700 dark:text-surface-400" />
                  <p className="text-[10px] font-bold">No active reminders configured</p>
                </div>
              ) : (
                taxReminders.map((r) => (
                  <div key={r.id} className="p-2.5 bg-surface-50 dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-700 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-bold text-surface-900 dark:text-white truncate leading-none">{r.title}</p>
                      <p className="text-[9px] font-bold text-surface-400">
                        Due: {new Date(r.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {r.amount !== undefined && (
                        <span className="font-extrabold text-[10px] tabular-nums text-surface-800 dark:text-surface-100">
                          {countryConfig.symbol}{r.amount.toLocaleString()}
                        </span>
                      )}
                      
                      <button 
                        onClick={() => {
                          setReminderToDelete(r.id);
                          setIsDeleteModalOpen(true);
                        }}
                        className="p-1 hover:bg-danger/10 text-surface-400 hover:text-danger rounded transition-colors cursor-pointer"
                        title="Delete Deadline"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Informational Guidelines card */}
          <div className="bg-surface-100 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-300 dark:border-surface-700/80 space-y-2 text-[10px] text-surface-450 leading-relaxed font-semibold">
            <div className="flex items-center gap-1.5 text-surface-700 dark:text-surface-300 font-black">
              <Info size={12} className="text-[#7C4DFF]" />
              <span>Assessment Disclaimer</span>
            </div>
            <p>
              Calculations represent direct estimations based on regional fiscal declarations for FY 2026-27 (Bangladesh Tax Ordinance, Indian Union Budget 2024, US IRS Code). Consult registered tax advisors for ultimate legal tax returns.
            </p>
          </div>

        </div>

      </div>

      {/* Add Reminder Modal */}
      <AnimatePresence>
        {isReminderModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
             <motion.div
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsReminderModalOpen(false)}
               className="absolute inset-0 bg-surface-900/60 backdrop-blur-sm"
             />
             <motion.div
               initial={{ opacity: 0, scale: 0.95, y: 10 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.95, y: 10 }}
               className="relative bg-surface-100 dark:bg-surface-800 w-full max-w-sm rounded-2xl shadow-xl border border-surface-300 dark:border-surface-700 overflow-hidden"
             >
                <div className="p-5 space-y-4">
                   <div className="flex justify-between items-center">
                     <h3 className="text-base font-bold text-surface-900 dark:text-white">Add Tax Reminder</h3>
                     <button onClick={() => setIsReminderModalOpen(false)} className="p-1 hover:bg-surface-100 dark:bg-surface-800 dark:hover:bg-surface-700 rounded-full cursor-pointer text-surface-700 dark:text-surface-400">
                       <X size={18} />
                     </button>
                   </div>
                   <form onSubmit={(e) => {
                      e.preventDefault();
                      addTaxReminder({ ...newReminder, isPaid: false, amount: newReminder.amount ? Number(newReminder.amount) : undefined });
                      setNewReminder({ title: '', dueDate: '', amount: '' });
                      setIsReminderModalOpen(false);
                   }} className="space-y-4">
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-800 dark:text-surface-200">Reminder Title</label>
                         <input required type="text" value={newReminder.title} onChange={e => setNewReminder({...newReminder, title: e.target.value})} className="w-full px-3 py-2 bg-surface-50 dark:bg-surface-900 border border-surface-300 dark:border-surface-700 rounded-xl text-sm text-surface-900 dark:text-white outline-none" placeholder="e.g. Q1 Tax Installment" />
                      </div>
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-800 dark:text-surface-200">Due Date</label>
                         <input required type="date" value={newReminder.dueDate} onChange={e => setNewReminder({...newReminder, dueDate: e.target.value})} className="w-full px-3 py-2 bg-surface-50 dark:bg-surface-900 border border-surface-300 dark:border-surface-700 rounded-xl text-sm text-surface-900 dark:text-white outline-none" />
                      </div>
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-800 dark:text-surface-200">Amount (Optional)</label>
                         <input type="number" value={newReminder.amount} onChange={e => setNewReminder({...newReminder, amount: e.target.value})} className="w-full px-3 py-2 bg-surface-50 dark:bg-surface-900 border border-surface-300 dark:border-surface-700 rounded-xl text-sm text-surface-900 dark:text-white outline-none" placeholder="0" />
                      </div>
                      <button type="submit" className="w-full py-3 bg-[#7C4DFF] text-white rounded-xl text-sm font-bold mt-2 hover:bg-[#651FFF]">Save Reminder</button>
                   </form>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Reminder"
        message="Are you sure you want to delete this reminder?"
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={() => {
          if (reminderToDelete) {
            deleteTaxReminder(reminderToDelete);
            setIsDeleteModalOpen(false);
            setReminderToDelete(null);
          }
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setReminderToDelete(null);
        }}
      />
    </div>
  );
}

// Sub components used inside sliders
function InvestmentInput({ 
  label, 
  value, 
  onChange, 
  cap, 
  max,
  symbol 
}: { 
  label: string; 
  value: string; 
  onChange: (v: string) => void; 
  cap?: string; 
  max?: number;
  symbol: string;
}) {
  const numericValue = parseFloat(value) || 0;
  const sliderMax = max || 1000000;
  
  const config = useMemo(() => {
    const l = (label || '').toLowerCase();
    if (l.includes("savings")) {
      return { icon: TrendingUp, color: "text-amber-600", progressBg: "bg-amber-500", badgeBg: "bg-amber-500/10", hoverBorder: "hover:border-amber-500/35" };
    }
    if (l.includes("insurance")) {
      return { icon: ShieldCheck, color: "text-rose-600", progressBg: "bg-rose-500", badgeBg: "bg-rose-500/10", hoverBorder: "hover:border-rose-500/35" };
    }
    if (l.includes("dps") || l.includes("pension")) {
      return { icon: Clock, color: "text-indigo-600", progressBg: "bg-indigo-500", badgeBg: "bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20", hoverBorder: "hover:border-[#7C4DFF]/35" };
    }
    if (l.includes("share") || l.includes("market") || l.includes("stock")) {
      return { icon: Sparkles, color: "text-purple-600", progressBg: "bg-purple-500", badgeBg: "bg-purple-500/10", hoverBorder: "hover:border-purple-500/35" };
    }
    return { icon: Calculator, color: "text-surface-700 dark:text-surface-300", progressBg: "bg-primary", badgeBg: "bg-surface-200/50", hoverBorder: "hover:border-primary/30" };
  }, [label]);

  const IconComponent = config.icon;

  return (
    <div className={cn(
      "space-y-3 p-4 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-2xl group transition-all shrink-0 shadow-sm",
      config.hoverBorder
    )}>
       <div className="flex justify-between items-center px-0.5">
          <div className="flex items-center gap-2 min-w-0">
             <div className={cn("p-1.5 rounded-lg shrink-0", config.badgeBg, config.color)}>
                <IconComponent size={13} className="shrink-0" />
             </div>
             <div className="space-y-0.5 min-w-0">
                <label className="text-[10px] font-black text-surface-800 dark:text-surface-100 uppercase tracking-wide truncate block">{label}</label>
                {cap && <p className="text-[8px] font-bold text-danger uppercase tracking-tight leading-none">{cap}</p>}
             </div>
          </div>
          <span className="text-xs font-black text-surface-900 dark:text-white truncate shrink-0 tabular-nums">
            {symbol}{numericValue.toLocaleString()}
          </span>
       </div>
       
       <div className="space-y-3">
         {/* Percentage micro-slider */}
         <div className="space-y-1">
            <div className="relative h-1.5 bg-surface-100 dark:bg-surface-800 rounded-full overflow-hidden">
               <motion.div 
                 initial={{ width: 0 }}
                 animate={{ width: `${Math.min(100, (numericValue / sliderMax) * 100)}%` }}
                 className={cn(
                   "h-full rounded-full transition-all duration-300 shadow-sm",
                   numericValue >= sliderMax && max ? "bg-danger" : config.progressBg
                 )}
               />
               <input 
                 type="range"
                 min="0"
                 max={sliderMax}
                 step="1000"
                 value={numericValue}
                 onChange={(e) => onChange(e.target.value)}
                 className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
               />
            </div>
            <div className="flex justify-between items-center text-[7.5px] font-bold text-surface-400 px-0.5 uppercase tracking-wider">
              <span>Min: 0</span>
              <span>Max: {symbol}{sliderMax.toLocaleString()}</span>
            </div>
         </div>
         
         {/* Input Box */}
         <div className="relative group/input">
            <div className={cn(
              "absolute inset-y-0 left-3 flex items-center text-surface-400 transition-all duration-300 pointer-events-none",
              value ? "opacity-0 translate-x-1.5" : "opacity-100"
            )}>
              <span className="font-extrabold text-[10px]">{symbol}</span>
            </div>
            <input 
              type="number"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Enter manual amount..."
              className="w-full pl-6 pr-4 py-1.5 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 rounded-lg text-xs font-bold text-surface-900 dark:text-white focus:border-[#7C4DFF] focus:ring-4 focus:ring-[#7C4DFF]/5 transition-all outline-none placeholder:text-surface-400"
            />
         </div>

         {/* Increment buttons */}
         <div className="flex flex-wrap items-center gap-1 pt-0.5">
           <button 
             type="button"
             onClick={() => onChange('')} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-400 bg-surface-100 dark:bg-surface-800 hover:bg-danger/10 hover:text-danger rounded transition-all cursor-pointer select-none"
           >
             Clear
           </button>
           <button 
             type="button"
             onClick={() => {
               const val = numericValue + 10000;
               onChange((max ? Math.min(max, val) : val).toString());
             }} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-700 dark:text-surface-300 bg-surface-100 dark:bg-surface-800 hover:bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20 hover:text-[#7C4DFF] rounded transition-all cursor-pointer select-none"
           >
             +10K
           </button>
           <button 
             type="button"
             onClick={() => {
               const val = numericValue + 50000;
               onChange((max ? Math.min(max, val) : val).toString());
             }} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-700 dark:text-surface-300 bg-surface-100 dark:bg-surface-800 hover:bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20 hover:text-[#7C4DFF] rounded transition-all cursor-pointer select-none"
           >
             +50K
           </button>
           {max && (
             <button 
               type="button"
               onClick={() => onChange(max.toString())} 
               className={cn(
                 "px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider rounded transition-all cursor-pointer select-none",
                 numericValue >= max 
                   ? "bg-success/20 text-success font-black" 
                   : "bg-[#7C4DFF]/10 dark:bg-[#7C4DFF]/20 text-[#7C4DFF] hover:bg-[#7C4DFF] hover:text-white"
               )}
             >
               Max Cap
             </button>
           )}
         </div>
       </div>
    </div>
  );
}

// Dummy years dataset
const YEARS = [
  { value: '2026-27', label: '2026-27', desc: '(July 2026 - June 2027)' },
  { value: '2025-26', label: '2025-26', desc: '(July 2025 - June 2026)' },
  { value: '2024-25', label: '2024-25', desc: '(July 2024 - June 2025)' },
];
