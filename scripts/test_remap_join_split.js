// 보기 모드 전환(재분절) 때 합쳐지거나 나뉜 블럭의 입력 기록을 옮기는지, 큰 파일에서도 빠른지 검사.
// 실행: node scripts/test_remap_join_split.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const m = src.match(/function remapJoinSplit\(oldS, oldR, newS, res\)\{[\s\S]*?\n    \}/);
assert(m, 'script.js에서 remapJoinSplit 를 찾지 못했습니다');
const remapJoinSplit = new Function(m[0] + '\nreturn remapJoinSplit;')();

// 합쳐짐 (양면→단면): 옛 두 블럭 모두 완료 → 새 블럭 완료
let res = {};
remapJoinSplit(['가나 다라.', '마바 사아.', '자차.'], { 0: '가나 다라.', 1: '마바 사아.' },
    ['가나 다라. 마바 사아.', '자차.'], res);
assert.deepStrictEqual(res, { 0: '가나 다라. 마바 사아.' });

// 옛 블럭 하나라도 미완료면 합친 블럭은 미완료
res = {};
remapJoinSplit(['가나 다라.', '마바 사아.'], { 0: '가나 다라.' }, ['가나 다라. 마바 사아.'], res);
assert.deepStrictEqual(res, {});

// 나뉨 (단면→양면): 옛 완료 블럭이 새 블럭 두 개로
res = {};
remapJoinSplit(['가나 다라 마바 사아'], { 0: '가나 다라 마바 사아' }, ['가나 다라', '마바 사아', '자차'], res);
assert.deepStrictEqual(res, { 0: '가나 다라', 1: '마바 사아' });

// 큰 파일 — 블럭 3만 개, 앞 1만 개 완료. 예전 구현은 수억 번 반복해 탭이 멈췄다
const N = 30000, oldS = [], oldR = {}, newS = [];
for (let i = 0; i < N; i++) oldS.push(`문장 ${i} 입니다.`);
for (let i = 0; i < 10000; i++) oldR[i] = oldS[i];
for (let i = 0; i < N; i += 2) newS.push(oldS[i] + ' ' + (oldS[i + 1] || ''));
const t0 = Date.now();
res = {};
remapJoinSplit(oldS, oldR, newS.map(s => s.trim()), res);
const ms = Date.now() - t0;
assert.strictEqual(Object.keys(res).length, 5000);
assert(ms < 2000, `너무 느림: ${ms}ms`);

console.log('OK');
