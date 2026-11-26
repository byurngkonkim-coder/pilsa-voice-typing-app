// 분절 규칙 v2·v3 + 진행 기록 이전(migrateSegmentation) 검사
// 실행: node scripts/test_segmentation_migration.js
//   ① v2 규칙: 긴 문장 끝 토막·짧은 꼬리·이니셜·―출처
//   ② v3 규칙: 칠 글자 없는 줄((셀라)·「」·한자만)은 앞 블럭에 붙는다
//   ③ v4 규칙: 밑줄 출처("…것이다._공자")는 타이핑 대상에서 빠진다
//   ④ v1·v2·v3 진행 기록을 v4 블럭으로 옮겨도 완료 범위·입력 내용이 보존되는지
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

const grab = (startMark, endMark) => {
  const s = src.indexOf(startMark);
  const e = src.indexOf(endMark, s + startMark.length);
  assert(s > 0 && e > s, `추출 실패: ${startMark}`);
  return src.slice(s, e);
};

// 브라우저 저장소·DB 대역
const LS = new Map();
const stubs = `
  const localStorage = { getItem:k=>LS.has(k)?LS.get(k):null, setItem:(k,v)=>LS.set(k,String(v)), removeItem:k=>LS.delete(k) };
  const ProgressDB = { getFromMem:()=>null };
  const restoreObj = k => JSON.parse(LS.get(k) || '{}');
  const safeSetItem = (k,v) => LS.set(k,String(v));
  const safeResetProgress = k => LS.set(k,'0');
  const srcTypeFor = () => 'auto';
  const fileIdOf = k => String(k||'').replace(/^typing_progress_/,'');
  let maxLineLength = 40, labelDelimSpecs = [], noHeadingGuess = false;
  const console = { info(){} };
`;
const code = stubs +
  grab('const bibleAliases = {', '\n    };') + '\n};\n' +
  grab('    function escapeHtml(s){', '    // 파일 식별자') +
  grab('    function parseNormalizedEntry(', '    // ═══') +
  grab('    function parseContentToUnits(', '    function applyParsed(') +
  grab('    function cutByKey(', '\n    // ═══') +
  '\nreturn { parseContentToUnits, migrateSegmentation, plainText, setRules:v=>{segRules=v;} };';
const h = new Function('LS', code)(LS);

const CUR = 4;   // 현재 분절 규칙 버전 (script.js SEG_VERSION)
const parse = (t, rules = CUR) => { h.setRules(rules); try { return h.parseContentToUnits(t, 40, 'raw').sentences; } finally { h.setRules(CUR); } };
const key = s => s.replace(/\s+/g, '').normalize('NFC');

// ── ① v2 규칙 ───────────────────────────────────────────────
const LONG = '주 하나님께서 지으신 들의 어떤 짐승들보다도 뱀은 더욱 간교하더라 그가 여자에게 말하기를 참으로 하나님께서 말씀하시기를 너희는 동산의 모든 나무에서 나는 것을 먹지 말라 하시더냐 하니';
assert.deepStrictEqual(parse(LONG, 1).slice(-1), ['하니'], 'v1 재현: 끝 토막이 있어야 한다');
assert(parse(LONG).every(s => key(s).length > 3), '긴 문장 끝 토막: ' + JSON.stringify(parse(LONG)));
assert.strictEqual(parse(LONG).join(' '), LONG, '분할 후 합치면 원문');

const TAIL = '아브라함이 하나님께 아뢰되, 이스마엘이나 주 앞에서 살기를 원하나이다! 하매';
assert.deepStrictEqual(parse(TAIL), [TAIL], '짧은 꼬리는 앞 블럭에 붙어야 한다');

const INIT = '울지 않는 지혜는 쓸모없다. C. S. 루이스는 그렇게 말했다.';
assert(!parse(INIT).some(s => /^S\.$|^C\.$/.test(s.trim())), '이니셜에서 끊김: ' + JSON.stringify(parse(INIT)));

const SRC = '나는 오늘을 위해 산다. 나는 내일을 희망한다. ―알버트 아인슈타인';
assert(parse(SRC).every(s => !s.includes('아인슈타인')), '―출처가 타이핑 대상에 남음: ' + JSON.stringify(parse(SRC)));

// ── ② v3 규칙: 칠 글자 없는 줄은 앞 블럭에 붙는다 ───────────────
// (공백 없는 짧은 줄 "(셀라)" 는 원래부터 소제목으로 잡힌다 — 빈 블럭이 되는 건 실제 파일에서
//  공백이 있는 괄호 줄·한자 줄이다: "(마르쿠스 아우렐리우스)", "國之所以存亡 係乎人心")
const EMPTY1 = '(마르쿠스 아우렐리우스)', EMPTY2 = '國之所以存亡 係乎人心';
const SELAH = ['삶은 생각하는 대로 된다.', EMPTY1, EMPTY2, '그러니 생각을 지켜라.'].join('\n');
assert.strictEqual(parse(SELAH, 2).length, 4, 'v2 재현: 칠 것 없는 줄이 따로 블럭 — ' + JSON.stringify(parse(SELAH, 2)));
assert.deepStrictEqual(parse(SELAH),
  ['삶은 생각하는 대로 된다. ' + EMPTY1 + ' ' + EMPTY2, '그러니 생각을 지켜라.'],
  'v3: ' + JSON.stringify(parse(SELAH)));
assert.deepStrictEqual(parse(EMPTY1 + '\n첫 문장이다.'), [EMPTY1, '첫 문장이다.'], '앞 블럭이 없으면 그대로 둔다');

