with open('src/components/About.tsx', 'w') as f:
    f.write("""import React from 'react';
import { AlignLeft, User, Share2, ExternalLink } from 'lucide-react';

interface AboutProps {
  onBack: () => void;
}

const About: React.FC<AboutProps> = ({ onBack }) => {
  const userName = 'Sharif Hossain';
  const userImage = 'https://api.dicebear.com/9.x/micah/svg?seed=Developer&backgroundColor=b91c1c';

  return (
    <div className="max-w-md mx-auto h-[100dvh] w-full font-sans select-none animate-fade-in bg-[#fbfbfe] dark:bg-surface-950 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-3 pb-2 shrink-0 h-14">
        <button onClick={onBack} className="text-[#7c3aed] dark:text-[#a78bfa] p-1 active:scale-95 transition-transform -ml-2">
          <AlignLeft size={24} strokeWidth={2} />
        </button>
        <div>
          <h1 className="text-[17px] font-extrabold text-slate-900 dark:text-white leading-tight">About Developer</h1>
          <button onClick={onBack} className="text-[11px] text-slate-500 font-medium hover:text-[#7c3aed] transition-colors cursor-pointer block text-left">Back to Profile</button>
        </div>
      </div>

      <div className="flex-1 px-4 pb-3 flex flex-col gap-2.5 overflow-y-auto justify-start sm:justify-center">
        {/* Profile Card */}
        <div className="rounded-[20px] bg-white dark:bg-surface-900 p-4 relative overflow-hidden flex flex-col items-center shadow-[0_2px_15px_-5px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800 shrink-0 mt-1">
          
          {/* Colorful Decorative Circles Background */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] rounded-full border border-pink-100 dark:border-pink-900/20 z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] rounded-full border border-purple-200 dark:border-purple-900/30 z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120px] h-[120px] rounded-full border border-blue-200 dark:border-blue-900/40 z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60px] h-[60px] rounded-full bg-gradient-to-tr from-purple-100 via-pink-100 to-blue-100 dark:from-purple-900/40 dark:via-pink-900/40 dark:to-blue-900/40 z-0 blur-sm"></div>

          {/* Profile Avatar */}
          <div className="relative z-10 w-[64px] h-[64px] rounded-full border-[2px] border-white dark:border-surface-800 shadow-sm mb-2 bg-slate-200 overflow-visible">
            <img src={userImage} alt="Profile" className="w-full h-full object-cover rounded-full" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#7c3aed] border-[1.5px] border-white dark:border-surface-900 rounded-full flex items-center justify-center shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3 text-white" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </div>
          </div>

          {/* Info */}
          <h2 className="text-[16px] font-bold text-slate-900 dark:text-white relative z-10 mb-2">{userName}</h2>
          
          {/* Badges */}
          <div className="relative z-10 bg-slate-50 dark:bg-surface-800 rounded-full px-3 py-1.5 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Innovator</span>
            <div className="w-1 h-1 rounded-full bg-[#7c3aed]"></div>
            <span className="text-[11px] font-semibold text-fuchsia-600 dark:text-fuchsia-400">Developer</span>
            <div className="w-1 h-1 rounded-full bg-[#7c3aed]"></div>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Learner</span>
          </div>
        </div>

        {/* About Me Card */}
        <div className="bg-white dark:bg-surface-900 rounded-[20px] shadow-[0_2px_10px_-5px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800 p-3 shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-[#f5f3ff] dark:bg-purple-900/30 text-[#7c3aed] flex items-center justify-center shrink-0">
              <User size={12} strokeWidth={2.5} />
            </div>
            <h3 className="font-bold text-[13px] text-slate-900 dark:text-white">About Me</h3>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-snug font-medium">
            Passionate about creating innovative solutions and building impactful digital experiences. Always learning, exploring, and pushing boundaries.
          </p>
        </div>

        {/* Social Card */}
        <div className="bg-white dark:bg-surface-900 rounded-[20px] shadow-[0_2px_10px_-5px_rgba(0,0,0,0.05)] border border-slate-50 dark:border-surface-800 p-3 shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-[#f5f3ff] dark:bg-purple-900/30 text-[#7c3aed] flex items-center justify-center shrink-0">
              <Share2 size={12} strokeWidth={2.5} />
            </div>
            <h3 className="font-bold text-[13px] text-slate-900 dark:text-white">Social</h3>
          </div>
          
          <a href="https://www.youtube.com/@uniquetpoint" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between group cursor-pointer w-full">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-[13px] text-slate-900 dark:text-white leading-tight">YouTube</span>
                <span className="text-[11px] text-slate-500 font-medium">@uniquetpoint</span>
              </div>
            </div>
            <ExternalLink size={16} className="text-[#7c3aed] opacity-70 group-hover:opacity-100 transition-opacity" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default About;
""")
