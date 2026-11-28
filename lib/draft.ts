import { initialState, type StudioState } from './state';

const key = 'snapcard-draft-v2';

export function readDraft(): StudioState {
  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? 'null') as StudioState | null;
    return draft ? { ...initialState, ...draft, compare: { ...initialState.compare, ...draft.compare }, frame: { ...initialState.frame, ...draft.frame }, copy: { ...initialState.copy, ...draft.copy } } : initialState;
  } catch {
    return initialState;
  }
}

export function saveDraft(state: StudioState) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* 저장 용량이나 접근 제한 */ }
}

export async function imageDraft(mode: 'readonly' | 'readwrite', operation: (store: IDBObjectStore) => IDBRequest) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('snapcard-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('이미지 저장소에 접근할 수 없어요.'));
  });
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction('files', mode);
      const request = operation(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
