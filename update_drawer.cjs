const fs = require('fs');

const path = 'src/App.tsx';
let content = fs.readFileSync(path, 'utf8');

const startTag = `      {/* M3 style ModalNavigationDrawer with Pearl Ash background and Trust Blue accents */}`;
const endTag = `      {/* Configuration Alert */}`;

const startIndex = content.indexOf(startTag);
const endIndex = content.indexOf(endTag);

if (startIndex === -1 || endIndex === -1) {
  console.error("Tags not found");
  process.exit(1);
}

const replacement = `      {/* Modal Navigation Drawer (Reference Design) */}
      <AnimatePresence>
        {isNavigationDrawerOpen && (
          <>
            {/* Backdrop Scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNavigationDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[180]"
            />
            
            {/* Drawer Sheet */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed top-0 bottom-0 left-0 z-[190] shadow-2xl flex flex-col font-sans w-[85vw] sm:w-[360px] max-w-[400px] rounded-tr-[24px] rounded-br-[24px] overflow-hidden"
            >
              {/* Entire Drawer Background (Gradient) */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#4A1DFF] via-[#7b2cbf] to-[#3B66FF] -z-20" />
              {/* Optional ambient light */}
              <div className="absolute top-[-20%] left-[-10%] w-64 h-64 rounded-full bg-blue-400/30 blur-[80px] pointer-events-none -z-10" />

              {/* Header Section */}
              <div className="p-5 pt-8 pb-4 relative z-10">
                {/* Profile row */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="relative group shrink-0">
                    <img 
                      src={user?.photoURL || \`https://ui-avatars.com/api/?name=\${user?.displayName || user?.email || 'User'}&background=2962FF&color=fff&bold=true\`} 
                      alt="Profile" 
                      className="w-14 h-14 rounded-full object-cover ring-[3px] ring-white/20 shadow-md transition-all duration-300"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = \`https://ui-avatars.com/api/?name=\${user?.displayName || 'User'}&background=2962FF&color=fff\`;
                      }}
                    />
                    <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-500 border-2 border-[#533df6] rounded-full flex items-center justify-center">
                      <CheckCircle2 size={10} className="text-white" strokeWidth={4} />
                    </span>
                  </div>
                  
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white leading-tight">
                        {settings?.firstName || settings?.lastName
                          ? \`\${settings.firstName || ''} \${settings.lastName || ''}\`.trim()
                          : (user?.displayName || user?.email?.split('@')[0] || 'Member Profile')}
                      </h3>
                      <span className="flex items-center gap-1 text-[10px] font-black bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 px-1.5 py-0.5 rounded leading-none">
                        <Crown size={10} className="fill-yellow-400 text-yellow-400" /> PRO
                      </span>
                    </div>
                    <p className="text-[13px] text-blue-100/90 font-medium truncate max-w-[200px] mt-0.5">{user?.email || "guest@offline.user"}</p>
                  </div>
                </div>

                {/* Account Overview Card */}
                <div className="bg-slate-900/30 backdrop-blur-md border border-white/10 rounded-[20px] p-4 w-full">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-white text-sm font-semibold">Account Overview</span>
                    <button 
                      onClick={() => setIsOverviewVisible(!isOverviewVisible)}
                      className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {isOverviewVisible ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    {/* Total Balance */}
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-[#1e88e5] flex items-center justify-center shadow-sm">
                        <Wallet size={14} className="text-white" />
                      </div>
                      <span className="text-[10px] text-blue-100/80 whitespace-nowrap">Total Balance</span>
                      <span className="text-[11px] font-bold text-white whitespace-nowrap">
                        {isOverviewVisible ? formatCurrency(overviewData.balance, settings?.currency || 'USD') : '••••'}
                      </span>
                    </div>
                    {/* Total Income */}
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-[#43a047] flex items-center justify-center shadow-sm">
                        <ArrowDown size={14} className="text-white" strokeWidth={3} />
                      </div>
                      <span className="text-[10px] text-blue-100/80 whitespace-nowrap">Total Income</span>
                      <span className="text-[11px] font-bold text-white whitespace-nowrap">
                        {isOverviewVisible ? formatCurrency(overviewData.income, settings?.currency || 'USD') : '••••'}
                      </span>
                    </div>
                    {/* Total Expense */}
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-[#e53935] flex items-center justify-center shadow-sm">
                        <ArrowUp size={14} className="text-white" strokeWidth={3} />
                      </div>
                      <span className="text-[10px] text-blue-100/80 whitespace-nowrap">Total Expense</span>
                      <span className="text-[11px] font-bold text-white whitespace-nowrap">
                        {isOverviewVisible ? formatCurrency(overviewData.expense, settings?.currency || 'USD') : '••••'}
                      </span>
                    </div>
                    {/* This Month */}
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-[#8e24aa] flex items-center justify-center shadow-sm">
                        <PieChart size={14} className="text-white" />
                      </div>
                      <span className="text-[10px] text-blue-100/80 whitespace-nowrap">This Month</span>
                      <span className="text-[11px] font-bold text-white whitespace-nowrap">
                        {isOverviewVisible ? formatCurrency(overviewData.thisMonth, settings?.currency || 'USD') : '••••'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Content Area (White background) */}
              <div className="flex-1 bg-white dark:bg-slate-900 rounded-t-[32px] relative z-10 flex flex-col overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.15)] mt-2">
                {/* Scrollable Menu Items */}
                <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6 scrollbar-hide">
                  
                  {/* Top Items */}
                  <div className="space-y-1.5">
                    <button
                      onClick={() => { setActiveTab('dashboard'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer",
                        activeTab === 'dashboard' ? "bg-purple-100/50 dark:bg-purple-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <LayoutDashboard size={18} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[15px]", activeTab === 'dashboard' ? "text-[#6c5ce7] dark:text-purple-400" : "text-slate-700 dark:text-slate-200")}>Dashboard</span>
                      </div>
                      <ChevronRight size={18} className={cn("text-slate-300", activeTab === 'dashboard' && "text-purple-400")} />
                    </button>

                    <button
                      onClick={() => { setActiveTab('transactions'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer",
                        activeTab === 'transactions' ? "bg-emerald-50 dark:bg-emerald-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#00b894] flex items-center justify-center shadow-sm">
                          <ReceiptText size={18} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[15px]", activeTab === 'transactions' ? "text-emerald-600 dark:text-emerald-400" : "text-slate-800 dark:text-slate-200")}>Transactions</span>
                      </div>
                      <ChevronRight size={18} className={cn("text-slate-300", activeTab === 'transactions' && "text-emerald-500")} />
                    </button>
                  </div>

                  {/* Financial Utilities */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-3">Financial Utilities</p>
                    
                    <button
                      onClick={() => { setActiveTab('currency-converter'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'currency-converter' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#00b894] flex items-center justify-center shadow-sm">
                          <DollarSign size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Currency Rate</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('loan-manager'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'loan-manager' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#0984e3] flex items-center justify-center shadow-sm">
                          <Users size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Loan Manager</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('tax-calculation'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'tax-calculation' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#e17055] flex items-center justify-center shadow-sm">
                          <Calculator size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Tax Calculation</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                  </div>

                  {/* Planning & Budgeting */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-3">Planning & Budgeting</p>
                    
                    <button
                      onClick={() => { setActiveTab('keep-notes'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'keep-notes' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <StickyNote size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Keep Note</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('budgets'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'budgets' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#d63031] flex items-center justify-center shadow-sm">
                          <TrendingUp size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Budgets</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('categories'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'categories' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#0984e3] flex items-center justify-center shadow-sm">
                          <Tag size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Categories</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('goals'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'goals' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#f39c12] flex items-center justify-center shadow-sm">
                          <Target size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Goals</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { setActiveTab('recurring'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'recurring' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#00cec9] flex items-center justify-center shadow-sm">
                          <Repeat size={18} className="text-white" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Subscription</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </button>
                  </div>

                  {/* Bottom Actions */}
                  <div className="space-y-1.5 pt-2">
                    <button
                      onClick={() => { setActiveTab('settings'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer",
                        activeTab === 'settings' ? "bg-purple-100/50 dark:bg-purple-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <SettingsIcon size={18} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[15px]", activeTab === 'settings' ? "text-[#6c5ce7] dark:text-purple-400" : "text-slate-700 dark:text-slate-200")}>Settings</span>
                      </div>
                      <ChevronRight size={18} className={cn("text-slate-300", activeTab === 'settings' && "text-purple-400")} />
                    </button>

                    {isAdmin && (
                      <button
                        onClick={() => { setActiveTab('admin'); setIsNavigationDrawerOpen(false); }}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] transition-all cursor-pointer",
                          activeTab === 'admin' ? "bg-red-50 dark:bg-red-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-[14px] bg-[#ff4757] flex items-center justify-center shadow-sm">
                            <Shield size={18} className="text-white" />
                          </div>
                          <span className={cn("font-bold text-[15px]", activeTab === 'admin' ? "text-rose-600 dark:text-rose-400" : "text-slate-700 dark:text-slate-200")}>Admin Panel</span>
                        </div>
                        <ChevronRight size={18} className={cn("text-slate-300", activeTab === 'admin' && "text-rose-400")} />
                      </button>
                    )}
                  </div>
                  
                  {/* Premium Banner */}
                  <div className="mt-6 px-1">
                    <button className="w-full flex items-center justify-between px-4 py-3.5 bg-purple-50/80 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800 rounded-2xl hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-all text-left cursor-pointer group">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-full bg-[#6c5ce7] flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                          <Crown size={22} className="text-white fill-white" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-[15px] text-purple-700 dark:text-purple-300 tracking-tight">Upgrade to Premium</span>
                          <span className="text-[12px] text-slate-500 dark:text-slate-400">Unlock all premium features</span>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-purple-400" />
                    </button>
                  </div>

                  {/* Logout Action */}
                  <div className="px-1 pb-6 mt-2">
                    <button
                      onClick={() => { setIsNavigationDrawerOpen(false); setIsExitModalOpen(true); }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-[14px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-slate-200 transition-colors shadow-sm">
                          <LogOut size={18} className="text-slate-700 dark:text-slate-300" />
                        </div>
                        <span className="font-bold text-[15px] text-slate-800 dark:text-slate-200">Logout</span>
                      </div>
                      <ChevronRight size={18} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>

                {/* Footer with version and wave */}
                <div className="relative h-[80px] flex items-center justify-center bg-[#f8f9ff] dark:bg-slate-900/50 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="absolute bottom-0 left-0 w-full h-[80px] z-0 opacity-20 dark:opacity-10 pointer-events-none">
                    <path fill="#6c5ce7" fillOpacity="1" d="M0,192L48,202.7C96,213,192,235,288,224C384,213,480,171,576,165.3C672,160,768,192,864,208C960,224,1056,224,1152,213.3C1248,203,1344,181,1392,170.7L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                  </svg>
                  <div className="relative z-10 flex items-center gap-2 mb-2">
                    <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">My Expense Tracker</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#6c5ce7] text-white text-[11px] font-bold shadow-sm">v2.6.1</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
`;

const newContent = content.substring(0, startIndex) + replacement + "\n" + content.substring(endIndex);
fs.writeFileSync(path, newContent, 'utf8');
console.log("Drawer updated successfully");
