with open('src/components/About.tsx', 'w') as f:
    f.write("""import React from 'react';
import { AlignLeft, User, Share2, ExternalLink } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface AboutProps {
  onBack: () => void;
}

const About: React.FC<AboutProps> = ({ onBack }) => {
  const userName = 'Sharif Hossain';
  const userImage = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop';

  return (
    <div className="max-w-md mx-auto pb-24 font-sans select-none animate-fade-in bg-[#fbfbfe] dark:bg-surface-950 min-h-screen">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 pt-8 pb-4">
        <button onClick={onBack} className="text-[#7c3aed] dark:text-[#a78bfa] p-1 active:scale-95 transition-transform -ml-2">
          <AlignLeft size={28} strokeWidth={2} />
        </button>
        <div>
          <h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About Developer</h1>
          <button onClick={onBack} className="text-[13px] text-slate-500 font-medium mt-0.5 hover:text-[#7c3aed] transition-colors cursor-pointer block text-left">Back to Profile</button>
        </div>
      </div>

      {/* Profile Card */}
      <div className="mx-4 mt-2 rounded-[28px] bg-white dark:bg-surface-900 pt-8 pb-8 px-6 relative overflow-hidden flex flex-col items-center shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800">
        
        {/* Decorative Circles Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-purple-50/50 dark:border-purple-900/10 z-0"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full border border-purple-100/50 dark:border-purple-900/20 z-0"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] rounded-full border border-purple-200/50 dark:border-purple-900/30 z-0"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100px] h-[100px] rounded-full bg-purple-50 dark:bg-purple-900/40 z-0"></div>

        {/* Profile Avatar */}
        <div className="relative z-10 w-[96px] h-[96px] rounded-full border-[3px] border-[#7c3aed] dark:border-[#a78bfa] shadow-sm mb-4 bg-slate-200 p-[3px]">
          <img src={userImage} alt="Profile" className="w-full h-full object-cover rounded-full" />
          <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#7c3aed] border-2 border-white dark:border-surface-900 rounded-full flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </div>
        </div>

        {/* Info */}
        <h2 className="text-[22px] font-bold text-slate-900 dark:text-white relative z-10 mb-1">{userName}</h2>
        <p className="text-[15px] font-bold text-[#7c3aed] dark:text-[#a78bfa] relative z-10 mb-5">UFTB</p>

        {/* Badges */}
        <div className="relative z-10 bg-slate-50 dark:bg-surface-800 rounded-full px-5 py-2.5 flex items-center gap-3">
          <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Innovator</span>
          <div className="w-1.5 h-1.5 rounded-full bg-[#7c3aed]"></div>
          <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Developer</span>
          <div className="w-1.5 h-1.5 rounded-full bg-[#7c3aed]"></div>
          <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Learner</span>
        </div>
      </div>

      {/* About Me Card */}
      <div className="mx-4 mt-5 bg-white dark:bg-surface-900 rounded-[28px] shadow-[0_2px_15px_-5px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-full bg-[#f5f3ff] dark:bg-purple-900/30 text-[#7c3aed] dark:text-[#a78bfa] flex items-center justify-center shrink-0">
            <User size={16} strokeWidth={2} />
          </div>
          <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">About Me</h3>
        </div>
        <p className="text-[14px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
          Passionate about creating innovative solutions and building impactful digital experiences. Always learning, exploring, and pushing boundaries.
        </p>
      </div>

      {/* Social Card */}
      <div className="mx-4 mt-5 bg-white dark:bg-surface-900 rounded-[28px] shadow-[0_2px_15px_-5px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-full bg-[#f5f3ff] dark:bg-purple-900/30 text-[#7c3aed] dark:text-[#a78bfa] flex items-center justify-center shrink-0">
            <Share2 size={16} strokeWidth={2} />
          </div>
          <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">Social</h3>
        </div>
        
        <div className="flex items-center justify-between group cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-[42px] h-[42px] rounded-full bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-[15px] text-slate-900 dark:text-white leading-tight">YouTube</span>
              <span className="text-[13px] text-slate-500 font-medium">@uniquetpoint</span>
            </div>
          </div>
          <ExternalLink size={20} className="text-[#7c3aed] opacity-70 group-hover:opacity-100 transition-opacity" strokeWidth={1.5} />
        </div>
      </div>

    </div>
  );
};

export default About;
""")
