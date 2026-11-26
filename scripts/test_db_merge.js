// DB 파일 → localStorage 병합(applyToLS)에서 입력 기록이 진행 위치와 같은 쪽 것으로 오는지 검사.
// 실행: node scripts/test_db_merge.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const m = src.match(/function applyToLS\(data, mergeOnly\) \{[\s\S]*?\n            return n;\n        \}/);
assert(m, 'script.js에서 applyToLS 를 찾지 못했습니다');

function run(local, data, mergeOnly) {
    const store = { ...local };
    const localStorage = {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; },
    };
    const isSync = k => k.startsWith('typing_');
    const SYNC_EXACT = new Set(['typing_sessions', 'typing_folder_meta', 'typing_view_mode', 'typing_theme', 'typing_last_mode']);
    const fn = new Function('localStorage', 'isSync', 'SYNC_EXACT', 'CLEAN_OPT_KEYS', 'LOOK_KEYS', 'isBulk', 'ContentStore',
        'reloadViewOptsFromLS', 'reloadCleanOptsFromLS', 'reloadLookFromLS', m[0] + '\nreturn applyToLS;');
    fn(localStorage, isSync, SYNC_EXACT, new Set(), new Set(), () => false, { set() {} }, null, null, null)(data, mergeOnly);
    return store;
}

// DB 권한 만료 동안 이 PC가 더 진행 — 진행 위치도 입력 기록도 이 PC 것을 유지
let s = run(
    { typing_progress_a: '5', typing_results_a: '{"0":"x","1":"y","2":"z","3":"w","4":"v"}', typing_speeds_a: '{"4":90}' },
    { typing_progress_a: '2', typing_results_a: '{"0":"x","1":"y"}', typing_speeds_a: '{"1":80}' });
assert.strictEqual(s.typing_progress_a, '5');
assert.strictEqual(s.typing_results_a, '{"0":"x","1":"y","2":"z","3":"w","4":"v"}');
assert.strictEqual(s.typing_speeds_a, '{"4":90}');

// 다른 PC가 더 진행 — 둘 다 DB 것을 받는다
s = run(
    { typing_progress_a: '2', typing_results_a: '{"0":"x","1":"y"}' },
    { typing_progress_a: '4', typing_results_a: '{"0":"x","1":"y","2":"z","3":"w"}' });
assert.strictEqual(s.typing_progress_a, '4');
assert.strictEqual(s.typing_results_a, '{"0":"x","1":"y","2":"z","3":"w"}');

// 새 분절 규칙으로 이전된 번호는 작아도 받는다 — 입력 기록도 함께
s = run(
    { typing_progress_a: '9', typing_results_a: '{"8":"old"}', typing_segv_a: '2' },
    { typing_progress_a: '6', typing_results_a: '{"5":"new"}', typing_segv_a: '3' });
assert.strictEqual(s.typing_progress_a, '6');
assert.strictEqual(s.typing_results_a, '{"5":"new"}');

// 다른 PC가 완독 리셋(더 새 리셋 시각) — 진행 0 을 받고, DB에 없는 옛 입력 기록·속도는 지운다
s = run(
    { typing_progress_a: '950', typing_results_a: '{"0":"x"}', typing_speeds_a: '{"0":70}', typing_reset_a: '100' },
    { typing_progress_a: '0', typing_reset_a: '200' });
assert.strictEqual(s.typing_progress_a, '0');
assert.strictEqual(s.typing_results_a, undefined);
assert.strictEqual(s.typing_speeds_a, undefined);
assert.strictEqual(s.typing_reset_a, '200');

// 이 PC의 리셋이 더 새로우면 DB의 옛 리셋 시각·높은 진행값을 받지 않는다
s = run(
    { typing_progress_a: '3', typing_results_a: '{"0":"x"}', typing_reset_a: '300' },
    { typing_progress_a: '950', typing_results_a: '{"9":"old"}', typing_reset_a: '200' });
assert.strictEqual(s.typing_progress_a, '3');
assert.strictEqual(s.typing_results_a, '{"0":"x"}');
assert.strictEqual(s.typing_reset_a, '300');

// 이 PC에 기록이 없으면 받는다 (새 PC 복원)
s = run({}, { typing_progress_a: '3', typing_results_a: '{"0":"x"}' });
assert.strictEqual(s.typing_results_a, '{"0":"x"}');

// 이 PC에서 [초기화] — 진행 0 + 더 새 리셋 시각, 입력 기록은 지움. DB의 옛 입력 기록이 되살아나면 안 된다
// (되살아나면 진행 0 인데 앞 문장들이 '입력 완료'로 보인다)
s = run(
    { typing_progress_a: '0', typing_reset_a: '300' },
    { typing_progress_a: '7', typing_results_a: '{"0":"x","6":"y"}', typing_speeds_a: '{"6":80}', typing_reset_a: '100' });
assert.strictEqual(s.typing_progress_a, '0');
assert.strictEqual(s.typing_results_a, undefined);
assert.strictEqual(s.typing_speeds_a, undefined);

// 쓰기 직전 병합(mergeOnly) — 기록은 합치고, 다른 PC의 화면 설정·마지막 모드는 받지 않는다
s = run(
    { typing_view_mode: 'double', typing_theme: 'light', typing_last_mode: 'single', typing_sessions: '[{"date":"2026-01-01"}]' },
    { typing_view_mode: 'single', typing_theme: 'dark', typing_last_mode: 'folder', typing_sessions: '[{"date":"2026-01-02"}]', typing_progress_b: '4' }, true);
assert.strictEqual(s.typing_view_mode, 'double');
assert.strictEqual(s.typing_theme, 'light');
assert.strictEqual(s.typing_last_mode, 'single');
assert.strictEqual(s.typing_progress_b, '4');
assert.strictEqual(JSON.parse(s.typing_sessions).length, 2);

console.log('OK');
