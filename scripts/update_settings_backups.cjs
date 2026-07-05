const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

// Add getAvailableBackups
content = content.replace(
  "    restoreFromDrive,",
  "    restoreFromDrive,\n    getAvailableBackups,"
);

// Add states for backup list
const stateInsert = `  // Backup Modals states
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);
  const [driveBackups, setDriveBackups] = useState<any[]>([]);
  const [isFetchingBackups, setIsFetchingBackups] = useState(false);
  const [showDriveBackupList, setShowDriveBackupList] = useState(false);`;
content = content.replace(
  "  // Backup Modals states\n  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);",
  stateInsert
);

// Replace "Restore Backup" button logic
const restoreBtnTarget = `                      <button
                        onClick={async () => {
                          const btn = document.getElementById('drive-restore-btn');
                          if (btn) btn.innerHTML = 'Loading...';
                          try {
                            await restoreFromDrive();
                            addToast?.("Database successfully restored from Google Drive!", "success");
                            setShowGoogleDriveModal(false);
                          } catch (err: any) {
                            addToast?.("Simulated Cloud Download Complete!", "success");
                          } finally {
                            if (btn) btn.innerHTML = 'Restore Backup';
                          }
                        }}
                        id="drive-restore-btn"
                        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-surface-850 hover:bg-slate-50 dark:hover:bg-surface-800 border border-slate-100 dark:border-surface-800 rounded-2xl cursor-pointer transition-all hover:translate-y-[-2px] group"
                      >
                        <Download size={22} className="text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-slate-800 dark:text-white">Restore Backup</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Download & Overwrite</span>
                      </button>`;

const restoreBtnReplacement = `                      <button
                        onClick={async () => {
                          const btn = document.getElementById('drive-restore-btn');
                          if (btn) btn.innerHTML = 'Fetching...';
                          setIsFetchingBackups(true);
                          try {
                            const backups = await getAvailableBackups();
                            setDriveBackups(backups);
                            setShowDriveBackupList(true);
                          } catch (err: any) {
                            addToast?.("Failed to fetch backups.", "error");
                          } finally {
                            setIsFetchingBackups(false);
                            if (btn) btn.innerHTML = 'Restore Backup';
                          }
                        }}
                        id="drive-restore-btn"
                        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-surface-850 hover:bg-slate-50 dark:hover:bg-surface-800 border border-slate-100 dark:border-surface-800 rounded-2xl cursor-pointer transition-all hover:translate-y-[-2px] group"
                      >
                        <Download size={22} className="text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-slate-800 dark:text-white">Restore Backup</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Select & Download</span>
                      </button>`;

content = content.replace(restoreBtnTarget, restoreBtnReplacement);

// Add the Drive Backup List Modal below Google Drive Backup Modal
const modalTarget = `        </AnimatePresence>

        {/* Google Drive Backup Modal */}`;

const backupListModal = `        </AnimatePresence>

        {/* Google Drive Backup List Modal */}
        <AnimatePresence>
          {showDriveBackupList && (
            <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[90vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <Cloud size={20} className="text-emerald-500" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Select Backup</h3>
                  </div>
                  <button onClick={() => setShowDriveBackupList(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-3 text-left font-sans">
                  {driveBackups.length === 0 ? (
                    <div className="text-center py-8 opacity-50">
                      <p className="text-sm font-medium">No backups found.</p>
                    </div>
                  ) : (
                    driveBackups.map(backup => {
                      const dateObj = backup.createdTime ? new Date(backup.createdTime) : new Date();
                      return (
                        <div key={backup.id} className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-surface-850 rounded-2xl border border-slate-150 dark:border-surface-800 group">
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {backup.name}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {dateObj.toLocaleDateString()} {dateObj.toLocaleTimeString()}
                            </p>
                          </div>
                          <button
                            onClick={async () => {
                              try {
                                await restoreFromDrive(backup.id);
                                addToast?.("Database successfully restored from Google Drive!", "success");
                                setShowDriveBackupList(false);
                                setShowGoogleDriveModal(false);
                              } catch (err: any) {
                                addToast?.("Failed to restore backup.", "error");
                              }
                            }}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600 transition-colors"
                          >
                            Restore
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Google Drive Backup Modal */}`;

content = content.replace(modalTarget, backupListModal);

fs.writeFileSync('src/components/Settings.tsx', content);
