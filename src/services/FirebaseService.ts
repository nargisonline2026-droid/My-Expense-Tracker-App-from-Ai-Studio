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

function checkIsOffline(error: any, errorMessage: string = '', errorCode: string = ''): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }

  const errStr = String(error || '').toLowerCase();
  const msgStr = (errorMessage || error?.message || '').toLowerCase();
  const codeStr = (errorCode || error?.code || '').toLowerCase();
  
  let jsonStr = '';
  try {
    jsonStr = JSON.stringify(error).toLowerCase();
  } catch (e) {
    // ignore
  }

  return (
    msgStr.includes('offline') || 
    msgStr.includes('network-error') || 
    msgStr.includes('unavailable') ||
    msgStr.includes('failed-precondition') ||
    codeStr.includes('offline') ||
    codeStr.includes('network') ||
    codeStr === 'unavailable' ||
    codeStr === 'failed-precondition' ||
    errStr.includes('offline') ||
    errStr.includes('network') ||
    errStr.includes('unavailable') ||
    errStr.includes('failed-precondition') ||
    jsonStr.includes('offline') ||
    jsonStr.includes('network') ||
    jsonStr.includes('unavailable') ||
    jsonStr.includes('failed-precondition') ||
    jsonStr.includes('client is offline') ||
    jsonStr.includes('failed to get document because the client is offline')
  );
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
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
    console.warn('Firestore is offline, operation will sync later:', errorMessage, { operationType, path });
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
      await setDoc(doc(db, collectionPath, docId), { ...data, userId: auth.currentUser?.uid });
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
