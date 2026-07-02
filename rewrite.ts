import * as fs from 'fs';

const code = fs.readFileSync('src/components/TaxCalculator.tsx', 'utf-8');

const startMarker = '  return (\n    <div id="tax-calculator-view"';
const endMarker = '    </div>\n  );\n}';

const startIndex = code.indexOf(startMarker);
const endIndex = code.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
  console.log("Could not find markers", { startIndex, endIndex });
  process.exit(1);
}

const newJsx = `  return (
    <div id="tax-calculator-view" className="max-w-md mx-auto font-sans pb-24 md:pb-8 pt-2 bg-surface-50 min-h-screen">
      {step === 1 || step === 2 ? (
         // Input views
         <div className="space-y-6 bg-white pb-8 rounded-b-3xl shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4">
               <div className="space-y-0.5">
                 <h2 className="text-xl font-bold text-surface-900 tracking-tight">Tax Calculator</h2>
                 <p className="text-[11px] font-medium text-surface-500">Calculate tax for Bangladesh & other countries</p>
               </div>
               <button onClick={() => setIsReminderModalOpen(true)} className="relative w-10 h-10 rounded-full hover:bg-surface-100 flex items-center justify-center transition-colors cursor-pointer">
                  <Bell size={20} className="text-surface-700" />
                  {upcomingReminders.length > 0 && <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-danger rounded-full border border-white" />}
               </button>
            </div>

            {/* Hero Banner (Purple) */}
            <div className="bg-gradient-to-br from-[#7C4DFF] to-[#651FFF] rounded-[24px] p-6 text-white relative overflow-hidden shadow-lg shadow-primary/20 mx-4">
               <div className="relative z-10 space-y-1">
                  <p className="text-sm font-medium text-white/90">Estimated Tax</p>
                  <div className="flex items-baseline gap-2">
                     <span className="text-xl font-bold">BDT</span>
                     <span className="text-4xl font-black tabular-nums">{formatCurrency(calculations.netTaxPayable, settings.currency)}</span>
                  </div>
                  <p className="text-[11px] font-medium text-white/80 pt-1">For the Year 2026-27</p>
               </div>
               <div className="absolute right-0 bottom-0 w-32 h-32 opacity-20 pointer-events-none">
                  <Calculator size={120} strokeWidth={1} className="absolute -bottom-4 -right-4 rotate-12" />
               </div>
            </div>

            {/* Dropdowns */}
            <div className="space-y-4 px-4">
               <div className="space-y-2">
                 <label className="text-sm font-bold text-surface-900">Select Country</label>
                 <div className="flex items-center justify-between p-3.5 bg-white border border-surface-200 rounded-xl cursor-pointer hover:border-surface-300 transition-colors shadow-sm">
                    <div className="flex items-center gap-3">
                       <div className="w-6 h-4 bg-green-600 rounded-sm overflow-hidden flex items-center justify-center relative shadow-sm">
                         <div className="w-2.5 h-2.5 bg-red-500 rounded-full" />
                       </div>
                       <span className="text-sm font-bold text-surface-900">Bangladesh</span>
                    </div>
                    <ChevronDown size={18} className="text-surface-400" />
                 </div>
                 <p className="text-[10px] text-surface-500 font-medium">Supports 50+ countries tax calculation</p>
               </div>

               <div className="space-y-2">
                 <label className="text-sm font-bold text-surface-900">Financial Year</label>
                 <div className="flex items-center justify-between p-3.5 bg-white border border-surface-200 rounded-xl cursor-pointer hover:border-surface-300 transition-colors shadow-sm">
                    <div className="flex items-center gap-3">
                       <Calendar size={18} className="text-surface-500" />
                       <span className="text-sm font-bold text-surface-900">2026-27 <span className="font-normal text-surface-500">(July 2026 - June 2027)</span></span>
                    </div>
                    <ChevronDown size={18} className="text-surface-400" />
                 </div>
               </div>
            </div>

            {/* Stepper */}
            <div className="px-6 py-4">
               <div className="flex items-center justify-between relative">
                 <div className="absolute left-0 top-6 w-full h-0.5 bg-surface-100 -z-10" />
                 <div className="absolute left-0 top-6 h-0.5 bg-[#7C4DFF] -z-10 transition-all duration-300" style={{ width: step === 1 ? '0%' : '33%' }} />
                 
                 <div className="flex flex-col items-center gap-2 bg-white px-2">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors shadow-sm", step >= 1 ? "bg-[#7C4DFF] text-white" : "bg-surface-100 text-surface-400")}>1</div>
                    <span className={cn("text-[10px] font-bold", step >= 1 ? "text-surface-900" : "text-surface-400")}>Income</span>
                 </div>
                 <div className="flex flex-col items-center gap-2 bg-white px-2">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors shadow-sm", step >= 2 ? "bg-[#7C4DFF] text-white" : "bg-surface-100 text-surface-400")}>2</div>
                    <span className={cn("text-[10px] font-bold", step >= 2 ? "text-surface-900" : "text-surface-400")}>Deductions</span>
                 </div>
                 <div className="flex flex-col items-center gap-2 bg-white px-2">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors shadow-sm", step >= 3 ? "bg-[#7C4DFF] text-white" : "bg-surface-100 text-surface-400")}>3</div>
                    <span className={cn("text-[10px] font-bold", step >= 3 ? "text-surface-900" : "text-surface-400")}>Tax Result</span>
                 </div>
                 <div className="flex flex-col items-center gap-2 bg-white px-2">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors shadow-sm", step >= 4 ? "bg-[#7C4DFF] text-white" : "bg-surface-100 text-surface-400")}>4</div>
                    <span className={cn("text-[10px] font-bold", step >= 4 ? "text-surface-900" : "text-surface-400")}>Summary</span>
                 </div>
               </div>
            </div>

            {/* Form Content */}
            {step === 1 && (
               <div className="space-y-5 px-4 pb-4">
                  <h3 className="text-base font-bold text-[#7C4DFF]">1. Income Details</h3>
                  
                  <div className="space-y-3">
                     <label className="text-xs font-bold text-surface-700">Income Source</label>
                     <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                       {Object.values(TaxPayerCategory).map((cat) => (
                          <button 
                             key={cat}
                             onClick={() => setCategory(cat)}
                             className={cn(
                               "p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer",
                               category === cat ? "border-[#7C4DFF] bg-[#7C4DFF]/5 text-[#7C4DFF] shadow-sm" : "border-surface-200 bg-white hover:bg-surface-50 text-surface-600"
                             )}
                          >
                             <span className="text-[11px] font-bold text-center">{cat}</span>
                          </button>
                       ))}
                     </div>
                  </div>

                  <div className="space-y-4">
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Annual Income (BDT)</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={grossSalary} 
                             onChange={(e) => setGrossSalary(e.target.value)}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                             placeholder="600,000"
                          />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Source Tax Paid (BDT)</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={sourceTax} 
                             onChange={(e) => setSourceTax(e.target.value)}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all placeholder:font-normal placeholder:text-surface-400 shadow-sm"
                             placeholder="0"
                          />
                        </div>
                     </div>
                  </div>

                  <button 
                    onClick={() => setStep(2)}
                    className="w-full py-4 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 mt-4 cursor-pointer"
                  >
                    Next: Deductions <ArrowRight size={18} />
                  </button>
               </div>
            )}

            {step === 2 && (
               <div className="space-y-5 px-4 pb-4">
                  <h3 className="text-base font-bold text-[#7C4DFF]">2. Deductions</h3>
                  
                  <div className="space-y-4">
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Savings Certificate</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={investments.savingsCertificate} 
                             onChange={(e) => setInvestments(prev => ({...prev, savingsCertificate: e.target.value}))}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all shadow-sm"
                             placeholder="0"
                          />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Deposit Pension (DPS)</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={investments.dps} 
                             onChange={(e) => setInvestments(prev => ({...prev, dps: e.target.value}))}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all shadow-sm"
                             placeholder="0"
                          />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Life Insurance</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={investments.lifeInsurance} 
                             onChange={(e) => setInvestments(prev => ({...prev, lifeInsurance: e.target.value}))}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all shadow-sm"
                             placeholder="0"
                          />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-surface-700">Share Market & Other</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-surface-900">৳</span>
                          <input 
                             type="number" 
                             value={investments.shareMarket} 
                             onChange={(e) => setInvestments(prev => ({...prev, shareMarket: e.target.value}))}
                             className="w-full pl-9 pr-4 py-3.5 bg-white border border-surface-200 rounded-xl text-sm font-bold focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] outline-none transition-all shadow-sm"
                             placeholder="0"
                          />
                        </div>
                     </div>
                  </div>

                  <div className="flex items-center gap-3 mt-4">
                     <button 
                       onClick={() => setStep(1)}
                       className="py-4 px-6 bg-surface-100 hover:bg-surface-200 text-surface-700 rounded-xl text-sm font-bold transition-colors cursor-pointer"
                     >
                       Back
                     </button>
                     <button 
                       onClick={() => setStep(3)}
                       className="flex-1 py-4 bg-[#7C4DFF] hover:bg-[#651FFF] text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 cursor-pointer"
                     >
                       Calculate Tax <ArrowRight size={18} />
                     </button>
                  </div>
               </div>
            )}
         </div>
      ) : (
         // Result View
         <div className="space-y-6 pb-6">
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4">
               <button onClick={() => setStep(2)} className="w-10 h-10 -ml-2 rounded-full hover:bg-surface-200 flex items-center justify-center transition-colors cursor-pointer">
                  <ArrowRight size={20} className="text-surface-700 rotate-180" />
               </button>
               <h2 className="text-lg font-bold text-surface-900 tracking-tight">Tax Calculator</h2>
               <button className="w-10 h-10 -mr-2 rounded-full hover:bg-surface-200 flex items-center justify-center transition-colors cursor-pointer">
                  <span className="flex gap-0.5">
                     <span className="w-1 h-1 bg-surface-700 rounded-full"/>
                     <span className="w-1 h-1 bg-surface-700 rounded-full"/>
                     <span className="w-1 h-1 bg-surface-700 rounded-full"/>
                  </span>
               </button>
            </div>

            {/* Hero Banner (Green) */}
            <div className="bg-gradient-to-br from-[#10B981] to-[#059669] rounded-[24px] rounded-b-none p-6 text-white relative overflow-hidden mx-4 shadow-md shadow-success/20">
               <div className="relative z-10 space-y-1">
                  <p className="text-sm font-medium text-white/90">Estimated Tax Payable</p>
                  <div className="flex items-baseline gap-2">
                     <span className="text-xl font-bold">BDT</span>
                     <span className="text-4xl font-black tabular-nums">{formatCurrency(calculations.finalTaxWithReturn, settings.currency)}</span>
                  </div>
                  <p className="text-[11px] font-medium text-white/80 pt-1">For the Year 2026-27</p>
               </div>
               <div className="absolute right-4 top-1/2 -translate-y-1/2 w-20 h-24 bg-white/20 backdrop-blur-sm rounded-xl flex flex-col justify-center px-4 gap-2.5 opacity-80 shadow-inner">
                  <div className="w-12 h-2 bg-white rounded-full" />
                  <div className="w-9 h-2 bg-white rounded-full" />
                  <div className="w-7 h-2 bg-white rounded-full" />
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-[#10B981] rounded-full flex items-center justify-center shadow-lg border-4 border-[#059669]">
                    <CheckCircle2 size={20} className="text-white" />
                  </div>
               </div>
            </div>

            {/* Summary Mini Cards */}
            <div className="bg-white border border-t-0 border-surface-200 rounded-b-[24px] p-5 -mt-6 shadow-sm mx-4">
               <div className="grid grid-cols-3 divide-x divide-surface-200">
                  <div className="flex flex-col items-center justify-center space-y-1 px-1">
                     <p className="text-[10px] text-surface-500 font-medium">Total Income</p>
                     <p className="text-[13px] font-bold text-surface-900 tabular-nums">৳ {formatCurrency(calculations.salary, settings.currency)}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center space-y-1 px-1">
                     <p className="text-[10px] text-surface-500 font-medium">Investments</p>
                     <p className="text-[13px] font-bold text-surface-900 tabular-nums">৳ {formatCurrency(calculations.actualInvestment, settings.currency)}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center space-y-1 px-1">
                     <p className="text-[10px] text-surface-500 font-medium">Taxable Income</p>
                     <p className="text-[13px] font-bold text-surface-900 tabular-nums">৳ {formatCurrency(calculations.taxableIncome, settings.currency)}</p>
                  </div>
               </div>
            </div>

            {/* Bracket Notification */}
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-2xl p-4 flex items-center gap-3 mx-4">
               <div className="w-10 h-10 rounded-full bg-[#10B981] flex items-center justify-center shrink-0">
                 <PieChart size={20} className="text-white" />
               </div>
               <div>
                  <p className="text-sm font-bold text-[#166534]">You are in the {calculations.taxableIncome > 0 ? Math.max(...calculations.slabBreakdown.filter(s => s.amount > 0).map(s => s.rate)) : 0}% tax bracket</p>
                  <p className="text-[11px] font-medium text-[#166534]/70">Based on current tax laws</p>
               </div>
            </div>

            {/* Breakdown List */}
            <div className="space-y-4 px-4 pb-4">
               <h3 className="text-base font-bold text-surface-900">Tax Breakdown</h3>
               
               <div className="space-y-3 bg-white border border-surface-200 p-5 rounded-2xl shadow-sm">
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Gross Total Income</span>
                     <span className="text-sm font-bold tabular-nums">৳ {formatCurrency(calculations.salary, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Exempted Income</span>
                     <span className="text-sm font-bold tabular-nums">৳ {formatCurrency(calculations.exemptedIncome, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Taxable Income</span>
                     <span className="text-sm font-bold tabular-nums">৳ {formatCurrency(calculations.taxableIncome, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Gross Income Tax</span>
                     <span className="text-sm font-bold tabular-nums">৳ {formatCurrency(calculations.totalTaxPayable, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Investment Rebate</span>
                     <span className="text-sm font-bold text-success tabular-nums">- ৳ {formatCurrency(calculations.rebate, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2.5 border-b border-surface-100">
                     <span className="text-sm text-surface-600 font-medium">Source Tax (TDS/AIT)</span>
                     <span className="text-sm font-bold text-success tabular-nums">- ৳ {formatCurrency(parseFloat(sourceTax) || 0, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-1.5">
                     <span className="text-base font-bold text-success">Total Tax Payable</span>
                     <span className="text-base font-bold text-success tabular-nums">৳ {formatCurrency(calculations.finalTaxWithReturn, settings.currency)}</span>
                  </div>
               </div>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3 mx-4">
               <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
               <p className="text-[11px] font-medium text-blue-800 leading-relaxed">
                 Tax rates are updated as per Bangladesh Income Tax Ordinance 1984 (Last updated: May 2026).
               </p>
            </div>

            {/* Compare Countries Section */}
            <div className="space-y-4 px-4 pt-2">
               <h3 className="text-base font-bold text-surface-900">Compare Countries</h3>
               <p className="text-[11px] font-medium text-surface-500 -mt-3">See tax comparison with other countries</p>
               <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border-2 border-[#7C4DFF] flex items-center justify-center p-0.5">
                       <div className="w-full h-full bg-green-600 rounded-full overflow-hidden flex items-center justify-center shadow-inner">
                         <div className="w-4 h-4 bg-red-500 rounded-full" />
                       </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#7C4DFF]">Bangladesh</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border border-surface-200 bg-white flex items-center justify-center overflow-hidden shadow-sm">
                       <div className="w-full h-1/3 bg-orange-400 self-start" />
                       <div className="absolute w-full h-1/3 bg-white flex items-center justify-center"><div className="w-3 h-3 border border-blue-700 rounded-full" /></div>
                       <div className="absolute bottom-0 w-full h-1/3 bg-green-600" />
                    </div>
                    <span className="text-[10px] font-bold text-surface-600">India</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border border-surface-200 bg-white flex items-center justify-center overflow-hidden shadow-sm relative bg-green-700">
                       <div className="w-4 h-4 rounded-full bg-white absolute translate-x-1" />
                       <div className="w-3 h-3 rounded-full bg-green-700 absolute translate-x-2 translate-y-0.5" />
                    </div>
                    <span className="text-[10px] font-bold text-surface-600">Pakistan</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border border-surface-200 bg-white flex flex-col overflow-hidden shadow-sm relative">
                       <div className="w-1/2 h-1/2 bg-blue-700 absolute top-0 left-0 z-10" />
                       <div className="w-full h-1/5 bg-red-600 mt-1" />
                       <div className="w-full h-1/5 bg-red-600 mt-1" />
                       <div className="w-full h-1/5 bg-red-600 mt-1" />
                    </div>
                    <span className="text-[10px] font-bold text-surface-600">USA</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border border-surface-200 bg-surface-50 flex flex-col overflow-hidden shadow-sm relative items-center justify-center">
                       <div className="absolute w-1.5 h-full bg-red-600 z-10" />
                       <div className="absolute h-1.5 w-full bg-red-600 z-10" />
                       <div className="absolute w-1 h-full bg-white z-0 rotate-45" />
                       <div className="absolute h-1 w-full bg-white z-0 -rotate-45" />
                    </div>
                    <span className="text-[10px] font-bold text-surface-600">UK</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 min-w-14">
                    <div className="w-12 h-12 rounded-full border border-surface-200 bg-white flex items-center justify-center shadow-sm">
                       <span className="flex gap-0.5">
                         <span className="w-1 h-1 bg-surface-400 rounded-full" />
                         <span className="w-1 h-1 bg-surface-400 rounded-full" />
                         <span className="w-1 h-1 bg-surface-400 rounded-full" />
                       </span>
                    </div>
                    <span className="text-[10px] font-bold text-surface-600">More</span>
                  </div>
               </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-3 mx-4 mt-6">
               <button className="flex-1 py-4 bg-white border border-surface-200 hover:border-[#7C4DFF] text-[#7C4DFF] rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm">
                 <FileText size={18} /> Save Report
               </button>
               <button className="flex-1 py-4 bg-[#7C4DFF] text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#7C4DFF]/25 cursor-pointer hover:bg-[#651FFF]">
                 <ArrowUpRight size={18} /> Share Result
               </button>
            </div>

            {/* Disclaimer */}
            <p className="text-[10px] text-surface-400 mx-4 pb-4 font-medium leading-relaxed">
              Disclaimer<br/>
              This calculation is for estimation purposes only. Please consult a tax professional for official advice.
            </p>
         </div>
      )}

      {/* Reminder Modals */}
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
               className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl border border-surface-200 overflow-hidden"
             >
                <div className="p-5 space-y-4">
                   <div className="flex justify-between items-center">
                     <h3 className="text-base font-bold text-surface-900">Add Tax Reminder</h3>
                     <button onClick={() => setIsReminderModalOpen(false)} className="p-1 hover:bg-surface-100 rounded-full cursor-pointer text-surface-500">
                       <X size={18} />
                     </button>
                   </div>
                   <form onSubmit={(e) => {
                      e.preventDefault();
                      addTaxReminder({ ...newReminder, isPaid: false });
                      setNewReminder({ title: '', dueDate: '', amount: '' });
                      setIsReminderModalOpen(false);
                   }} className="space-y-4">
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-700">Reminder Title</label>
                         <input required type="text" value={newReminder.title} onChange={e => setNewReminder({...newReminder, title: e.target.value})} className="w-full px-3 py-2 border border-surface-200 rounded-xl text-sm" placeholder="e.g. Q1 Tax Installment" />
                      </div>
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-700">Due Date</label>
                         <input required type="date" value={newReminder.dueDate} onChange={e => setNewReminder({...newReminder, dueDate: e.target.value})} className="w-full px-3 py-2 border border-surface-200 rounded-xl text-sm" />
                      </div>
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-surface-700">Amount (Optional)</label>
                         <input type="number" value={newReminder.amount} onChange={e => setNewReminder({...newReminder, amount: e.target.value})} className="w-full px-3 py-2 border border-surface-200 rounded-xl text-sm" placeholder="0" />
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
        isDanger={true}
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
}`;

const newCode = code.substring(0, startIndex) + newJsx + code.substring(endIndex + endMarker.length);
fs.writeFileSync('src/components/TaxCalculator.tsx', newCode);
console.log("Successfully replaced TaxCalculator UI");
