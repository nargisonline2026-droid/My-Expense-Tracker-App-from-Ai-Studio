import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { ConfirmModal } from './ConfirmModal';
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
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form State for Adding / Editing Group
  const [catName, setCatName] = useState('');
  const [catBudget, setCatBudget] = useState('0');
  const [catColor, setCatColor] = useState('#a855f7');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catIsEssential, setCatIsEssential] = useState(false);

  const PRESET_COLORS = [
    '#a855f7', // Purple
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
    setCatName('Others');
    setCatBudget('0');
    setCatColor('#a855f7');
    setCatIcon('Tag');
    setCatIsEssential(false);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatBudget(cat.budget.toString());
    setCatColor(cat.color || '#a855f7');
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
    <div id="categories-screen" className="pb-12 bg-surface-50 min-h-screen relative overflow-hidden -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      {/* Blue Header Section */}
      <div className="bg-[#386df6] px-6 pt-12 pb-24 rounded-b-[40px] text-white">
        <div className="flex items-center justify-between mb-2">
           <button className="text-white hover:text-white/80 p-2 -ml-2 transition-colors">
              {/* Back button placeholder */}
              <div className="w-5 h-5" />
           </button>
           <h2 className="text-xl font-bold tracking-wide">Categories</h2>
           <button className="text-white hover:text-white/80 p-2 -mr-2 transition-colors">
              <div className="w-5 h-5 rounded-md border-2 border-white flex items-center justify-center relative">
                 <div className="absolute top-0 left-1 w-1 h-1 bg-white rounded-full -mt-1.5"></div>
                 <div className="absolute top-0 right-1 w-1 h-1 bg-white rounded-full -mt-1.5"></div>
              </div>
           </button>
        </div>
      </div>

      {/* Overlapping Summary Card */}
      <div className="px-6 -mt-16 relative z-10 max-w-2xl mx-auto">
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-slate-100 flex items-center justify-between">
           <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">Category List</h3>
              <p className="text-[11px] font-medium text-slate-400">Configure visual cues and financial boundaries</p>
           </div>
           <div className="flex items-center justify-center w-12 h-12 bg-blue-50 text-[#386df6] rounded-2xl font-black text-lg">
              {categories.length}
           </div>
        </div>
      </div>

      {/* Minimized Category List (Highly Responsive) */}
      <div className="flex flex-col gap-2.5 sm:gap-3 px-4 sm:px-6 max-w-2xl mx-auto mt-4 pb-20">
        {categories.map((cat) => (
          <div 
            key={cat.id} 
            onClick={() => handleOpenEdit(cat)}
            className="group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-center justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden"
          >
            {/* Left: Icon & Title/Status Info */}
            <div className="flex items-center gap-3 w-full">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-sm shrink-0"
                style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
              >
                {(() => {
                  const IconComp = IconMap[cat.icon || 'Tag'] || Tag;
                  return <IconComp size={20} strokeWidth={2.5} />;
                })()}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-slate-900 text-[15px] tracking-tight leading-tight mb-1 truncate">
                  {cat.name}
                </h3>
                <div className="flex items-center gap-2">
                   <span className={cn(
                     "text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded leading-none",
                     cat.isEssential 
                       ? "bg-slate-100 text-slate-600" 
                       : "bg-blue-50 text-blue-500"
                   )}>
                     {cat.isEssential ? 'Fixed' : 'Variable'}
                   </span>
                   {cat.budget > 0 && (
                      <span className="text-[10px] font-medium text-slate-400">
                         Limit: {formatCurrency(cat.budget, settings.currency)}
                      </span>
                   )}
                </div>
              </div>
            </div>

            {/* Right: Assigned budget description */}
            <div className="flex flex-col items-end text-right shrink-0">
               <button className="text-slate-300 hover:text-slate-500 transition-colors p-2 -mr-2">
                  <Edit2 size={16} />
               </button>
            </div>
          </div>
        ))}

        {categories.length === 0 && (
          <div className="col-span-full py-20 bg-slate-50 rounded-3xl border border-dashed border-slate-200 flex flex-col items-center gap-4 text-center mt-4">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 shadow-sm">
              <Tag size={24} />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-lg tracking-tight">No Categories Found</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 font-medium">Create custom categorization groups to structure your financial dashboard.</p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button 
                onClick={handleOpenAdd}
                className="bg-[#386df6] hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-full text-xs transition-colors"
              >
                Add Category
              </button>
              <button 
                onClick={() => {
                  import('../constants').then(({ DEFAULT_CATEGORIES }) => {
                    DEFAULT_CATEGORIES.forEach(cat => {
                      addCategory({
                        name: cat.name,
                        icon: cat.icon,
                        budget: cat.budget,
                        color: cat.color,
                        isEssential: cat.isEssential
                      });
                    });
                  });
                }}
                className="bg-surface-200 hover:bg-surface-300 dark:bg-surface-700 dark:hover:bg-surface-600 text-surface-900 dark:text-white font-bold py-2 px-6 rounded-full text-xs transition-colors"
              >
                Load Defaults
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Button (FAB) inside Categories Scaffold */}
      <button
        id="fab-categories-trigger"
        onClick={handleOpenAdd}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-[#386df6] text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(56, 109, 246, 0.4)` }}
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
                              ? "bg-slate-950 text-white border-slate-950 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700" 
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
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-sans"
                        value={catName ?? ''}
                        onChange={(e) => setCatName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {['Housing', 'Groceries', 'Utilities', 'Transportation', 'Healthcare', 'Dining Out', 'Entertainment', 'Shopping', 'Travel', 'Others'].map(popName => (
                        <button
                          key={popName}
                          type="button"
                          onClick={() => setCatName(popName)}
                          className={cn(
                            "px-2 py-1 text-[10px] font-bold rounded-lg transition-colors border",
                            catName === popName 
                              ? "bg-primary text-white border-primary" 
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
                          )}
                        >
                          {popName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Field: Limit bounds (only show if not Income or not restricted) */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-350 block leading-none">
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
                        className="w-full pl-8 pr-12 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-black text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-mono"
                        value={catBudget ?? ''}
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
                        ? "bg-slate-50/50 dark:bg-[#161d2a]/50 border-slate-300 dark:border-slate-700" 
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
                              setIsAddModalOpen(false);
                              setIsDeleteModalOpen(true);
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
                          className="bg-slate-100 hover:bg-slate-200 dark:bg-[#1c2433] dark:hover:bg-[#283347] text-slate-700 dark:text-slate-200 border border-slate-300/40 dark:border-slate-800 px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer flex-1 text-center select-none transition-all h-[42px] flex items-center justify-center font-sans font-bold"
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
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Category"
        message={`Are you sure you want to delete the "${editingCategory?.name}" category? All existing items mapped to it will be preserved but lose their category bond.`}
        onConfirm={() => {
          if (editingCategory) {
            deleteCategory(editingCategory.id);
            setIsAddModalOpen(false);
            setEditingCategory(null);
          }
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setEditingCategory(null);
        }}
      />
    </div>
  );
}
