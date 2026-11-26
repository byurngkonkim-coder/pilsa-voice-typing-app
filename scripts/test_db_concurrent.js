// 두 PC가 같은 DB 파일을 동시에 열어 둔 경우 — 한쪽이 쓴 기록이 다른 쪽 쓰기로 지워지지 않는지 검사.
// (ProgressDB 를 PC 수만큼 따로 만들고, 같은 가짜 DB 파일 하나를 공유시킨다)
// 실행: node scripts/test_db_concurrent.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const s = src.indexOf('    const ProgressDB = (() => {');
const e = src.indexOf('\n    })();', s);
assert(s > 0 && e > s, 'script.js에서 ProgressDB 를 찾지 못했습니다');
const body = src.slice(s, e + '\n    })();'.length) + '\nreturn ProgressDB;';

const disk = { text: null };                       // 두 PC가 함께 쓰는 DB 파일
const fileHandle = {
    async getFile() { return { text: async () => disk.text }; },
    async createWritable() { let buf = ''; return { write: async t => { buf += t; }, close: async () => { disk.text = buf; } }; },
    async queryPermission() { return 'granted'; },
};
function makePC() {
    const store = {};
    const localStorage = {
        getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; }, key: i => Object.keys(store)[i], get length() { return Object.keys(store).length; },
    };
    const window = { showOpenFilePicker: async () => [fileHandle], showSaveFilePicker: async () => fileHandle };
    // 핸들 보관용 IndexedDB 대역 — 저장만 받고 아무것도 돌려주지 않는다
    const fakeDb = { transaction: () => { const tx = { objectStore: () => ({ put() { setTimeout(() => tx.oncomplete && tx.oncomplete()); },
        get() { const q = {}; setTimeout(() => q.onsuccess && q.onsuccess()); return q; } }) }; return tx; } };
    const indexedDB = { open() { const r = {}; setTimeout(() => r.onsuccess && r.onsuccess({ target: { result: fakeDb } })); return r; } };
    const console = { info() {}, warn: (...a) => { throw new Error('경고: ' + a.join(' ')); }, error: (...a) => { throw new Error(a.join(' ')); } };
    const ContentStore = { entries: async () => [], set() {} };
    const db = new Function('localStorage', 'window', 'indexedDB', 'console', 'ContentStore', 'PARSE_VERSION',
        'updateDBUI', 'showSaveToast', 'reloadViewOptsFromLS', 'reloadCleanOptsFromLS', 'reloadLookFromLS', 'updateDynamicProgressCache',
        body)(localStorage, window, indexedDB, console, ContentStore, 1, () => {}, () => {}, null, null, null, null);
    // 앱의 safeSetItem / safeResetProgress 와 같은 순서로 저장
    const set = (k, v) => { db.set(k, String(v)); localStorage.setItem(k, String(v)); };
    const reset = k => { localStorage.setItem(k, '0'); db.resetProgress(k, 0); set(k.replace('typing_progress_', 'typing_reset_'), Date.now()); };
    return { db, store, set, reset };
}
const data = () => JSON.parse(disk.text).data;

(async () => {
    const A = makePC(), B = makePC();
    A.set('typing_progress_doc.txt', 5);
    assert(await A.db.create());
    assert(await B.db.open());
    assert.strictEqual(B.store['typing_progress_doc.txt'], '5');

    // B가 다른 파일을 진행 → A가 자기 파일을 진행. A의 쓰기가 B의 기록을 지우면 안 된다
    B.set('typing_progress_other.txt', 3); await B.db.flush();
    A.set('typing_progress_doc.txt', 6);   await A.db.flush();
    assert.strictEqual(data()['typing_progress_other.txt'], '3', '다른 PC 기록이 지워짐 (마지막에 쓴 쪽만 남음)');
    assert.strictEqual(data()['typing_progress_doc.txt'], '6');

    // B가 doc 을 초기화 → 켜져 있던 A가 다른 파일을 저장해도 초기화가 되돌아가면 안 된다
    B.reset('typing_progress_doc.txt');   await B.db.flush();
    A.set('typing_progress_note.txt', 2); await A.db.flush();
    assert.strictEqual(data()['typing_progress_doc.txt'], '0', '초기화가 다른 PC 쓰기로 되돌아감');
    assert.strictEqual(A.store['typing_progress_doc.txt'], '0', 'A 로컬에도 리셋이 반영돼야 한다');
    assert.strictEqual(data()['typing_progress_note.txt'], '2');

    // 세션 이력은 두 PC 것이 모두 남는다
    A.set('typing_sessions', JSON.stringify([{ date: '2026-11-25T01:00:00Z' }])); await A.db.flush();
    B.set('typing_sessions', JSON.stringify([{ date: '2026-11-25T02:00:00Z' }])); await B.db.flush();
    assert.strictEqual(JSON.parse(data()['typing_sessions']).length, 2, '세션 이력 병합 실패');

    // 다른 PC의 화면 설정은 쓰기 병합으로 넘어오지 않는다 (번갈아 쓸 때 보기 모드가 뒤집히지 않게)
    A.set('typing_view_mode', 'double'); await A.db.flush();
    B.set('typing_view_mode', 'single'); await B.db.flush();
    A.set('typing_progress_doc.txt', 1); await A.db.flush();
    assert.strictEqual(A.store['typing_view_mode'], 'double');
    console.log('OK');
})().catch(err => { console.error(err); process.exit(1); });
