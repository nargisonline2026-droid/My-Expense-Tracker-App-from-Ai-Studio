import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  onSnapshot,
  DocumentData,
  QueryConstraint
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  code?: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function getErrorMessage(error: any): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error.message) return String(error.message);
  if (error.toString && error.toString() !== '[object Object]') {
    try {
      return error.toString();
    } catch (e) {}
  }
  try {
    return error.description || JSON.stringify(error) || String(error);
  } catch (e) {
    return String(error);
  }
}

function checkIsOffline(error: any, errorMessage: string = '', errorCode: string = ''): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }

  const rawMsg = errorMessage || getErrorMessage(error);
  const msgStr = rawMsg.toLowerCase();
  const codeStr = String(errorCode || error?.code || '').toLowerCase();
  const errStr = String(error || '').toLowerCase();
  
  let jsonStr = '';
  try {
    if (error && typeof error === 'object') {
      jsonStr = JSON.stringify(error).toLowerCase();
    }
  } catch (e) {
    // ignore
  }

  const isOfflineMatch = (
    msgStr.includes('offline') || 
    msgStr.includes('network-error') || 
    msgStr.includes('unavailable') ||
    msgStr.includes('failed-precondition') ||
    msgStr.includes('could not reach') ||
    msgStr.includes('timeout') ||
    codeStr.includes('offline') ||
    codeStr.includes('network') ||
    codeStr.includes('unavailable') ||
    codeStr.includes('failed-precondition') ||
    codeStr.includes('timeout') ||
    errStr.includes('offline') ||
    errStr.includes('network') ||
    errStr.includes('unavailable') ||
    errStr.includes('failed-precondition') ||
    errStr.includes('could not reach') ||
    errStr.includes('timeout') ||
    jsonStr.includes('offline') ||
    jsonStr.includes('network') ||
    jsonStr.includes('unavailable') ||
    jsonStr.includes('failed-precondition') ||
    jsonStr.includes('client is offline') ||
    jsonStr.includes('failed to get document') ||
    jsonStr.includes('temporary')
  );

  return isOfflineMatch;
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  // Special handling for AbortError (intentional cancellation)
  if (error?.name === 'AbortError') {
    console.warn('Firestore operation aborted (intentional cancellation):', operationType, path);
    return; // Don't throw for AbortError
  }

  const errorMessage = error?.message || (error instanceof Error ? error.message : String(error));
  const errorCode = error?.code || '';
  
  // Check if it's an offline error
  const isOffline = checkIsOffline(error, errorMessage, errorCode);

  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    code: errorCode,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };

  if (isOffline) {
    console.warn('Firestore is offline, operation will sync later or use cache:', errorMessage, { operationType, path });
  } else {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  
  // Add properties to the error
  const finalError: any = new Error(JSON.stringify(errInfo));
  finalError.code = errorCode;
  finalError.isOffline = isOffline;
  throw finalError;
}

export const FirebaseService = {
  async saveUserProfile(userId: string, profile: any) {
    const path = `users/${userId}`;
    try {
      await setDoc(doc(db, path), profile, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getUserProfile(userId: string) {
    const path = `users/${userId}`;
    try {
      const snap = await getDoc(doc(db, path));
      return snap.exists() ? snap.data() : null;
    } catch (error: any) {
      const errorCode = error?.code || '';
      const errorMessage = error?.message || '';
      const isOffline = checkIsOffline(error, errorMessage, errorCode);
      
      if (isOffline) {
        console.warn('Sync Profile: Offline, using local cache or ignoring.', errorMessage || errorCode);
        return null;
      }
      
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveDocument(collectionPath: string, docId: string, data: any) {
    const path = `${collectionPath}/${docId}`;
    try {
      // Recursively remove undefined values to prevent Firestore errors
      const cleanData = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(v => (v === undefined ? null : cleanData(v)));
        } else if (obj !== null && typeof obj === 'object') {
          return Object.fromEntries(
            Object.entries(obj)
              .filter(([_, v]) => v !== undefined)
              .map(([k, v]) => [k, cleanData(v)])
          );
        }
        return obj;
      };
      
      const payload = cleanData({ ...data, userId: auth.currentUser?.uid });
      await setDoc(doc(db, collectionPath, docId), payload, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getCollection(collectionPath: string, constraints: QueryConstraint[] = []) {
    try {
      const q = query(collection(db, collectionPath), where('userId', '==', auth.currentUser?.uid), ...constraints);
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, collectionPath);
    }
  },

  subscribeToCollection(collectionPath: string, callback: (data: any[]) => void, constraints: QueryConstraint[] = []) {
    if (!auth.currentUser) return () => {};
    
    const q = query(collection(db, collectionPath), where('userId', '==', auth.currentUser.uid), ...constraints);
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      console.warn(`Firestore subscription offline or pending permission for ${collectionPath}:`, error.message || error);
    });
  },

  async deleteDocument(collectionPath: string, docId: string) {
    const path = `${collectionPath}/${docId}`;
    try {
      await deleteDoc(doc(db, collectionPath, docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
