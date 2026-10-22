/**
 * Service for interacting with Google Drive API
 * Handles backup and restore of application state
 */

const DRIVE_API_URL = 'https://www.googleapis.com/drive/v3/files';
const BACKUP_FILENAME_PREFIX = 'my_expense_backup_';

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 30000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    throw error;
  }
}

export interface DriveBackupFile {
  id: string;
  name: string;
  createdTime: string;
}

export const DriveService = {
  /**
   * Helper to find or create a folder in Drive
   */
  async findOrCreateFolder(accessToken: string, folderName: string, parentId: string | null = null): Promise<string> {
    const parentQuery = parentId ? ` and '${parentId}' in parents` : '';
    const query = encodeURIComponent(`name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${parentQuery}`);
    
    const response = await fetchWithTimeout(`${DRIVE_API_URL}?q=${query}&fields=files(id, name)`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }

    // Create the folder
    const metadata: any = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    };
    if (parentId) {
      metadata.parents = [parentId];
    }

    const createResponse = await fetchWithTimeout(DRIVE_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });
    
    if (!createResponse.ok) {
      const error = await createResponse.json();
      throw new Error(error.error?.message || `Failed to create folder ${folderName}`);
    }
    
    const created = await createResponse.json();
    return created.id;
  },

  /**
   * Ensure /MyExpense/DataSave folder structure exists and return DataSave folder ID
   */
  async getTargetFolderId(accessToken: string): Promise<string> {
    const myExpenseFolderId = await this.findOrCreateFolder(accessToken, 'MyExpense');
    const dataSaveFolderId = await this.findOrCreateFolder(accessToken, 'DataSave', myExpenseFolderId);
    return dataSaveFolderId;
  },

  /**
   * Search for all backup files in Google Drive folder
   */
  async findBackupFiles(accessToken: string, parentFolderId: string): Promise<DriveBackupFile[]> {
    const query = encodeURIComponent(`'${parentFolderId}' in parents and trashed = false and name contains 'my_expense_backup'`);
    
    const response = await fetchWithTimeout(`${DRIVE_API_URL}?q=${query}&fields=files(id, name, createdTime)&orderBy=createdTime desc`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to search for backup files');
    }
    
    const data = await response.json();
    return data.files || [];
  },

  /**
   * Search for an existing backup file in Google Drive (Legacy)
   */
  async findBackupFile(accessToken: string, parentFolderId?: string): Promise<string | null> {
    let parentQuery = '';
    if (parentFolderId) { 
      parentQuery = ` and '${parentFolderId}' in parents`;
    }
    const query = encodeURIComponent(`name = 'my_expense_backup.json' and trashed = false${parentQuery}`);
    
    const response = await fetchWithTimeout(`${DRIVE_API_URL}?q=${query}&fields=files(id, name)`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    return data.files && data.files.length > 0 ? data.files[0].id : null;
  },

  /**
   * Create or update a backup file in Google Drive
   */
  async saveBackup(accessToken: string, content: any): Promise<void> {
    const folderId = await this.getTargetFolderId(accessToken);
    const existingFiles = await this.findBackupFiles(accessToken, folderId);
    
    const body = JSON.stringify(content);
    const blob = new Blob([body], { type: 'application/json' });
    
    const newFilename = `my_expense_backup_${new Date().toISOString().replace(/:/g, '-')}.json`;
    
    if (existingFiles.length >= 10) {
      // Keep only the 9 most recent files to leave room for the new one (total 10)
      const filesToDelete = existingFiles.slice(9);
      for (const file of filesToDelete) {
        await fetchWithTimeout(`${DRIVE_API_URL}/${file.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` }
        }).catch(() => {});
      }
    }
    
    // Create new file
    const metadataResponse = await fetchWithTimeout(DRIVE_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: newFilename,
        mimeType: 'application/json',
        parents: [folderId]
      }),
    });
    
    if (!metadataResponse.ok) {
      const error = await metadataResponse.json();
      throw new Error(error.error?.message || 'Failed to create backup metadata');
    }
    
    const metadata = await metadataResponse.json();
    const fileId = metadata.id;
    
    // Upload content
    const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
    const response = await fetchWithTimeout(uploadUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: blob,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to upload backup content');
    }
  },
  
  /**
   * Fetch all backup files available for restore
   */
  async getAvailableBackups(accessToken: string): Promise<DriveBackupFile[]> {
    const folderId = await this.getTargetFolderId(accessToken);
    return await this.findBackupFiles(accessToken, folderId);
  },

  /**
   * Download the backup file content from Google Drive
   */
  async loadBackup(accessToken: string, fileId?: string): Promise<any> {
    const folderId = await this.getTargetFolderId(accessToken);
    
    let targetFileId = fileId;
    if (!targetFileId) {
       const files = await this.findBackupFiles(accessToken, folderId);
       if (files.length > 0) {
          targetFileId = files[0].id;
       } else {
          // Check for legacy file
          const legacyFileId = await this.findBackupFile(accessToken, folderId) || await this.findBackupFile(accessToken);
          if (legacyFileId) {
             targetFileId = legacyFileId;
          } else {
             throw new Error('No backup file found in Google Drive');
          }
       }
    }
    
    return this.downloadFile(accessToken, targetFileId);
  },
  
  async downloadFile(accessToken: string, fileId: string): Promise<any> {
    const response = await fetchWithTimeout(`${DRIVE_API_URL}/${fileId}?alt=media`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to download backup file');
    }
    
    return await response.json();
  }
};
