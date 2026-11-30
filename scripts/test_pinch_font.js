// 두 손가락 글자 크기 테스트
//  - 필사 화면에서 두 손가락을 벌리면 글자가 커지고 모으면 작아진다(14~32px)
//  - 손을 떼면 그 크기를 phone_style.fontPx 에 저장한다
//  - 한 손가락(스크롤)은 건드리지 않는다
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');

const s = src.indexOf('    // ── 두 손가락 글자 크기');
const e = src.indexOf('// ── 두 손가락 글자 크기 끝', s);
assert(s > 0 && e > s, '코드 추출 실패');

const handlers = {};
const pa = { addEventListener(type, fn){ handlers[type] = fn; } };
const rootStyle = { v: {}, setProperty(k, val){ this.v[k] = val; } };
global.document = {
    getElementById: id => id === 'practiceArea' ? pa : null,
    documentElement: { style: rootStyle },
};
global.getComputedStyle = () => ({ getPropertyValue: k => rootStyle.v[k] || ' 18px' });

let stored = {};
const saved = [];
const env = eval(`(() => {
    const readStyle = () => ({ ...stored });
    const safeSetItem = (k, v) => saved.push([k, JSON.parse(v)]);
    const applyStyle = st => { stored = st; };
    ${src.slice(s, e)}
    return { pinchFontPx };
})()`);

const touches = (...xs) => xs.map(x => ({ clientX: x, clientY: 0 }));

// ── 크기 계산: 손가락 사이 거리 비율만큼, 14~32px 안에서
assert.strictEqual(env.pinchFontPx(18, 100, 100), 18);
assert.strictEqual(env.pinchFontPx(18, 100, 150), 27);
assert.strictEqual(env.pinchFontPx(18, 100, 300), 32);   // 최대
assert.strictEqual(env.pinchFontPx(18, 100, 10), 14);    // 최소

// ── 벌리기: 움직이는 동안 바로 커지고, 손을 떼면 저장
handlers.touchstart({ touches: touches(0, 100) });
handlers.touchmove({ touches: touches(0, 150) });
assert.strictEqual(rootStyle.v['--font-size'], '27px');
assert.strictEqual(saved.length, 0, '움직이는 동안은 저장하지 않는다');
handlers.touchend({ touches: touches(0) });             // 한 손가락만 남음 → 끝
assert.deepStrictEqual(saved, [['phone_style', { fontPx: 27 }]]);

// ── 모으기: 지금 크기(27px)에서 시작해 작아진다
saved.length = 0;
handlers.touchstart({ touches: touches(0, 200) });
handlers.touchmove({ touches: touches(0, 100) });
handlers.touchend({ touches: [] });
assert.deepStrictEqual(saved, [['phone_style', { fontPx: 14 }]]);

// ── 한 손가락(스크롤)은 무시
saved.length = 0; rootStyle.v['--font-size'] = '20px';
handlers.touchstart({ touches: touches(0) });
handlers.touchmove({ touches: touches(50) });
handlers.touchend({ touches: [] });
assert.strictEqual(rootStyle.v['--font-size'], '20px');
assert.strictEqual(saved.length, 0);

// ── 두 손가락을 댔다가 움직이지 않고 떼면 저장하지 않는다
handlers.touchstart({ touches: touches(0, 100) });
handlers.touchend({ touches: [] });
assert.strictEqual(saved.length, 0);

// ── 크기 버튼(보통·크게)을 누르면 손가락으로 정한 크기를 지운다
assert(/if\(key==='size'\) delete st\.fontPx/.test(src), '크기 버튼이 fontPx 를 지워야 한다');
// ── 브라우저의 화면 확대 대신 글자 크기만 바뀌게 한다
assert(/#practiceArea\s*\{[^}]*touch-action:\s*pan-x pan-y/.test(fs.readFileSync(require('path').join(__dirname, '..', 'style.css'), 'utf8')), 'touch-action 필요');

console.log('test_pinch_font: OK');
