
/**
 * Service for interacting with Google Drive API
 * Handles backup and restore of application state
 */

const DRIVE_API_URL = 'https://www.googleapis.com/drive/v3/files';
const BACKUP_FILENAME = 'my_expense_backup.json';

export const DriveService = {
  /**
   * Search for an existing backup file in Google Drive
   */
  async findBackupFile(accessToken: string): Promise<string | null> {
    const query = encodeURIComponent(`name = '${BACKUP_FILENAME}' and trashed = false`);
    const response = await fetch(`${DRIVE_API_URL}?q=${query}&fields=files(id, name)`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to search for backup file');
    }

    const data = await response.json();
    return data.files && data.files.length > 0 ? data.files[0].id : null;
  },

  /**
   * Create or update a backup file in Google Drive
   */
  async saveBackup(accessToken: string, content: any): Promise<void> {
    const existingFileId = await this.findBackupFile(accessToken);
    const body = JSON.stringify(content);
    const blob = new Blob([body], { type: 'application/json' });

    if (existingFileId) {
      // Update existing file
      const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`;
      const response = await fetch(uploadUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: blob,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to update backup file');
      }
    } else {
      // Create new file
      // First, create the metadata
      const metadataResponse = await fetch(DRIVE_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: BACKUP_FILENAME,
          mimeType: 'application/json',
        }),
      });

      if (!metadataResponse.ok) {
        const error = await metadataResponse.json();
        throw new Error(error.error?.message || 'Failed to create backup metadata');
      }

      const metadata = await metadataResponse.json();
      const fileId = metadata.id;

      // Then upload the content
      const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
      const response = await fetch(uploadUrl, {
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
    }
  },

  /**
   * Download the backup file content from Google Drive
   */
  async loadBackup(accessToken: string): Promise<any> {
    const fileId = await this.findBackupFile(accessToken);
    if (!fileId) {
      throw new Error('No backup file found in Google Drive');
    }

    const response = await fetch(`${DRIVE_API_URL}/${fileId}?alt=media`, {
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
