const fs = require('fs');
let content = fs.readFileSync('src/contexts/AppContext.tsx', 'utf8');

// Update imports
if (!content.includes('DriveBackupFile')) {
  content = content.replace("import { DriveService } from '../services/driveService';", "import { DriveService, DriveBackupFile } from '../services/driveService';");
}

// Update AppContextType
content = content.replace(
  "  restoreFromDrive: () => Promise<void>;",
  "  restoreFromDrive: (fileId?: string) => Promise<void>;\n  getAvailableBackups: () => Promise<DriveBackupFile[]>;\n  loadBackupPreview: (fileId?: string) => Promise<any>;"
);

// Add getAvailableBackups
const restoreFromDriveFunc = `  const restoreFromDrive = async () => {`;
const getAvailableBackupsFunc = `  const getAvailableBackups = async () => {
    if (!accessToken) {
      throw new Error("Authentication token missing.");
    }
    return await DriveService.getAvailableBackups(accessToken);
  };

  const loadBackupPreview = async (fileId?: string) => {
    if (!accessToken) {
      throw new Error("Authentication token missing.");
    }
    return await DriveService.loadBackup(accessToken, fileId);
  };

  const restoreFromDrive = async (fileId?: string) => {`;
content = content.replace(restoreFromDriveFunc, getAvailableBackupsFunc);

// Update restoreFromDrive content
const restoreOld = `    if (!window.confirm("This will overwrite all current data with the backup from Google Drive. Continue?")) {
      return;
    }

    try {
      const data = await DriveService.loadBackup(accessToken);`;

const restoreNew = `    try {
      const data = await DriveService.loadBackup(accessToken, fileId);`;
content = content.replace(restoreOld, restoreNew);

// Export context functions
content = content.replace(
  "      restoreFromDrive,",
  "      restoreFromDrive,\n      getAvailableBackups,\n      loadBackupPreview,"
);

fs.writeFileSync('src/contexts/AppContext.tsx', content);
