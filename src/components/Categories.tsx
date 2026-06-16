import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Tag, Plus, Edit2, Trash2, X, Check, Eye,
  ShoppingBag, Coffee, Car, Home, HeartPulse, Smile, Settings, DollarSign 
} from 'lucide-react';
import { Category } from '../types';

const IconMap: Record<string, React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>> = {
  Tag,
  ShoppingBag,
  Coffee,
  Car,
  Home,
  HeartPulse,
  Smile,
  Settings,
  DollarSign
};

export function Categories() {
  const { categories, settings, addCategory, updateCategory, deleteCategory } = useApp();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Form State for Adding / Editing Group
  const [catName, setCatName] = useState('');
  const [catBudget, setCatBudget] = useState('0');
  const [catColor, setCatColor] = useState('#2962FF');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catIsEssential, setCatIsEssential] = useState(false);

  const PRESET_COLORS = [
    '#2962FF', // Trust Blue
    '#00C853', // Mint Green
    '#FF5252', // Coral Red
    '#FFD600', // Neon Yellow
    '#AA00FF', // Purple
    '#FF6D00', // Deep Orange
    '#00B8D4', // Cyan
    '#3E2723', // Brown
    '#78909C', // Blue Grey
  ];

  const PRESET_ICONS = ['Tag', 'ShoppingBag', 'Coffee', 'Car', 'Home', 'HeartPulse', 'Smile', 'Settings', 'DollarSign'];

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setCatName('');
    setCatBudget('0');
    setCatColor('#2962FF');
    setCatIcon('Tag');
    setCatIsEssential(false);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatBudget(cat.budget.toString());
    setCatColor(cat.color || '#2962FF');
    setCatIcon(cat.icon || 'Tag');
    setCatIsEssential(cat.isEssential || false);
    setIsAddModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    const data = {
      name: catName.trim(),
      budget: parseFloat(catBudget) || 0,
      color: catColor,
      icon: catIcon,
      isEssential: catIsEssential,
    };

    if (editingCategory) {
      updateCategory(editingCategory.id, data);
    } else {
      addCategory(data);
    }
    setIsAddModalOpen(false);
  };

  return (
    <div id="categories-screen" className="space-y-4 md:space-y-6 pb-12">
      {/* Search & Scaffold Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 card-professional p-4 sm:p-6 md:p-8">
        <div className="space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Operational Groups</span>
          <h2 className="text-2xl md:text-3xl font-black text-surface-900 tracking-tight">Categories</h2>
          <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Configure categories, visual cues, and financial envelope bounds</p>
        </div>
      </div>

      {/* Minimized Category List (Highly Responsive) */}
      <div className="flex flex-col gap-2.5">
        {categories.map((cat) => (
          <motion.div 
            key={cat.id} 
            onClick={() => handleOpenEdit(cat)}
            whileHover={{ scale: 1.002, x: 2 }}
            className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100 cursor-pointer"
            style={{ borderLeft: `3px solid ${cat.color}` }}
          >
            {/* Left: Icon & Title/Status Info */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto pl-0.5">
              <div 
                className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white shadow-sm shrink-0 transition-transform hover:scale-105"
                style={{ backgroundColor: cat.color }}
              >
                {(() => {
                  const IconComp = IconMap[cat.icon || 'Tag'] || Tag;
                  return <IconComp size={12} />;
                })()}
              </div>
              <div className="min-w-0 flex-1 sm:flex-initial">
                <h3 className="font-extrabold text-surface-900 dark:text-surface-900 text-[11px] sm:text-xs tracking-tight leading-none truncate">
                  {cat.name}
                </h3>
                <span className={cn(
                  "text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border inline-block mt-1 leading-none origin-left scale-90",
                  cat.isEssential 
                    ? "bg-surface-900 text-white border-surface-900 dark:bg-surface-800 dark:text-surface-100 dark:border-surface-700" 
                    : "bg-surface-100 text-surface-500 border-surface-300 dark:bg-surface-800 dark:text-surface-200 dark:border-surface-700"
                )}>
                  {cat.isEssential ? 'Fixed' : 'Variable'}
                </span>
              </div>
            </div>

            {/* Center: Budget Limit progress display (visible on sm+) */}
            <div className="hidden sm:flex flex-1 justify-center max-w-sm px-6">
              <div className="w-full space-y-1.5 text-left">
                <div className="flex justify-between items-baseline text-[9px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider leading-none">
                  <span>Assigned Bounds</span>
                  <span className="tabular-nums text-surface-900 dark:text-surface-900 font-extrabold text-xs">
                    {formatCurrency(cat.budget, settings.currency)}
                  </span>
                </div>
                <div className="h-1 bg-surface-200/50 dark:bg-surface-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-300"
                    style={{ 
                      backgroundColor: cat.color,
                      width: `${cat.budget > 0 ? 100 : 0}%`
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right: Assigned budget description */}
            <div className="flex flex-col items-start sm:items-end w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-surface-200/50 dark:border-surface-300/10 sm:border-t-0 shrink-0 pr-2">
              <p className="text-[8px] font-black text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-0.5 leading-none">Limit</p>
              <p className="text-xs sm:text-[13px] font-black text-surface-900 dark:text-surface-900 mt-1 tabular-nums leading-none font-sans">
                {formatCurrency(cat.budget, settings.currency)}
              </p>
            </div>
          </motion.div>
        ))}

        {categories.length === 0 && (
          <div className="col-span-full py-20 bg-surface-100 rounded-3xl border border-dashed border-surface-300 flex flex-col items-center gap-4 text-center card-professional">
            <div className="w-16 h-16 bg-surface-200 rounded-2xl flex items-center justify-center text-surface-400">
              <Tag size={32} />
            </div>
            <div>
              <p className="font-bold text-surface-900 text-xl tracking-tight">No Categories Found</p>
              <p className="text-sm text-surface-500 max-w-sm mx-auto mt-1 font-medium">Create custom categorization groups to structure your financial dashboard.</p>
            </div>
            <button 
              onClick={handleOpenAdd}
              className="btn-secondary"
            >
              Add Custom Category
            </button>
          </div>
        )}
      </div>

      {/* Floating Action Button (FAB) inside Categories Scaffold */}
      <button
        id="fab-categories-trigger"
        onClick={handleOpenAdd}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Create Category"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Add / Edit Modal Drawer */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 cursor-default"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative bg-white dark:bg-[#111622] max-w-md w-full rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-850 z-10 flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight leading-none">
                      {editingCategory ? 'Edit Category' : 'Create Category'}
                    </h3>
                    <p className="text-xs text-slate-550 dark:text-slate-400 mt-1 pb-0.5 font-sans">
                      Configure your category envelope boundaries
                    </p>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setIsAddModalOpen(false)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
                    aria-label="Close modal"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              {/* Scrollable Form Content */}
              <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar-thin">
                  
                  {/* Category Card Realtime Preview */}
                  <div className="p-3 rounded-xl border border-slate-200/60 dark:border-slate-850/60 bg-slate-50/50 dark:bg-[#161d2a]/50 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-505 dark:text-slate-400">
                      Envelope Preview
                    </span>
                    <div 
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0f131c] flex items-center justify-between gap-3 shadow-none"
                      style={{ borderLeft: `4px solid ${catColor}` }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div 
                          className="w-7.5 h-7.5 rounded-lg flex items-center justify-center font-bold text-white shadow-sm shrink-0 transition-transform"
                          style={{ backgroundColor: catColor }}
                        >
                          {(() => {
                            const IconComp = IconMap[catIcon || 'Tag'] || Tag;
                            return <IconComp size={13} />;
                          })()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm tracking-tight leading-none truncate">
                            {catName ? catName : 'Category Name'}
                          </h4>
                          <span className={cn(
                            "text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border inline-block mt-1 leading-none scale-90 origin-left",
                            catIsEssential 
                              ? "bg-slate-950 text-white border-slate-950 dark:bg-slate-850 dark:text-slate-200 dark:border-slate-755" 
                              : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          )}>
                            {catIsEssential ? 'Fixed' : 'Variable'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-[8px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">Monthly Limit</p>
                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums leading-none">
                          {formatCurrency(parseFloat(catBudget) || 0, settings.currency)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Field: Category name */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-350 block leading-none">
                      Group Name
                    </label>
                    <div className="relative flex items-stretch">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        {(() => {
                          const IconComp = IconMap[catIcon || 'Tag'] || Tag;
                          return <IconComp size={14} className="text-slate-400 dark:text-slate-500" />;
                        })()}
                      </div>
                      <input 
                        type="text" 
                        placeholder="Enter unique key (e.g. Travel, Utilities)" 
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-extrabold text-slate-905 dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-sans"
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {/* Field: Limit bounds (only show if not Income or not restricted) */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-705 dark:text-slate-350 block leading-none">
                      Envelope Limit ({getCurrencySymbol(settings.currency)} / {settings.currency})
                    </label>
                    <div className="relative flex items-stretch">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <span className="text-sm font-black text-slate-900 dark:text-white select-none">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        type="number" 
                        placeholder="Monthly allowance amount" 
                        className="w-full pl-8 pr-12 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-black text-slate-905 dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-mono"
                        value={catBudget}
                        onChange={(e) => setCatBudget(e.target.value)}
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5">
                        <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
                          {settings.currency}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Field: Essential Check / Fixed spending */}
                  <div 
                    onClick={() => setCatIsEssential(!catIsEssential)}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none text-left",
                      catIsEssential 
                        ? "bg-slate-50/50 dark:bg-[#161d2a]/50 border-slate-300 dark:border-slate-705" 
                        : "bg-slate-50/10 dark:bg-[#161d2a]/10 border-slate-150 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-[#161d2a]/30"
                    )}
                  >
                    <input 
                      type="checkbox" 
                      id="checkbox-essential"
                      checked={catIsEssential}
                      onChange={(e) => setCatIsEssential(e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 accent-primary rounded-lg cursor-pointer shrink-0 mt-0.5"
                    />
                    <label htmlFor="checkbox-essential" className="text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none leading-relaxed">
                      Essential & Fixed Envelope Bound
                      <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-405 mt-0.5 max-w-sm normal-case">
                        Mandatory fixed overhead payments (rent, insurance, debts).
                      </span>
                    </label>
                  </div>

                  {/* Field: Custom Icon Picker */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-305 block leading-none">
                      Custom Category Icon
                    </label>
                    <div className="grid grid-cols-9 gap-1">
                      {PRESET_ICONS.map((iconName) => {
                        const IconComp = IconMap[iconName] || Tag;
                        const isSelected = catIcon === iconName;
                        return (
                          <button
                            key={`icon-picker-${iconName}`}
                            type="button"
                            onClick={() => setCatIcon(iconName)}
                            className={cn(
                              "aspect-square rounded-lg flex items-center justify-center border transition-all active:scale-95 cursor-pointer relative",
                              isSelected 
                                ? "bg-primary/10 border-primary text-primary" 
                                : "bg-slate-50 dark:bg-slate-900/60 text-slate-550 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-[#181f2a]"
                            )}
                            title={iconName}
                          >
                            <IconComp size={14} strokeWidth={isSelected ? 2.5 : 1.8} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Field: Custom Colors Picker */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-305 block leading-none">
                      Accent Palette
                    </label>
                    <div className="grid grid-cols-9 gap-1.5">
                      {PRESET_COLORS.map((color) => {
                        const isSelected = catColor === color;
                        return (
                          <button
                            key={`color-picker-${color}`}
                            type="button"
                            onClick={() => setCatColor(color)}
                            className={cn(
                              "w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer relative hover:scale-105 active:scale-90 shadow-sm",
                              isSelected ? "ring-4 ring-primary/20 dark:ring-primary/40 scale-105" : "opacity-85"
                            )}
                            style={{ backgroundColor: color }}
                          >
                            {isSelected && (
                              <Check size={12} className="text-white drop-shadow-md stroke-[3]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Footer Modal Action Buttons */}
                <div className="p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800/85 bg-slate-50/50 dark:bg-[#0d111b]/30">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    {editingCategory ? (
                      <>
                        {editingCategory.name !== 'Income' ? (
                          <button 
                            type="button" 
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete the "${editingCategory.name}" category? All existing items mapped to it will be preserved but lose their category bond.`)) {
                                deleteCategory(editingCategory.id);
                                setIsAddModalOpen(false);
                                setEditingCategory(null);
                              }
                            }}
                            className="w-full sm:w-auto px-4 py-3 text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/15 border border-rose-150 dark:border-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-xl cursor-pointer transition-all active:scale-95 leading-none h-[42px] flex items-center justify-center shrink-0 order-last sm:order-first"
                          >
                            Delete Category
                          </button>
                        ) : null}
                        <div className="flex-1 flex gap-2 w-full">
                          <button 
                            type="button" 
                            onClick={() => {
                              setIsAddModalOpen(false);
                              setEditingCategory(null);
                            }}
                            className="bg-slate-100 hover:bg-slate-200 dark:bg-[#1c2433] dark:hover:bg-[#283347] text-slate-700 dark:text-slate-200 border border-slate-300/40 dark:border-slate-800 px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer flex-1 text-center select-none transition-all h-[42px] flex items-center justify-center font-sans font-bold"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit" 
                            className="btn-primary flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer h-[42px] flex items-center justify-center shadow-md shadow-primary/10 hover:shadow-primary/20 hover:brightness-110"
                          >
                            Update Group
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <button 
                          type="button" 
                          onClick={() => {
                            setIsAddModalOpen(false);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 dark:bg-[#1c2433] dark:hover:bg-[#283347] text-slate-705 dark:text-slate-200 border border-slate-300/40 dark:border-slate-800 px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer flex-1 text-center select-none transition-all h-[42px] flex items-center justify-center font-sans font-bold"
                        >
                          Cancel
                        </button>
                        <button 
                          type="submit" 
                          className="btn-primary flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer h-[42px] flex items-center justify-center shadow-md shadow-primary/10 hover:shadow-primary/20 hover:brightness-110"
                        >
                          Confirm Category
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