// ── ③ v4 규칙: 밑줄 출처 "_공자" 는 타이핑 대상에서 빠진다 ─────────
const US1 = '스스로를 존경하면 다른 사람도 당신을 존경할 것이다._공자';
const US2 = '지금보다 더 많이? _도미니크 로로, 심플하게 산다';
const US3 = '가장 유연한 것이 가장 강한 것을 이긴다_노자, 사상가';
assert.deepStrictEqual(parse(US1), ['스스로를 존경하면 다른 사람도 당신을 존경할 것이다.'], 'v4 ._출처: ' + JSON.stringify(parse(US1)));
assert.deepStrictEqual(parse(US2), ['지금보다 더 많이?'], 'v4 공백 _출처: ' + JSON.stringify(parse(US2)));
assert.deepStrictEqual(parse(US3), ['가장 유연한 것이 가장 강한 것을 이긴다'], 'v4 붙은 _출처: ' + JSON.stringify(parse(US3)));
assert.deepStrictEqual(parse('배우고 익히면 또한 기쁘지 아니한가.\n_공자'), ['배우고 익히면 또한 기쁘지 아니한가.'], 'v4 단독 _출처 줄');
assert.deepStrictEqual(parse(US1, 3), [US1], 'v3 재현: 밑줄 출처가 본문에 남아야 한다');
// 본문 속 밑줄은 출처가 아니다 (발타사르_그라시안 파일 실제 문장)
const USBODY = '습관을 들여라_ 직장에서 윗사람에게 시중을 드는 사람은 이런 타협적 방법으로 하루하루를 이겨 나갈 수 있다.';
assert.strictEqual(parse(USBODY).join(' '), USBODY, '본문 속 밑줄 오탐: ' + JSON.stringify(parse(USBODY)));

// ── ④ 진행 기록 이전 (v1·v2·v3 → v4) ─────────────────────────────
const DOC = [LONG, TAIL, INIT, EMPTY1, '둘째 단락의 평범한 문장이다.', SRC, EMPTY2, US1, '배우고 익히면 또한 기쁘지 아니한가.', '_공자', '마지막 문장이다.'].join('\n');
const newS = parse(DOC);
for (const from of [1, 2, 3]) {
  const oldS = parse(DOC, from);
  assert.notStrictEqual(oldS.length, newS.length, `v${from}/v${CUR} 블럭 수가 달라야 의미가 있다`);
  for (let done = 0; done <= oldS.length; done++) {
    LS.clear();
    const res = {}; for (let i = 0; i < done; i++) res[i] = oldS[i];   // 옛 블럭 0..done-1 완료 (원문 그대로 입력)
    LS.set('typing_progress_f.txt', String(done));
    LS.set('typing_results_f.txt', JSON.stringify(res));
    if (from > 1) LS.set('typing_segv_f.txt', String(from));
    h.migrateSegmentation('typing_progress_f.txt', 'typing_results_f.txt', 'typing_speeds_f.txt', null, DOC, newS);

    const tag = `v${from} done=${done}`;
    assert.strictEqual(LS.get('typing_segv_f.txt'), String(CUR), tag + ': 버전 기록');
    const ni = parseInt(LS.get('typing_progress_f.txt'), 10);
    const nres = JSON.parse(LS.get('typing_results_f.txt'));
    // 새 진행 위치 앞의 블럭은 모두 완료이고, 입력 내용이 새 블럭 원문과 같아야 한다
    for (let i = 0; i < ni; i++) {
      assert(nres[i] !== undefined, `${tag}: 새 블럭 ${i} 기록 누락`);
      assert.strictEqual(key(nres[i]), key(newS[i]), `${tag}: 새 블럭 ${i} 내용 불일치`);
    }
    // 옛 완료 글자 수 이상을 '완료'로 늘리지 않는다 (치지 않은 블럭이 완료로 바뀌면 안 됨)
    const oldDoneChars = oldS.slice(0, done).map(key).join('').length;
    const newDoneChars = newS.slice(0, ni).map(key).join('').length;
    assert(newDoneChars <= oldDoneChars, `${tag}: 완료 범위가 늘어남 ${oldDoneChars}→${newDoneChars}`);
    if (done === oldS.length) assert.strictEqual(ni, newS.length, tag + ': 완독 파일은 완독 상태 유지');

    // 두 번째 열기에서는 다시 옮기지 않는다
    const snap = LS.get('typing_results_f.txt');
    h.migrateSegmentation('typing_progress_f.txt', 'typing_results_f.txt', 'typing_speeds_f.txt', null, DOC, newS);
    assert.strictEqual(LS.get('typing_results_f.txt'), snap, tag + ': 이전은 한 번만');
  }
}

// 기록 없는 파일은 버전만 표시
LS.clear();
h.migrateSegmentation('typing_progress_g.txt', 'typing_results_g.txt', 'typing_speeds_g.txt', null, DOC, newS);
assert.strictEqual(LS.get('typing_segv_g.txt'), String(CUR));
assert.strictEqual(LS.get('typing_progress_g.txt'), undefined, '기록 없는 파일에 진행률을 만들지 않는다');

console.log('✔ 분절 v2·v3·v4 규칙 + 진행 기록 이전(v1·v2·v3→v4) OK',
  `(블럭 v1 ${parse(DOC, 1).length} / v2 ${parse(DOC, 2).length} / v3 ${parse(DOC, 3).length} / v4 ${newS.length})`);
