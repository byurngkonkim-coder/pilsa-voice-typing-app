// [목록지정]으로 폴더를 작업폴더에 가져올 때 하위 폴더 구조가 유지되는지 검사 (WorkspaceFS.writeText).
// 실행: node scripts/test_workspace_subdir.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const s = src.indexOf('    const WorkspaceFS = (() => {');
const e = src.indexOf('\n    })();', s);
assert(s > 0 && e > s, 'script.js에서 WorkspaceFS 를 찾지 못했습니다');
const body = src.slice(s, e + '\n    })();'.length) + '\nreturn WorkspaceFS;';

// 메모리 폴더 대역 (FileSystemDirectoryHandle 의 쓰는 부분만)
const files = new Map();
function dir(p) {
    return {
        kind: 'directory', name: p.split('/').pop(),
        async getDirectoryHandle(n, o = {}) { const q = p + '/' + n; if (!files.has(q)) { if (!o.create) throw Object.assign(new Error('nf'), { name: 'NotFoundError' }); files.set(q, null); } return dir(q); },
        async getFileHandle(n, o = {}) {
            const q = p + '/' + n;
            if (!files.has(q)) { if (!o.create) throw Object.assign(new Error('nf'), { name: 'NotFoundError' }); files.set(q, ''); }
            return { getFile: async () => ({ text: async () => files.get(q) }),
                     createWritable: async () => ({ write: async t => files.set(q, t), close: async () => {} }) };
        },
    };
}
const root = dir('텍스트');
const fakeDb = { transaction: () => { const tx = { objectStore: () => ({ put() { setTimeout(() => tx.oncomplete && tx.oncomplete()); } }) }; return tx; } };
const indexedDB = { open() { const r = {}; setTimeout(() => r.onsuccess && r.onsuccess({ target: { result: fakeDb } })); return r; } };
const window = { showDirectoryPicker: async () => root };
const WS = new Function('window', 'indexedDB', 'toReadableText', body)(window, indexedDB, t => t);

(async () => {
    assert(await WS.pick());
    // 서로 다른 폴더의 같은 이름 파일 — 각자 제 폴더에 저장되고, 반환값이 목록 진행 키와 같은 상대 경로
    assert.strictEqual(await WS.writeText('서문', '창세기 서문.', null, '성경'), '성경/서문.txt');
    assert.strictEqual(await WS.writeText('서문', '명언집 서문.', null, '명언/고전'), '명언/고전/서문.txt');
    assert.strictEqual(await WS.writeText('루트', '루트 문장.', null, ''), '루트.txt');
    assert.strictEqual(files.get('텍스트/성경/서문.txt'), '창세기 서문.');
    assert.strictEqual(files.get('텍스트/명언/고전/서문.txt'), '명언집 서문.');
    assert(!files.has('텍스트/서문 (2).txt'), '최상위로 평평하게 저장되면 안 된다');
    // 같은 폴더에 내용이 다른 같은 이름 — 덮어쓰지 않고 "(2)"
    assert.strictEqual(await WS.writeText('서문', '다른 내용.', null, '성경'), '성경/서문 (2).txt');
    // 폴더 이름의 금지문자·숨김 점은 정리
    assert.strictEqual(await WS.writeText('a', 'x', null, '.숨김/b:c'), '숨김/b_c/a.txt');
    // 기존 호출(폴더 없음)은 예전과 같은 파일명 반환
    assert.strictEqual(await WS.writeText('단일.txt', '단일 문장.'), '단일.txt');
    console.log('OK');
})().catch(err => { console.error(err); process.exit(1); });
