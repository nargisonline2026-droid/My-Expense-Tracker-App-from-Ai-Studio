async function clearAll() {
  localStorage.clear();
  if (window.indexedDB && window.indexedDB.databases) {
    const dbs = await window.indexedDB.databases();
    dbs.forEach(db => { window.indexedDB.deleteDatabase(db.name) });
  }
}
