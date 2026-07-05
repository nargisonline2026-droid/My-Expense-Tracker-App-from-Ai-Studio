const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `                {accessToken && (
                  <>
                    <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5 text-left max-w-[80%]">
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Perfectly Synchronize For Every Device</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Automatically sync in background whenever data changes.</p>
                      </div>
                      <button 
                        onClick={() => updateSettings({ driveAutoSync: !settings.driveAutoSync })}
                        className={\`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none \${settings.driveAutoSync ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}\`}
                      >
                        <span className={\`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out \${settings.driveAutoSync ? 'translate-x-5' : 'translate-x-0'}\`} />
                      </button>
                    </div>
                  </>
                )}`;

const insertion = `                {accessToken && (
                  <>
                    <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5 text-left max-w-[80%]">
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Perfectly Synchronize For Every Device</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Automatically sync in background whenever data changes.</p>
                      </div>
                      <button 
                        onClick={() => updateSettings({ driveAutoSync: !settings.driveAutoSync })}
                        className={\`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none \${settings.driveAutoSync ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}\`}
                      >
                        <span className={\`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out \${settings.driveAutoSync ? 'translate-x-5' : 'translate-x-0'}\`} />
                      </button>
                    </div>

                    <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5 text-left max-w-[80%]">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">Scheduled Background Backups</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Automate backups daily or weekly at a specific time.</p>
                        </div>
                        <select 
                          value={settings.backupSchedule || 'none'}
                          onChange={(e) => updateSettings({ backupSchedule: e.target.value })}
                          className="bg-slate-100 dark:bg-surface-800 border-none rounded-xl text-xs font-bold px-3 py-2 outline-none text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="none">Disabled</option>
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                        </select>
                      </div>
                      
                      {settings.backupSchedule && settings.backupSchedule !== 'none' && (
                        <div className="flex items-center justify-between pl-4 border-l-2 border-slate-100 dark:border-surface-800 ml-2">
                           <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Backup Time</p>
                           <input
                             type="time"
                             value={settings.backupTime || '00:00'}
                             onChange={(e) => updateSettings({ backupTime: e.target.value })}
                             className="bg-slate-100 dark:bg-surface-800 border-none rounded-xl text-xs font-bold px-3 py-1.5 outline-none text-slate-900 dark:text-white cursor-pointer"
                           />
                        </div>
                      )}
                    </div>
                  </>
                )}`;

content = content.replace(target, insertion);

fs.writeFileSync('src/components/Settings.tsx', content);
