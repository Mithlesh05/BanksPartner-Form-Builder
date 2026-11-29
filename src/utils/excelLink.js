const DB_NAME = 'partner-excel-links';
const STORE = 'handles';
const META_KEY = 'partner-excel-links-meta';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(formId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(formId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(formId, handle) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(handle, formId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(formId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(formId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadExcelMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveExcelMeta(meta) {
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

export function canLinkExcelFile() {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

async function ensurePermission(handle) {
  const opts = { mode: 'readwrite' };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  return (await handle.requestPermission(opts)) === 'granted';
}

export async function writeExcelBuffer(handle, buffer) {
  const ok = await ensurePermission(handle);
  if (!ok) throw new Error('Excel file permission was not granted.');
  const writable = await handle.createWritable();
  await writable.write(buffer);
  await writable.close();
}

export async function saveLinkedExcel(formId, fileName, handle, buffer) {
  await writeExcelBuffer(handle, buffer);
  await idbSet(formId, handle);
  const meta = loadExcelMeta();
  meta[formId] = { fileName, linkedAt: new Date().toISOString() };
  saveExcelMeta(meta);
  return meta[formId];
}

export async function getLinkedHandle(formId) {
  try {
    return await idbGet(formId);
  } catch {
    return null;
  }
}

export async function unlinkExcel(formId) {
  await idbDelete(formId);
  const meta = loadExcelMeta();
  delete meta[formId];
  saveExcelMeta(meta);
}

export async function pickAndLinkExcel(formId, suggestedName, buffer) {
  if (!canLinkExcelFile()) {
    throw new Error('FILE_PICKER_UNSUPPORTED');
  }
  const handle = await window.showSaveFilePicker({
    suggestedName,
    types: [
      {
        description: 'Excel workbook',
        accept: {
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        },
      },
    ],
  });
  const info = await saveLinkedExcel(formId, handle.name || suggestedName, handle, buffer);
  return { handle, info };
}

export async function syncLinkedExcel(formId, buffer) {
  const handle = await getLinkedHandle(formId);
  if (!handle) return { ok: false, reason: 'not-linked' };
  try {
    await writeExcelBuffer(handle, buffer);
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Could not update Excel file' };
  }
}
