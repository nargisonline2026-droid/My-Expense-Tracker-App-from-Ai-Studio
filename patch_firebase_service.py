with open('src/services/FirebaseService.ts', 'r') as f:
    content = f.read()

old_save = """  async saveDocument(collectionPath: string, docId: string, data: any) {
    const path = `${collectionPath}/${docId}`;
    try {
      await setDoc(doc(db, collectionPath, docId), { ...data, userId: auth.currentUser?.uid }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },"""

new_save = """  async saveDocument(collectionPath: string, docId: string, data: any) {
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
  },"""

content = content.replace(old_save, new_save)

with open('src/services/FirebaseService.ts', 'w') as f:
    f.write(content)
