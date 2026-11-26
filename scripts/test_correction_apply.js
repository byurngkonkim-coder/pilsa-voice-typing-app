// 교정 목록을 원본 텍스트에 반영할 때 같은 문구의 여러 출현이 정확한 자리에 바뀌는지 검사.
// 실행: node scripts/test_correction_apply.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const esc = src.match(/function escapeRegExp\(s\)\{[^\n]*\}/);
const m = src.match(/function findFlexible\(raw, from, occ\)\{[\s\S]*?function applyCorrectionsToText\(text, corrs\)\{[\s\S]*?\n    \}/);
assert(esc && m, 'script.js에서 교정 반영 헬퍼를 찾지 못했습니다');

const ctx = {};
new Function('ctx', esc[0] + '\n' + m[0] + '\nctx.applyCorrectionsToText=applyCorrectionsToText;')(ctx);
const { applyCorrectionsToText } = ctx;

const raw = '후렴 A.\n본문 하나.\n후렴 A.\n본문 둘.\n후렴 A.';

// 1·2번째 출현을 각각 교정 — 순차 치환이면 2번째 교정이 3번째 출현에 들어간다
let r = applyCorrectionsToText(raw, [
    { from: '후렴 A.', to: '후렴 B.', occ: 0 },
    { from: '후렴 A.', to: '후렴 C.', occ: 1 },
]);
assert.strictEqual(r.text, '후렴 B.\n본문 하나.\n후렴 C.\n본문 둘.\n후렴 A.');
assert.strictEqual(r.done.length, 2);
assert.strictEqual(r.failed.length, 0);

// 교정 순서가 뒤바뀌어도 결과는 같다
r = applyCorrectionsToText(raw, [
    { from: '후렴 A.', to: '후렴 C.', occ: 1 },
    { from: '후렴 A.', to: '후렴 B.', occ: 0 },
]);
assert.strictEqual(r.text, '후렴 B.\n본문 하나.\n후렴 C.\n본문 둘.\n후렴 A.');

// 공백 차이는 흡수, 못 찾은 교정은 failed 로 남는다
r = applyCorrectionsToText('본문   하나.', [
    { from: '본문 하나.', to: '본문 하나!', occ: 0 },
    { from: '없는 문구', to: 'x', occ: 0 },
]);
assert.strictEqual(r.text, '본문 하나!');
assert.strictEqual(r.done.length, 1);
assert.strictEqual(r.failed.length, 1);

console.log('OK');
