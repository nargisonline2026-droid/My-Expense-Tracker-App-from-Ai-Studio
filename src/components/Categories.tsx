import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Tag, Plus, Edit2, Trash2, X, Check, Eye } from 'lucide-react';
import { Category } from '../types';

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
            whileHover={{ scale: 1.002, x: 2 }}
            className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100"
            style={{ borderLeft: `3px solid ${cat.color}` }}
          >
            {/* Left: Icon & Title/Status Info */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto pl-0.5">
              <div 
                className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white shadow-sm shrink-0 transition-transform hover:scale-105"
                style={{ backgroundColor: cat.color }}
              >
                <Tag size={12} />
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

            {/* Right: Assigned budget description & Quick Actions */}
            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-surface-200/50 dark:border-surface-300/10 sm:border-t-0 shrink-0">
              <div className="text-left sm:text-right pr-1">
                <p className="text-[8px] font-black text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-0.5 leading-none">Limit</p>
                <p className="text-xs sm:text-[13px] font-black text-surface-900 dark:text-surface-900 mt-1 tabular-nums leading-none font-sans">
                  {formatCurrency(cat.budget, settings.currency)}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="h-5 w-px bg-surface-200 dark:bg-surface-300/20" />
                <button 
                  onClick={() => handleOpenEdit(cat)} 
                  className="p-1 px-1.5 text-surface-400 hover:text-black dark:text-surface-400 dark:hover:text-white hover:bg-surface-100 dark:hover:bg-surface-800 rounded-md transition-all shrink-0 cursor-pointer"
                  title="Configure"
                >
                  <Edit2 size={12} />
                </button>
                {cat.name !== 'Income' && (
                  <button 
                    onClick={() => deleteCategory(cat.id)} 
                    className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-md transition-all shrink-0 cursor-pointer"
                    title="Delete Group"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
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
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-surface-50 max-w-md w-full p-8 rounded-3xl shadow-2xl border border-surface-300 z-10 space-y-6 card-professional"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-2xl text-surface-900 tracking-tight">
                    {editingCategory ? 'Edit Category' : 'Create Category'}
                  </h3>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-1">Configure Category Envelope</p>
                </div>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 text-surface-400 hover:text-surface-900 hover:bg-surface-250 rounded-xl transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-surface-500">Group Name</label>
                  <input 
                    type="text" 
                    placeholder="Enter unique key (e.g. Travel, Utilities)" 
                    className="input-standard"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-surface-500">Envelope Limit ({settings.currency})</label>
                  <input 
                    type="number" 
                    placeholder="Monthly allocation budget" 
                    className="input-standard font-mono text-base font-extrabold"
                    value={catBudget}
                    onChange={(e) => setCatBudget(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-3 bg-surface-200 p-4 rounded-2xl border border-surface-300">
                  <input 
                    type="checkbox" 
                    id="checkbox-essential"
                    checked={catIsEssential}
                    onChange={(e) => setCatIsEssential(e.target.checked)}
                    className="w-5 h-5 accent-primary rounded-lg cursor-pointer"
                  />
                  <label htmlFor="checkbox-essential" className="text-xs font-bold text-surface-700 cursor-pointer select-none">
                    Essential / Fixed Spending Category
                    <span className="block text-[10px] font-medium text-surface-400 mt-0.5Normal">This spending is mandatory and cannot be avoided or heavily adjusted.</span>
                  </label>
                </div>

                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-wider text-surface-500">Custom Accent Palette</label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCatColor(color)}
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer relative",
                          catColor === color ? "scale-110 shadow-lg" : "hover:scale-105 opacity-80"
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {catColor === color && (
                          <Check size={16} className="text-white drop-shadow-md stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between gap-4 border-t border-surface-200">
                  <button 
                    type="button" 
                    onClick={() => setIsAddModalOpen(false)}
                    className="btn-secondary flex-1 py-3"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn-primary flex-1 py-3"
                  >
                    {editingCategory ? 'Update' : 'Confirm'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
