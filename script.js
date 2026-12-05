document.addEventListener('DOMContentLoaded', () => {

    // ── DOM ──────────────────────────────────────────────────
    const fileInput         = document.getElementById('fileInput');
    const encodingSelect    = document.getElementById('encodingSelect');
    const resetBtn          = document.getElementById('resetBtn');
    const practiceArea      = document.getElementById('practiceArea');
    const progressEl        = document.getElementById('progress');
    const accuracyEl        = document.getElementById('accuracy');
    const currentFileNameEl = document.getElementById('currentFileName');
    const speedEl           = document.getElementById('speed');
    const prevBtn           = document.getElementById('prevBtn');
    const nextBtn           = document.getElementById('nextBtn');
    const listBtn           = document.getElementById('listBtn');
    const viewListBtn       = document.getElementById('viewListBtn');
    const directoryInput    = document.getElementById('directoryInput');
    const bibleModal        = document.getElementById('bibleModal');
    const modalClose        = document.getElementById('modalClose');
    const bibleGrid         = document.getElementById('bibleGrid');
    const changeDirBtn      = document.getElementById('changeDirBtn');
    const modeToggleBtn     = document.getElementById('modeToggleBtn');
    const zoomToast         = document.getElementById('zoomToast');
    const progressBar       = document.getElementById('progressBar');
    const pageInfoEl        = document.getElementById('pageInfo');
    const cycleCountEl      = document.getElementById('cycleCount');
    const cycleDividerEl    = document.getElementById('cycleDivider');

    // ── 성경 데이터 ──────────────────────────────────────────
    const bibleAliases = {
        "창세기":["창세기","창"],"출애굽기":["출애굽기","출"],"레위기":["레위기","레"],"민수기":["민수기","민"],"신명기":["신명기","신"],"여호수아":["여호수아","수"],"사사기":["사사기","삿"],"룻기":["룻기","룻"],"사무엘상":["사무엘상","삼상"],"사무엘하":["사무엘하","삼하"],"열왕기상":["열왕기상","왕상"],"열왕기하":["열왕기하","왕하"],"역대상":["역대상","대상"],"역대하":["역대하","대하"],"에스라":["에스라","라"],"느헤미야":["느헤미야","느"],"에스더":["에스더","에"],"욥기":["욥기","욥"],"시편":["시편","시"],"잠언":["잠언","잠"],"전도서":["전도서","전"],"아가":["아가","아"],"이사야":["이사야","사"],"예레미야":["예레미야","렘"],"예레미야 애가":["예레미야애가","애"],"에스겔":["에스겔","겔"],"다니엘":["다니엘","단"],"호세아":["호세아","호"],"요엘":["요엘","욜"],"아모스":["아모스","암"],"오바디야":["오바디야","옵"],"요나":["요나","욘"],"미가":["미가","미"],"나훔":["나훔","훔"],"하박국":["하박국","합"],"스바냐":["스바냐","습"],"학개":["학개","학"],"스가랴":["스가랴","슥"],"말라기":["말라기","말"],"마태복음":["마태복음","마태","마"],"마가복음":["마가복음","마가","막"],"누가복음":["누가복음","누가","눅"],"요한복음":["요한복음","요한","요"],"사도행전":["사도행전","행"],"로마서":["로마서","롬"],"고린도전서":["고린도전서","고전"],"고린도후서":["고린도후서","고후"],"갈라디아서":["갈라디아서","갈"],"에베소서":["에베소서","엡"],"빌립보서":["빌립보서","빌"],"골로새서":["골로새서","골"],"데살로니가전서":["데살로니가전서","살전"],"데살로니가후서":["데살로니가후서","살후"],"디모데전서":["디모데전서","딤전"],"디모데후서":["디모데후서","딤후"],"디도서":["디도서","딛"],"빌레몬서":["빌레몬서","몬"],"히브리서":["히브리서","히"],"야고보서":["야고보서","약"],"베드로전서":["베드로전서","벧전"],"베드로후서":["베드로후서","벧후"],"요한일서":["요한일서","요일"],"요한이서":["요한이서","요이"],"요한삼서":["요한삼서","요삼"],"유다서":["유다서","유"],"요한계시록":["요한계시록","계"]
    };

    // ── 폴더 목록 상태 ───────────────────────────────────────
    let dynamicGroups = {};
    let currentActiveTab = '';
    let currentParentFolderName = '';
    let isWorkspaceMode = false;   // 현재 목록이 작업폴더(실제 PC 폴더) 기준인지

    // ── 파싱 버전 안전장치 ───────────────────────────────────
    // 파싱 로직 변경 시 이 값을 올리면 구버전 진행 데이터가 자동 초기화됩니다.
    // ※ 정규화 스냅샷 도입(20260719) 이후에는 파일별 파싱 결과가 캐시에 고정되므로
    //   규칙을 고쳐도 기존 파일 진행률에 영향이 없다 — 이 값을 올리는 일은
    //   스냅샷 형식 자체가 바뀌는 예외적인 경우로 한정할 것.
    const PARSE_VERSION = '20260719';
    const PARSE_VERSION_KEY = 'typing_parse_version';
    (function migrateIfNeeded() {
        const stored = localStorage.getItem(PARSE_VERSION_KEY);
        if (stored === PARSE_VERSION) return;  // 버전 일치 → 정상
        // 버전 불일치 → 진행 데이터만 초기화 (설정값은 유지)
        const PROGRESS_PREFIXES = [
            'typing_progress_', 'typing_results_',
            'typing_speeds_',   'typing_count_',  'typing_dates_',
            'typing_total_'   // 총 문장 수 — 파싱 규칙에 종속되므로 함께 초기화
        ];
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && PROGRESS_PREFIXES.some(p => k.startsWith(p))) toRemove.push(k);
        }
        toRemove.forEach(k => localStorage.removeItem(k));
        // 정규화 스냅샷(IndexedDB)도 함께 무효화 — ContentStore는 아직 정의 전이므로 플래그만 남긴다
        try { localStorage.setItem('typing_norm_wipe', '1'); } catch {}
        localStorage.setItem(PARSE_VERSION_KEY, PARSE_VERSION);
        if (stored !== null) {  // 신규 설치가 아닌 업그레이드인 경우에만 알림
            console.info(`[필사타자] 파싱 버전 변경(${stored}→${PARSE_VERSION}): 진행 데이터 ${toRemove.length}건 초기화`);
        }
    })();

    // ── 설정 ─────────────────────────────────────────────────
    // 폰(좁은 화면)은 처음 열 때 단면 보기 — 양면은 375px 폭에서 한 줄이 몇 글자밖에 안 된다
    let viewMode         = localStorage.getItem('typing_view_mode') || (window.innerWidth < 900 ? 'single' : 'double');
    let maxLineLength    = viewMode === 'double' ? 40 : 80;
    let sentencesPerPage = viewMode === 'double' ? 10 : 7;
    // 현재 화면의 첫 블럭 인덱스. 빈칸 채우기로 화면마다 블럭 수가 달라지므로
    // 페이지 경계는 산술이 아니라 이 앵커로 관리한다 (renderRows 가 갱신).
    let pageStart        = 0;
    let rawFileContent   = '';
    // 참조(절번호·출처·성경인용)는 언제나 '표시만' 한다 — 조회글 좌우에 여리게 보여주되
    // 타이핑·정오 판정에서는 항상 제외한다. 본문에만 집중하기 위한 단일 규칙이며
    // 전부 타이핑하던 옛 'full' 모드와 그 전환 버튼은 제거했다.
    try{ localStorage.removeItem('typing_input_mode'); }catch{}
    // 마크다운(.md) 정제 옵션 — "출처: …" 같은 출처 줄과 URL 단독 줄을 아예 뺄지.
    // 기본은 끔(원문 보존). ⚙ 설정 › 정제 옵션 에서 켠다.
    let mdDropSource = localStorage.getItem('typing_md_drop_source') === '1';
    // 소제목 추정 끄기 — 짧은 줄을 제목으로 넘겨짚지 않는다 (시·가사에서 본문이 빠지는 것 방지)
    let noHeadingGuess = localStorage.getItem('typing_no_heading_guess') === '1';
    // 사용자 지정 구분기호 — 이 기호로 감싼 줄(예: === 출처 ===)은 표시만 모드에서 조회 전용 처리.
    // 자주 쓰는 유형은 체크박스로, 그 외는 '기타'(콤마 구분)로 지정. 표시만(label) 모드에서만 적용.
    function parseDelims(str){ return String(str||'').split(',').map(s=>s.trim()).filter(Boolean); }
    // 자주 쓰는 구분기호 프리셋 (open/close 비대칭 괄호 포함)
    const DELIM_PRESETS = [
        { key:'eq',    open:'===', close:'===' },
        { key:'dash',  open:'---', close:'---' },
        { key:'under', open:'___', close:'___' },
        { key:'star',  open:'***', close:'***' },
        { key:'hash',  open:'###', close:'###' },
        { key:'square',open:'[',   close:']'   },
        { key:'paren', open:'(',   close:')'   },
    ];
    let labelDelimKeys   = [];   // 체크된 프리셋 key 목록
    let labelDelimCustom = '';   // 기타 직접입력 (콤마 구분)
    let labelDelimSpecs  = [];   // 실제 감지에 쓰는 {open,close}[] (프리셋+기타 통합)
    function computeDelimSpecs(){
        const specs=[];
        for(const k of labelDelimKeys){ const p=DELIM_PRESETS.find(x=>x.key===k); if(p) specs.push({open:p.open,close:p.close}); }
        for(const t of parseDelims(labelDelimCustom)) specs.push({open:t,close:t});
        labelDelimSpecs=specs;
    }
    // 초기화 — 구버전(typing_label_delims 단일 문자열)에서 자동 마이그레이션
    (function initDelims(){
        const keysRaw = localStorage.getItem('typing_label_delim_keys');
        if(keysRaw===null){
            const old = localStorage.getItem('typing_label_delims');
            const tokens = parseDelims(old===null ? '===,___' : old);  // 신규 설치 기본값
            const ck=[], cu=[];
            for(const t of tokens){
                const p=DELIM_PRESETS.find(x=>x.open===t && x.close===t);
                if(p) ck.push(p.key); else cu.push(t);
            }
            labelDelimKeys=ck; labelDelimCustom=cu.join(',');
        } else {
            labelDelimKeys=parseDelims(keysRaw);
            labelDelimCustom=localStorage.getItem('typing_label_delims')||'';
        }
        computeDelimSpecs();
    })();

    // ── 핵심 데이터 ──────────────────────────────────────────
    let sentences            = [];
    let sentenceHeadings     = {};
    let sentenceBreaks       = new Set();
    let sentenceContinuation = new Set();
    let sentenceContinues    = new Set();
    let sentenceLabels       = {};   // 장절/절번호 라벨 (표시 전용, 입력 제외)
    let sentenceSources      = {};   // 명언 출처 (표시 전용, 입력 제외)

    let inputResults  = {};
    let speedResults  = {};
    let currentIndex  = 0;
    let startTime     = null;
    let totalTypedChars = 0;
    let correctChars    = 0;
    // 실입력 시간 누적 (자리비움/일시정지 시간 제외)
    let activeTypingMs   = 0;   // 누적 실입력 시간 (ms)
    let lastKeystrokeAt  = null; // 마지막 키 입력 시각
    const IDLE_THRESHOLD = 30000; // 30초 이상 공백은 휴식으로 간주
    const SESSION_MIN_MS = 1000;  // 실입력 1초 미만 세션은 대시보드 기록에서 뺀다
    // 붙여넣기·끌어놓기가 섞인 문장 — 타수·정확도 측정에서 제외(무효화)한다
    let pastedSentences  = new Set();
    // 음성필사 모드 — 켜져 있으면 제출은 통계 제외·'(음성)' 표시, 입력칸에 포커스를 주지 않는다(폰 키보드 방지)
    let voiceOn = false;
    // 이동 시점에 실제로 인식된 말 — 입력칸은 조회글로 교정하고, 다르게 읽은 어절 표시는 이 말로 한다
    let voiceSpoken = null;
    let sentenceActiveStartMs = 0; // 현재 문장 시작 시점의 activeTypingMs (무효화 시 되돌림용)
    let isPracticeActive = false;
    let currentFileKey    = null;
    let currentResultsKey = null;
    let currentSpeedsKey  = null;
    let currentSentenceStartTime = null;
    let activeSentencePartialText = '';
    // 이 보관 텍스트의 '주인 문장' 인덱스. -1이면 보관분 없음.
    // 주인을 기록하지 않으면 소비되지 않고 남은 텍스트가 나중에 엉뚱한 문장의
    // 입력창에 사전 입력값으로 새어 들어간다(예: 다른 절의 "셀라."가 미리 채워짐).
    let activeSentencePartialIndex = -1;
    function keepPartial(text,index){
        activeSentencePartialText = text || '';
        activeSentencePartialIndex = activeSentencePartialText ? index : -1;
    }
    function clearPartial(){ activeSentencePartialText=''; activeSentencePartialIndex=-1; }
    function peekPartial(index){
        return activeSentencePartialIndex===index ? activeSentencePartialText : '';
    }

    // ── Fix 3/4: 입력 상태 추적 ──────────────────────────────
    let textareaModified  = false;   // 현재 활성 입력창이 수정됐는지
    let lastSubmitTime    = 0;       // 마지막 제출 시각 (ms)

    // ── 초기화 ───────────────────────────────────────────────
    if (modeToggleBtn) modeToggleBtn.textContent = viewMode === 'double' ? '단면 보기' : '양면 보기';
    if (viewMode === 'single') practiceArea.classList.add('single-page');

    modeToggleBtn?.addEventListener('click', () => switchViewMode(viewMode === 'double' ? 'single' : 'double'));
    // 폰: 상단 메뉴(헤더)는 쓰지 않는다 — 위쪽 막대의 [불러오기]·[설정] 두 버튼만 둔다 (설정 창은 「화면 설정」 참고)
    document.getElementById('optimizeBtn')?.addEventListener('click', () => optimizeScreen());

    resetBtn.addEventListener('click', resetPractice);
    prevBtn.addEventListener('click', () => navigatePage(-1));
    nextBtn.addEventListener('click', () => navigatePage(1));

    // ═══════════════════════════════════════════════════════════
    //  파싱 엔진
    // ═══════════════════════════════════════════════════════════

    // HTML 이스케이프 — innerHTML에 신뢰불가 문자열(파일본문·파일명·폰트명 등)을 넣을 때 주입 차단
    function escapeHtml(s){
        return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }

    // 출처 표시 형식: 괄호/성경인용으로 시작하면 그대로, 사람 이름 등은 '— ' 접두
    // 붙임표 뒤는 줄이 바뀌지 않게 NBSP 로 묶는다 — "—" 만 줄 끝에 남는 모양 방지
    function formatSource(s){ return /^[([{（【]/.test(s) ? s : '— '+s; }

    // 한 문장(원문 한 줄)은 되도록 통째로 한 블럭에 둔다.
    // maxChars 는 '여러 문장을 한 블럭에 묶을 때의 권장 길이'이지 문장 절단선이 아니다.
    // 예전엔 maxChars에서 바로 잘라 45자 문장이 [40자 + "나게 하시되"] 처럼
    // 원문에 없는 단락 분리와 토막 블럭을 만들었다(양면 보기 maxChars=40에서 특히 심함).
    // 이제 SPLIT_SLACK 배까지는 줄바꿈만 시키고, 그보다 긴 문장만 균등 분할한다.
    const SPLIT_SLACK = 2;
    // legacy=true 는 분절 규칙 v1(구버전) — 기존 진행 기록 이전(migrateSegmentation) 때만 쓴다
    function smartSplit(text, maxChars, legacy) {
        text = text.trim();
        const hardMax = maxChars * SPLIT_SLACK;
        if (text.length <= hardMax) return [text];
        // 균등 목표 길이 — 마지막에 두세 글자짜리 토막이 남지 않게 한다
        const target = Math.ceil(text.length / Math.ceil(text.length / hardMax));
        const chunks = []; let rem = text;
        // 남은 길이가 hardMax 이하면 멈춘다 — target 까지 자르면 끝에 "하니" 같은 두세 글자 토막이 남는다
        while (legacy ? rem.length > target : rem.length > hardMax) {
            let at = rem.lastIndexOf(' ', target);
            if (at <= 0) at = rem.indexOf(' ', target);
            if (at <= 0) break;
            chunks.push(rem.substring(0, at).trim());
            rem = rem.substring(at).trim();
        }
        if (rem.length > 0) chunks.push(rem);
        return chunks.filter(c => c.length > 0);
    }

    // ── 장절/출처 분리 (항상 적용 — 참조는 입력 대상이 아니다) ──
    const LABEL_RES = [
        /^(\d{1,3}\s*:\s*\d{1,3}\s*[-–—−~]\s*\d{1,3})\s+/,  // 절 범위 "4:1-6 본문" (메세지성경)
        /^(\d{1,3}\s*:\s*\d{1,3})\s+/,   // 성경 장절 "3:16 본문"
        /^(\d{1,3}\.)\s+/,               // 절/항목 번호 "18. 본문"
        // 묶음 절번호 "9-10 본문" / 나열 "32, 31 본문" — 메세지성경은 여러 절을
        // 한 덩이로 묶어 쓴다. 붙임표는 - – — − ~ 가 뒤섞여 있으므로 모두 받는다.
        /^(\d{1,3}(?:\s*[-–—−~,]\s*\d{1,3})+)\s+(?=[^\d])/,
        /^(\d{1,3})\s+(?=[^\d])/,        // 맨숫자 절번호 "18 본문"
    ];
    const SOURCE_LINE_RE   = /^[-–—―]\s*(.{1,30})$/;                    // 단독 출처 줄 "— 처칠" "―처칠"
    const SOURCE_SUFFIX_RE = /([.?!"”'’])\s+[-–—―]\s*([^-–—―]{1,30})$/;  // 문장 끝 출처 "...이다. ―처칠"
    // v1(구버전) — ―(U+2015)를 출처 표시로 보지 않았다. 기존 진행 기록 이전 때만 쓴다
    const SOURCE_LINE_RE_V1   = /^[-–—]\s*(.{1,30})$/;
    const SOURCE_SUFFIX_RE_V1 = /([.?!"”'’])\s+[-–—]\s*([^-–—]{1,30})$/;
    // v4 — 밑줄 출처 "_공자". 명언 DB 내보내기 등에서 쓰는 표기
    const SOURCE_US_LINE_RE   = /^_+\s*([^_\s][^_]{0,29})$/;                          // 단독 줄 "_공자"
    // 출처가 문장처럼 끝나면(. 이다 니다) 출처 뒤에 본문이 붙은 줄이다 — 본문을 빼앗지 않도록 출처로 보지 않는다
    // ("_랄프 왈도 에머슨 기회는 스스로 만드는 것이다"). "심플하게 산다" "…중에서, 자아란?" 같은 책 제목은 출처로 둔다
    const SOURCE_US_SUFFIX_RE = /([.?!"”'’])\s*_+\s*(?![^_]*(?:\.|이다|니다)$)([^_\s][^_]{0,29})$/;   // "…것이다._공자" "…많이? _도미니크 로로"
    // 문장부호 없이 붙은 "…것이다_공자, 사상가" — 본문 속 밑줄("들여라_ 직장에서…")과 섞이지 않게
    // 밑줄 앞뒤 공백 없음·출처 20자 이내·출처 안에 문장부호/대시 없음일 때만
    const SOURCE_US_BARE_RE   = /([^\s_.?!])_+(?![^_]*(?:이다|니다)$)([^_\s.?!—–―-][^_.?!—–―-]{0,19})$/;

    // 성경 인용 표시: 문장 끝 또는 문장 앞의 "(책 장:절)"
    //   예) …함이니라(눅 19:9-10) / …좋았다! (창 1:31) / (엡 3:20) 시며 그렇게…
    // 앞 공백은 없을 수 있다 — 실제 문서는 본문에 바로 붙여 쓰는 형태가 대부분이다.
    // 절 범위·나열도 허용: (창 1:1-2), (아 5:10, 16), (엡4:21-23)
    // 책 이름은 bibleAliases(정식명·약자)에서 생성. 괄호+책이름+장:절 형태만 매칭 →
    // "(참고 사항)", "(123)" 같은 일반 괄호는 오탐되지 않는다.
    const BIBLE_CITE_BOOKS = (() => {
        const s = new Set();
        for (const arr of Object.values(bibleAliases)) for (const n of arr) s.add(n);
        return [...s].sort((a,b)=>b.length-a.length).join('|');  // 긴 이름 우선(요한복음 > 요)
    })();
    // 괄호가 '책 장:절'로 시작하면 닫는 괄호까지 통째로 인용 — 여러 절·여러 책 포함.
    // 예: (마 14:19, 15:36, 막 6:41, … 눅 9:16). [^)]* 로 안쪽을 통째 삼킨다.
    const BIBLE_CITE_BODY =
        '\\((?:' + BIBLE_CITE_BOOKS + ')\\s*\\d+\\s*[:：]\\s*\\d+[^)]*\\)';
    const BIBLE_CITE_RE      = new RegExp('\\s*(' + BIBLE_CITE_BODY + ')\\s*$');   // 문장 끝
    const BIBLE_CITE_HEAD_RE = new RegExp('^\\s*(' + BIBLE_CITE_BODY + ')\\s*');   // 문장 앞
    const BIBLE_CITE_ANY     = new RegExp(BIBLE_CITE_BODY);                        // 위치 무관 탐지
    const BIBLE_CITE_G       = new RegExp(BIBLE_CITE_BODY, 'g');                   // 전체 제거 / 줄바꿈 접기

    // ═══════════════════════════════════════════════════════════
    //  타자 측정 기준 — 순수 플레인 텍스트
    //
    //  괄호 (…) 안의 내용과 인용부호는 필사의 본질이 아니므로
    //  오타·정확도·타수 측정에서 모두 제외한다.
    //    · 괄호   — (豫備) 한자병기 / (딤후3:16) 성경인용 / (셀라) / (1703-1791)
    //    · 인용부호 — " ' 「」 및 곡선 “ ” ‘ ’
    //  특히 곡선 따옴표는 한글 키보드로 입력 자체가 불가능해(실제 파일 1,700여 줄)
    //  그대로 두면 아무리 정확히 쳐도 오타로 처리된다.
    //
    //  '유연 매칭' — 쳐도 정답, 안 쳐도 정답. 사용자가 선택할 수 있다.
    //  장절·출처 분리 여부와 무관하게 항상 적용된다.
    // ═══════════════════════════════════════════════════════════
    //  인용부호는 모양이 같아 보여도 코드가 다른 변형이 많다 —
    //  「」(전각)·｢｣(반각)·『』·《》·〈〉·«»·【】·〔〕·［］ 등을 모두 포함한다.
    //  (실제 파일에서 ｢공인 본문｣ 처럼 반각 모서리 괄호가 쓰여 오타로 오인된 사례)
    //  키보드로 칠 수 없는 장식 기호(■ ※ ▷ ☆★ 등)와 보이지 않는 문자(U+200B 폭 없는 공백 등)도
    //  같은 '유연 매칭' 대상이다 — 남겨두면 정확히 쳐도 그 어절이 오타가 된다.
    //  한자(美·中·人 등)도 읽기 전용 — 한자 키로 바꿔 칠 필요 없이 한글만 치면 된다.
    //  가운뎃점(· ・ ･ ‧ ∙)도 같다 — "유대·기독교" 는 "유대기독교" 로 쳐도 정답.
    const SKIP_MARK_G = /[(（][^)）]*[)）]|["'“”‘’＂＇〝〞〟「」『』｢｣《》〈〉«»‹›【】〔〕［］｛｝■□▪▫◆◇●○◎★☆※▶▷◀◁►▸•·・･‧∙\u200B-\u200D\u2060\u00AD\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;
    //  모양만 다른 전각·유사 문자 → 키보드 문자로 맞춰 비교 (，→,  ∼→~)
    const LOOKALIKE_MAP = {'，':',', '∼':'~'};
    const LOOKALIKE_G   = /[，∼]/g;
    //  본문 줄표(— ― –)는 키보드로 칠 수 없고, 쓰임새는 띄어쓰기에 가깝다("무엇도―신도 스승도―더")
    //  → 띄어쓰기로 쳐도 정답. 조회글 어절 경계로도 쓴다(buildTargetHTML 과 1:1 유지). 붙임표 '-'는 그대로.
    const DASH_G   = /[—―–]/g;
    const DASH_ONE = /[—―–]/;

    // 측정 대상 문자열 (괄호 안 내용·인용부호 제거)
    function plainText(s){
        if(!s) return '';
        return String(s).replace(SKIP_MARK_G, '').replace(LOOKALIKE_G, c=>LOOKALIKE_MAP[c]).replace(DASH_G, ' ').replace(/ {2,}/g, ' ').trim();
    }
    // 순수 어절 목록 — 조회글 <span> 과 입력 어절을 1:1로 맞추는 기준.
    // 반드시 '문장 전체'를 먼저 정규화한 뒤 어절을 나눈다 —
    // 어절별로 괄호를 지우면 "(혹은 동방)"처럼 공백을 품은 괄호 묶음이
    // "(혹은"/"동방)" 으로 쪼개져 인식에 실패하고 이후 어절 전체가 오타로 밀린다.
    function plainWords(s){
        return plainText(s).split(' ').filter(Boolean);
    }
    const samePlain = (a,b) =>
        plainText(a).normalize('NFC') === plainText(b).normalize('NFC');

    function extractLabel(line){
        for(const re of LABEL_RES){
            const m=line.match(re);
            if(m) return {label:m[1], body:line.slice(m[0].length)};
        }
        return null;
    }
    function escapeRegExp(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}

    // 한 줄을 문장 블럭으로 나눈다.
    // 줄머리 번호("11. 본문")의 마침표는 문장 끝이 아니다 — 떼어 두고 첫 조각에 되붙인다.
    // (라벨로 분리되지 않고 본문에 번호가 남은 줄을 그냥 나누면 "11." 만 한 블럭이 된다)
    function splitSentences(lineText, legacy){
        let lead='';
        {
            const lm=extractLabel(lineText);
            if(lm){ lead=lineText.slice(0, lineText.length-lm.body.length); lineText=lm.body; }
        }
        // 영문 이니셜 "C. S. Lewis" 의 마침표는 문장 끝이 아니다 (v2)
        const parts=lineText.split(legacy ? /(?<=[.?!])\s+/ : /(?<=[.?!])(?<!(?:^|\s)[A-Z]\.)\s+/).filter(s=>s.trim());
        if(lead && parts.length) parts[0]=lead+parts[0];
        return parts;
    }

    // ── 분절 규칙 버전 ───────────────────────────────────────
    //  v2: 긴 문장 분할 끝 토막 방지 · 짧은 꼬리("하매") 앞 블럭에 붙임 · 이니셜 미분리 · ―출처 인식
    //  규칙이 바뀌면 같은 파일의 문장 번호가 달라진다 → 파일을 열 때 migrateSegmentation 이
    //  v1 규칙으로 옛 블럭을 다시 만들어 입력 기록·진행 위치를 새 블럭으로 옮긴다.
    //  v3: 칠 글자가 없는 블럭((셀라)·"·☆★…·한자만 있는 줄)은 따로 세우지 않고 앞 블럭 끝에 붙여 보여 준다
    //  v4: 밑줄 출처("…것이다._공자", 단독 줄 "_공자")를 출처로 분리 — 타이핑·오타 판정에서 제외
    const SEG_VERSION = 4;
    let segRules = SEG_VERSION;   // 파서가 따를 분절 규칙 버전 — 진행 기록 이전 중에만 옛 번호로 잠깐 바꾼다
    // 짧은 꼬리 조각 — "원하나이다! 하매" 의 "하매", "(셀라)" 처럼 칠 게 두세 글자 이하인 조각
    // 글자·숫자만 센다 — plainText(유연 매칭 규칙)에 기대면 매칭 규칙을 고칠 때마다 블럭 경계가 바뀌어
    // 문장 번호가 또 밀린다. 분절 규칙은 SEG_VERSION 을 올릴 때만 바뀌어야 한다.
    function isShortTail(p){ return (p.match(/[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/g)||[]).length <= 3; }
    // 칠 글자가 없는 블럭 (v3) — 괄호 안·인용부호를 뺀 뒤 글자·숫자가 0개.
    // isShortTail 과 같은 이유로 SKIP_MARK_G(매칭 규칙)를 쓰지 않고 고정된 정의를 쓴다.
    const SEG_V3_SKIP = /[(（][^)）\n]*[)）]|["'“”‘’「」『』｢｣《》〈〉]/g;
    function isEmptyBlock(t){ return !(t.replace(SEG_V3_SKIP,'').match(/[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/)); }

    // 사용자 지정 구분기호로 감싼 줄에서 안쪽 텍스트(출처/라벨) 추출.
    // 예) "===" → "=== —작자 미상 ===" 에서 "—작자 미상", "[ ]" → "[ 저자 ]" 에서 "저자".
    // 줄 양끝이 여는/닫는 기호(연속 허용)로 감싸져 있어야 매칭 → 본문 속 기호 오탐 방지.
    function extractDelimSource(line){
        if(!labelDelimSpecs.length) return null;
        for(const spec of labelDelimSpecs){
            const o=escapeRegExp(spec.open), c=escapeRegExp(spec.close);
            const m=line.match(new RegExp('^(?:'+o+')+\\s*(.+?)\\s*(?:'+c+')+$'));
            if(m){
                const inner=m[1].trim();
                if(inner) return inner;
            }
        }
        return null;
    }

    // 조사·어미로 끝나는 짧은 줄은 제목이 아니라 '문장 조각'이다.
    // 시·가사는 이런 줄이 연속으로 나오므로(나태주 「9월」의 "9월이" "너는" "사과는")
    // 제목으로 오인하면 본문이 통째로 타이핑에서 빠진다.
    const KO_FRAGMENT_END = /(이|가|은|는|을|를|와|과|도|만|의|에|에서|으로|로|께|에게|한테|부터|까지|보다|처럼|같이|라도|이나|든지|고|며|서|야|여|라|자|구나|꾸나|네|지|듯|면|니|랴|리라)$/;

    function isHeading(line) {
        if (!line || line.length === 0) return false;
        // 절번호(1:1)로 시작하면 본문 → 제목 아님
        if (/^\s*\d+\s*:\s*\d+/.test(line)) return false;
        // 명시적 장/편 패턴
        if (/^제\s*\d+\s*[장절편부권]\s*$/.test(line)) return true;
        if (/^\d+\s*장\s*$/.test(line)) return true;
        if (/^(Chapter|PART|Part)\s*[\divxIVX]+\s*$/i.test(line)) return true;
        // 짧고 단일 어절(공백 없음)이며 마침표로 끝나지 않는 줄 → 소제목 후보
        // (예: "서론", "결론", "머리말". "빛이 있으라" 같이 공백 있는 문장은 제외)
        // 단, 조사·어미로 끝나면 본문 조각으로 본다 — 놓친 제목보다 사라진 본문이 더 아프다.
        if (line.length <= 12 && !/[.?!,]$/.test(line) && !/\s/.test(line)
            && !KO_FRAGMENT_END.test(line)) return true;
        return false;
    }

    // ── 표준 포맷 파서 (Schema/표준포맷_스펙.md) ─────────────────
    // 첫 줄이 "#제목:"이면 표준 포맷 — 추측(휴리스틱) 없이 4가지 확정 규칙만으로 파싱한다.
    //   #키: 값        → 파일 메타 (타이핑 제외, 제목·저자는 첫 문장 위에 표시)
    //   == 소제목 ==   → 조회 전용 소제목 (타이핑 제외)
    //   — 출처         → 직전 문장의 출처 (텍스트만 모드=표시 전용, 전체 모드=타이핑)
    //   절번호·(책 장:절) → 기존 장절/성경인용 규칙 그대로 (텍스트만 모드에서 분리)
    const STD_META_RE    = /^#\s*([^:：#]{1,20})\s*[:：]\s*(.*)$/;
    const STD_HEADING_RE = /^={2,}\s*(.+?)\s*={2,}$/;
    // ―(U+2015)는 붙여 쓰는 경우가 많다("―오스왈드 챔버스…") — 본문 줄표와 섞이지 않게 60자 이하 줄만
    const STD_SOURCE_RE  = /^(?:[-–—]\s+|―\s*(?=.{1,60}$))(.+)$/;
    const STD_SOURCE_RE_V1 = /^[-–—]\s+(.+)$/;
    function isStandardFormat(content){
        const first = String(content||'').replace(/^﻿/,'').split('\n', 1)[0].trim();
        return /^#\s*제목\s*[:：]/.test(first);
    }
    function buildStandardUnits(content, maxChars){
        const S=[],H={},B=new Set(),CO=new Set(),CN=new Set(),LB={},SO={};
        content = content.replace(BIBLE_CITE_G, m => m.replace(/\s+/g,' '));  // 줄바꿈된 성경 인용 접기
        // ① 파일 머리의 "#키: 값" 메타 블록 분리
        const meta={};
        const allLines = content.replace(/\r\n/g,'\n').split('\n');
        let bodyStart=0;
        for(; bodyStart<allLines.length; bodyStart++){
            const t=allLines[bodyStart].trim();
            if(!t) continue;
            const mm=t.match(STD_META_RE);
            if(mm){ meta[mm[1].trim()]=mm[2].trim(); continue; }
            break;
        }
        // 제목·저자 메타 → 첫 소제목(있으면 소제목과 합쳐) 또는 첫 문장 위에 표시
        let metaHead=[meta['제목'],meta['저자']].filter(Boolean).join(' — ')||null;
        let pH=null, fp=true, pLbl=null;
        const paras = allLines.slice(bodyStart).join('\n').split(/\n{2,}/).map(p=>p.trim()).filter(p=>p);
        for(const para of paras){
            const lines=para.split('\n').map(l=>l.trim().replace(/[ \t]+/g,' ')).filter(l=>l);
            let fS=true;
            const pb = text => {
                const norm=text.trim().normalize('NFC'); if(!norm) return;
                if(segRules>=3 && S.length>0 && !pLbl && isEmptyBlock(norm)){ S[S.length-1]+=' '+norm; return; }   // v3
                if(metaHead){ if(!pH) pH=metaHead.normalize('NFC'); metaHead=null; }
                const chunks=smartSplit(norm,maxChars,segRules<2);
                chunks.forEach((c,ci)=>{
                    const idx=S.length; S.push(c);
                    if(ci===0){
                        if(pH){H[idx]=pH;pH=null;} else if(!fp&&fS) B.add(idx);
                        if(pLbl){LB[idx]=pLbl;pLbl=null;}
                    }
                    if(chunks.length>1){ if(ci<chunks.length-1)CO.add(idx); if(ci>0)CN.add(idx); }
                });
                fS=false;
            };
            for(const line of lines){
                const hm=line.match(STD_HEADING_RE);
                if(hm){
                    pH=((metaHead? metaHead+' · ' : '')+hm[1]).normalize('NFC');
                    metaHead=null; continue;
                }
                let lineText=line, lineSrc=null;
                const sm=lineText.match(segRules<2 ? STD_SOURCE_RE_V1 : STD_SOURCE_RE);
                if(sm){
                    // 출처 줄 → 직전 문장에 붙이고 타이핑 대상에서 제외
                    if(S.length>0) SO[S.length-1]=sm[1].trim();
                    continue;
                }
                {
                    // 문장 앞 성경 인용 "(엡 3:20) 본문" → 앞쪽 라벨로 분리
                    const bh=lineText.match(BIBLE_CITE_HEAD_RE);
                    if(bh && lineText.slice(bh[0].length).trim()){ pLbl=bh[1].trim(); lineText=lineText.slice(bh[0].length); }
                    // 줄머리 장절/절번호 → 라벨로 분리
                    const lm=extractLabel(lineText);
                    if(lm){ pLbl = pLbl ? (pLbl+' '+lm.label) : lm.label; lineText=lm.body; }
                    // 성경 인용 "(책 장:절…)" → 조회 전용으로 분리 (문장 중간·끝, 여러 참조 모두 제거)
                    const bm=lineText.match(BIBLE_CITE_ANY);
                    if(bm){
                        lineSrc=bm[0].trim();
                        lineText=lineText.replace(BIBLE_CITE_G,'').replace(/\s+([.?!,])/g,'$1').replace(/\s{2,}/g,' ').trim();
                    }
                }
                const parts=splitSentences(lineText,segRules<2);
                let block='';
                for(const p of parts){
                    if(!block){block=p;}else if(block.length+1+p.length<=maxChars || (segRules>=2 && isShortTail(p))){block+=' '+p;}else{pb(block);block=p;}
                }
                if(block)pb(block);
                if(lineSrc!=null && S.length>0) SO[S.length-1]=lineSrc;
                pLbl=null;  // 본문 없는 라벨이 다음 줄로 새지 않게
            }
            fp=false;
        }
        return {sentences:S,sentenceHeadings:H,sentenceBreaks:B,sentenceContinuation:CN,sentenceContinues:CO,sentenceLabels:LB,sentenceSources:SO};
    }

    // ═══════════════════════════════════════════════════════════
    //  소스 유형 자동 감지 + 실시간 정규화
    //  파일을 열 때 유형을 감지해 '메모리에서' 표준 형태로 바꾼 뒤 확정 파싱한다.
    //  정제 파일을 미리 만들 필요 없음 — scripts/convert_to_standard.py 와 동일 규칙.
    //  유형: std(표준 포맷)·bible(성경)·quotes(명언집)·ocr(OCR 병기)·message(메세지성경)·raw(기존 휴리스틱)
    // ═══════════════════════════════════════════════════════════
    const SRC_TYPE_LABELS = {auto:'자동 감지', std:'표준 포맷', bible:'성경', quotes:'명언집', ocr:'OCR 병기', message:'메세지성경', raw:'원본 그대로'};
    const NS_CHAPTER_RE = /^[가-힣A-Za-z0-9]+\s*\d+\s*[장편]$/;                    // "창세기 1장"
    const NS_DATE_RE    = /^\d{4}년\s*\d{1,2}월\s*\d{1,2}일/;                      // 스크랩 날짜 구분
    const NS_DIVIDER_RE = /^=+$/;
    const NS_BRACKET_RE = /^\[(.+)\]$/;                                            // "[1장. …]" 섹션
    const NS_PART_RE    = /^(PART|Part)\s+\d|^제\s*\d+\s*[장부편]\b|^(Prologue|Epilogue|프롤로그|에필로그)\b/;
    const NS_NUMSEC_RE  = /^\d{1,2}\.\s+[^.?!]{2,25}$/;                            // "1. 삶의 의미와 자아 성찰"
    const NS_SUFFIX_RE  = /^(.{10,}?)\s+[-–—]\s+(\S[^-–—]{0,29})$/;                // "명언 - 저자"
    const NS_SECAUTH_RE = /^(.+?)\s*\([A-Za-z][^)]*\)\s*명언/;                     // "[니체 (Nietzsche) 명언 25선]"
    const NS_LATIN_RE   = /^[\x20-\x7E“”‘’〈〉·…—–-]+$/;                           // 한글 없는 줄 (영문 병기·판권)
    const NS_DASHSRC_RE = /^-\s*(.{2,60})$/;                                       // "-저자(연도), 직함"
    const NS_MSG_INTRO_RE  = /^([가-힣0-9]+)\s*\|\s*머리말$/;
    const NS_MSG_PAGEHD_RE = /^[가-힣0-9]+\s?\d{1,3}(-\d{1,3})?$/;                 // 인쇄본 페이지 헤더 "욥기 3-4"
    const NS_MSG_VERSE_RE  = /^(\d{1,3})\s+(\d{1,3}(?:-\d{1,3})?)\s+(.+)$/;        // "4 1-6 본문"
    const NS_MSG_PERI_RE   = /^[가-힣0-9A-Za-z ,·]{2,20}$/;                        // 소단락 제목 후보
    const NS_BIBLE_BOOKS = new Set(('창세기 출애굽기 레위기 민수기 신명기 여호수아 사사기 룻기 사무엘상 사무엘하 ' +
        '열왕기상 열왕기하 역대상 역대하 에스라 느헤미야 에스더 욥기 시편 잠언 전도서 아가 이사야 예레미야 ' +
        '예레미야애가 에스겔 다니엘 호세아 요엘 아모스 오바댜 요나 미가 나훔 하박국 스바냐 학개 스가랴 말라기 ' +
        '마태복음 마가복음 누가복음 요한복음 사도행전 로마서 고린도전서 고린도후서 갈라디아서 에베소서 빌립보서 ' +
        '골로새서 데살로니가전서 데살로니가후서 디모데전서 디모데후서 디도서 빌레몬서 히브리서 야고보서 ' +
        '베드로전서 베드로후서 요한일서 요한이서 요한삼서 유다서 요한계시록').split(' '));

    function detectSourceType(content){
        if (isStandardFormat(content)) return 'std';
        const lines = String(content||'').replace(/\r\n/g,'\n').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,600);
        if (!lines.length) return 'raw';
        let chap=0, date=0, suffix=0, latin=0, msg=0, verse=0, hangul=0;
        for (const t of lines){
            if (NS_MSG_INTRO_RE.test(t)) msg++;
            if (NS_CHAPTER_RE.test(t)) chap++;
            if (NS_DATE_RE.test(t)) date++;
            if (NS_SUFFIX_RE.test(t)) suffix++;
            if (NS_LATIN_RE.test(t)) latin++;
            if (NS_MSG_VERSE_RE.test(t)) verse++;
            if (/[가-힣]/.test(t)) hangul++;
        }
        const n = lines.length;
        if (msg >= 2 || (msg >= 1 && (verse >= 3 || chap >= 3))) return 'message';
        if (chap >= 3 || date >= 3) return 'bible';
        if (suffix >= 5 && suffix >= n*0.2) return 'quotes';
        if (hangul >= 5 && latin >= n*0.15) return 'ocr';
        return 'raw';
    }

    function normalizeToStandard(content, type){
        const lines = String(content||'').replace(/\r\n/g,'\n').split('\n').map(l=>l.trim().replace(/[ \t]+/g,' '));
        if (type==='bible')   return nsBible(lines);
        if (type==='quotes')  return nsQuotes(lines);
        if (type==='ocr')     return nsOcr(lines);
        if (type==='message') return nsMessage(lines);
        return lines.join('\n');
    }
    // 성경/구절 스크랩: 장 제목·날짜 줄만 소제목으로
    function nsBible(lines){
        const out=[];
        for (const t of lines){
            if (!t){ out.push(''); continue; }
            if (NS_CHAPTER_RE.test(t) || NS_DATE_RE.test(t)) out.push('', '== '+t+' ==', '');
            else out.push(t);
        }
        return out.join('\n');
    }
    // 명언집: "명언 - 저자" 분리, 섹션([…]·PART·번호제목) → 소제목, 배너 제목 → 첫 소제목
    function nsQuotes(lines){
        const out=[]; let secAuthor=null, title=null, bodySeen=false, i=0;
        while (i<lines.length){
            const t=lines[i];
            if (t && NS_DIVIDER_RE.test(t)){
                if (i+2<lines.length && lines[i+1] && NS_DIVIDER_RE.test(lines[i+2])){
                    if (title===null) title=lines[i+1];
                    i+=3; continue;
                }
                i++; continue;
            }
            if (t && title===null && !bodySeen && i+1<lines.length && NS_DIVIDER_RE.test(lines[i+1])){
                title=t; i+=2; continue;   // "제목\n=====" 배너 변형
            }
            if (!t){ out.push(''); i++; continue; }
            const hm=t.match(STD_HEADING_RE);
            if (hm){
                if (title===null && !bodySeen) title=hm[1];
                else out.push('', '== '+hm[1]+' ==', '');
                i++; continue;
            }
            const bm=t.match(NS_BRACKET_RE);
            if (bm){
                const am=bm[1].match(NS_SECAUTH_RE);
                secAuthor=am ? am[1].trim() : null;
                out.push('', '== '+bm[1]+' ==', ''); i++; continue;
            }
            const sm=t.match(NS_SUFFIX_RE);
            if (!sm && (NS_PART_RE.test(t) || NS_NUMSEC_RE.test(t))){
                out.push('', '== '+t+' ==', ''); i++; continue;
            }
            if (sm){ out.push(sm[1].trim(), '— '+sm[2].trim(), ''); }
            else if (secAuthor){ out.push(t, '— '+secAuthor, ''); }
            else out.push(t);
            bodySeen=true; i++;
        }
        return (title ? '== '+title+' ==\n\n' : '') + out.join('\n');
    }
    // OCR 책: 영문 전용 줄 제거, PART → 소제목, "-저자" 단독 줄 → 출처
    function nsOcr(lines){
        const out=[];
        for (const t of lines){
            if (!t){ out.push(''); continue; }
            if (NS_LATIN_RE.test(t)) continue;
            if (NS_PART_RE.test(t)){ out.push('', '== '+t+' ==', ''); continue; }
            const m=t.match(NS_DASHSRC_RE);
            if (m && !t.startsWith('--')){ out.push('— '+m[1].trim()); continue; }
            out.push(t);
        }
        return out.join('\n');
    }
    // 메세지성경: 역자 서문 제외, 책·장·머리말·소단락 → 소제목, 페이지 헤더 제거, "4 1-6" → "4:1-6" 라벨
    function nsMessage(lines){
        const first = lines.findIndex(l=>NS_MSG_INTRO_RE.test(l));
        const arr = first>=0 ? lines.slice(first) : lines;
        const out=[]; let curBook=null, curChap=null;
        for (let i=0;i<arr.length;i++){
            const t=arr[i];
            if (!t){ out.push(''); continue; }
            let m=t.match(NS_MSG_INTRO_RE);
            if (m){ curBook=m[1]; curChap=null; out.push('', '== '+curBook+' — 머리말 ==', ''); continue; }
            if (NS_BIBLE_BOOKS.has(t)){ curBook=t; curChap=null; out.push('', '== '+t+' ==', ''); continue; }
            if (NS_CHAPTER_RE.test(t)){ out.push('', '== '+t+' ==', ''); continue; }
            if (NS_MSG_PAGEHD_RE.test(t)) continue;
            m=t.match(NS_MSG_VERSE_RE);
            if (m){
                if (m[1]!==curChap && curBook) out.push('', '== '+curBook+' '+m[1]+'장 ==', '');
                curChap=m[1];
                out.push(m[1]+':'+m[2]+' '+m[3]); continue;
            }
            const prevBlank = i===0 || !arr[i-1];
            const nextBlank = i+1>=arr.length || !arr[i+1];
            if (prevBlank && nextBlank && NS_MSG_PERI_RE.test(t)){ out.push('', '== '+t+' ==', ''); continue; }
            out.push(t);
        }
        return out.join('\n');
    }

    // 파일 식별자 — 유형(srctype)·스냅샷(norm)·교정(corr) 세 저장소가 반드시 같은
    // 키 파생을 공유한다 (경로·확장자 유지). 파생이 갈리면 하위 폴더 파일에서
    // 사용자의 유형 선택이 조용히 무시되는 버그가 재발한다.
    function fileIdOf(nameOrKey){
        return String(nameOrKey||'').replace(/^typing_progress_/,'');
    }
    // 파일별 파싱 유형 저장/조회 — 미리보기 모달에서 사용자가 고르면 파일 키 기준으로 기억
    function srcTypeFor(fileKey){
        const n=fileIdOf(fileKey);
        return (n && localStorage.getItem('typing_srctype_'+n)) || 'auto';
    }
    function saveSrcType(fileKey, type){
        const n=fileIdOf(fileKey);
        if(!n) return;
        if(type==='auto') localStorage.removeItem('typing_srctype_'+n);
        else safeSetItem('typing_srctype_'+n, type);
    }

    // ── 정규화 스냅샷 캐시 — 파싱(정규화)은 파일당 최초 1회 ─────
    // 최초 열 때 정규화한 결과를 IndexedDB(ContentStore)에 저장하고,
    // 이후에는 저장본을 그대로 파싱한다 → 규칙이 업데이트돼도 기존 파일의
    // 문장 번호가 바뀌지 않아 진행률이 안전하게 보존된다.
    // 다시 정규화되는 경우는 두 가지뿐: ① 파일 내용이 실제로 바뀜(해시 불일치)
    // ② 미리보기에서 파싱 유형을 수동 변경(해당 파일만 무효화)
    let currentNorm = null;   // 현재 열려 있는 파일의 스냅샷 (재파싱 경로에서 사용)
    let normWipePromise = null;   // 버전 변경 시 스냅샷 일괄 무효화 완료 게이트 (ContentStore 정의 뒤에 설정)
    function normHash(s){
        let h=5381; const str=String(s);
        for(let i=0;i<str.length;i++){ h=((h<<5)+h+str.charCodeAt(i))|0; }
        return h+':'+str.length;
    }
    function normKeyOf(fileKey){
        return 'typing_norm_' + fileIdOf(fileKey);
    }
    async function getNormalizedEntry(fileKey, rawContent){
        if (normWipePromise) await normWipePromise;   // 버전 변경 무효화가 끝나기 전에 구 스냅샷을 읽지 않는다
        const raw = String(rawContent||'');
        const hash = normHash(raw);
        const key = normKeyOf(fileKey);
        try{
            const cached = JSON.parse(await ContentStore.get(key) || 'null');
            if (cached && cached.hash === hash && cached.type
                && (typeof cached.text === 'string' || cached.text === null)) return cached;
        }catch{}
        const o = srcTypeFor(fileKey);
        const type = (o && o !== 'auto') ? o : detectSourceType(raw);
        // raw/std는 원문이 곧 파싱 대상 — 사본을 저장하지 않고(text:null) 파싱 시 원문을 쓴다
        // (IndexedDB 용량 2중 저장 방지. 구버전 스냅샷의 text 문자열도 계속 유효)
        const entry = { v:1, type, hash,
            text: (type==='raw' || type==='std') ? null : normalizeToStandard(raw, type) };
        try{ ContentStore.set(key, JSON.stringify(entry)); }catch{}
        entry._fresh = true;   // 이번에 새로 정규화됨 (저장 후 부착 — 캐시에는 기록되지 않음)
        return entry;
    }
    // 스냅샷 파싱 — 정규화된 텍스트는 표준 규칙으로, raw는 기존 휴리스틱으로.
    // parseContentToUnits 를 경유해 문자 정리·빈 본문 폴백을 동일하게 적용한다.
    // text가 null(raw/std — 사본 미저장)이면 호출부가 넘긴 원문(rawText)을 파싱한다.
    function parseNormalizedEntry(entry, maxChars, rawText){
        const body = entry.text != null ? entry.text : String(rawText || '');
        return parseContentToUnits(body, maxChars || maxLineLength, entry.type === 'raw' ? 'raw' : 'std');
    }

    // ═══════════════════════════════════════════════════════════
    //  즉시 교정 (Ctrl+S) — 타자 중 발견한 띄어쓰기·맞춤법 오류를
    //  입력 내용으로 해당 조회블럭에 반영하고, 파일별 교정 레이어에 저장한다.
    //  원본 파일·정규화 스냅샷은 건드리지 않는다 → 문장 수 불변, 진행률 안전.
    //  다음에 같은 파일을 열면 파싱 직후 레이어를 덧입혀 같은 교정을 반복하지 않는다.
    // ═══════════════════════════════════════════════════════════
    let currentCorrections = [];   // [{i, from, to}] — 현재 파일의 교정 목록
    function corrKeyOf(fileKey){
        return 'typing_corr_' + fileIdOf(fileKey);
    }
    async function loadCorrections(fileKey){
        try{
            const arr = JSON.parse(await ContentStore.get(corrKeyOf(fileKey)) || '[]');
            currentCorrections = Array.isArray(arr) ? arr.filter(c=>c && typeof c.from==='string' && typeof c.to==='string') : [];
        }catch{ currentCorrections = []; }
        updateCorrBtn();
    }
    function saveCorrections(){
        try{ ContentStore.set(corrKeyOf(currentFileKey), JSON.stringify(currentCorrections)); }catch{}
    }
    // 파싱 결과에 교정 레이어 덧입히기.
    // 반복 문구(성경 후렴 등)가 있어도 정확한 위치에 적용되도록, 교정마다 저장된
    // 출현 서수(occ = 같은 원문의 몇 번째 출현인지)로 대상 블럭을 찾는다.
    // 교체 전에 출현 위치를 한 번에 수집해, 순차 교체로 서수가 밀리는 것을 방지한다.
    function applyCorrectionsTo(arr){
        if(!currentCorrections.length || !arr) return;
        const groups=new Map();   // from → 전체 출현 위치 목록 (교체 전 스냅샷)
        for(const c of currentCorrections){
            if(!groups.has(c.from)){
                const pos=[]; for(let j=0;j<arr.length;j++) if(arr[j]===c.from) pos.push(j);
                groups.set(c.from,pos);
            }
        }
        for(const c of currentCorrections){
            const idx=(groups.get(c.from)||[])[c.occ||0];
            if(idx!==undefined && arr[idx]===c.from){ arr[idx]=c.to; c.i=idx; continue; }
            // 다른 화면모드(분할 길이 상이): 원문 블럭이 병합돼 부분 문자열이 된 경우 — 포함 블럭 내 치환
            let seen=0;
            for(let j=0;j<arr.length;j++){
                if(arr[j]!==c.to && arr[j].includes(c.from)){
                    if(seen===(c.occ||0)){
                        if(!arr[j].includes(c.to)) arr[j]=arr[j].replace(c.from,c.to);
                        break;
                    }
                    seen++;
                }
            }
        }
    }
    function applyCorrectionsToParsed(){ applyCorrectionsTo(sentences); updateCorrBtn(); }

    // Ctrl+S 처리 — 입력 내용으로 교정 확정 / 빈 입력이면 해당 문장의 교정 취소
    function applyCorrectionFromInput(inp){
        const idx=parseInt(inp.dataset.index,10);
        const tgt=sentences[idx];
        if(tgt===undefined) return;
        const val=(inp.value||'').trim().replace(/[ \t]+/g,' ').normalize('NFC');
        const applied=currentCorrections.find(c=>c.i===idx && c.to===tgt);   // 이 문장에 적용된 교정
        if(!val){
            if(applied){
                if(confirm('이 문장의 교정을 취소하고 원래 텍스트로 되돌릴까요?\n\n'+applied.from)){
                    sentences[idx]=applied.from;
                    currentCorrections=currentCorrections.filter(c=>c!==applied);
                    saveCorrections();
                    updateCorrBtn();
                    refreshRowAfterCorrection('');
                    showSaveToast('↩ 교정을 취소했습니다.');
                }
            } else showSaveToast('✏️ 교정할 내용을 입력한 뒤 Ctrl+S를 누르세요.');
            return;
        }
        if(val===tgt){ showSaveToast('✏️ 입력이 현재 문장과 동일합니다 — 교정할 것이 없습니다.'); return; }
        if(!confirm('이 문장을 입력한 내용으로 교정할까요?\n\n원래: '+tgt+'\n\n교정: '+val)) return;
        if(applied){ applied.to=val; }                        // 재교정: 최초 원본(from)·출현 서수 유지
        else {
            // 같은 원문이 여러 번 나오는 파일(후렴 등)에서 정확한 위치를 기억 — 몇 번째 출현인지 기록
            let occ=0; for(let j=0;j<idx;j++) if(sentences[j]===tgt) occ++;
            currentCorrections.push({i:idx, occ, from:tgt, to:val});
        }
        sentences[idx]=val;
        saveCorrections();
        updateCorrBtn();
        refreshRowAfterCorrection(val);
        showSaveToast('✏️ 교정이 저장되었습니다 — 다음에 열 때도 적용됩니다.');
    }
    // 교정 반영 후 화면 재구성 (입력 중이던 텍스트는 유지)
    function refreshRowAfterCorrection(keepText){
        keepPartial(keepText,currentIndex);
        practiceArea.innerHTML='';
        renderRows();updateStats();updatePaginationButtons();
    }

    // 현재 파일 키에 해당하는 목록(fo) 항목 찾기 — norm/교정 상태 동기화용
    function findFoByKey(key){
        for(const sub in dynamicGroups){
            const hit=(dynamicGroups[sub]||[]).find(f=>f.key===key);
            if(hit) return hit;
        }
        return null;
    }

    // ── 2단계: 교정 목록을 원본 파일에 일괄 반영 (+ .bak 백업) ──
    // 흐름: 원본에서 교정 문구 치환 → 문장 구성 불변 검증 → .bak 백업 → 덮어쓰기
    //       → 스냅샷 갱신(진행률 유지) → 반영된 교정을 레이어에서 제거
    function updateCorrBtn(){
        const b=document.getElementById('corrApplyBtn');
        if(!b) return;
        const n=currentCorrections.length;
        b.style.display = n>0 ? '' : 'none';
        if(!n) return;
        // 현재 화면 분할에 실제 적용된 교정 수 표시 — 다른 모드에서 만든 교정은 대기 상태일 수 있다
        const applied=currentCorrections.filter(c=>{
            const s=sentences[c.i];
            return s===c.to || (typeof s==='string' && s.includes(c.to));
        }).length;
        b.textContent = applied<n ? `✏️ 교정 ${applied}/${n}건 반영` : `✏️ 교정 ${n}건 반영`;
    }
    // 정규화된 문장(from)의 occ번째 출현 위치를 원본에서 찾는다.
    // 공백 차이를 흡수하는 유연 매칭 하나로 전체 출현을 세어, 반복 문구가 있어도
    // 화면에서 교정한 바로 그 위치(서수)를 가리킨다.
    function findFlexible(raw, from, occ){
        occ = occ || 0;
        const re = new RegExp(from.split(/\s+/).map(escapeRegExp).join('[ \\t]+'), 'g');
        let m, seen = -1;
        while ((m = re.exec(raw))) {
            seen++;
            if (seen === occ) return { start: m.index, end: m.index + m[0].length };
        }
        return null;
    }
    // 교정 목록을 텍스트에 반영. 위치는 모두 '바꾸기 전' 원본에서 찾고 뒤에서부터 바꾼다 —
    // 앞에서부터 하나씩 바꾸면 같은 문구의 출현 서수가 밀려 다음 교정이 엉뚱한 자리에 들어간다.
    function applyCorrectionsToText(text, corrs){
        const hits = [], failed = [];
        for (const c of corrs){
            const p = findFlexible(text, c.from, c.occ || 0);
            if (p && !hits.some(h => p.start < h.end && h.start < p.end)) hits.push({ ...p, c });
            else failed.push(c);
        }
        hits.sort((a, b) => b.start - a.start);
        let out = text;
        for (const h of hits) out = out.slice(0, h.start) + h.c.to + out.slice(h.end);
        return { text: out, done: hits.map(h => h.c), failed };
    }
    async function applyCorrectionsToSource(){
        if(!currentCorrections.length){ showSaveToast('✏️ 반영할 교정이 없습니다.'); return; }
        // 현재 파일의 작업폴더 경로 찾기 (없으면 다운로드 폴백)
        const fo = findFoByKey(currentFileKey);
        const wsPath = (fo && fo.isWorkspace && WorkspaceFS.connected()) ? (fo.filePath||fo.fileName) : null;

        // ① 원본 텍스트에 교정 치환
        // 작업폴더 파일은 디스크 원본 그대로에 적용한다 — 앱이 읽은 텍스트(rawFileContent)는
        // BOM 제거·마크다운 평문화를 거친 것이라, 그걸로 덮어쓰면 .md 서식이 사라지고 .bak 도 평문이 된다.
        const raw = rawFileContent||'';
        let src = raw;
        if (wsPath){
            try { src = await (await fo.handle.getFile()).text(); }
            catch { alert('원본 파일을 읽지 못해 반영을 중단했습니다.'); return; }
            if (toReadableText(src, wsPath) !== raw){
                alert('파일을 연 뒤 원본이 바뀌었습니다 — 반영을 중단했습니다.\n\n목록에서 파일을 다시 연 뒤 시도하세요. 교정은 화면 교정(레이어)으로 계속 유지됩니다.');
                return;
            }
        }
        const { text: newSrc, done, failed } = applyCorrectionsToText(src, currentCorrections);
        const newRaw = wsPath ? toReadableText(newSrc, wsPath) : newSrc;   // 앱이 읽게 될 모양
        if(!done.length){
            alert('원본에서 교정 대상 문구를 찾지 못했습니다.\n\n파일이 변경되었거나 화면 분할 단위가 달라진 경우입니다.\n교정은 화면 교정(레이어)으로 계속 유지됩니다.');
            return;
        }
        // ② 문장 구성 불변 검증 — 반영 후에도 문장 수가 같아야 진행률이 안전.
        // 타입은 반영 후 스냅샷 재생성(getNormalizedEntry)과 동일한 규칙으로 결정해
        // 프로브와 실제 파싱이 다른 타입으로 어긋나지 않게 한다.
        const _o = srcTypeFor(currentFileKey);
        const t = currentNorm ? currentNorm.type
                : (_o && _o !== 'auto') ? _o : detectSourceType(raw);
        const newNormText = (t==='raw'||t==='std') ? newRaw : normalizeToStandard(newRaw, t);
        const probe = parseContentToUnits(newNormText, maxLineLength, t==='raw'?'raw':'std');
        if (probe.sentences.length !== sentences.length){
            alert(`반영을 중단했습니다.\n\n교정을 원본에 적용하면 문장 구성이 ${sentences.length}개 → ${probe.sentences.length}개로 변해\n진행률이 어긋날 수 있습니다. 교정은 화면 교정(레이어)으로 계속 유지됩니다.`);
            return;
        }
        // ③ 확인
        const preview = done.slice(0,5).map(c=>`· ${c.from.length>25?c.from.slice(0,25)+'…':c.from}\n  → ${c.to.length>25?c.to.slice(0,25)+'…':c.to}`).join('\n');
        const dest = wsPath ? `원본 파일(${wsPath})에 반영하고 .bak 으로 백업합니다.` : '작업폴더 미연결 — 교정 반영본을 다운로드합니다.';
        if(!confirm(`교정 ${done.length}건을 원본에 반영할까요?\n\n${preview}${done.length>5?'\n…외 '+(done.length-5)+'건':''}\n\n${dest}`)) return;

        // ④ 저장 (.bak 백업 → 덮어쓰기)
        if (wsPath){
            const bakPath = wsPath.replace(/\.(txt|md|markdown)$/i,'') + '.bak';
            if(!await WorkspaceFS.writeTextAt(bakPath, src)){
                alert('백업(.bak) 저장에 실패해 반영을 중단했습니다.'); return;
            }
            if(!await WorkspaceFS.writeTextAt(wsPath, newSrc)){
                alert('원본 저장에 실패했습니다. 백업 파일은 남아 있습니다.'); return;
            }
        } else {
            const a=document.createElement('a');
            a.href=URL.createObjectURL(new Blob([newRaw],{type:'text/plain;charset=utf-8'}));
            const base=(currentFileNameEl?.textContent||'교정본').replace(/\.[^.]+$/,'');
            a.download=base+'_교정반영.txt'; a.click(); URL.revokeObjectURL(a.href);
            showSaveToast('📥 교정 반영본을 다운로드했습니다 — 원본 파일을 직접 교체하세요. (교정 레이어는 유지)');
            return;   // 실제 원본이 안 바뀌었으므로 레이어·스냅샷 유지
        }
        // ⑤ 상태 갱신: 원문·스냅샷(새 해시로 재생성)·레이어
        rawFileContent = newRaw;
        if (fo) fo.rawContent = newRaw;
        currentNorm = await getNormalizedEntry(currentFileKey, newRaw);
        if (fo) fo.norm = currentNorm;
        currentCorrections = currentCorrections.filter(c=>!done.includes(c));
        saveCorrections();
        applyParsed(parseNormalizedEntry(currentNorm, maxLineLength, newRaw));
        applyCorrectionsToParsed();   // 미반영(실패) 교정은 화면 교정으로 유지
        if (fo) Object.assign(fo,{sentences,sentenceHeadings,sentenceBreaks,sentenceContinuation,sentenceContinues,sentenceLabels,sentenceSources});
        refreshRowAfterCorrection('');
        updateCorrBtn();
        const bakName = wsPath.split('/').pop().replace(/\.(txt|md|markdown)$/i,'')+'.bak';
        showSaveToast(`✔ 교정 ${done.length}건을 원본에 반영했습니다 (백업: ${bakName})`+(failed.length?` · 미반영 ${failed.length}건은 화면 교정으로 유지`:''));
    }
    document.getElementById('corrApplyBtn')?.addEventListener('click', ()=>{ applyCorrectionsToSource(); });

    function parseContentToUnits(content, maxChars, srcType) {
        maxChars = maxChars || maxLineLength;
        content  = content.replace(/[--﻿]/g, '');
        // 유형 결정: 사용자 지정(srcType) 우선, 없으면 자동 감지 → 실시간 정규화 후 확정 파싱
        const t = (srcType && srcType !== 'auto') ? srcType : detectSourceType(content);
        if (t === 'std')  return buildStandardUnits(content, maxChars);
        if (t !== 'raw')  return buildStandardUnits(normalizeToStandard(content, t), maxChars);
        // noHeadingGuess: 짧은 줄을 소제목으로 '추정'하지 않는다 (시·가사처럼 짧은 행이 많은 글).
        // 명시적 표기 "== 제목 ==" 은 추정이 아니므로 이 설정과 무관하게 계속 소제목이다.
        const out = buildUnits(content, maxChars, !noHeadingGuess);
        // 모든 줄이 '제목'으로 흡수돼 본문이 비면 → 제목 감지를 끄고 재파싱 (본문 통째 소실 방지)
        if (out.sentences.length === 0) return buildUnits(content, maxChars, false);
        return out;
    }

    function buildUnits(content, maxChars, detectHeadings) {
        const S=[],H={},B=new Set(),CO=new Set(),CN=new Set(),LB={},SO={};
        let pH=null, fp=true, pLbl=null;
        content = content.replace(BIBLE_CITE_G, m => m.replace(/\s+/g,' '));  // 줄바꿈된 성경 인용 접기
        const paras = content.replace(/\r\n/g,'\n').split(/\n{2,}/).map(p=>p.trim()).filter(p=>p);
        for (const para of paras) {
            const lines = para.split('\n').map(l=>l.trim().replace(/[ \t]+/g,' ')).filter(l=>l);
            // "== 제목 ==" 은 명시적 소제목 표기 — 추측이 아니므로 detectHeadings 와 무관하게 인정한다
            // (마크다운의 # 제목 · **제목** 을 stripMarkdown 이 이 형태로 넘겨준다)
            if (lines.length===1){
                const hm=lines[0].match(STD_HEADING_RE);
                if(hm){ pH=hm[1].normalize('NFC'); continue; }
            }
            if (detectHeadings && lines.length===1 && isHeading(lines[0])) { pH=lines[0].normalize('NFC'); continue; }
            let fS=true;
            const pb = text => {
                const norm=text.trim().normalize('NFC'); if(!norm) return;
                if(segRules>=3 && S.length>0 && !pLbl && isEmptyBlock(norm)){ S[S.length-1]+=' '+norm; return; }   // v3
                const chunks=smartSplit(norm,maxChars,segRules<2);
                chunks.forEach((c,ci)=>{
                    const idx=S.length; S.push(c);
                    if(ci===0){
                        if(pH){H[idx]=pH;pH=null;} else if(!fp&&fS) B.add(idx);
                        if(pLbl){LB[idx]=pLbl;pLbl=null;}
                    }
                    if(chunks.length>1){ if(ci<chunks.length-1)CO.add(idx); if(ci>0)CN.add(idx); }
                });
                fS=false;
            };
            for (const line of lines) {
                const shm=line.match(STD_HEADING_RE);
                if(shm){ pH=shm[1].normalize('NFC'); continue; }
                if(detectHeadings && isHeading(line)){pH=line.normalize('NFC');continue;}
                let lineText=line, lineSrc=null;
                {
                    // 사용자 지정 구분기호로 감싼 줄(예: "=== 출처 ===") → 조회 전용 헤더로 분리
                    const dsrc=extractDelimSource(lineText);
                    if(dsrc){ pH=dsrc.normalize('NFC'); continue; }
                    // 단독 출처 줄("— 처칠") → 직전 문장에 붙이고 타이핑 대상에서 제외
                    const sm=lineText.match(segRules<2 ? SOURCE_LINE_RE_V1 : SOURCE_LINE_RE)
                        || (segRules>=4 ? lineText.match(SOURCE_US_LINE_RE) : null);
                    if(sm && S.length>0){ SO[S.length-1]=sm[1].trim(); continue; }
                    // 문장 앞 성경 인용 "(엡 3:20) 본문…" → 앞쪽 라벨로 분리 (본문만 타이핑)
                    const bh=lineText.match(BIBLE_CITE_HEAD_RE);
                    if(bh && lineText.slice(bh[0].length).trim()){
                        pLbl=bh[1].trim(); lineText=lineText.slice(bh[0].length);
                    }
                    // 줄머리 장절/절번호 → 라벨로 분리
                    const lm=extractLabel(lineText);
                    if(lm){ pLbl = pLbl ? (pLbl+' '+lm.label) : lm.label; lineText=lm.body; }
                    // 성경 인용 "(책 장:절…)" → 조회 전용으로 분리 (문장 중간·끝, 여러 참조 모두 제거)
                    const bm=lineText.match(BIBLE_CITE_ANY);
                    if(bm){
                        lineSrc=bm[0].trim();
                        lineText=lineText.replace(BIBLE_CITE_G,'').replace(/\s+([.?!,])/g,'$1').replace(/\s{2,}/g,' ').trim();
                    }
                    else {
                        // 줄끝 출처 → 분리
                        const sx=lineText.match(segRules<2 ? SOURCE_SUFFIX_RE_V1 : SOURCE_SUFFIX_RE)
                            || (segRules>=4 ? (lineText.match(SOURCE_US_SUFFIX_RE)||lineText.match(SOURCE_US_BARE_RE)) : null);
                        if(sx){ lineSrc=sx[2].trim(); lineText=lineText.slice(0,sx.index+1).trimEnd(); }
                    }
                }
                const parts=splitSentences(lineText,segRules<2);
                let block='';
                for(const p of parts){
                    if(!block){block=p;}else if(block.length+1+p.length<=maxChars || (segRules>=2 && isShortTail(p))){block+=' '+p;}else{pb(block);block=p;}
                }
                if(block)pb(block);
                if(lineSrc!=null && S.length>0) SO[S.length-1]=lineSrc;
                pLbl=null;  // 본문 없는 라벨이 다음 줄로 새지 않게
            }
            fp=false;
        }
        return {sentences:S,sentenceHeadings:H,sentenceBreaks:B,sentenceContinuation:CN,sentenceContinues:CO,sentenceLabels:LB,sentenceSources:SO};
    }

    function applyParsed(p) {
        sentences=p.sentences; sentenceHeadings=p.sentenceHeadings;
        sentenceBreaks=p.sentenceBreaks; sentenceContinuation=p.sentenceContinuation; sentenceContinues=p.sentenceContinues;
        sentenceLabels=p.sentenceLabels||{}; sentenceSources=p.sentenceSources||{};
    }

    // ═══════════════════════════════════════════════════════════
    //  키 마이그레이션: 구 키(파일명+용량) → 신 키(파일명만)
    //  파일 내용 수정(맞춤법, 특수문자 등) 후에도 기록 유지
    // ═══════════════════════════════════════════════════════════
    function migrateToNewKey(newKey) {
        // 신 키에 이미 데이터가 있으면 스킵
        if (localStorage.getItem(newKey) != null || ProgressDB.getFromMem(newKey) != null) return;
        // 구 키 형식: ${newKey}_${순수숫자} 를 찾아 복사
        const prefix = newKey + '_';
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(prefix) && /^\d+$/.test(k.slice(prefix.length))) {
                const v = localStorage.getItem(k);
                if (v != null) { try { localStorage.setItem(newKey, v); } catch {} return; }
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  파일 불러오기
    // ═══════════════════════════════════════════════════════════

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0]; if(!file) return;
        // 다른 파일로 전환 전 현재 세션 저장 (목록 전환 loadDynamicBook 과 같은 규칙).
        // 미리보기를 취소하고 이어 쳐도 같은 시간이 두 번 기록되지 않게 세션 카운터는 비운다.
        if(isPracticeActive && startTime && currentIndex > 0){
            saveSession();
            startTime=null;currentSentenceStartTime=null;activeTypingMs=0;lastKeystrokeAt=null;totalTypedChars=0;correctChars=0;
        }
        // 키: 파일명만 사용 (파일 내용 수정 후에도 기록 유지)
        currentFileKey    = `typing_progress_${file.name}`;
        currentResultsKey = `typing_results_${file.name}`;
        currentSpeedsKey  = `typing_speeds_${file.name}`;
        // 구 키(파일명+용량) → 신 키 자동 마이그레이션
        migrateToNewKey(currentFileKey);
        migrateToNewKey(currentResultsKey);
        migrateToNewKey(currentSpeedsKey);
        if(currentFileNameEl) currentFileNameEl.textContent = file.name;
        document.title = `보이스필사 — ${file.name}`;

        const ext = (file.name.split('.').pop() || '').toLowerCase();
        try {
            let raw;
            if (ext === 'txt') {
                raw = await readFileAsText(file, encodingSelect.value);
            } else {
                showLoading(`${ext.toUpperCase()} 파일에서 텍스트를 추출하고 있습니다…`);
                raw = await extractTextByFormat(file, ext);
                hideLoading();
            }
            // 폰: 정제 미리보기 창을 건너뛰고 기본 정제 결과로 바로 시작한다
            // (미리보기를 채운 뒤 [시작]을 같은 흐름으로 실행 — 창은 시작 처리에서 곧바로 닫혀 보이지 않는다)
            openCleanPreview(raw, ext);
            document.getElementById('cleanStartBtn')?.click();
        } catch (err) {
            hideLoading();
            console.error('파일 처리 실패:', err);
            alert(`파일을 처리하지 못했습니다.\n\n${err.message || err}`);
        }
        fileInput.value = '';
    });

    // ── 로딩 오버레이 제어 ──
    const loadingOverlay = document.getElementById('loadingOverlay');
    const loadingText    = document.getElementById('loadingText');
    function showLoading(msg){ if(loadingText)loadingText.textContent=msg||'처리 중…'; loadingOverlay?.classList.add('show'); }
    function hideLoading(){ loadingOverlay?.classList.remove('show'); }

    // ═══════════════════════════════════════════════════════════
    //  Phase 3: 형식별 텍스트 추출
    // ═══════════════════════════════════════════════════════════
    async function extractTextByFormat(file, ext){
        if (ext === 'md' || ext === 'markdown') return await readFileAsText(file, encodingSelect.value);
        if (ext === 'docx') return await extractFromDocx(file);
        if (ext === 'pdf')  return await extractFromPdf(file);
        if (ext === 'hwpx') return await extractFromHwpx(file);
        if (ext === 'hwp')  throw new Error('구버전 한글(.hwp)은 지원하지 않습니다.\n한글에서 "다른 이름으로 저장 → HWPX"로 변환 후 사용해주세요.');
        throw new Error(`지원하지 않는 형식입니다: .${ext}`);
    }

    // Word(.docx) — mammoth.js
    async function extractFromDocx(file){
        if (typeof mammoth === 'undefined') throw new Error('Word 처리 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해주세요.');
        const buf = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: buf });
        return result.value || '';
    }

    // PDF — PDF.js (텍스트 레이어)
    async function extractFromPdf(file){
        const ready = await (window.__pdfjsReady || Promise.resolve(false));
        if (!ready || !window.pdfjsLib) throw new Error('PDF 처리 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해주세요.');
        const buf = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
        let out = '';
        for (let p = 1; p <= pdf.numPages; p++){
            showLoading(`PDF 텍스트 추출 중… (${p}/${pdf.numPages} 페이지)`);
            const page = await pdf.getPage(p);
            const tc = await page.getTextContent();
            // 같은 줄(y좌표) 묶고 줄바꿈 복원
            let lastY = null, line = '';
            const lines = [];
            for (const item of tc.items){
                const y = item.transform[5];
                if (lastY !== null && Math.abs(y - lastY) > 3){ lines.push(line); line=''; }
                line += item.str;
                lastY = y;
            }
            if (line) lines.push(line);
            out += lines.join('\n') + '\n\n';
        }
        if (!out.trim()) throw new Error('이 PDF에서 텍스트를 찾지 못했습니다.\n스캔본(이미지) PDF는 지원하지 않습니다.');
        return out;
    }

    // 한글(.hwpx) — JSZip + section XML
    async function extractFromHwpx(file){
        if (typeof JSZip === 'undefined') throw new Error('한글 처리 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해주세요.');
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        // Contents/section0.xml, section1.xml ...
        const sectionNames = Object.keys(zip.files)
            .filter(n => /Contents\/section\d+\.xml$/i.test(n))
            .sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
        if (!sectionNames.length) throw new Error('HWPX 구조를 해석하지 못했습니다.');
        let out = '';
        for (const name of sectionNames){
            const xml = await zip.files[name].async('string');
            const paraTexts = [];
            // 문단(<hp:p>) 경계로 줄바꿈
            const paras = xml.split(/<(?:hp:)?p[\s>]/);
            for (const para of paras){
                const tm = para.match(/<(?:hp:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:hp:)?t>/g) || [];
                const text = tm.map(t => t.replace(/<[^>]+>/g,'')).join('');
                const decoded = decodeXmlEntities(text);
                if (decoded.trim()) paraTexts.push(decoded);
            }
            out += paraTexts.join('\n') + '\n\n';
        }
        if (!out.trim()) throw new Error('HWPX에서 텍스트를 찾지 못했습니다.');
        return out;
    }

    function decodeXmlEntities(s){
        return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
                .replace(/&#39;/g,"'").replace(/&apos;/g,"'").replace(/&amp;/g,'&');
    }

    // ═══════════════════════════════════════════════════════════
    //  Phase 3: 텍스트 정제 파이프라인 (노이즈 제거 + 정규화)
    // ═══════════════════════════════════════════════════════════
    const CLEAN_PRESETS = {
        general:    { removeFootnote:true, removeVerseNum:false, removeChapterMark:false },
        bible:      { removeFootnote:true, removeVerseNum:false, removeChapterMark:false },
        literature: { removeFootnote:true, removeVerseNum:true,  removeChapterMark:true  },
        document:   { removeFootnote:true, removeVerseNum:false, removeChapterMark:false },
        textbook:   { removeFootnote:true, removeVerseNum:false, removeChapterMark:false },
    };

    // 마크다운의 '출처 줄'로 볼 패턴 — dropSource 옵션이 켜졌을 때만 삭제한다.
    // 본문 문장은 절대 건드리지 않도록, 줄 전체가 출처 표기인 경우만 잡는다.
    const MD_SOURCE_RES = [
        /^(출처|원문|참고|참조|인용|자료|source|reference|references|via|from)\s*[:：]\s*\S.*$/i,
        /^(참고문헌|참고자료|references|bibliography|works cited)\s*$/i,
        /^<?https?:\/\/\S+>?$/i,                    // URL만 있는 줄
        /^\(?\s*https?:\/\/\S+\s*\)?$/i,
    ];
    function isMarkdownSourceLine(s){
        return MD_SOURCE_RES.some(re => re.test(s));
    }

    // ── 마크다운(.md) → 평문 ────────────────────────────────
    //  기호(#, **, `, [](), |, > 등)는 필사 대상이 아니므로 제거하고 본문 글자만 남긴다.
    //  코드펜스 내부는 지우지 않고 ``` 표시줄만 없앤다 (내용 소실 방지).
    //  dropSource=true 면 "출처: …" 같은 출처 줄과 URL 단독 줄까지 삭제한다.
    function stripMarkdown(src, dropSource){
        let removed = 0;
        // 치환하면서 제거 건수를 센다 ($1 같은 캡처 참조를 직접 풀어 쓴다)
        const bump = (s, re, rep) => s.replace(re, (...a) => {
            removed++;
            return rep.replace(/\$(\d)/g, (_, i) => a[+i] ?? '');
        });

        let t = src;
        t = t.replace(/^﻿/, '');
        // YAML 프런트매터 (문서 맨 앞 --- ... ---)
        t = bump(t, /^---\n[\s\S]*?\n---\n?/, '');
        // HTML 주석
        t = bump(t, /<!--[\s\S]*?-->/g, '');
        // 이미지 → 제거, 링크 → 표시 텍스트만
        // 링크는 한 줄 안에서만 — 줄을 넘게 두면 닫는 괄호가 빠진 OCR 본문 "[사기](史記의 …"가
        // 다음 ')' 까지 여러 줄을 통째로 삼킨다 (실제 파일에서 한글 16% 소실)
        t = bump(t, /!\[[^\]\n]*\]\([^)\n]*\)/g, '');
        t = bump(t, /\[([^\]\n]*)\]\([^)\n]*\)/g, '$1');
        t = bump(t, /\[([^\]\n]*)\]\[[^\]\n]*\]/g, '$1');   // 참조형 링크
        t = bump(t, /^\[[^\]\n]+\]:\s*\S+.*$/gm, '');   // 링크 정의줄 (한 줄 안에서만 — retro_lint F03)
        t = bump(t, /\[\^[^\]]+\]/g, '');               // 각주 표시

        const out = [];
        for (let line of t.split('\n')){
            const s = line.trim();
            if (/^(```|~~~)/.test(s))                { removed++; continue; }  // 코드펜스 표시줄
            if (/^([*_-])\s*(\1\s*){2,}$/.test(s))   { removed++; continue; }  // 수평선 ---, ***
            if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(s)) { removed++; continue; } // 표 구분줄

            // 제목 신호는 버리지 않고 앱의 소제목 표기 "== 제목 =="로 옮긴다.
            // 기호만 떼면 평범한 짧은 줄이 되어, 본문의 짧은 시행("9월이")과
            // 구분할 근거가 사라진다 → 파서가 본문을 제목으로 오인해 타이핑에서 뺀다.
            const isHead = /^\s{0,3}#{1,6}\s+\S/.test(line);
            //  **제목** 한 줄 = 스크랩 문서에서 흔한 제목 표기 (긴 줄은 강조로 보고 제외)
            const isBoldHead = !isHead && /^\s*(\*\*|__)[^*_].*(\*\*|__)\s*$/.test(s) && s.length <= 34;

            let l = line;
            l = bump(l, /^\s{0,3}#{1,6}\s+/, '');                 // 제목 ## Title
            l = bump(l, /^\s*>+\s?/, '');                         // 인용 >
            l = bump(l, /^(\s*)[-*+]\s+/, '$1');                  // 불릿 목록
            l = bump(l, /^(\s*)\d+[.)]\s+/, '$1');                // 번호 목록
            l = bump(l, /^\s*\[[ xX]\]\s*/, '');                  // 체크박스
            // 출처 줄 삭제 — 인용부호·불릿을 뗀 뒤 판정해야 "> 출처: …", "- 출처: …" 도 걸린다
            if (dropSource && isMarkdownSourceLine(l.trim())) { removed++; continue; }
            if (/^\s*\|.*\|\s*$/.test(l)){                        // 표 행 → 셀 사이 공백
                removed++;
                l = l.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(c=>c.trim()).filter(Boolean).join(' ');
            }
            l = bump(l, /\*\*\*([^*]+)\*\*\*/g, '$1');
            l = bump(l, /\*\*([^*]+)\*\*/g, '$1');
            l = bump(l, /(^|[^*\w])\*([^*\n]+)\*/g, '$1$2');
            l = bump(l, /___([^_]+)___/g, '$1');
            l = bump(l, /__([^_]+)__/g, '$1');
            l = bump(l, /~~([^~]+)~~/g, '$1');
            l = bump(l, /`([^`]+)`/g, '$1');                      // 인라인 코드
            l = l.replace(/\\([\\`*_{}\[\]()#+\-.!])/g, '$1');    // 이스케이프 해제
            l = l.replace(/ {2,}$/, '');                          // 줄바꿈용 끝 공백
            if ((isHead || isBoldHead) && l.trim()) l = '== ' + l.trim() + ' ==';
            out.push(l);
        }
        return { text: out.join('\n'), removed };
    }

    // 작업폴더 파일 원문 → 앱이 읽는 텍스트 (BOM 제거, .md 는 평문화).
    // 파일 열기(readFileText)와 교정 원본 반영이 같은 규칙을 써야 둘의 문장 구성이 일치한다.
    function toReadableText(t, name){
        if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
        if (/\.(md|markdown)$/i.test(name)) t = stripMarkdown(t.replace(/\r\n?/g, '\n'), mdDropSource).text;
        return t;
    }

    function cleanExtractedText(text, ext, preset){
        if (!text) return { text:'', report:{removed:0, restored:0, lines:0} };
        const opt = CLEAN_PRESETS[preset] || CLEAN_PRESETS.general;
        let t = text;
        let removedCount = 0, restoredCount = 0;

        // 1) 줄바꿈 통일 + BOM/제어문자 제거
        t = t.replace(/\r\n?/g, '\n').replace(/﻿/g, '');
        t = t.replace(/[-]/g, '');

        // 2) PDF 하이픈 분리어 복원 ("학습-\n도구" → "학습도구")
        if (ext === 'pdf') t = t.replace(/(\S)-\n(\S)/g, '$1$2');

        // 2-1) 마크다운 문법 제거 — 본문만 남긴다 (기호는 필사 대상이 아니다)
        if (ext === 'md' || ext === 'markdown') {
            const md = stripMarkdown(t, mdDropSource);
            t = md.text;
            removedCount += md.removed;
        }

        // 3) 텍스트 정규화 — 특수문자 → 표준
        t = t.replace(/[“”]/g, '"')      // " " → "
             .replace(/[‘’]/g, "'")      // ' ' → '
             .replace(/…/g, '...')             // … → ...
             .replace(/[   ]/g, ' ') // 비표준 공백 → 일반
             .replace(/[\t　]/g, ' ');          // 탭/전각공백 → 일반

        // 4) 노이즈 제거 (줄 단위)
        const lines = t.split('\n').map(line => {
            let l = line;
            if (opt.removeFootnote) l = l.replace(/[¹²³⁰-₟]/g, '');
            return l;
        }).filter(line => {
            const s = line.trim();
            if (s === '') return true;
            if (/^-?\s*\d+\s*-?$/.test(s))          { removedCount++; return false; }
            if (/^\d+\s*(페이지|쪽|page)$/i.test(s)) { removedCount++; return false; }
            return true;
        }).map(line => {
            let l = line;
            if (opt.removeVerseNum)    l = l.replace(/^\s*\d+\s*:\s*\d+\s*/, '');
            if (opt.removeChapterMark) l = l.replace(/^\s*제?\s*\d+\s*장\s*/, '');
            return l;
        });

        // 5) 과도한 빈 줄 압축
        t = lines.join('\n').replace(/\n{3,}/g, '\n\n');

        // 6) 줄별 공백 정리
        t = t.split('\n').map(l => l.replace(/ {2,}/g, ' ').trim()).join('\n');
        t = t.trim();

        const lineCount = t.split('\n').filter(l=>l.trim()).length;
        return { text:t, report:{removed:removedCount, restored:restoredCount, lines:lineCount} };
    }

    // ═══════════════════════════════════════════════════════════
    //  Phase 3-2: 정제 프리뷰 모달
    // ═══════════════════════════════════════════════════════════
    const cleanModal       = document.getElementById('cleanModal');
    const cleanOriginalEl  = document.getElementById('cleanOriginal');
    const cleanResultEl    = document.getElementById('cleanResult');
    const cleanReportEl    = document.getElementById('cleanReport');
    const presetButtons    = document.getElementById('presetButtons');
    const srcTypeButtons   = document.getElementById('srcTypeButtons');
    let cleanRawText = '';
    let cleanExt = 'txt';
    let cleanPreset = 'general';
    let srcTypeChoice = 'auto';   // 미리보기 모달의 파싱 유형 선택 (파일별로 기억)

    function syncSrcTypeButtons(){
        srcTypeButtons?.querySelectorAll('.preset-btn').forEach(b=>b.classList.toggle('active', b.dataset.srctype===srcTypeChoice));
    }

    function openCleanPreview(raw, ext){
        cleanRawText = raw;
        cleanExt = ext;
        cleanPreset = 'general';
        srcTypeChoice = srcTypeFor(currentFileKey);
        syncSrcTypeButtons();
        if (presetButtons){
            presetButtons.querySelectorAll('.preset-btn').forEach(b=>b.classList.toggle('active', b.dataset.preset==='general'));
        }
        if (cleanOriginalEl) cleanOriginalEl.textContent = raw.length>5000 ? raw.slice(0,5000)+'\n\n…(이하 생략, 전체는 연습에 반영됩니다)' : raw;
        applyPresetToPreview();
        cleanModal.style.display = 'flex';
    }

    // 정제 텍스트에서 장절/출처 후보 개수 집계 (미리보기 안내용)
    function countLabelCandidates(text){
        let labels=0, sources=0, delims=0;
        for(const rawLine of text.split('\n')){
            const line=rawLine.trim();
            if(!line) continue;
            if(extractDelimSource(line)){ delims++; continue; }  // 구분기호로 감싼 줄 우선
            if(SOURCE_LINE_RE.test(line)){ sources++; continue; }
            if(BIBLE_CITE_HEAD_RE.test(line)) labels++;          // 문장 앞 성경 인용 → 라벨
            if(extractLabel(line)) labels++;
            if(BIBLE_CITE_RE.test(line) || SOURCE_SUFFIX_RE.test(line)) sources++;
        }
        return {labels, sources, delims};
    }

    function applyPresetToPreview(){
        const { text, report } = cleanExtractedText(cleanRawText, cleanExt, cleanPreset);
        if (cleanResultEl) cleanResultEl.value = text;
        if (cleanReportEl){
            let html = `정제 결과: <span class="report-stat">${report.lines}</span>줄`;
            const detectedType = detectSourceType(text);
            const effType = srcTypeChoice==='auto' ? detectedType : srcTypeChoice;
            html += ` · 📑 유형: <span class="report-stat">${SRC_TYPE_LABELS[effType]}</span>${srcTypeChoice==='auto' ? ' (자동 감지)' : ''}`;
            if (report.removed > 0)  html += ` · 노이즈 <span class="report-stat">${report.removed}</span>개 제거`;
            if (report.restored > 0) html += ` · 분리어 <span class="report-stat">${report.restored}</span>개 복원`;
            if (effType !== 'raw'){
                if (text.length > 2000000){
                    html += ` · 🔖 대용량 파일 — 상세 집계는 시작 시 적용됩니다`;
                } else {
                    // 정규화 결과를 실제 파서로 집계 — 사용자가 시작 전에 확인
                    const p = buildStandardUnits(effType==='std' ? text : normalizeToStandard(text, effType), maxLineLength);
                    html += ` · 🔖 문장 <span class="report-stat">${p.sentences.length}</span>` +
                            `·소제목 <span class="report-stat">${Object.keys(p.sentenceHeadings).length}</span>` +
                            `·출처 <span class="report-stat">${Object.keys(p.sentenceSources).length}</span>` +
                            `·장절 <span class="report-stat">${Object.keys(p.sentenceLabels).length}</span>`;
                    if (effType === 'ocr'){
                        // 무음 제외 방지 — 몇 줄이 빠지는지 시작 전에 보여준다
                        let drop=0;
                        for (const l of text.split('\n')){ const t=l.trim(); if (t && NS_LATIN_RE.test(t)) drop++; }
                        if (drop) html += ` · 영문 전용 <span class="report-stat">${drop}</span>줄 제외 (원본 그대로 선택 시 유지)`;
                    }
                }
            } else {
                const c = countLabelCandidates(text);
                if (c.labels + c.sources + c.delims > 0){
                    html += ` · 🔖 장절 <span class="report-stat">${c.labels}</span>개·출처 <span class="report-stat">${c.sources}</span>개`;
                    if (c.delims > 0) html += `·구분기호 <span class="report-stat">${c.delims}</span>개`;
                    html += ` 표시 전용(입력 제외)`;
                } else {
                    html += ` · 🔖 감지된 장절/출처 없음`;
                }
            }
            cleanReportEl.innerHTML = html;
        }
    }

    presetButtons?.addEventListener('click', e=>{
        const btn = e.target.closest('.preset-btn'); if(!btn) return;
        cleanPreset = btn.dataset.preset;
        presetButtons.querySelectorAll('.preset-btn').forEach(b=>b.classList.toggle('active', b===btn));
        applyPresetToPreview();
    });

    // 파싱 유형 선택 — 버튼 클릭은 미리보기 갱신만 하고, 저장·스냅샷 무효화 등
    // 부수효과는 [시작] 확정 시점(cleanStartBtn)에만 반영한다.
    // 모달을 취소하면 진행 중이던 파일 상태에 아무 영향이 없다.
    srcTypeButtons?.addEventListener('click', e=>{
        const btn = e.target.closest('.preset-btn'); if(!btn) return;
        srcTypeChoice = btn.dataset.srctype;
        syncSrcTypeButtons();
        applyPresetToPreview();
    });

    // ── 정제 옵션 창 (⚙ 설정 › 정제 옵션 / 미리보기 헤더 [⚗ 정제 옵션]) ──
    // 미리보기 위에 겹쳐 열려, 옵션을 바꾸면 아래 미리보기가 즉시 갱신된다.
    const cleanOptModal = document.getElementById('cleanOptModal');
    function openCleanOptions(){
        if(!cleanOptModal) return;
        document.getElementById('settingsMenu').style.display='none';
        cleanOptModal.style.display='flex';
    }
    document.getElementById('cleanOptBtn')?.addEventListener('click', openCleanOptions);
    document.getElementById('cleanOptBtn2')?.addEventListener('click', openCleanOptions);
    document.getElementById('cleanOptClose')?.addEventListener('click', ()=>{ cleanOptModal.style.display='none'; });
    cleanOptModal?.addEventListener('click', e=>{ if(e.target===cleanOptModal) cleanOptModal.style.display='none'; });

    // ── 마크다운: 출처 줄 생략 ────────────────────────────────
    // 미리보기가 열려 있으면 즉시 다시 정제해 결과를 보여준다.
    // 이미 연습 중인 파일에는 소급 적용하지 않는다 — 정제는 파일을 여는 시점의 작업이다.
    const mdDropSourceChk = document.getElementById('mdDropSourceChk');
    if(mdDropSourceChk){
        mdDropSourceChk.checked = mdDropSource;
        mdDropSourceChk.addEventListener('change', ()=>{
            mdDropSource = mdDropSourceChk.checked;
            safeSetItem('typing_md_drop_source', mdDropSource ? '1' : '0');
            if(cleanModal && cleanModal.style.display==='flex') applyPresetToPreview();
        });
    }

    // 동기화 DB에서 다른 PC의 정제 옵션이 들어왔을 때 — 값·UI·현재 파일까지 한 번에 맞춘다
    function reloadCleanOptsFromLS(){
        mdDropSource     = localStorage.getItem('typing_md_drop_source') === '1';
        noHeadingGuess   = localStorage.getItem('typing_no_heading_guess') === '1';
        labelDelimKeys   = parseDelims(localStorage.getItem('typing_label_delim_keys') || '');
        labelDelimCustom = localStorage.getItem('typing_label_delims') || '';
        computeDelimSpecs();

        const a=document.getElementById('mdDropSourceChk'); if(a) a.checked = mdDropSource;
        const b=document.getElementById('noHeadGuessChk');  if(b) b.checked = noHeadingGuess;
        const di=document.getElementById('labelDelimInput');if(di) di.value = labelDelimCustom;
        document.getElementById('delimPicker')?.querySelectorAll('input[data-delimkey]').forEach(c=>{
            c.checked = labelDelimKeys.includes(c.dataset.delimkey);
        });

        if(cleanModal && cleanModal.style.display==='flex') applyPresetToPreview();
        if(Object.keys(dynamicGroups).length>0) resegmentAllFiles(viewMode);
        if(isPracticeActive && rawFileContent) reparseAfterLabelModeChange();
    }

    // 동기화 DB에서 다른 PC의 테마·폰트·보기 모드가 들어왔을 때
    function reloadLookFromLS(){
        const th = localStorage.getItem('typing_theme');
        if(th) applyTheme(th);

        const fam = localStorage.getItem('typing_font_family');
        const key = localStorage.getItem('typing_font');
        // 저장된 family 문자열을 그대로 적용한다 — 그 PC에 없는 폰트는 브라우저가 대체 폰트로 넘긴다.
        // saveKey 는 넘기지 않는다 (되받은 값을 다시 저장해 DB가 계속 dirty 해지는 것 방지)
        if(fam) applyFontFamily(fam, null);
        const fs=document.getElementById('fontSelect');
        if(fs && key) fs.value = [...fs.options].some(o=>o.value===key) ? key : '__custom__';

        const vm = localStorage.getItem('typing_view_mode');
        if(vm && vm!==viewMode) switchViewMode(vm);   // 재분절·재파싱까지 함께 처리된다
    }

    // ── 소제목 추정 끄기 ──────────────────────────────────────
    // 정제가 아니라 '파싱' 설정이라 이미 열려 있는 파일에도 바로 적용한다(재파싱).
    const noHeadGuessChk = document.getElementById('noHeadGuessChk');
    if(noHeadGuessChk){
        noHeadGuessChk.checked = noHeadingGuess;
        noHeadGuessChk.addEventListener('change', ()=>{
            noHeadingGuess = noHeadGuessChk.checked;
            safeSetItem('typing_no_heading_guess', noHeadingGuess ? '1' : '0');
            // 정규화 스냅샷은 건드리지 않아도 된다 — 제목 추정은 raw 경로의 파싱 단계에서만
            // 쓰이고, raw 스냅샷은 본문 사본을 저장하지 않는다(text:null → 원문 재파싱).
            if(cleanModal && cleanModal.style.display==='flex') applyPresetToPreview();
            if(Object.keys(dynamicGroups).length>0) resegmentAllFiles(viewMode);
            if(isPracticeActive && rawFileContent) reparseAfterLabelModeChange();
        });
    }

    // ── 구분기호 선택 (체크박스 + 기타 직접입력) ──────────────
    const delimPicker     = document.getElementById('delimPicker');
    const labelDelimInput = document.getElementById('labelDelimInput');
    // 저장된 상태로 UI 초기화
    if(labelDelimInput) labelDelimInput.value = labelDelimCustom;
    delimPicker?.querySelectorAll('input[data-delimkey]').forEach(c=>{
        c.checked = labelDelimKeys.includes(c.dataset.delimkey);
    });
    // 변경 반영 공통 처리 (reparse=true면 연습 중 재파싱까지)
    function onDelimChange(reparse){
        labelDelimKeys = [...(delimPicker?.querySelectorAll('input[data-delimkey]:checked')||[])].map(c=>c.dataset.delimkey);
        labelDelimCustom = labelDelimInput ? labelDelimInput.value : '';
        computeDelimSpecs();
        safeSetItem('typing_label_delim_keys', labelDelimKeys.join(','));
        safeSetItem('typing_label_delims', labelDelimCustom);
        if(cleanModal && cleanModal.style.display==='flex') applyPresetToPreview();
        if(reparse){
            if(Object.keys(dynamicGroups).length>0) resegmentAllFiles(viewMode);
            if(isPracticeActive && rawFileContent) reparseAfterLabelModeChange();
        }
    }
    delimPicker?.querySelectorAll('input[data-delimkey]').forEach(c=> c.addEventListener('change', ()=>onDelimChange(true)));
    // 입력 디바운스 — 키 입력마다 대용량 미리보기 전체 재계산(정제+감지+파싱)이 돌지 않게 한다
    let _delimPreviewTimer=null;
    labelDelimInput?.addEventListener('input',  ()=>{
        clearTimeout(_delimPreviewTimer);
        _delimPreviewTimer=setTimeout(()=>onDelimChange(false), 300);
    });
    labelDelimInput?.addEventListener('change', ()=>onDelimChange(true));

    document.getElementById('cleanClose')?.addEventListener('click', ()=>{ cleanModal.style.display='none'; });
    window.addEventListener('click', e=>{ if(e.target===cleanModal) cleanModal.style.display='none'; });

    document.getElementById('cleanStartBtn')?.addEventListener('click', async ()=>{
        const finalText = cleanResultEl ? cleanResultEl.value : '';
        cleanModal.style.display='none';
        // 작업폴더가 연결돼 있으면: 정제 텍스트를 작업폴더에 .txt로 저장하고
        // 진행률 키를 저장 파일명 기준으로 맞춰 목록·이어하기와 일관되게 만든다.
        if(WorkspaceFS.connected()){
            const base = (currentFileNameEl?.textContent || '문서');
            const savedName = await WorkspaceFS.writeText(base, finalText,
                name => confirm(`작업폴더에 내용이 다른 '${name}' 이(가) 이미 있습니다.\n\n덮어쓸까요? (취소하면 새 이름으로 저장합니다)`));
            if(savedName){
                currentFileKey    = `typing_progress_${savedName}`;
                currentResultsKey = `typing_results_${savedName}`;
                currentSpeedsKey  = `typing_speeds_${savedName}`;
                if(currentFileNameEl) currentFileNameEl.textContent = savedName;
                document.title = `보이스필사 — ${savedName}`;
                await loadWorkspaceIntoGroups();
                safeSetItem('typing_last_dynamic_key', currentFileKey);
            } else {
                showSaveToast('⚠ 작업폴더 저장에 실패했습니다. 로컬로만 진행합니다.');
            }
        }
        // 파싱 유형 선택 확정 — 모달에서 고른 유형은 [시작] 시점에만 반영된다
        // (모달 취소 시 부수효과 없음. 작업폴더 저장명 확정 후의 최종 키 기준)
        if (srcTypeChoice !== srcTypeFor(currentFileKey)) {
            saveSrcType(currentFileKey, srcTypeChoice);
            try{ ContentStore.remove(normKeyOf(currentFileKey)); }catch{}
            currentNorm = null;
            const foT = findFoByKey(currentFileKey);
            if (foT) foT.norm = null;                       // 목록 사본의 구 유형 스냅샷도 무효화
        }
        await processContent(finalText);
        // 작업폴더 모드에서는 last_mode를 workspace로 유지 (processContent가 'single'로 덮어씀)
        if(WorkspaceFS.connected()) safeSetItem('typing_last_mode','workspace');
        else hintWorkspaceOnce();
    });

    // 작업폴더 미지정 사용자에게 1회 안내 (세션당 1회 — 반복 토스트 방지)
    let _wsHinted = false;
    function hintWorkspaceOnce(){
        if(_wsHinted || !WorkspaceFS.supported || WorkspaceFS.connected()) return;
        _wsHinted = true;
        setTimeout(()=>showSaveToast("💡 [📁 작업폴더]로 프로그램 폴더 안의 '텍스트' 폴더를 지정하면 파일이 저장돼 다음부터 바로 이어서 할 수 있습니다"), 1500);
    }

    document.getElementById('cleanDownloadBtn')?.addEventListener('click', ()=>{
        const finalText = cleanResultEl ? cleanResultEl.value : '';
        const base = (currentFileNameEl?.textContent || '정제텍스트').replace(/\.[^.]+$/, '');
        const now = new Date();
        const stamp = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
        const blob = new Blob([finalText], {type:'text/plain;charset=utf-8'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${base}_정제_${stamp}.txt`;
        a.click();
        URL.revokeObjectURL(a.href);
    });

    async function processContent(content) {
        rawFileContent=content;
        currentNorm = await getNormalizedEntry(currentFileKey, content);   // 최초 1회 정규화, 이후 스냅샷 재사용
        {   // 목록(dynamicGroups)에 같은 파일이 있으면 사본 상태를 동기화 — 재열기 시 구 스냅샷 사용 방지
            const foSync = findFoByKey(currentFileKey);
            if (foSync){ foSync.norm = currentNorm; foSync.rawContent = content; }
        }
        await loadCorrections(currentFileKey);                             // 교정 레이어 로드
        applyParsed(parseNormalizedEntry(currentNorm, maxLineLength, content));
        migrateSegmentation(currentFileKey, currentResultsKey, currentSpeedsKey, currentNorm, content, sentences);  // 분절 규칙 변경 시 진행 기록 이전
        applyCorrectionsToParsed();                                        // 교정 덧입히기
        if(!sentences.length){alert('파일에 내용이 없습니다.');return;}
        const si=localStorage.getItem(currentFileKey);
        const restore=restoreObj;  // 손상 시 백업 보존 + 통지 (영구 손실 방지)
        if(si!==null){
            const n=parseInt(si,10);
            if(isNaN(n)||n<0){
                // 손상된 저장값 → 초기화
                currentIndex=0;inputResults={};speedResults={};
                localStorage.removeItem(currentFileKey);localStorage.removeItem(currentResultsKey);localStorage.removeItem(currentSpeedsKey);
            }else if(n>=sentences.length){
                if(confirm('이미 완료한 파일입니다. 처음부터 다시 시작하시겠습니까?')){
                    currentIndex=0;inputResults={};speedResults={};
                    safeResetProgress(currentFileKey);localStorage.removeItem(currentResultsKey);localStorage.removeItem(currentSpeedsKey);ProgressDB.remove(currentResultsKey);ProgressDB.remove(currentSpeedsKey);
                }else{currentIndex=n;inputResults=restore(currentResultsKey);speedResults=restore(currentSpeedsKey);}
            }else if(n===0){
                // 진행 0: 이어하기와 새로 시작이 사실상 동일 — 확인창 없이 바로 시작
                currentIndex=0;inputResults=restore(currentResultsKey);speedResults=restore(currentSpeedsKey);
            }else{
                if(libAutoResume || confirm('이전 기록이 있습니다. 이어서 하시겠습니까?')){   // 목록에서 연 파일은 묻지 않고 이어 읽기
                    currentIndex=n;inputResults=restore(currentResultsKey);speedResults=restore(currentSpeedsKey);
                }else{
                    currentIndex=0;inputResults={};speedResults={};
                    // DB 파일도 함께 리셋 — 안 하면 다음 실행 때 DB의 더 높은 진행률이 되살아난다
                    safeResetProgress(currentFileKey);localStorage.removeItem(currentResultsKey);localStorage.removeItem(currentSpeedsKey);ProgressDB.remove(currentResultsKey);ProgressDB.remove(currentSpeedsKey);
                }
            }
        }else{currentIndex=0;inputResults={};speedResults={};}

        // ── 세션 복원용 저장 (단일 파일 모드) ────────────────
        if(currentFileKey){
            safeSetItem('typing_last_file_meta',JSON.stringify({
                name: currentFileNameEl?.textContent||'',
                key:  currentFileKey,
                resultsKey: currentResultsKey,
                speedsKey:  currentSpeedsKey
            }));
            saveBulkContent('typing_last_file_content', content);
            safeSetItem('typing_last_mode','single');
        }

        libSave(currentFileNameEl?.textContent||'', content);   // 필사 목록에 저장 (다음부터 다시 고르지 않고 이어 읽기)
        hideLibrary();
        startPractice();
    }

    // ═══════════════════════════════════════════════════════════
    //  필사 목록 (폰 첫 화면) — 불러온 파일을 앱 안에 저장해 두고 누르면 이어 읽는다.
    //  목록: localStorage 'phone_library' [{name,lastAt,total}] / 본문: ContentStore 'phone_lib_<파일명>'
    //  진행 위치는 기존 키(typing_progress_<파일명>)를 그대로 쓴다.
    // ═══════════════════════════════════════════════════════════
    const LIB_KEY = 'phone_library';
    let libAutoResume = false;
    function libRead(){ try { const a = JSON.parse(localStorage.getItem(LIB_KEY)||'[]'); return Array.isArray(a) ? a : []; } catch(e) { return []; } }
    function libSave(name, content){
        if(!name) return;
        const list = libRead().filter(x => x.name !== name);
        list.unshift({ name, lastAt: Date.now(), total: sentences.length });
        safeSetItem(LIB_KEY, JSON.stringify(list));
        ContentStore.set('phone_lib_' + name, content);
    }
    function renderLibrary(){
        const ul = document.getElementById('libList'), empty = document.getElementById('libEmpty');
        if(!ul) return;
        const list = libRead();
        ul.innerHTML = '';
        if(empty) empty.hidden = list.length > 0;
        for(const it of list){
            const idx = parseInt(localStorage.getItem('typing_progress_' + it.name) || '0', 10) || 0;
            const pct = it.total ? Math.min(100, Math.round(idx / it.total * 100)) : 0;
            const done = parseInt(localStorage.getItem('typing_count_' + it.name) || '0', 10) || 0;
            const d = new Date(it.lastAt);
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'lib-item';
            const nm = document.createElement('span'); nm.className = 'lib-name'; nm.textContent = it.name.replace(/\.[^.]+$/, '');
            const meta = document.createElement('span'); meta.className = 'lib-meta';
            meta.textContent = `${pct}% 읽음` + (done ? ` · 완독 ${done}회` : '') + ` · ${d.getMonth()+1}월 ${d.getDate()}일`;
            const bar = document.createElement('span'); bar.className = 'lib-bar'; bar.style.setProperty('--p', pct + '%');
            b.append(nm, meta, bar);
            b.addEventListener('click', () => openFromLibrary(it.name));
            li.appendChild(b); ul.appendChild(li);
        }
    }
    async function openFromLibrary(name){
        const content = await ContentStore.get('phone_lib_' + name);
        if(!content){ showSaveToast('저장된 본문이 없습니다. [+ 파일 불러오기]로 다시 골라 주세요'); return; }
        currentFileKey = `typing_progress_${name}`; currentResultsKey = `typing_results_${name}`; currentSpeedsKey = `typing_speeds_${name}`;
        if(currentFileNameEl) currentFileNameEl.textContent = name;
        document.title = `보이스필사 — ${name}`;
        libAutoResume = true;
        try { await processContent(content); } finally { libAutoResume = false; }
    }
    function showLibrary(){
        if(voiceOn) voiceStop();
        if(isPracticeActive && currentFileKey) saveCurrentProgress();
        renderLibrary();
        document.body.classList.add('show-library');
    }
    function hideLibrary(){ document.body.classList.remove('show-library'); }
    document.getElementById('mobileListBtn')?.addEventListener('click', showLibrary);
    renderLibrary();

    // ── 앱 설치 (홈 화면에 추가) — 서비스 워커 등록 + 설치 버튼
    if('serviceWorker' in navigator && location.protocol === 'https:'){
        navigator.serviceWorker.register('sw.js').catch(err => console.warn('서비스 워커 등록 실패', err));
    }
    {
        const ib = document.getElementById('installBtn'), hint = document.getElementById('installHint');
        const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
        let deferred = null;
        if(!standalone && hint && location.protocol === 'https:') hint.hidden = false;   // 설치 버튼이 안 뜨는 브라우저용 안내
        window.addEventListener('beforeinstallprompt', e => {
            e.preventDefault(); deferred = e;
            if(ib) ib.hidden = false; if(hint) hint.hidden = true;
        });
        ib?.addEventListener('click', async () => {
            if(!deferred) return;
            deferred.prompt();
            try { await deferred.userChoice; } catch(e) {}
            deferred = null; ib.hidden = true;
        });
        window.addEventListener('appinstalled', () => { if(ib) ib.hidden = true; if(hint) hint.hidden = true; showSaveToast('홈 화면에 설치되었습니다'); });
    }

    // ═══════════════════════════════════════════════════════════
    //  연습 제어
    // ═══════════════════════════════════════════════════════════

    // ── 수동 저장 ─────────────────────────────────────────────
    const saveProgressBtn = document.getElementById('saveProgressBtn');

    function saveCurrentProgress() {
        // sentences가 비면 currentIndex는 0 — 저장하면 기존 진행률을 덮어쓴다
        if (!currentFileKey || !isPracticeActive || !sentences.length) return;
        safeSetItem(currentFileKey, currentIndex);
        safeSetItem(currentResultsKey, JSON.stringify(inputResults));
        safeSetItem(currentSpeedsKey, JSON.stringify(speedResults));
        showSaveToast('💾 진행률이 저장되었습니다');
    }

    function showSaveToast(msg) {
        let t = document.getElementById('saveToast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'saveToast';
            t.style.cssText = 'position:fixed;bottom:80px;right:24px;background:rgba(28,28,30,0.88);color:#fff;padding:10px 20px;border-radius:20px;font-size:13px;font-weight:600;font-family:var(--font-ui);z-index:600;backdrop-filter:blur(8px);box-shadow:0 4px 16px rgba(0,0,0,0.2);pointer-events:none;transition:opacity 0.3s ease;';
            document.body.appendChild(t);
        }
        t.textContent = msg;
        t.style.opacity = '1';
        clearTimeout(t._hideTimer);
        t._hideTimer = setTimeout(() => { t.style.opacity = '0'; }, 1800);
    }

    saveProgressBtn?.addEventListener('click', saveCurrentProgress);

    // 페이지 이탈 전 자동 저장 (다이얼로그 없이 조용히)
    window.addEventListener('beforeunload', () => {
        if (currentFileKey && isPracticeActive && sentences.length) {
            safeSetItem(currentFileKey, currentIndex);
            safeSetItem(currentResultsKey, JSON.stringify(inputResults));
            safeSetItem(currentSpeedsKey, JSON.stringify(speedResults));
        }
        // 미완료 이탈 시에도 대시보드 세션 기록 (완독 시엔 saveCompletion에서 이미 저장됨)
        if (isPracticeActive && startTime && currentIndex > 0) saveSession();
        ProgressDB.flush();  // DB 파일 즉시 저장 (best-effort)
    });
    // 탭 숨김/전환 시에도 저장 (beforeunload보다 실행 시간 여유 있음)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) ProgressDB.flush();
    });

    function startPractice() {
        clearPartial();   // 이전 파일의 입력 잔여물이 새 파일 문장에 채워지지 않도록
        pastedSentences.clear();
        totalTypedChars=0;correctChars=0;startTime=null;currentSentenceStartTime=null;
        activeTypingMs=0;lastKeystrokeAt=null;
        isPracticeActive=true;
        if (saveProgressBtn) saveProgressBtn.style.display = 'inline-flex';
        applyAdaptiveLayout();  // Phase 2: 화면 크기 기반 그룹 수 확정
        // 이전 파일의 DOM이 남아 있으면 renderRows()의 재사용 최적화(input-N 존재 검사)가
        // 새 파일 렌더를 건너뛴다 → 새 연습 시작 시 항상 완전 초기화
        practiceArea.innerHTML='';
        practiceArea.scrollTop=0;
        renderRows();updateStats();updatePaginationButtons();
    }

    function resetPractice() {
        if(!currentFileKey||!confirm('현재 진행 기록을 초기화하시겠습니까?'))return;
        if (saveProgressBtn) saveProgressBtn.style.display = 'none';
        // 진행 번호는 지우지 않고 0 + 리셋 시각으로 남긴다 — 지우기만 하면 진행 번호가 더 높은
        // 다른 PC(또는 DB 파일)의 값이 다음 병합에서 되살아나 초기화가 취소된다
        safeResetProgress(currentFileKey);
        localStorage.removeItem(currentResultsKey);localStorage.removeItem(currentSpeedsKey);
        // DB 파일에서도 함께 제거 (초기화가 다음 실행 시 DB 복원으로 되살아나지 않도록)
        ProgressDB.remove(currentResultsKey);ProgressDB.remove(currentSpeedsKey);
        // 단일 파일 세션 정보도 함께 정리
        localStorage.removeItem('typing_last_file_meta');
        localStorage.removeItem('typing_last_file_content');
        ContentStore.remove('typing_last_file_content');
        localStorage.removeItem('typing_last_mode');
        clearPartial();
        sentences=[];currentIndex=0;inputResults={};speedResults={};
        sentenceHeadings={};sentenceBreaks=new Set();sentenceContinuation=new Set();sentenceContinues=new Set();
        sentenceLabels={};sentenceSources={};
        // 파일이 닫히므로 교정·스냅샷 메모리 상태도 정리 (교정 저장소는 파일 소유라 유지 — 다시 열면 재적용)
        currentCorrections=[];currentNorm=null;rawFileContent='';updateCorrBtn();
        isPracticeActive=false;currentSentenceStartTime=null;
        practiceArea.innerHTML='<div class="empty-state"><div class="empty-icon">✍</div><p class="empty-text">파일을 불러와 필사를 시작하세요</p><label for="fileInput" class="btn">파일 불러오기</label></div>';
        if(currentFileNameEl)currentFileNameEl.textContent='파일을 불러오세요';
        document.title='보이스필사';fileInput.value='';
        updateStats();updatePaginationButtons();
    }

    function navigatePage(dir) {
        if(!isPracticeActive)return;
        // 실제 화면에 뿌려진 블럭 수만큼 이동 — 빈칸 채우기로 화면마다 개수가 다르다
        const shown=practiceArea.querySelectorAll('.row').length||sentencesPerPage;
        let next=pageStart+dir*shown;
        if(next<0)next=0; if(next>=sentences.length)return;
        for(let i=0;i<shown;i++){const ci=next+i;if(ci>=sentences.length)break;if(inputResults[ci]===undefined){next=ci;break;}}
        currentIndex=next;
        practiceArea.innerHTML=''; // 빈칸 채우기로 추가된 행 포함 완전 초기화
        practiceArea.scrollTop=0;currentSentenceStartTime=null;
        renderRows();updateStats();updatePaginationButtons();
        // 진행 위치 저장은 전진할 때만 — 완료 페이지를 [← 이전]으로 되돌아봐도 재개 지점이 후퇴하지 않도록
        if(currentFileKey){
            const saved=parseInt(localStorage.getItem(currentFileKey),10);
            if(isNaN(saved)||currentIndex>saved) safeSetItem(currentFileKey,currentIndex);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  렌더링 — Fix 1: 열 우선 순서 (좌열 완료 → 우열)
    // ═══════════════════════════════════════════════════════════

    // perPage: 이 페이지에만 적용할 블럭 수 (fitDoublePage 의 실측 보정용).
    // 생략하면 추정값 sentencesPerPage 를 쓴다.
    function renderRows(perPage) {
        perPage = perPage || sentencesPerPage;
        const di=Math.min(currentIndex,Math.max(0,sentences.length-1));
        // 화면 첫 블럭은 '지금 칠 블럭'이다. 산술 경계(floor(i/spp)*spp)로 되돌리면
        // 직전 화면에서 이미 친 블럭이 다음 화면 상단에 다시 실려 자리를 낭비한다.
        if(!document.getElementById(`input-${di}`)) pageStart=di;
        const groupStart=pageStart;

        if(document.getElementById(`input-${groupStart}`)){
            // 행을 새로 만들지 않는 경로 — 보관분은 이미 살아있는 textarea 안에 있다.
            // 여기서 버리지 않으면 다음 페이지/파일의 문장에 사전 입력값으로 새어 나간다.
            clearPartial();
            activateCurrentInput();syncInputHeights();updateFocusStates();return;
        }

        practiceArea.innerHTML='';
        const end=Math.min(groupStart+perPage,sentences.length);

        // 페이지 전체 아이템 수집
        const allItems=[];
        for(let i=groupStart;i<end;i++){
            if(sentenceBreaks.has(i)&&!sentenceHeadings[i]) allItems.push({type:'divider'});
            if(sentenceHeadings[i]) allItems.push({type:'heading',text:sentenceHeadings[i]});
            allItems.push({type:'sentence',index:i});
        }

        if(viewMode==='double'){
            // ── 양면: 페이지 전체 기준으로 앞 절반=좌열, 뒤 절반=우열 ──
            // 섹션 단위가 아닌 페이지 단위 분할 → 왼쪽 열 완료 후 오른쪽 열로 이동
            const totalSents=end-groupStart;
            const mid=Math.ceil(totalSents/2);

            // mid번째 sentence 직후에서 아이템 분할
            let sentCount=0, splitAt=allItems.length;
            for(let k=0;k<allItems.length;k++){
                if(allItems[k].type==='sentence'){
                    sentCount++;
                    if(sentCount===mid){splitAt=k+1;break;}
                }
            }

            const leftItems =allItems.slice(0,splitAt);
            const rightItems=allItems.slice(splitAt);

            const wrapper=document.createElement('div');
            wrapper.className='sentences-section double';
            const L=document.createElement('div'); L.className='col-left';
            const R=document.createElement('div'); R.className='col-right';
            wrapper.appendChild(L); wrapper.appendChild(R);
            practiceArea.appendChild(wrapper);

            // 각 열에 아이템 채우기
            const fillCol=(items,col)=>{
                items.forEach(item=>{
                    if(item.type==='divider')       col.appendChild(makeDivider());
                    else if(item.type==='heading')  col.appendChild(makeHeading(item.text));
                    else                            col.appendChild(buildRow(item.index));
                });
            };
            fillCol(leftItems,  L);
            fillCol(rightItems, R);

        }else{
            // ── 단면: 세로 목록, 제목/구분선 포함 ──
            const col=document.createElement('div');
            col.className='sentences-section single';
            practiceArea.appendChild(col);
            allItems.forEach(item=>{
                if(item.type==='divider')      col.appendChild(makeDivider());
                else if(item.type==='heading') col.appendChild(makeHeading(item.text));
                else                           col.appendChild(buildRow(item.index));
            });
        }

        clearPartial();   // 이 렌더에서 소비되지 않은 보관분은 폐기 (다음 문장으로 이월 금지)
        activateCurrentInput();
        syncInputHeights();
        updateFocusStates();
        fitDoublePage(perPage);
    }

    // ── 양면 실측 보정 ─────────────────────────────────────────
    // 문장을 통째로 한 블럭에 두므로(smartSplit) 블럭 높이가 문장 길이에 따라 크게 달라진다.
    // calculateDynamicGroups 의 추정("조회 2줄 + 입력 2줄")으로 잡은 블럭 수는 긴 문장 페이지에서
    // 화면을 넘기므로, 넘치면 좌우 한 쌍씩 줄여 다시 그린다(열 균형이 유지되도록 재렌더).
    // 단면 모드는 fillRemainingRows 가 같은 역할을 한다.
    let _fittingDouble=false;
    function fitDoublePage(perPage){
        if(_fittingDouble||viewMode!=='double'||!isPracticeActive)return;
        if(perPage<=2||!practiceArea.querySelector('.sentences-section.double'))return;
        _fittingDouble=true;
        // syncInputHeights 가 다음 프레임에 입력창 높이를 맞춘다 → 두 프레임 뒤라야 실제 높이가 나온다
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
            _fittingDouble=false;
            if(practiceArea.scrollHeight<=practiceArea.clientHeight)return;
            practiceArea.innerHTML='';
            renderRows(perPage-2);
        }));
    }

    // Bug#5: 입력창 높이 = 조회창 높이 절대 고정 (윗줄 가림 방지)
    function syncOneInput(row){
        const tgt=row.querySelector('.target-text');
        const inp=row.querySelector('.user-input');
        if(!tgt||!inp)return;
        // 조회글이 한두 줄이어도 입력 상자는 최소 두 줄 높이 (줄 높이×2 + 패딩 + 아래 선)
        const cs=getComputedStyle(inp);
        const twoLines=2*parseFloat(cs.lineHeight)+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)+parseFloat(cs.borderBottomWidth);
        const h=Math.max(tgt.getBoundingClientRect().height, twoLines||0);
        if(h>0){
            // min/max/height 모두 동일하게 고정 → 브라우저 자동 스크롤 차단
            inp.style.minHeight=h+'px';
            inp.style.maxHeight=h+'px';
            inp.style.height=h+'px';
            inp.scrollTop=0;
        }
    }
    function syncInputHeights() {
        requestAnimationFrame(()=>{
            practiceArea.querySelectorAll('.row').forEach(syncOneInput);
            fillRemainingRows(); // 남은 공간 채우기
        });
    }

    // ── 빈 공간 채우기 ────────────────────────────────────────
    // 평균 행 높이로 개수를 추정하면 짧은 문장·제목이 섞였을 때 어긋난다(아래가 비거나 스크롤이 생김).
    // 한 블럭씩 실제로 넣어보고 넘치는 순간 그 블럭만 되돌린다 → 화면이 항상 정확히 찬다.
    let _fillingRows=false;
    function fillRemainingRows(){
        if(_fillingRows||!isPracticeActive)return;
        // 단면 모드의 단일 컬럼에만 적용
        const col=practiceArea.querySelector('.sentences-section.single');
        if(!col)return;

        if(!col.querySelector('.row'))return;

        _fillingRows=true;
        // 입력창 높이 동기화가 끝난 다음 프레임에서 재야 실제 높이가 나온다
        requestAnimationFrame(()=>{
            const fits=()=>practiceArea.scrollHeight<=practiceArea.clientHeight;
            const lastRow=()=>col.querySelector('.row:last-of-type');
            // 마지막 블럭과 그 앞에 붙은 제목·구분선을 함께 걷어낸다
            const dropLast=()=>{
                const last=lastRow(); if(!last)return false;
                let el=last.previousElementSibling;
                last.remove();
                while(el&&(el.classList.contains('paragraph-divider')||el.classList.contains('section-heading'))){
                    const prev=el.previousElementSibling; el.remove(); el=prev;
                }
                return true;
            };

            // 1) 초기 배치가 넘치면 뒤에서부터 덜어낸다 (지금 칠 블럭은 절대 지우지 않는다)
            let guard=0;
            while(!fits() && guard++<40){
                const last=lastRow();
                if(!last||parseInt(last.dataset.index,10)<=currentIndex)break;
                dropLast();
            }

            // 2) 자리가 남으면 한 블럭씩 넣어보고, 넘치는 순간 그 블럭만 되돌린다
            const cur=lastRow();
            let i=cur?parseInt(cur.dataset.index,10)+1:0;
            guard=0;
            while(i<sentences.length && guard++<40){
                const added=[];
                if(sentenceBreaks.has(i)&&!sentenceHeadings[i]) added.push(col.appendChild(makeDivider()));
                if(sentenceHeadings[i])                         added.push(col.appendChild(makeHeading(sentenceHeadings[i])));
                const row=col.appendChild(buildRow(i));
                added.push(row);
                syncOneInput(row);
                if(!fits()){ added.forEach(el=>el.remove()); break; }
                i++;
            }
            updateFocusStates();
            _fillingRows=false;
        });
    }

    function makeDivider(){const e=document.createElement('div');e.className='paragraph-divider';return e;}
    function makeHeading(text){
        const e=document.createElement('div');e.className='section-heading';
        const s=document.createElement('span');s.className='section-heading-text';s.textContent=text;
        e.appendChild(s);return e;
    }

    function buildRow(index){
        const row=document.createElement('div');
        row.className='row';row.dataset.index=index;
        // 한 문장이 폭을 넘겨 여러 블럭으로 쪼개진 경우 — 블럭 사이 문단 여백을 없애
        // 조회글 → 입력창 → 다음 조회글로 이어 읽히게 한다 (원문에 없는 단락 분리 방지)
        if(sentenceContinuation.has(index))row.classList.add('row-continuation');
        if(sentenceContinues.has(index))   row.classList.add('row-continues');

        // 조회행
        const tWrap=document.createElement('div');tWrap.className='target-wrapper';
        if(sentenceLabels[index]){
            const lb=document.createElement('span');
            lb.className='verse-label typing-font';
            lb.textContent=sentenceLabels[index];
            tWrap.appendChild(lb);
        }
        const tText=document.createElement('div');
        tText.className='target-text typing-font';tText.id=`target-${index}`;
        if(sentenceContinuation.has(index))tText.classList.add('chunk-continuation');
        if(sentenceContinues.has(index))   tText.classList.add('chunk-continues');
        // 공백을 각 단어 span 뒤에 포함 → textarea(연속텍스트)와 줄바꿈 알고리즘 일치 (2줄 분절 불일치 버그 수정)
        tText.innerHTML=buildTargetHTML(index);
        // 출처·타수는 조회글 '끝'에 이어 붙인다 — 좌우 여백에 열을 따로 두지 않아
        // 본문이 행의 전체 폭을 쓴다.
        // ⚠ <i>를 쓰는 이유: validateInput 이 querySelectorAll('span') 순서로 어절을
        //   대조하므로 span 을 늘리면 오타 표시가 밀린다 (.skip-token 과 같은 이유).
        if(sentenceSources[index]){
            const src=document.createElement('i');
            src.className='meta-inline source-label';
            src.textContent=' '+formatSource(sentenceSources[index]);
            tText.appendChild(src);
        }
        const sDsp=document.createElement('i');
        sDsp.className='meta-inline speed-display';sDsp.id=`speed-${index}`;
        if(speedResults[index]!==undefined)sDsp.textContent=speedResults[index]==='음성'?' (음성)':` (${speedResults[index]}타)`;
        tText.appendChild(sDsp);
        tWrap.appendChild(tText);

        // 입력행 — 라벨/출처 스페이서 없음. 조회글과 같은 전체 폭을 쓰므로 줄바꿈이 일치한다.
        const iWrap=document.createElement('div');iWrap.className='input-wrapper';
        const inp=document.createElement('textarea');
        inp.rows=1;inp.className='user-input typing-font';
        inp.dataset.index=index;inp.id=`input-${index}`;
        // 폰: 타자 입력 없음 — 음성인식 결과만 표시한다. 읽기 전용 + 키보드 없음 → 폰 키보드가 뜨지 않는다
        inp.readOnly=true; inp.setAttribute('inputmode','none'); inp.tabIndex=-1;
        if(index===currentIndex && inputResults[index]===undefined) inp.placeholder='🎤 음성필사를 누르고 소리 내어 읽으세요';
        // 줄바꿈은 입력창에 절대 넣지 않는다 — Enter 는 '제출' 키다. 그런데 IME 조합 중 Enter 는
        // 브라우저가 조합을 확정한 뒤 줄바꿈까지 넣는 경우가 있고, 두 줄 높이 상자에서는 그 줄바꿈이
        // 3번째 줄이 되어 완료된 글의 2번째 줄이 위로 밀려 올라가 보인다(제출 후에는 리스너도 없다).
        inp.addEventListener('beforeinput',e=>{
            if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph')e.preventDefault();
        });

        // 보관분은 '주인 문장'에만 되돌린다 — 다른 문장에는 절대 채우지 않는다
        const partial = index===currentIndex ? peekPartial(index) : '';
        if(index===currentIndex){
            // 완료된 문장이 currentIndex가 되는 경우([← 이전]으로 완료 페이지 되돌아보기)는 비활성 유지
            inp.disabled = inputResults[index]!==undefined && !partial;
            if(partial){inp.value=partial;}
            else if(inputResults[index]!==undefined){inp.value=inputResults[index];}
        }else if(inputResults[index]!==undefined){
            inp.value=inputResults[index];inp.disabled=true;
        }else{inp.disabled=true;}

        iWrap.appendChild(inp);
        iWrap.addEventListener('click',()=>{
            if(inputResults[index]!==undefined||index===currentIndex)activateInput(index);
        });

        row.appendChild(tWrap);row.appendChild(iWrap);

        if(partial){
            validateInput(index,partial,false);clearPartial();
        }else if(inputResults[index]!==undefined){
            const voiced=speedResults[index]==='음성';
            validateInput(index,inputResults[index],true,voiced?'voice-diff':'char-incorrect');
            const ok=samePlain(inputResults[index],sentences[index]);
            inp.classList.toggle('correct',ok);inp.classList.toggle('incorrect',!ok&&!voiced);
        }
        return row;
    }

    function activateCurrentInput(){
        const inp=document.getElementById(`input-${currentIndex}`);if(!inp)return;
        // 이미 완료된 문장이면 자동 활성화하지 않음 ([← 이전]으로 완료 페이지를 되돌아볼 때 재활성화/회귀 방지)
        // — 의도적 재편집은 문장 클릭(activateInput)으로만 가능
        if(inputResults[currentIndex]!==undefined) return;
        inp.disabled=false;
        textareaModified=false;  // Fix 3: 새 활성화 시 초기화
        // 폰: 입력칸에 포커스를 주지 않는다 (키보드 방지 — 타자 입력 없음)
        inp.removeEventListener('input',handleInput);inp.removeEventListener('keydown',handleEnter);
        inp.addEventListener('input',handleInput);inp.addEventListener('keydown',handleEnter);
    }

    function updateFocusStates(){
        practiceArea.querySelectorAll('.row').forEach(row=>{
            const idx=parseInt(row.dataset.index);
            row.classList.remove('row-active','row-completed','row-pending');
            if(idx===currentIndex)row.classList.add('row-active');
            else if(inputResults[idx]!==undefined)row.classList.add('row-completed');
            else row.classList.add('row-pending');
        });
    }

    function activateInput(index){
        if(index===currentIndex){
            // 같은 행을 다시 클릭한 경우 — 제출 과정에서 리스너가 떨어졌을 수 있으므로 복구만 한다
            const same=document.getElementById(`input-${index}`);
            if(same){
                same.disabled=false;
                same.removeEventListener('input',handleInput);same.removeEventListener('keydown',handleEnter);
                same.addEventListener('input',handleInput);same.addEventListener('keydown',handleEnter);
            }
            if(voiceOn) voiceReset();   // 음성필사: 지금 칸을 누르면 받아 적은 말을 비우고 처음부터 다시 듣는다
            return;
        }
        const cur=document.getElementById(`input-${currentIndex}`);
        if(cur){cur.disabled=true;cur.removeEventListener('input',handleInput);cur.removeEventListener('keydown',handleEnter);}
        currentIndex=index;
        textareaModified=false;  // Fix 3: 재클릭 시 초기화
        const nxt=document.getElementById(`input-${currentIndex}`);
        if(nxt){
            nxt.disabled=false;   // 폰: 포커스 없음 (키보드 방지)
            nxt.removeEventListener('input',handleInput);nxt.removeEventListener('keydown',handleEnter);
            nxt.addEventListener('input',handleInput);nxt.addEventListener('keydown',handleEnter);
        }
        if(voiceOn) voiceReset();   // 음성필사: 누른 칸부터 다시 읽는다
        updateFocusStates();
    }

    // ═══════════════════════════════════════════════════════════
    //  입력 처리
    // ═══════════════════════════════════════════════════════════

    function handleInput(e){
        const _now=new Date();
        if(!startTime)startTime=_now;
        if(!currentSentenceStartTime){currentSentenceStartTime=_now;sentenceActiveStartMs=activeTypingMs;}
        // 실입력 시간 누적: 이전 키 입력과의 간격이 IDLE_THRESHOLD 미만이면 누적
        if(lastKeystrokeAt){
            const gap=_now-lastKeystrokeAt;
            if(gap<IDLE_THRESHOLD)activeTypingMs+=gap;
        }
        lastKeystrokeAt=_now;
        textareaModified=true;  // Fix 3

        const inp=e.target, idx=parseInt(inp.dataset.index), tgt=sentences[idx];
        if(e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop') pastedSentences.add(idx);

        // Fix 2: 줄바꿈 문자 제거
        if(inp.value.includes('\n')||inp.value.includes('\r')){
            inp.value=inp.value.replace(/[\r\n]/g,'');
        }
        // 길이 제한: 조회글 길이 + 여유분(단어 수만큼 추가 공백 허용) — 공백 차이로 마지막 글자 잘림 방지
        const maxLen = tgt.length + (tgt.split(' ').length);
        if(inp.value.length > maxLen) inp.value = inp.value.slice(0, maxLen);

        // Bug#5: 입력창 높이를 조회창과 항상 일치시키고 윗줄 가림 방지
        const rowEl=inp.closest('.row');
        if(rowEl)syncOneInput(rowEl);
        inp.scrollTop=0;

        const val=inp.value, tDiv=document.getElementById(`target-${idx}`);if(!tDiv)return;
        // 실시간 오타 표시도 '순수 어절' 기준 — 조회글 <span> 과 인덱스를 맞춘다.
        // (원문 어절로 대조하면 괄호가 있는 문장에서 엉뚱한 어절이 빨갛게 표시된다)
        const uW=plainWords(val),tW=plainWords(tgt);
        tDiv.querySelectorAll('span').forEach((sp,i)=>{
            const uw=uW[i];
            if(uw===undefined){sp.className='';}
            else if(i===uW.length-1){sp.className='';}   // 마지막 어절은 입력 중 → 판정 보류
            else{sp.className=samePlain(uw,tW[i]||'')?'':'char-incorrect';}
        });
    }

    // 한글 조합이 끝난 뒤에 fn 실행 — 조합 중에 칸(포커스)을 옮기면 입력기가 조합 중이던 끝글자를
    // 새 칸에 한 번 더 확정한다(재현: "…됩니다" + 스페이스 → 다음 칸에 "다").
    // compositionend 가 오지 않는 경우(이미 끝남)를 위해 300ms 안전망을 둔다.
    function afterComposition(inp, fn){
        let done = false;
        const run = () => {
            if (done) return; done = true;
            inp.removeEventListener('compositionend', onEnd);
            setTimeout(() => { try { fn(); } catch(err) { console.error('deferred submit error:', err); } }, 0);
        };
        const onEnd = () => run();
        inp.addEventListener('compositionend', onEnd);
        setTimeout(run, 300);
    }

    // 입력칸 밖에 포커스가 있을 때(교정 confirm 직후 등)도 Ctrl+S 가 브라우저 저장 창을 열지 않게 한다
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyS' || e.key === 's' || e.key === 'S')) e.preventDefault();
    });

    function handleEnter(e){
        try {
            const inp = e.target;
            // Ctrl+S: 즉시 교정 — 입력 내용을 이 조회블럭의 텍스트로 저장 (브라우저 저장 대화상자 차단)
            if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyS' || e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                // confirm 창을 keydown 안에서 바로 띄우면 창이 닫힌 뒤 브라우저가 저장 창을 연다 → 이벤트 처리 후로 미룸
                if (!e.repeat) setTimeout(() => applyCorrectionFromInput(inp), 0);
                return;
            }
            if (e.key === 'Enter') {
                if (e.isComposing) {
                    // IME 조합 중 엔터: 조합이 끝난(compositionend) 뒤에 제출해야 끝글자가 이 칸에 확정된다
                    afterComposition(inp, () => submitSentence());
                } else {
                    e.preventDefault();
                    submitSentence();
                }
                return;
            }

            // e.key가 'Enter'가 아닌데 e.code가 'Enter'인 경우 (IME keyCode 229)
            if (e.code === 'Enter') {
                afterComposition(inp, () => submitSentence());
                return;
            }

            if (e.code === 'Space') {
                if (e.isComposing || e.key === 'Process') {
                    afterComposition(inp, () => {
                        if (!textareaModified) return;
                        if (Date.now() - lastSubmitTime < 450) return;
                        // 괄호·인용부호를 뺀 기준으로 일치하면 스페이스로 다음 문장
                        if (samePlain(inp.value, sentences[currentIndex])) submitSentence();
                    });
                } else {
                    if (!textareaModified) return;
                    if (Date.now() - lastSubmitTime < 450) return;
                    if (samePlain(inp.value, sentences[currentIndex])) { e.preventDefault(); submitSentence(); }
                }
            }
        } catch(err) {
            console.error('Error in handleEnter:', err);
        }
    }

    // 조회글 HTML — 단어 <span> 의 개수·순서를 '타이핑 대상' 어절과 1:1로 맞춘다.
    // validateInput 이 querySelectorAll('span') 순서로 입력 어절과 대조하므로,
    // 조회 전용 토큰은 <i>로 감싸 span 수에 영향을 주지 않는다.
    // 토큰만으로 이뤄진 어절은 span 자체를 만들지 않는다(타이핑 대상에 없으므로).
    function buildTargetHTML(index){
        const raw=sentences[index]||'';
        if(raw.search(SKIP_MARK_G)<0 && !DASH_ONE.test(raw)){   // 괄호·인용부호·줄표가 없으면 기존 경로 그대로
            const words=raw.split(' ');
            return words.map((w,i)=>`<span>${escapeHtml(w)}${i<words.length-1?' ':''}</span>`).join('');
        }
        // '문장 전체'에서 조회 전용 구간을 먼저 찾는다 — "(혹은 동방)"처럼
        // 공백을 품은 괄호 묶음도 한 구간으로 잡힌다 (어절별 검사는 실패).
        // 그런 다음 구간 밖의 공백만 어절 경계로 삼아 <span>을 만든다.
        // → <span> 개수가 plainWords(raw)와 정확히 1:1 (validateInput 인덱스 대조 기준)
        const ranges=[];
        let m; SKIP_MARK_G.lastIndex=0;
        while((m=SKIP_MARK_G.exec(raw))!==null) ranges.push([m.index, m.index+m[0].length]);
        let out='', buf='', plainLen=0, ri=0;
        const flush=(withSpace)=>{
            const tail=withSpace?' ':'';
            if(plainLen>0) out+=`<span>${buf}${tail}</span>`;
            else out+=buf+tail;                  // 조회 전용 토큰만 있는 구간 — span 없음
            buf=''; plainLen=0;
        };
        for(let i=0;i<raw.length;){
            if(ri<ranges.length && i===ranges[ri][0]){
                buf+=`<i class="skip-token">${escapeHtml(raw.slice(ranges[ri][0],ranges[ri][1]))}</i>`;
                i=ranges[ri][1]; ri++;
                continue;
            }
            const ch=raw[i];
            if(ch===' '){ flush(true); i++; continue; }
            if(DASH_ONE.test(ch)){ buf+=escapeHtml(ch); flush(false); i++; continue; }   // 줄표 = 어절 경계 (줄표는 앞 어절에 붙여 표시)
            buf+=escapeHtml(ch); plainLen++; i++;
        }
        flush(false);
        return out;
    }

    // bad: 다른 어절에 붙일 클래스 — 타자는 오타(빨강), 음성필사는 옅은 표시('voice-diff')
    function validateInput(index,userText,isSubmitted,bad='char-incorrect'){
        const tDiv=document.getElementById(`target-${index}`);if(!tDiv)return;
        // 괄호 안 내용·인용부호는 빼고 대조 — 쳐도 안 쳐도 오타가 아니다.
        // 조회글 <span> 은 buildTargetHTML 이 '순수 어절'만 만들므로 인덱스가 1:1로 맞는다.
        const tW=plainWords(sentences[index]), uW=plainWords(userText);
        // 음성필사는 문장부호를 내지 않으므로 글자·숫자만 비교한다 ("돕는다." = "돕는다")
        const same=bad==='voice-diff'
            ?(a,b)=>a.replace(/[^\p{L}\p{N}]/gu,'').normalize('NFC').toLowerCase()===b.replace(/[^\p{L}\p{N}]/gu,'').normalize('NFC').toLowerCase()
            :samePlain;
        tDiv.querySelectorAll('span').forEach((sp,i)=>{
            const uw=uW[i];
            if(uw===undefined){sp.className=isSubmitted?bad:'';}
            else{sp.className=same(uw,tW[i]||'')?'':bad;}
        });
    }

    function submitSentence(){
        try {
            if (Date.now() - lastSubmitTime < 100) return;  // 100ms 디바운스
            const inp=document.getElementById(`input-${currentIndex}`);if(!inp)return;
            const prevInp = inp;  // 포커스 이동 시 참조 유지
            // ── 즉시 리스너 제거: IME 잔여 Enter/Space 이벤트로 인한 이중 제출 방지 ──
            // (페이지 전환 후 detached 상태의 구 input에 이벤트가 남아 새 페이지 첫
            //  블럭을 빈 텍스트로 자동 제출하는 버그 수정)
            prevInp.removeEventListener('input', handleInput);
            prevInp.removeEventListener('keydown', handleEnter);
            lastSubmitTime=Date.now();

            // 정답 판정·정확도·타수 모두 '순수 플레인 텍스트' 기준 (괄호·인용부호 제외)
            const userText=inp.value.trim(), tgt=plainText(sentences[currentIndex]);
            inp.value=userText; inp.scrollTop=0;   // 끝에 남은 줄바꿈·공백 제거 + 밀려 올라간 스크롤 원위치
            const voiced=voiceOn;   // 음성필사: 오타 판정 없이 다른 어절만 옅게, 통계 제외
            validateInput(currentIndex,(voiced&&voiceSpoken!=null)?voiceSpoken:userText,true,voiced?'voice-diff':'char-incorrect');
            const ok=samePlain(userText,sentences[currentIndex]);
            inp.classList.toggle('correct',ok);inp.classList.toggle('incorrect',!ok&&!voiced);

            const row=inp.closest('.row');
            if(voiced){
                if(row){row.classList.add('just-completed');setTimeout(()=>row.classList.remove('just-completed'),700);}
            }else if(row){
                if(ok){row.classList.add('just-completed');setTimeout(()=>row.classList.remove('just-completed'),700);}
                else  {row.classList.add('shake');setTimeout(()=>row.classList.remove('shake'),400);}
            }

            // 입력도 같은 기준으로 정규화해야 괄호·인용부호를 쳤을 때 정확도가 깎이지 않는다
            const acc=calculateAccuracy(tgt,plainText(userText)),tgtKS=getKeystrokeCount(tgt);
            const pasted=pastedSentences.delete(currentIndex);

            if(voiced){
                // 속도 칸에 '음성' 표식을 남긴다 — 다시 열어도 옅은 표시·'(음성)' 을 유지하는 근거 (숫자가 아니라 최고타수 계산에서 빠진다)
                speedResults[currentIndex]='음성';
                const sd=document.getElementById(`speed-${currentIndex}`);
                if(sd){sd.textContent=' (음성)';const r=sd.closest('.row');if(r)syncOneInput(r);}
            }else if(pasted){
                // 붙여넣기 문장은 무효화 — 타수·정확도에 넣지 않고, 이 문장에 쓴 입력 시간도 되돌린다
                if(currentSentenceStartTime) activeTypingMs=sentenceActiveStartMs;
                delete speedResults[currentIndex];
                const sd=document.getElementById(`speed-${currentIndex}`);
                if(sd){sd.textContent=' (붙여넣기)';const r=sd.closest('.row');if(r)syncOneInput(r);}
            }else{
                correctChars+=tgtKS*(acc/100);totalTypedChars+=tgtKS;
            }

            if(!pasted && !voiced && currentSentenceStartTime){
                const mins=(new Date()-currentSentenceStartTime)/60000;
                if(mins>0){
                    const spd=Math.floor((tgtKS*(acc/100))/mins);
                    const sd=document.getElementById(`speed-${currentIndex}`);
                    // 조회글 끝에 붙으므로 마지막 줄이 넘치면 높이가 변한다 → 입력창 높이 재동기화
                    if(sd){sd.textContent=` (${spd}타)`;const r=sd.closest('.row');if(r)syncOneInput(r);}
                    speedResults[currentIndex]=spd;
                }
            }
            currentSentenceStartTime=null;
            inputResults[currentIndex]=userText;
            currentIndex++;
            textareaModified=false;

            if(currentFileKey){
                safeSetItem(currentFileKey,currentIndex);
                safeSetItem(currentResultsKey,JSON.stringify(inputResults));
                safeSetItem(currentSpeedsKey,JSON.stringify(speedResults));
            }

            updateStats();

            if(currentIndex>=sentences.length){
                finishPractice(saveCompletion());
                prevInp.disabled=true;
                // 리스너는 submitSentence 진입 시 이미 동기 제거됨
            } else {
                // 다음 블럭이 아직 화면에 없을 때만 페이지를 넘긴다.
                // (빈칸 채우기로 이미 렌더된 블럭이면 그 자리에서 계속 입력 → 화면 튐 방지.
                //  산술 페이지 경계로 판정하면 눈앞에 보이는 블럭인데도 새 페이지 상단으로 튄다)
                if(!document.getElementById(`input-${currentIndex}`)){
                    practiceArea.innerHTML='';
                    practiceArea.scrollTop=0;
                    currentSentenceStartTime=null;
                }
                renderRows();updatePaginationButtons();
                // 다음 칸 포커스는 '즉시' 옮긴다. 예전엔 50ms 뒤에 옮겨, 그 사이 빠르게 친 글자가
                // 방금 제출한 칸에 붙었다(재현: Enter 직후 "둘째" → 첫 칸 끝에 붙음).
                // 한글 조합 중 Enter 는 handleEnter 가 이미 setTimeout(0) 으로 미뤄 조합이 끝난 뒤
                // 여기 오므로, 즉시 옮겨도 마지막 글자가 다음 칸으로 넘어가지 않는다.
                {
                    try {
                        // 포커스 소실 방지: 이전 입력 비활성화 후 다음 입력 포커싱
                        // (리스너는 submitSentence 진입 시 이미 동기 제거됨)
                        prevInp.disabled=true;
                        const nxt=document.getElementById(`input-${currentIndex}`);
                        if(nxt){
                            nxt.disabled=false;
                            // 리스너 재부착 보장 — renderRows 가 기존 행을 재사용하면
                            // 그 행은 이전 제출 때 리스너가 떨어진 상태일 수 있고,
                            // 그러면 엔터가 먹지 않고 줄바꿈만 들어간다. (중복 방지 위해 remove 후 add)
                            nxt.removeEventListener('input',handleInput);nxt.removeEventListener('keydown',handleEnter);
                            nxt.addEventListener('input',handleInput);nxt.addEventListener('keydown',handleEnter);
                            // 이미 화면 안에 있는 블럭이면 스크롤하지 않는다.
                            // (block:'center'는 보이는 블럭도 매번 가운데로 끌어당겨,
                            //  타자를 시작한 뒤 부드러운 스크롤이 뒤늦게 화면을 흔든다)
                            const pr=practiceArea.getBoundingClientRect(), nr=nxt.getBoundingClientRect();
                            if(nr.top<pr.top||nr.bottom>pr.bottom) nxt.scrollIntoView({block:'nearest'});
                            // 폰: 포커스를 주지 않는다 (키보드 방지)
                        }
                    } catch(focusErr) { console.error('submitSentence focus error:', focusErr); }
                }
            }
        } catch(err) {
            console.error('Error in submitSentence:', err);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  음성필사 — 조회글을 소리 내어 읽으면 인식된 글이 입력칸에 표시되고,
    //  조회글 길이의 80% 이상 + 1초 침묵이면 다음 칸으로 자동 이동한다.
    //  오타 판정·타수는 매기지 않는다(진행률만 반영). docs/intents/2026-11-27-음성필사.md
    // ═══════════════════════════════════════════════════════════
    const VOICE_ADVANCE_RATIO = 0.8;
    const VOICE_SILENCE_MS    = 1000;
    // 인식된 글을 조회글 기준으로 나눈다 → {take: 이 칸, rest: 다음 칸으로 넘길 말} / 아직 부족하면 null
    // 길이는 '순수 플레인 텍스트'(괄호·인용부호 제외)의 글자·숫자 수로 잰다 — 음성인식은 문장부호를 내지 않는다.
    const voiceLetters = s => plainText(s).replace(/[^\p{L}\p{N}]/gu, '');
    function splitVoiceText(spoken, target){
        const need = voiceLetters(target).length;
        const words = String(spoken||'').split(/\s+/).filter(Boolean);
        if(!need || !words.length) return null;
        let n = 0, i = 0;
        for(; i < words.length && n < need; i++) n += voiceLetters(words[i]).length;
        if(n < need * VOICE_ADVANCE_RATIO) return null;
        return { take: words.slice(0,i).join(' '), rest: words.slice(i).join(' ') };
    }
    // ── 음성필사 상태
    const VoiceRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let voiceRec = null, voiceFinal = '', voiceInterim = '', voiceTimer = null, voiceWake = null, voiceSessionDone = false;
    let voiceSpeaking = false;
    const voiceBtn = document.getElementById('voiceBtn');

    // 음성인식 언어는 조회글을 보고 정한다 — 영문자가 한글보다 많으면 영어로 듣는다
    function voiceLang(text){
        const s = String(text||'');
        const en = (s.match(/[A-Za-z]/g)||[]).length, ko = (s.match(/[가-힣]/g)||[]).length;
        return en > ko ? 'en-US' : 'ko-KR';
    }
    function voiceRecStart(){
        voiceRec.lang = voiceLang(sentences[currentIndex]);
        voiceRec.start();
    }
    // 다음 칸으로 넘어갈 때 효과음 — 설정 「음성필사 효과음」(amen 아멘 / ding 띵 / off 끄기)
    let voiceAudio = null;
    // 효과음 크기 — 설정 「효과음 크기」(작게/보통/크게). 아멘은 음성 볼륨(0~1), 띵은 소리 세기
    const VOICE_VOL = { small: { amen: 0.35, ding: 0.08 }, normal: { amen: 0.7, ding: 0.25 }, large: { amen: 1, ding: 0.6 } };
    const voiceVol = () => VOICE_VOL[document.body.dataset.soundVol] || VOICE_VOL.normal;
    function voiceCue(){
        const sound = document.body.dataset.sound || 'amen';
        if(sound === 'amen') return voiceAmen();
        if(sound === 'ding' && voiceAudio){
            try {
                const t = voiceAudio.currentTime, o = voiceAudio.createOscillator(), g = voiceAudio.createGain();
                o.frequency.value = 880;
                g.gain.setValueAtTime(voiceVol().ding, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
                o.connect(g); g.connect(voiceAudio.destination); o.start(t); o.stop(t + 0.3);
            } catch(err) {}
        }
        // 다음 칸의 언어가 바뀌면 지금 듣던 마디를 끊는다 → onend 가 새 언어로 다시 듣는다
        if(voiceRec && voiceRec.lang !== voiceLang(sentences[currentIndex])){ try { voiceRec.abort(); } catch(err) {} }
    }
    // "아멘" 을 소리로 들려준다 — 녹음 파일(assets/amen.mp3)을 바로 재생한다. 파일을 아직 못 불러왔으면 폰 음성(TTS)으로 말한다.
    // 말하는 동안 마이크를 잠시 끈다 — 켜 두면 "아멘" 이 인식돼 다음 칸에 들어간다.
    let voiceAmenBuf = null;
    function voiceAmen(){
        const clip = voiceAmenBuf && voiceAudio;
        if(!voiceRec || (!clip && !window.speechSynthesis)) return;
        voiceSpeaking = true;
        const resume = () => {
            if(!voiceSpeaking) return;
            voiceSpeaking = false;
            // 새 마디로 듣는다 — 아멘 중에 끝난 마디는 onend 가 표시를 풀지 않았다(풀지 않으면 다음 칸 말을 버려 칸을 눌러야 입력됐다)
            voiceSessionDone = false; voiceInterim = '';
            if(voiceOn && voiceRec){ try { voiceRecStart(); } catch(err) {} }   // 아직 끝나지 않았으면 onend 가 다시 시작한다
        };
        setTimeout(resume, 3000);                       // 끝 알림이 오지 않는 경우의 안전망
        try { voiceRec.abort(); } catch(err) {}
        if(clip){
            try {
                const src = voiceAudio.createBufferSource(), g = voiceAudio.createGain();
                src.buffer = voiceAmenBuf; g.gain.value = voiceVol().amen;
                src.connect(g); g.connect(voiceAudio.destination);
                src.onended = resume; src.start();
                return;
            } catch(err) {}                             // 재생 실패 → 아래 TTS 로
        }
        const lang = voiceLang(sentences[currentIndex]);
        const u = new SpeechSynthesisUtterance(lang === 'en-US' ? 'Amen' : '아멘'); u.lang = lang; u.volume = voiceVol().amen;
        // 경건하고 묵직하게 — 음높이를 낮추고 조금 천천히. 폰에 남성 음성이 있으면 그 음성을 쓴다
        u.pitch = 0.6; u.rate = 0.95;
        const male = speechSynthesis.getVoices?.().find(v => v.lang.replace('_','-').startsWith(lang.slice(0,2)) && /male|남성|injoon|minsik|hyunsu|kod/i.test(v.name) && !/female|여성/i.test(v.name));
        if(male) u.voice = male;
        u.onend = resume; u.onerror = resume;
        if(speechSynthesis.speaking) speechSynthesis.cancel();   // 말하는 중일 때만 — 매번 cancel 하면 폰에서 시작이 늦어진다(추정)
        speechSynthesis.speak(u);
    }
    // 칸을 누르면 그 칸을 비우고 처음부터 다시 듣는다 — 앞 칸의 말이 딸려 들어왔을 때 바로잡는 용도.
    // 듣던 마디를 끊어야 한다: 그대로 두면 그 마디의 확정 결과(딸려온 말)가 비운 칸에 다시 들어온다.
    function voiceReset(){
        clearTimeout(voiceTimer);
        voiceFinal = ''; voiceInterim = '';
        const inp = document.getElementById(`input-${currentIndex}`);
        if(inp){
            inp.value = '';
            const row = inp.closest('.row'); if(row) syncOneInput(row);
            validateInput(currentIndex, '', false, 'voice-diff');
        }
        // "아멘" 중이면 이미 마이크가 꺼져 있다. 아니면 듣던 마디를 끊는다 → onend 가 이 칸 언어로 다시 듣는다.
        // 끊은 마디의 늦은 결과는 버린다(voiceSessionDone — onend 에서 풀림).
        if(voiceRec && !voiceSpeaking){ voiceSessionDone = true; try { voiceRec.abort(); } catch(err) {} }
    }
    // ── 음성필사 상태 끝

    function voiceShow(){
        const inp = document.getElementById(`input-${currentIndex}`); if(!inp) return;
        const txt = (voiceFinal + ' ' + voiceInterim).trim();
        inp.value = txt;
        const row = inp.closest('.row'); if(row) syncOneInput(row);
        validateInput(currentIndex, txt, false, 'voice-diff');
    }
    // 확정된 말만으로 판정한다 — 인식 중(interim)인 말까지 넘기면 나중에 확정될 때 다음 칸에 한 번 더 붙는다
    function voiceCheckAdvance(){
        if(!voiceOn || voiceInterim || currentIndex >= sentences.length) return;
        const r = splitVoiceText(voiceFinal, sentences[currentIndex]); if(!r) return;
        const inp = document.getElementById(`input-${currentIndex}`); if(!inp) return;
        // 다음 칸으로 넘어가는 순간 입력칸을 조회글(교정된 문장)로 바꾼다.
        // 다르게 읽은 어절은 조회글 쪽에 점선으로 남겨 어디를 틀렸는지 볼 수 있게 한다(voiceSpoken).
        voiceSpoken = r.take;
        inp.value = plainText(sentences[currentIndex]);
        const before = currentIndex;
        try { submitSentence(); } finally { voiceSpoken = null; }
        if(currentIndex === before){ inp.value = r.take; return; }   // 디바운스 등으로 제출 안 됨 → 인식된 말 그대로 둔다
        voiceFinal = r.rest;
        voiceCue();
        if(currentIndex >= sentences.length){ voiceStop(); return; }
        voiceShow();
        if(voiceFinal){ clearTimeout(voiceTimer); voiceTimer = setTimeout(voiceCheckAdvance, VOICE_SILENCE_MS); }
    }
    function voiceStart(){
        if(!VoiceRec || voiceOn) return;
        if(!sentences.length || currentIndex >= sentences.length){ showSaveToast('필사할 글을 먼저 불러오세요'); return; }
        voiceOn = true; voiceFinal = ''; voiceInterim = '';
        document.body.classList.add('voice-mode');
        if(voiceBtn){ voiceBtn.textContent = '⏹ 음성 정지'; voiceBtn.classList.add('on'); }
        document.activeElement?.blur?.();             // 폰 키보드 내리기
        navigator.wakeLock?.request('screen').then(l => { voiceWake = l; }).catch(() => {});
        // 띵 소리용 — 버튼을 누른 순간에 만들어야 폰에서 소리가 난다
        try { voiceAudio = voiceAudio || new (window.AudioContext || window.webkitAudioContext)(); voiceAudio.resume?.(); } catch(err) {}
        // 아멘 녹음 파일을 미리 풀어 둔다 — 넘어갈 때 지연 없이 바로 재생하려고
        if(voiceAudio && !voiceAmenBuf) fetch('assets/amen.mp3').then(r => r.arrayBuffer())
            .then(b => voiceAudio.decodeAudioData(b)).then(buf => { voiceAmenBuf = buf; }).catch(() => {});
        try { speechSynthesis.getVoices(); } catch(err) {}   // 음성 목록은 늦게 채워진다 — 미리 불러 둬야 첫 아멘부터 남성 음성을 고를 수 있다
        voiceRec = new VoiceRec();
        // 한 마디씩 듣는다(continuous=false): 말을 멈추면 그 마디가 확정되고 onend 에서 곧바로 다시 듣는다.
        // 안드로이드 Chrome 의 연속 인식은 확정 결과로 '그때까지 말한 전체'를 다시 보내는 경우가 있어,
        // 확정분을 이어 붙이면 앞 칸 문장이 다음 칸에 따라붙었다(재현: 넘친 말 뒤에 앞 문장이 반복).
        // 한 마디 안에서는 마지막 결과만 쓰고, 확정은 마디당 한 번만 반영한다(voiceSessionDone).
        voiceRec.continuous = false; voiceRec.interimResults = true;
        voiceSessionDone = false;
        voiceRec.onresult = e => {
            if(voiceSessionDone) return;                       // 같은 마디의 확정이 두 번 오는 경우 무시
            const last = e.results[e.results.length - 1];
            const t = (last && last[0] ? last[0].transcript : '').trim();
            if(last && last.isFinal){
                voiceFinal = (voiceFinal + ' ' + t).trim();
                voiceInterim = ''; voiceSessionDone = true;
            } else voiceInterim = t;
            voiceShow();
            // 문장을 끝까지(100%) 읽었으면 1초 침묵을 기다리지 않고 바로 넘긴다 — 기다리면 아멘이 늦게 나와 흐름이 끊긴다
            const full = last && last.isFinal && voiceLetters(voiceFinal).length >= voiceLetters(sentences[currentIndex]).length;
            clearTimeout(voiceTimer); voiceTimer = setTimeout(voiceCheckAdvance, full ? 0 : VOICE_SILENCE_MS);
        };
        voiceRec.onerror = e => {
            if(e.error === 'not-allowed' || e.error === 'service-not-allowed'){ voiceStop(); showSaveToast('마이크 권한이 필요합니다 — 주소창 왼쪽 아이콘에서 허용하세요'); }
            else if(e.error === 'network'){ voiceStop(); showSaveToast('음성인식 서버에 연결할 수 없습니다 (인터넷 확인)'); }
            // no-speech·aborted 는 onend 에서 다시 시작
        };
        // 브라우저는 연속 인식을 일정 시간 뒤 스스로 끝낸다 → 모드가 켜져 있으면 다시 시작
        voiceRec.onend = () => {
            if(!voiceOn || voiceSpeaking) return;          // "아멘" 을 말하는 중이면 끝난 뒤 voiceAmen 이 다시 시작한다
            // 확정 없이 끝난 마디는 인식 중이던 말을 확정분으로 살린다(말이 사라지지 않게)
            if(!voiceSessionDone && voiceInterim){
                voiceFinal = (voiceFinal + ' ' + voiceInterim).trim();
                clearTimeout(voiceTimer); voiceTimer = setTimeout(voiceCheckAdvance, VOICE_SILENCE_MS);
            }
            voiceInterim = ''; voiceSessionDone = false;
            try { voiceRecStart(); } catch(err) { voiceStop(); }
        };
        try { voiceRecStart(); } catch(err) { voiceStop(); showSaveToast('음성인식을 시작할 수 없습니다'); }
    }
    function voiceStop(){
        voiceOn = false; clearTimeout(voiceTimer);
        if(voiceRec){ try { voiceRec.abort(); } catch(err) {} voiceRec = null; }
        voiceWake?.release?.().catch(() => {}); voiceWake = null;
        document.body.classList.remove('voice-mode');
        if(voiceBtn){ voiceBtn.textContent = '🎤 음성필사'; voiceBtn.classList.remove('on'); }
        // 제출 전 인식분은 지운다 — 남겨 두면 타자 입력과 섞인다
        const inp = document.getElementById(`input-${currentIndex}`);
        if(inp && inputResults[currentIndex] === undefined && (voiceFinal || voiceInterim)){ inp.value = ''; validateInput(currentIndex, '', false); }
        voiceFinal = ''; voiceInterim = '';
    }
    if(voiceBtn && VoiceRec){
        voiceBtn.style.display = '';
        voiceBtn.addEventListener('click', () => voiceOn ? voiceStop() : voiceStart());
        document.addEventListener('visibilitychange', () => { if(document.hidden && voiceOn) voiceStop(); });
    }

    // ═══════════════════════════════════════════════════════════
    //  ContentStore — 대용량 원문 저장소 (IndexedDB)
    //  localStorage(약 5MB)를 넘기면 원문 캐시가 통째로 삭제되던 문제 해결.
    //  모든 작업을 단일 큐로 직렬화 → 쓰기 직후 읽기의 순서를 보장한다.
    // ═══════════════════════════════════════════════════════════
    const ContentStore = (() => {
        const DB_NAME = 'typing-content-v1', STORE = 'c';
        let dbp = null, chain = Promise.resolve();

        function open() {
            if (dbp) return dbp;
            dbp = new Promise((res, rej) => {
                const r = indexedDB.open(DB_NAME, 1);
                r.onupgradeneeded = e => e.target.result.createObjectStore(STORE);
                r.onsuccess = e => res(e.target.result);
                r.onerror = () => rej(r.error);
            }).catch(e => { console.warn('[ContentStore] 열기 실패', e); return null; });
            return dbp;
        }

        async function tx(mode, fn) {
            const db = await open();
            if (!db) return null;
            try {
                return await new Promise((res, rej) => {
                    const t = db.transaction(STORE, mode);
                    const req = fn(t.objectStore(STORE));
                    t.oncomplete = () => res(req ? req.result : null);
                    t.onerror = () => rej(t.error);
                    t.onabort = () => rej(t.error);
                });
            } catch (e) { console.warn('[ContentStore] 작업 실패', e); return null; }
        }

        function enqueue(fn) { const p = chain.then(fn); chain = p.catch(() => {}); return p; }

        return {
            get(key) {
                return enqueue(async () => {
                    const v = await tx('readonly', s => s.get(key));
                    if (v != null) return v;
                    // 레거시: localStorage에 남은 원문을 IndexedDB로 이관하고 용량을 회수
                    const legacy = localStorage.getItem(key);
                    if (legacy == null) return null;
                    await tx('readwrite', s => s.put(legacy, key));
                    try { localStorage.removeItem(key); } catch {}
                    return legacy;
                });
            },
            set(key, val) { return enqueue(() => tx('readwrite', s => s.put(val, key))); },
            remove(key)   { return enqueue(() => tx('readwrite', s => s.delete(key))); },
            entries() {
                return enqueue(async () => {
                    const db = await open();
                    if (!db) return [];
                    return new Promise(res => {
                        const t = db.transaction(STORE, 'readonly'), s = t.objectStore(STORE);
                        const kr = s.getAllKeys(), vr = s.getAll();
                        t.oncomplete = () => {
                            const ks = kr.result || [], vs = vr.result || [];
                            res(ks.map((k, i) => [k, vs[i]]));
                        };
                        t.onerror = () => res([]);
                    });
                });
            },
        };
    })();

    // 파싱 버전이 바뀐 경우(진행 데이터 초기화와 동기) 정규화 스냅샷도 일괄 무효화.
    // getNormalizedEntry가 이 프라미스를 기다리므로 구 스냅샷이 새 세션에 쓰이지 않고,
    // 플래그는 모든 삭제가 '완료된 뒤에만' 제거된다 (중단 시 다음 실행에서 재시도).
    if (localStorage.getItem('typing_norm_wipe') === '1'){
        normWipePromise = (async () => {
            const es = await ContentStore.entries();
            for (const [k] of es) if (String(k).startsWith('typing_norm_')) await ContentStore.remove(k);
            try { localStorage.removeItem('typing_norm_wipe'); } catch {}
        })().catch(e => console.warn('[필사타자] 스냅샷 무효화 실패 — 다음 실행에서 재시도', e));
    }

    // 대용량 원문은 localStorage 대신 IndexedDB에 넣는다.
    // DB 파일(ProgressDB)에는 그대로 동기화해 다른 PC 복원 경로를 유지한다.
    function saveBulkContent(key, value) {
        ContentStore.set(key, value);
        try { localStorage.removeItem(key); } catch {}   // 레거시 잔재 정리
        try { ProgressDB.set(key, value); } catch (e) { console.warn('ProgressDB.set 오류', e); }
    }
    async function loadBulkContent(key) {
        const v = await ContentStore.get(key);
        return v ?? ProgressDB.getFromMem(key) ?? '';
    }

    // 저장된 진행 위치를 문장 수에 맞춰 정규화.
    // 원문을 아직 못 읽어 문장 수가 0이면 클램프하지 않고 저장값을 그대로 보존한다
    // (0으로 깎으면 이후 자동 저장이 진행률을 실제로 파괴함).
    function clampIndex(saved, sentenceCount) {
        const n = parseInt(saved || '0', 10);
        if (isNaN(n) || n < 0) return 0;
        return sentenceCount ? Math.min(n, sentenceCount) : n;
    }

    // ═══════════════════════════════════════════════════════════
    //  ProgressDB — 파일 기반 진행률 DB (브라우저·PC 비종속)
    //  File System Access API (Chrome/Edge 86+) + IndexedDB 핸들 보관
    // ═══════════════════════════════════════════════════════════
    const ProgressDB = (() => {
        // IndexedDB: 파일 핸들을 세션 간 유지
        const IDB = {
            _db: null,
            async open() {
                if (this._db) return this._db;
                return new Promise((res, rej) => {
                    const r = indexedDB.open('typing-fsa-v1', 1);
                    r.onupgradeneeded = e => e.target.result.createObjectStore('h');
                    r.onsuccess = e => { this._db = e.target.result; res(this._db); };
                    r.onerror = () => rej(r.error);
                });
            },
            async get(key) {
                try {
                    const db = await this.open();
                    return new Promise((res, rej) => {
                        const tx = db.transaction('h', 'readonly');
                        const req = tx.objectStore('h').get(key);
                        req.onsuccess = () => res(req.result ?? null);
                        req.onerror = () => rej(req.error);
                    });
                } catch { return null; }
            },
            async put(key, val) {
                try {
                    const db = await this.open();
                    await new Promise((res, rej) => {
                        const tx = db.transaction('h', 'readwrite');
                        tx.objectStore('h').put(val, key);
                        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
                    });
                } catch(e) { console.warn('[ProgressDB] IDB 저장 실패', e); }
            }
        };

        // 파일에 동기화할 키
        // - 진행률/결과: typing_progress_*, typing_results_*, typing_speeds_*, typing_count_*, typing_dates_*
        // - 세션 메타: typing_last_mode, typing_last_file_meta, typing_folder_meta
        // - 원문 (대용량 가능): typing_last_file_content, typing_folder_content_*
        const SYNC_PFX  = ['typing_progress_','typing_results_','typing_speeds_',
                           'typing_count_','typing_dates_','typing_total_',
                           'typing_folder_content_',    // 폴더 내 각 파일 원문
                           'typing_srctype_',           // 파일별 파싱 유형(정제 옵션)
                           'typing_segv_',              // 파일별 분절 규칙 버전 — 진행 번호와 반드시 함께 이동
                           'typing_reset_'];            // 파일별 마지막 의도적 리셋 시각 — 더 작은 진행 번호를 받을 근거
        const SYNC_EXACT = new Set([
            'typing_sessions',
            'typing_last_mode',          // 마지막 모드 (single/folder)
            'typing_last_file_meta',     // 단일 파일 메타
            'typing_last_file_content',  // 단일 파일 원문 (대용량 가능)
            'typing_folder_meta',        // 폴더 목록 메타
            'typing_view_opts',          // 보기 옵션 (줄 간격·그룹 간격·조회글 높이)
            // 정제 옵션 — PC가 달라도 같은 규칙으로 파싱되도록 함께 싣는다
            'typing_md_drop_source',     // 마크다운 출처 줄 생략
            'typing_no_heading_guess',   // 소제목 추정 끄기
            'typing_label_delim_keys',   // 구분기호 프리셋 체크
            'typing_label_delims',       // 구분기호 직접입력
            // 화면 설정 — 다른 PC에서도 같은 모습으로 이어 쓰기
            'typing_theme',              // 라이트/다크
            'typing_font',               // 타이핑 폰트 선택
            'typing_font_family',        // 실제 font-family 문자열
            'typing_font_custom',        // 직접 입력한 폰트명
            'typing_font_recent',        // 최근 쓴 시스템 폰트 목록
            'typing_view_mode',          // 단면/양면
            'typing_fit_rows',           // 화면 최적화 실측값 (해상도가 같을 때만 쓰임)
            'typing_last_dynamic_key',   // 목록 모드에서 마지막으로 연 파일
        ]);
        // 제외: typing_norm_wipe — 이 PC의 일회성 캐시 무효화 표시라 옮기면 안 된다
        const CLEAN_OPT_KEYS = new Set(['typing_md_drop_source','typing_no_heading_guess',
                                        'typing_label_delim_keys','typing_label_delims']);
        const LOOK_KEYS = new Set(['typing_theme','typing_font','typing_font_family','typing_view_mode']);
        function isSync(k) { return SYNC_EXACT.has(k) || SYNC_PFX.some(p => k.startsWith(p)); }
        // 대용량 원문 키 — localStorage가 아니라 ContentStore(IndexedDB)에 보관한다
        function isBulk(k) { return k === 'typing_last_file_content' || k.startsWith('typing_folder_content_'); }

        let fh    = null;  // FileSystemFileHandle
        let mem   = {};    // DB 파일 in-memory 캐시
        let dirty = false;
        let timer = null;
        let granted = false;     // 파일 쓰기 권한 실제 보유 여부 (만료 감지용)
        let _permWarned = false; // 권한 만료 경고 1회 제한
        let lastTs = 0;          // 이 PC가 마지막으로 읽거나 쓴 DB 파일의 ts — 다른 PC가 그 뒤에 썼는지 판별

        async function readFile() {
            if (!fh) return null;
            try { const f = await fh.getFile(); return sanitizeForParseVersion(JSON.parse(await f.text())); }
            catch { return null; }
        }

        // 파싱 버전이 다른 DB 파일의 진행 데이터는 복원하지 않는다 —
        // PARSE_VERSION 초기화(버전 안전장치)가 DB 복원(applyToLS)으로 되살아나
        // 구 세그먼테이션 기준 인덱스가 새 파싱에 적용되는 것을 방지.
        function sanitizeForParseVersion(loaded) {
            if (!loaded || loaded.pv === PARSE_VERSION) return loaded;
            const PFX = ['typing_progress_', 'typing_results_', 'typing_speeds_', 'typing_count_', 'typing_dates_', 'typing_total_'];
            let removed = 0;
            if (loaded.data) for (const k of Object.keys(loaded.data)) {
                if (PFX.some(p => k.startsWith(p))) { delete loaded.data[k]; removed++; }
            }
            if (removed) {
                dirty = true;   // 다음 기록에서 새 버전(pv)으로 갱신
                console.info(`[ProgressDB] 파싱 버전 불일치(${loaded.pv || '구버전'}→${PARSE_VERSION}): DB 진행 데이터 ${removed}건 복원 생략`);
            }
            return loaded;
        }

        async function writeFile() {
            if (!fh || !dirty) return;
            try {
                // 권한 만료 사전 감지 (만료 시 dirty 유지 → 권한 재요청 후 재기록 가능)
                if (fh.queryPermission) {
                    const p = await fh.queryPermission({ mode: 'readwrite' });
                    if (p !== 'granted') { onPermissionLost(); return; }
                }
                // 두 PC를 동시에 켜 두면 mem 은 이 PC가 연 시점의 사본이다 — 그대로 쓰면
                // 그 사이 다른 PC가 쓴 진행·세션·리셋이 통째로 지워진다(마지막에 쓴 쪽만 남음).
                // 쓰기 직전에 파일을 다시 읽어, 다른 PC가 썼으면 같은 병합 규칙(applyToLS)으로 합친 뒤 쓴다.
                const disk = await readFile();
                if (disk && disk.data && disk.ts && disk.ts !== lastTs) {
                    applyToLS(disk.data, true);
                    await snapshotFromLS();
                    try { updateDynamicProgressCache?.(); } catch {}
                }
                const ts = Math.max(Date.now(), (disk && disk.ts || 0) + 1);
                const w = await fh.createWritable();
                await w.write(JSON.stringify({ v: 1, pv: PARSE_VERSION, ts, data: mem }, null, 2));
                await w.close();
                lastTs = ts;
                dirty = false;
            } catch(e) {
                console.warn('[ProgressDB] 쓰기 실패', e);
                if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) onPermissionLost();
            }
        }

        // 권한 만료/거부 감지 시 — 무음 실패 방지: 상태 표시(🔓) + 1회 통지
        function onPermissionLost() {
            granted = false;
            try { updateDBUI('needs-permission'); } catch {}
            if (!_permWarned) {
                _permWarned = true;
                try { showSaveToast('🔓 DB 파일 권한이 만료되어 동기화가 중단됐습니다. 설정(⚙)에서 권한을 재요청하세요.'); } catch {}
            }
        }

        function scheduleWrite() {
            dirty = true;
            clearTimeout(timer);
            timer = setTimeout(writeFile, 800);
        }

        // localStorage + ContentStore → mem 스냅샷 (현재 로컬 데이터 수집)
        async function snapshotFromLS() {
            mem = {};
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && isSync(k)) mem[k] = localStorage.getItem(k);
            }
            // 원문은 IndexedDB에 있으므로 따로 수집 — 빠뜨리면 DB 파일에서 원문이 사라진다
            for (const [k, v] of await ContentStore.entries()) {
                if (isSync(k) && v != null) mem[k] = v;
            }
        }

        // mem → localStorage 반영 (progress는 더 높은 값만 덮어씀, sessions는 병합)
        // mergeOnly: 쓰기 직전 병합(writeFile) — 다른 PC의 화면 설정·마지막 파일 표시는 받지 않고
        // 기록(진행·입력·세션·목록·원문)만 합친다. 받으면 두 PC가 번갈아 쓸 때마다 보기 모드·폰트가 뒤집힌다.
        function applyToLS(data, mergeOnly) {
            if (!data) return 0;
            let n = 0;
            let cleanOptsChanged = false, lookChanged = false;
            // 분절 규칙 버전은 루프 중에 덮어써지므로, 진행률 비교용으로 이 PC의 값을 먼저 잡아 둔다
            const segBefore = {}, progBefore = {}, resetBefore = {};
            for (const k of Object.keys(data)) {
                if (k.startsWith('typing_segv_')) segBefore[k] = localStorage.getItem(k);
                if (k.startsWith('typing_progress_')) progBefore[k] = localStorage.getItem(k);
                if (k.startsWith('typing_reset_')) resetBefore[k] = localStorage.getItem(k);
            }
            const before = (snap, k) => (k in snap ? snap[k] : localStorage.getItem(k));
            // DB 쪽 리셋(완독·처음부터·재분절)이 이 PC가 아는 마지막 리셋보다 새로운가
            const resetCmp = id => {
                const rk = 'typing_reset_' + id;
                return Math.sign((parseInt(data[rk], 10) || 0) - (parseInt(before(resetBefore, rk), 10) || 0));
            };
            const newerReset = id => resetCmp(id) > 0;
            // 이 파일의 진행 위치를 DB 쪽에서 받는가 — 더 앞섰거나, 더 새 분절 규칙으로 이전됐거나,
            // 더 새 리셋을 거친 번호면 받는다 (번호가 줄었는데 이 PC의 옛 번호가 '더 높다'고 남으면 위치가 어긋난다)
            // DB 쪽 리셋이 더 옛것이면 그 번호는 이 PC의 리셋 이전 기록이다 — 커도 받지 않는다
            const takesDbProgress = id => {
                if (resetCmp(id) < 0) return false;
                const pk = 'typing_progress_' + id, sk = 'typing_segv_' + id;
                const fv = parseInt(data[pk], 10) || 0;
                const lv = parseInt(before(progBefore, pk), 10) || 0;
                const newerSeg = (parseInt(data[sk], 10) || 1) > (parseInt(before(segBefore, sk), 10) || 1);
                return fv > lv || newerSeg || newerReset(id);
            };
            for (const [k, v] of Object.entries(data)) {
                if (!isSync(k) || v == null) continue;
                if (mergeOnly && SYNC_EXACT.has(k) && k !== 'typing_sessions' && k !== 'typing_folder_meta') continue;
                if (k === 'typing_view_opts') {
                    // 보기 옵션: DB 값을 그대로 받아 즉시 화면에 적용 (다른 PC에서 맞춘 간격 그대로)
                    try { localStorage.setItem(k, v); reloadViewOptsFromLS?.(); n++; } catch {}
                } else if (CLEAN_OPT_KEYS.has(k)) {
                    // 정제 옵션: 4개가 함께 오므로 루프가 끝난 뒤 한 번만 반영한다 (재파싱 중복 방지)
                    try { localStorage.setItem(k, v); cleanOptsChanged = true; n++; } catch {}
                } else if (LOOK_KEYS.has(k)) {
                    // 테마·폰트·보기 모드: 루프 후 한 번에 반영 (폰트 로드·재분절이 겹치지 않게)
                    try { localStorage.setItem(k, v); lookChanged = true; n++; } catch {}
                } else if (k.startsWith('typing_progress_')) {
                    // 진행률: 더 높은 값만 반영 (분절 규칙 이전분은 예외 — takesDbProgress)
                    if (takesDbProgress(k.slice('typing_progress_'.length))) { try { localStorage.setItem(k, v); n++; } catch {} }
                } else if (k.startsWith('typing_results_') || k.startsWith('typing_speeds_')) {
                    // 입력 기록·속도는 문장 번호에 묶여 있다 — 진행 위치를 받은 쪽 것만 받는다.
                    // 무조건 받으면 DB 권한이 만료된 동안 이 PC에만 쌓인 기록이 옛 DB 값으로 덮인다.
                    const rid = k.replace(/^typing_(results|speeds)_/, '');
                    // 이 PC가 더 나중에 리셋(초기화·완독·처음부터)했다면 DB 의 입력 기록은 리셋 이전 것이다 — 받지 않는다
                    if ((localStorage.getItem(k) == null && resetCmp(rid) >= 0) || takesDbProgress(rid)) {
                        try { localStorage.setItem(k, v); n++; } catch {}
                    }
                } else if (k.startsWith('typing_reset_')) {
                    // 리셋 시각은 더 새 값만 — 옛 값으로 되돌리면 다음 병합에서 리셋이 다시 무시된다
                    const id = k.slice('typing_reset_'.length);
                    if (newerReset(id)) {
                        try { localStorage.setItem(k, v); n++; } catch {}
                        // 리셋된 파일의 옛 입력 기록·속도가 DB에 없으면 이 PC에서도 지운다
                        // (남기면 진행 0 인데 앞 문장들이 '입력 완료'로 보인다)
                        for (const p of ['typing_results_', 'typing_speeds_'])
                            if (!((p + id) in data)) try { localStorage.removeItem(p + id); } catch {}
                    }
                } else if (k === 'typing_sessions') {
                    // 세션 이력: 두 PC 기록을 date 기준으로 병합 (중복 제거)
                    try {
                        const dbArr  = JSON.parse(v || '[]');
                        const lsArr  = JSON.parse(localStorage.getItem(k) || '[]');
                        const seen   = new Set(lsArr.map(s => s.date));
                        const merged = [...lsArr, ...dbArr.filter(s => !seen.has(s.date))];
                        merged.sort((a, b) => a.date < b.date ? -1 : 1);
                        const final  = merged.slice(-500);
                        localStorage.setItem(k, JSON.stringify(final));
                        n++;
                    } catch {}
                } else if (k === 'typing_folder_meta') {
                    // 폴더 메타: 두 PC의 파일 목록 병합 (그룹·파일 단위 key 기준)
                    try {
                        const dbMeta = JSON.parse(v || '{}');
                        const lsRaw  = localStorage.getItem(k);
                        if (!lsRaw) {
                            localStorage.setItem(k, v); n++;
                        } else {
                            const lsMeta = JSON.parse(lsRaw);
                            const out = { parentName: dbMeta.parentName||lsMeta.parentName, groups: {...(lsMeta.groups||{})} };
                            for (const [sub, files] of Object.entries(dbMeta.groups||{})) {
                                if (!out.groups[sub]) {
                                    out.groups[sub] = files;
                                } else {
                                    const km = new Map(out.groups[sub].map((f,i)=>[f.key,i]));
                                    for (const nf of files) {
                                        if (km.has(nf.key)) out.groups[sub][km.get(nf.key)] = nf;
                                        else out.groups[sub].push(nf);
                                    }
                                }
                            }
                            localStorage.setItem(k, JSON.stringify(out));
                            n++;
                        }
                    } catch {}
                } else if (isBulk(k)) {
                    // 원문: localStorage에 쓰면 용량을 초과하므로 IndexedDB로 보낸다
                    ContentStore.set(k, v); n++;
                } else {
                    try { localStorage.setItem(k, v); n++; } catch {}
                }
            }
            if (cleanOptsChanged) reloadCleanOptsFromLS?.();
            if (lookChanged)      reloadLookFromLS?.();
            return n;
        }

        const api = {
            supported: false,   // 폰: DB 파일 동기화 끔 (PC용 DB 파일에 기록하지 않게)
            connected: () => !!fh && granted,

            // ① 앱 시작 시 자동 복원 (권한 자동, 또는 재요청 필요 여부 반환)
            async tryRestore() {
                if (!api.supported) return 'unsupported';
                const saved = await IDB.get('fh');
                if (!saved) return 'no-handle';
                try {
                    const perm = await saved.queryPermission({ mode: 'readwrite' });
                    if (perm === 'granted') {
                        fh = saved;
                        granted = true; _permWarned = false;
                        const loaded = await readFile();
                        if (loaded?.data) { mem = loaded.data; lastTs = loaded.ts || 0; applyToLS(mem); updateDynamicProgressCache?.(); }
                        console.info('[ProgressDB] 자동 복원 완료');
                        return 'ok';
                    } else if (perm === 'prompt') {
                        fh = saved;  // 핸들 보관 — 사용자 클릭 시 requestPermission 호출
                        return 'needs-permission';
                    }
                } catch(e) { console.warn('[ProgressDB] 핸들 복원 오류', e); }
                return 'denied';
            },

            // ② 권한 재요청 (사용자 제스처에서만 호출)
            async requestPermission() {
                if (!fh) return false;
                try {
                    const p = await fh.requestPermission({ mode: 'readwrite' });
                    if (p === 'granted') {
                        granted = true; _permWarned = false;
                        const loaded = await readFile();
                        if (loaded?.data) { mem = loaded.data; lastTs = loaded.ts || 0; applyToLS(mem); }
                        // 권한 만료 동안 localStorage에만 쌓인 변경분을 DB로 다시 반영 (버퍼 손실 방지)
                        await snapshotFromLS();
                        dirty = true;
                        await writeFile();
                        return true;
                    }
                } catch {}
                return false;
            },

            // ③ 새 DB 파일 생성 (현재 진행 데이터 내보내기)
            async create() {
                if (!api.supported) return false;
                try {
                    const h = await window.showSaveFilePicker({
                        suggestedName: 'typing-progress.json',
                        types: [{ description: '진행률 DB 파일', accept: { 'application/json': ['.json'] } }]
                    });
                    fh = h;
                    granted = true; _permWarned = false;
                    // '새 DB 파일 만들기'는 이 PC 기록으로 새로 쓰는 것 — 같은 이름의 옛 파일과 병합하지 않는다
                    lastTs = (await readFile())?.ts || 0;
                    await snapshotFromLS();
                    dirty = true;
                    await writeFile();
                    await IDB.put('fh', h);
                    return true;
                } catch(e) { if (e.name !== 'AbortError') console.error('[ProgressDB]', e); return false; }
            },

            // ④ 기존 DB 파일 열기 (다른 PC 진행 기록 가져오기)
            async open() {
                if (!api.supported) return false;
                try {
                    const [h] = await window.showOpenFilePicker({
                        types: [{ description: '진행률 DB 파일', accept: { 'application/json': ['.json'] } }],
                        multiple: false
                    });
                    fh = h;
                    granted = true; _permWarned = false;
                    const loaded = await readFile();
                    if (loaded?.data) {
                        mem = loaded.data;
                        lastTs = loaded.ts || 0;
                        const n = applyToLS(mem);
                        updateDynamicProgressCache?.();  // 이미 열린 폴더 목록 즉시 갱신
                        console.info(`[ProgressDB] ${n}개 항목 로드 완료`);
                    } else {
                        await snapshotFromLS();
                        dirty = true;
                        await writeFile();
                    }
                    await IDB.put('fh', h);
                    return true;
                } catch(e) { if (e.name !== 'AbortError') console.error('[ProgressDB]', e); return false; }
            },

            // ⑤ mem 직접 조회 (localStorage 초과 시 폴백용)
            getFromMem(key) { return mem[key] ?? null; },

            // ⑥ safeSetItem에서 호출 — 개별 키 동기화
            set(key, value) {
                if (!fh || !isSync(key)) return;
                // 진행률 키는 후퇴 방지: 기존 DB 값보다 낮으면 무시 (다른 PC의 더 앞선 진행 보호)
                // 의도적 리셋만 resetProgress()로 값을 낮출 수 있음
                if (key.startsWith('typing_progress_')) {
                    const nv = parseInt(value, 10), cur = parseInt(mem[key], 10);
                    if (!isNaN(cur) && !isNaN(nv) && nv < cur) return;
                }
                mem[key] = value;
                scheduleWrite();
            },

            // ⑥-b 의도적 리셋 — 진행률 후퇴 가드를 우회 ('처음부터 다시'/'초기화')
            resetProgress(key, value) {
                if (!fh || !isSync(key)) return;
                mem[key] = value;
                scheduleWrite();
            },

            // ⑥-c 키 삭제 — 초기화 시 DB에서도 함께 제거
            remove(key) {
                if (!fh) return;
                if (key in mem) { delete mem[key]; scheduleWrite(); }
            },

            // ⑧ 즉시 저장 (beforeunload / visibilitychange)
            async flush() { clearTimeout(timer); await writeFile(); },

            // ⑨ 연결 해제
            async disconnect() {
                await api.flush();
                fh = null; mem = {}; dirty = false; granted = false; _permWarned = false; lastTs = 0;
                await IDB.put('fh', null);
            }
        };
        return api;
    })();

    // ═══════════════════════════════════════════════════════════
    //  WorkspaceFS — 필사타자 작업폴더 (실제 PC 폴더)
    //  showDirectoryPicker(Chrome/Edge)로 폴더를 한 번 지정하면 불러온
    //  파일이 .txt로 저장·누적되어, 다시 지정 없이 목록에서 이어 필사한다.
    //  디렉토리 핸들은 IndexedDB에 보관해 브라우저 재시작 후에도 복원한다.
    // ═══════════════════════════════════════════════════════════
    const WorkspaceFS = (() => {
        const IDB = {
            _db: null,
            async open() {
                if (this._db) return this._db;
                return new Promise((res, rej) => {
                    const r = indexedDB.open('typing-workspace-v1', 1);
                    r.onupgradeneeded = e => e.target.result.createObjectStore('h');
                    r.onsuccess = e => { this._db = e.target.result; res(this._db); };
                    r.onerror = () => rej(r.error);
                });
            },
            async get(key) {
                try {
                    const db = await this.open();
                    return await new Promise((res, rej) => {
                        const tx = db.transaction('h', 'readonly');
                        const req = tx.objectStore('h').get(key);
                        req.onsuccess = () => res(req.result ?? null);
                        req.onerror = () => rej(req.error);
                    });
                } catch { return null; }
            },
            async put(key, val) {
                try {
                    const db = await this.open();
                    await new Promise((res, rej) => {
                        const tx = db.transaction('h', 'readwrite');
                        tx.objectStore('h').put(val, key);
                        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
                    });
                } catch (e) { console.warn('[WorkspaceFS] IDB 저장 실패', e); }
            }
        };
        const KEY = 'workdir';
        let dh = null;         // FileSystemDirectoryHandle (작업폴더)
        let granted = false;

        // 작업폴더에 저장할 안전한 .txt 파일명 생성 (경로·금지문자 제거)
        function toTxtName(base) {
            let n = String(base || '문서').replace(/[\\/:*?"<>|\r\n\t]/g, '_').trim();
            n = n.replace(/\.(txt|md|markdown|docx|pdf|hwpx|hwp)$/i, '');   // 원본 확장자 제거
            n = n.replace(/^\.+/, '').trim();                    // 선행 점 제거(숨김파일화 방지)
            if (!n) n = '문서';
            if (n.length > 100) n = n.slice(0, 100).trim();
            return n + '.txt';
        }

        // 하위 폴더 이름 — 금지문자 제거, 숨김(.)·빈 이름은 건너뛴다
        function toDirName(seg) {
            const n = String(seg || '').replace(/[\\/:*?"<>|\r\n\t]/g, '_').replace(/^\.+/, '').trim();
            return n.length > 100 ? n.slice(0, 100).trim() : n;
        }

        return {
            supported: false,   // 폰: 작업폴더 끔
            connected: () => !!dh && granted,
            needsPermission: () => !!dh && !granted,
            name: () => dh ? dh.name : '',
            toTxtName,

            // 작업폴더 지정 (사용자 제스처에서만 호출) — 선택한 폴더를 그대로 사용한다
            async pick() {
                if (!this.supported) return false;
                try {
                    const h = await window.showDirectoryPicker({ id: 'pilsa-workspace', mode: 'readwrite' });
                    dh = h; granted = true;
                    await IDB.put(KEY, h);
                    return true;
                } catch (e) { if (e.name !== 'AbortError') console.error('[WorkspaceFS] pick 실패', e); return false; }
            },

            // 앱 시작 시 자동 복원 (핸들 존재 + 권한 상태 확인)
            async tryRestore() {
                if (!this.supported) return 'unsupported';
                const saved = await IDB.get(KEY);
                if (!saved) return 'no-handle';
                try {
                    const perm = await saved.queryPermission({ mode: 'readwrite' });
                    if (perm === 'granted') { dh = saved; granted = true; return 'ok'; }
                    if (perm === 'prompt')  { dh = saved; granted = false; return 'needs-permission'; }
                } catch (e) { console.warn('[WorkspaceFS] 복원 오류', e); }
                return 'denied';
            },

            // 권한 재요청 (사용자 제스처에서만 호출)
            async requestPermission() {
                if (!dh) return false;
                try {
                    const p = await dh.requestPermission({ mode: 'readwrite' });
                    if (p === 'granted') { granted = true; return true; }
                } catch {}
                return false;
            },

            // 작업폴더에 텍스트 저장 → 저장된 파일명 반환(실패 시 null)
            // 실제 쓰기는 writeTextAt 한 곳으로 통일 (저장 로직 이원화 방지)
            // 같은 이름 파일이 이미 있으면 말없이 덮어쓰지 않는다 — 내용이 같으면 그 이름 그대로,
            // 다르면 confirmOverwrite(이름)가 true 일 때만 덮어쓰고 아니면 "이름 (2).txt" 처럼 새 이름으로 저장.
            // dir: 작업폴더 안 하위 폴더 경로(예: "성경/구약") — [목록지정] 가져오기가 원래 폴더 구조를 유지하도록.
            //      반환값은 작업폴더 기준 상대 경로("성경/구약/창세기.txt")이며, 목록의 진행 키와 같은 형식이다.
            async writeText(base, content, confirmOverwrite, dir) {
                if (!this.connected()) return null;
                const dirParts = String(dir || '').split('/').map(toDirName).filter(Boolean);
                let d = dh;
                try { for (const p of dirParts) d = await d.getDirectoryHandle(p, { create: true }); }
                catch (e) { console.warn('[WorkspaceFS] 하위 폴더 생성 실패', e); return null; }
                const prefix = dirParts.length ? dirParts.join('/') + '/' : '';
                const fileName = toTxtName(base), stem = fileName.slice(0, -4);
                for (let n = 1; n < 100; n++) {
                    const name = n === 1 ? fileName : `${stem} (${n}).txt`;
                    let cur = null;
                    try { cur = await (await (await d.getFileHandle(name)).getFile()).text(); } catch {}
                    if (cur === null || cur === content || (n === 1 && confirmOverwrite && confirmOverwrite(prefix + name)))
                        return (await this.writeTextAt(prefix + name, content)) ? prefix + name : null;
                }
                return null;
            },

            // 하위 폴더 경로에 텍스트 저장 (교정 원본 반영·.bak 백업용 — 예: "BOOK_OCR/파일.txt")
            async writeTextAt(path, content) {
                if (!this.connected()) return false;
                try {
                    const parts = String(path).split('/');
                    const fname = parts.pop();
                    let dir = dh;
                    for (const p of parts) dir = await dir.getDirectoryHandle(p, { create: true });
                    const h = await dir.getFileHandle(fname, { create: true });
                    const w = await h.createWritable();
                    await w.write(content);
                    await w.close();
                    return true;
                } catch (e) { console.warn('[WorkspaceFS] 경로 저장 실패', e); return false; }
            },

            // 작업폴더 내 .txt 목록 (하위 폴더 포함) → [{name, path, size, handle}]
            // 파일 내용은 읽지 않는다 — 폴더가 크면(수백 개·수백 MB) 목록이 뜨지 않기 때문.
            // 실제 내용은 파일을 열 때 readFileText()로 그 파일만 읽는다.
            async listTextFiles(maxDepth = 4) {
                if (!this.connected()) return [];
                const out = [];
                async function walk(dir, prefix, depth) {
                    if (depth > maxDepth) return;
                    for await (const [name, handle] of dir.entries()) {
                        const path = prefix ? `${prefix}/${name}` : name;
                        if (handle.kind === 'directory') {
                            if (name.startsWith('.')) continue;
                            await walk(handle, path, depth + 1);
                        } else if (/\.(txt|md|markdown)$/i.test(name) && !name.startsWith('.')) {
                            let size = 0;
                            try { size = (await handle.getFile()).size; } catch {}
                            out.push({ name, path, size, handle });
                        }
                    }
                }
                try { await walk(dh, '', 0); } catch (e) { console.warn('[WorkspaceFS] 목록 실패', e); }
                out.sort((a, b) => a.path.localeCompare(b.path, 'ko', { numeric: true }));
                return out;
            },

            // 개별 파일 내용 읽기 (파일을 열 때만 호출)
            // 사용자가 넣어둔 파일은 '원본 그대로' 읽는다 — 정제(cleanExtractedText)하지 않는다.
            // BOM(U+FEFF)만 제거한다: 남겨두면 첫 문장 앞에 보이지 않는 문자가 붙어
            // 정확히 입력해도 오타로 판정된다.
            // 단, .md 는 마크다운 기호(#, **, ``` 등)가 필사 대상이 아니므로 평문으로 바꿔 읽는다.
            async readFileText(handle) {
                try {
                    const f = await handle.getFile();
                    return toReadableText(await f.text(), f.name);
                }
                catch (e) { console.warn('[WorkspaceFS] 읽기 실패', e); return ''; }
            },

            // 파일 삭제 (하위 폴더 경로 지원 — 예: "성경/창세기.txt")
            async remove(path) {
                if (!this.connected()) return false;
                try {
                    const parts = String(path).split('/');
                    const fname = parts.pop();
                    let dir = dh;
                    for (const p of parts) dir = await dir.getDirectoryHandle(p);
                    await dir.removeEntry(fname);
                    return true;
                } catch (e) { console.warn('[WorkspaceFS] 삭제 실패', e); return false; }
            },

            // 연결 해제 (폴더·파일은 삭제하지 않음)
            async disconnect() {
                dh = null; granted = false;
                await IDB.put(KEY, null);
            }
        };
    })();

    // 저장/손상 경고는 세션당 1회만 (반복 토스트 방지)
    let _quotaWarned   = false;
    let _corruptWarned = false;

    // 안전한 LocalStorage setItem (용량 초과 시 자동 정리 및 에러 방지)
    function safeSetItem(key, value) {
        // DB 파일 동기화는 localStorage 성공 여부와 무관하게 먼저 시도
        // (localStorage 용량 초과 시에도 DB 파일에는 기록되도록 보장)
        try { ProgressDB.set(key, value); } catch (e) { console.warn('ProgressDB.set 오류', e); }
        try {
            window.localStorage.setItem(key, value);
        } catch (e) {
            if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22) {
                console.warn('LocalStorage 용량 초과. 대용량 원문 캐시를 삭제하여 공간 확보 중…', e);
                try {
                    // 보존할 키: 현재 저장 대상 + 현재 파일의 원문(이어하기에 필요)
                    const preserve = new Set([key, 'typing_last_file_content']);
                    if (currentFileKey) preserve.add('typing_folder_content_' + currentFileKey);
                    const keysToRemove = [];
                    for (let i = 0; i < window.localStorage.length; i++) {
                        const k = window.localStorage.key(i);
                        if (!k) continue;
                        // 대용량 원문 캐시만 삭제 (진행률·결과·세션 데이터는 보존)
                        const isBulk = k.startsWith('typing_folder_content_') || k === 'typing_last_file_content';
                        if (isBulk && !preserve.has(k)) keysToRemove.push(k);
                    }
                    keysToRemove.forEach(k => window.localStorage.removeItem(k));
                    window.localStorage.setItem(key, value);
                    console.log(`원문 캐시 ${keysToRemove.length}건 삭제 후 LocalStorage 저장 완료.`);
                } catch (retryErr) {
                    console.error('캐시 삭제 후에도 LocalStorage 저장 실패:', retryErr);
                    if (!_quotaWarned) {
                        _quotaWarned = true;
                        try { showSaveToast('⚠ 저장 공간이 부족합니다. 사용하지 않는 파일을 초기화하거나 DB 파일 동기화를 사용하세요.'); } catch {}
                    }
                }
            } else {
                console.error('LocalStorage 저장 중 오류:', e);
            }
        }
    }

    // 의도적 리셋 — 진행률을 0으로 명시적 후퇴 (DB 후퇴 방지 가드를 우회)
    // 리셋 시각(typing_reset_*)을 함께 남겨, 진행 번호가 더 높은 다른 PC도 이 리셋을 받아들이게 한다
    function safeResetProgress(key) {
        try { window.localStorage.setItem(key, '0'); } catch (e) { console.warn('진행률 리셋 저장 실패', e); }
        try { ProgressDB.resetProgress(key, 0); } catch {}
        safeSetItem(key.replace(/^typing_progress_/, 'typing_reset_'), String(Date.now()));
    }

    // 손상된 진행 데이터(JSON) 복원 — 파싱 실패 시 덮어쓰기 전에 백업 보존 + 사용자 통지 (영구 손실 방지)
    function restoreObj(key) {
        const raw = localStorage.getItem(key);
        if (raw == null || raw === '') return {};
        try {
            const obj = JSON.parse(raw);
            return (obj && typeof obj === 'object') ? obj : {};
        } catch (e) {
            try { localStorage.setItem(key + '_corrupt', raw); } catch {}
            console.error(`[필사타자] 손상된 진행 데이터 감지(${key}). 백업(${key}_corrupt) 후 초기화합니다.`, e);
            if (!_corruptWarned) {
                _corruptWarned = true;
                try { showSaveToast('⚠ 일부 입력 기록이 손상되어 복구용 백업을 만들었습니다.'); } catch {}
            }
            return {};
        }
    }

    // 손상된 배열형 데이터(완료일자·세션이력) 복원 — 파싱 실패 시 백업 보존 후 [] 반환 (영구 손실 방지)
    function restoreArr(key) {
        const raw = localStorage.getItem(key);
        if (raw == null || raw === '') return [];
        try {
            const arr = JSON.parse(raw);
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            try { localStorage.setItem(key + '_corrupt', raw); } catch {}
            console.error(`[필사타자] 손상된 기록 감지(${key}). 백업(${key}_corrupt) 후 초기화합니다.`, e);
            if (!_corruptWarned) {
                _corruptWarned = true;
                try { showSaveToast('⚠ 일부 기록이 손상되어 복구용 백업을 만들었습니다.'); } catch {}
            }
            return [];
        }
    }

    // 마지막으로 열었을 때 기록된 총 문장 수 (typing_total_*) — 목록의 % 계산용. 없으면 0.
    function getStoredTotal(resultsKey){
        if(!resultsKey) return 0;
        const n=parseInt(localStorage.getItem(resultsKey.replace('typing_results_','typing_total_'))||'0',10);
        return isNaN(n)?0:n;
    }

    // 이 파일의 누적 완독 횟수 (typing_count_*) — 저장소가 단일 진실 원천
    function getCompletionCount(){
        if(!currentResultsKey) return 0;
        const n=parseInt(localStorage.getItem(currentResultsKey.replace('typing_results_','typing_count_'))||'0',10);
        return isNaN(n)?0:n;
    }

    function saveCompletion(){
        const ck=currentResultsKey.replace('typing_results_','typing_count_');
        const dk=currentResultsKey.replace('typing_results_','typing_dates_');
        const cnt=parseInt(localStorage.getItem(ck)||'0',10)+1;
        safeSetItem(ck,cnt);
        let dates=restoreArr(dk);  // 손상 시 백업 보존 (완료일자 영구 손실 방지)
        const now=new Date();
        dates.push(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`);
        safeSetItem(dk,JSON.stringify(dates));

        // 완독 즉시 진행 기록 초기화 — 다시 열면 처음부터 시작한다.
        // 누적 횟수(typing_count_)·완료일자(typing_dates_)는 남기므로 달성 이력은 보존된다.
        // 화면의 currentIndex/inputResults는 그대로 둔다 — [← 이전]으로 방금 친 내용을 되돌아볼 수 있어야 하고,
        // finishPractice()가 isPracticeActive=false로 만들어 자동 저장이 되살아나지 않는다.
        safeResetProgress(currentFileKey);
        localStorage.removeItem(currentResultsKey);localStorage.removeItem(currentSpeedsKey);
        ProgressDB.remove(currentResultsKey);ProgressDB.remove(currentSpeedsKey);

        for(const sub in dynamicGroups){const f=dynamicGroups[sub].find(f=>f.key===currentFileKey);if(f){f.currentIndex=0;f.completionCount=cnt;f.completionDates=dates;break;}}

        // Phase 4: 세션 이력 저장 — 이 세션이 몇 번째 완독으로 끝났는지 함께 기록
        saveSession(cnt);
        updateStats();   // 상단바 누적 횟수 갱신
        return cnt;
    }

    // Phase 4: 세션 레코드 저장 (append-only — 한 번 기록된 세션은 불변)
    // 호출 시점: 파일 완독 / 파일 전환 / 페이지 이탈
    // 대시보드 열기는 세션을 저장하지 않음 (실시간 표시만)
    // completedNo: 이 세션이 완독으로 끝났을 때의 누적 완독 회차 (미완료 이탈이면 undefined)
    function saveSession(completedNo){
        try{
            if(!startTime || currentIndex <= 0) return;
            // 실제로 친 시간이 1초 미만(붙여넣기만 했거나 새로고침 직전 한 줄)이면 기록하지 않는다 —
            // 0초 세션이 '누적 완료 세션'·평균 정확도에 섞여 통계를 흐린다
            if(activeTypingMs < SESSION_MIN_MS) return;
            const fname=(currentFileNameEl?.textContent)||'(파일)';
            // 실입력 시간 기준 (자리비움 제외)
            const activeMin = activeTypingMs/60000;
            const avgSpeed = (totalTypedChars>0 && activeMin>0) ? Math.floor(correctChars/activeMin) : 0;
            const accuracy = totalTypedChars>0 ? +(correctChars/totalTypedChars*100).toFixed(1) : 0;
            const peak = Math.max(0, ...Object.values(speedResults).map(Number).filter(n=>!isNaN(n)));
            const rec={
                date: new Date().toISOString(),
                file: fname,
                sentences: currentIndex,
                avgSpeed, peakSpeed:peak, accuracy,
                durationSec: Math.round(activeMin*60), // 실입력 시간(초)
                completedNo: completedNo||undefined,   // 완독으로 끝난 세션만 기록
            };
            let arr=restoreArr('typing_sessions');  // 손상 시 백업 보존 (세션 이력 영구 손실 방지)
            arr.push(rec);  // append-only: 기존 기록 절대 수정 안 함
            if(arr.length>500) arr=arr.slice(-500);
            safeSetItem('typing_sessions',JSON.stringify(arr));
        }catch(e){ console.warn('세션 저장 실패',e); }
    }

    // 현재 진행 중인 세션의 실시간 스냅샷 (저장 안 함 — 대시보드 표시 전용)
    function getLiveSessionEntry(){
        if(!isPracticeActive || !startTime || currentIndex <= 0 || activeTypingMs < SESSION_MIN_MS) return null;
        const fname=(currentFileNameEl?.textContent)||'(파일)';
        const activeMin = activeTypingMs/60000;
        const avgSpeed = (totalTypedChars>0 && activeMin>0) ? Math.floor(correctChars/activeMin) : 0;
        const accuracy = totalTypedChars>0 ? +(correctChars/totalTypedChars*100).toFixed(1) : 0;
        const peak = Math.max(0, ...Object.values(speedResults).map(Number).filter(n=>!isNaN(n)));
        return {
            date: new Date().toISOString(),
            file: fname,
            sentences: currentIndex,
            avgSpeed, peakSpeed:peak, accuracy,
            durationSec: Math.round(activeMin*60),
            isLive: true,
        };
    }

    function finishPractice(cnt){
        isPracticeActive=false;
        if (saveProgressBtn) saveProgressBtn.style.display = 'none';
        // 현재 페이지 유지 — 하단 배너로 완료 알림 + 다음 파일 이어가기
        showCompletionBanner(findNextFile(), cnt);
    }

    // 완독 배너 — 다음 파일이 있으면 '다음 파일 →' 버튼 제공 (끊임없이 이어서 필사)
    function showCompletionBanner(next, cnt){
        document.getElementById('completionBanner')?.remove();
        const banner=document.createElement('div');
        banner.id='completionBanner';
        banner.className='completion-banner';

        const msg=document.createElement('span');
        msg.className='completion-msg';
        msg.textContent = cnt>0
            ? `✅ 완독 완료! 누적 ${cnt}회 달성 — 진행률을 초기화했습니다`
            : '✅ 완독 완료! 수고하셨습니다';
        banner.appendChild(msg);

        if(next){
            const btn=document.createElement('button');
            btn.className='completion-next-btn';
            btn.textContent=`다음 파일: ${next.displayName} →`;
            btn.title='이 파일로 이어서 필사합니다';
            btn.addEventListener('click',()=>{ banner.remove(); loadDynamicBook(next); });
            banner.appendChild(btn);
        }

        const close=document.createElement('button');
        close.className='completion-close';
        close.textContent='✕';
        close.title='닫기';
        close.addEventListener('click',()=>banner.remove());
        banner.appendChild(close);

        document.body.appendChild(banner);
        // 다음 파일이 없으면(마지막 파일) 5초 후 자동 사라짐
        if(!next){
            setTimeout(()=>{
                banner.style.transition='opacity 0.4s ease';
                banner.style.opacity='0';
                setTimeout(()=>banner.remove(), 400);
            }, 5000);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  통계
    // ═══════════════════════════════════════════════════════════

    function calculateAccuracy(target,input){
        if(!target||!input)return 0;
        const nt=target.normalize('NFC'),ni=input.normalize('NFC');
        let hits=0;
        for(let i=0;i<Math.min(nt.length,ni.length);i++)if(nt[i]===ni[i])hits++;
        return(hits/Math.max(nt.length,ni.length))*100;
    }

    function getKeystrokeCount(text){
        if(!text)return 0;
        const cV=new Set(['와','왜','외','워','웨','위','의'].map(c=>c.normalize('NFD')[1]));
        const cB=new Set(['삯','앉','않','닭','앎','밟','핥','읊','잃','값'].map(c=>c.normalize('NFD')[2]));
        let n=0;for(const ch of text.normalize('NFD'))n+=(cV.has(ch)||cB.has(ch))?2:1;return n;
    }

    function updateStats(){
        const total=sentences.length;
        // 총 문장 수 기록 — 목록에서 아직 열지 않은 파일의 진행률(%)을 계산하는 유일한 근거.
        // 값이 바뀔 때만 쓴다 (updateStats는 문장마다 호출된다).
        if(currentResultsKey && total){
            const tk=currentResultsKey.replace('typing_results_','typing_total_');
            if(localStorage.getItem(tk)!==String(total)) safeSetItem(tk,total);
        }
        const di=Math.min(currentIndex,Math.max(0,total-1));
        const page=total===0?0:Math.floor(di/sentencesPerPage)+1;
        const pages=Math.ceil(total/sentencesPerPage)||0;
        const pct=total===0?0:Math.min(100,(currentIndex/total)*100).toFixed(1);
        if(progressEl)progressEl.textContent=`${pct}%`;
        if(progressBar)progressBar.style.width=`${pct}%`;
        if(pageInfoEl)pageInfoEl.textContent=total?`${page} / ${pages}`:'';
        const acc=totalTypedChars>0?(correctChars/totalTypedChars*100).toFixed(1):null;
        if(accuracyEl)accuracyEl.textContent=acc?`정확도 ${acc}%`:'정확도 -';
        let spd=0;
        if(activeTypingMs>0&&totalTypedChars>0){const mins=activeTypingMs/60000;spd=correctChars/mins;}
        if(speedEl)speedEl.textContent=`${Math.floor(spd)} 타/분`;
        const cyc=getCompletionCount();
        if(cycleCountEl){
            cycleCountEl.textContent=`🏆 누적 ${cyc}회 달성`;
            cycleCountEl.style.display=cyc>0?'':'none';
            if(cycleDividerEl)cycleDividerEl.style.display=cyc>0?'':'none';
        }
    }

    function updatePaginationButtons(){
        if(!isPracticeActive||!sentences.length){prevBtn.disabled=true;nextBtn.disabled=true;return;}
        const rows=practiceArea.querySelectorAll('.row');
        const lastShown=rows.length?parseInt(rows[rows.length-1].dataset.index,10):pageStart;
        prevBtn.disabled=pageStart<=0;
        nextBtn.disabled=lastShown>=sentences.length-1;
    }

    // ═══════════════════════════════════════════════════════════
    //  뷰 모드 전환
    // ═══════════════════════════════════════════════════════════

    // ── 재분절 시 입력 기록 재매핑용 헬퍼 ─────────────────────
    //  본문 내용은 유일하지 않다 — 시편 후렴("할렐루야!", "셀라", "그분의 사랑 끝이 없다.")은
    //  한 파일에 수십 번 반복된다(시가서 표준본 기준 중복 문장 132종).
    //  내용을 Map 키로 쓰면 마지막 값이 앞의 값을 덮어쓰고, 그 하나가 모든 반복 구절에
    //  복사돼 '치지도 않은 구절이 입력 완료로 표시되는' 현상이 생긴다.
    //  → 같은 문장은 '등장 순번'으로 짝짓는다. 필사는 선형 진행이므로 옛 n번째 = 새 n번째.
    function occurrenceMap(arr,keyOf){
        const m=new Map();
        arr.forEach((v,i)=>{
            const k=keyOf(v);
            if(!m.has(k)) m.set(k,[]);
            m.get(k).push(i);
        });
        return m;
    }
    function pairByOccurrence(arr,keyOf,occ,assign){
        const rank=new Map();
        arr.forEach((v,i)=>{
            const k=keyOf(v);
            const n=rank.get(k)||0;
            rank.set(k,n+1);
            const list=occ.get(k);
            if(list&&list[n]!==undefined) assign(i,list[n]);
        });
    }

    // 재분절 후 입력 기록 이전 — 블럭이 합쳐지거나 나뉜 경우 (같은 내용 블럭은 호출 전에 이미 짝지어져 있다)
    // 예전엔 새 문장마다 옛 문장 전체를, 옛 완료 문장마다 새 문장 전체를 훑어
    // 블럭 수만 개 파일에서 수억 번 반복해 탭이 멈췄다 → 내용→위치 표로 바로 찾는다.
    function remapJoinSplit(oldS, oldR, newS, res){
        const nfc=newS.map(s=>s.normalize('NFC'));
        const maxNew=nfc.reduce((a,s)=>Math.max(a,s.length),0);
        const byText=new Map();   // 새 문장 내용 → 위치 목록 (앞에서부터)
        nfc.forEach((s,i)=>{ if(!byText.has(s)) byText.set(s,[]); byText.get(s).push(i); });

        // Case 2: 청크 합쳐진 경우 (양면→단면)
        // 연속된 '완료' 옛 청크들의 합이 아직 기록 없는 새 문장과 일치하면 합쳐서 보존
        for(let start=0;start<oldS.length-1;start++){
            if(oldR[start]===undefined) continue;
            let combined=oldS[start];
            for(let end=start+1;end<oldS.length&&oldR[end]!==undefined;end++){
                combined+=' '+oldS[end];
                if(combined.length>maxNew+2) break;
                const ni=(byText.get(combined.normalize('NFC'))||[]).find(i=>res[i]===undefined);
                if(ni!==undefined){
                    const parts=[];
                    for(let k=start;k<=end;k++) parts.push(oldR[k]||oldS[k]);
                    res[ni]=parts.join(' ');
                    break;
                }
            }
        }

        // Case 3: 문장 분할된 경우 (단면→양면)
        // 이전의 긴 완료 문장이 연속된 새 청크들의 합과 일치하면 각 청크 완료 처리.
        // 첫 청크는 옛 문장의 '띄어쓰기 경계까지의 앞부분'이므로 그 앞부분들로 시작 후보를 찾는다.
        oldS.forEach((oldSent,oi)=>{
            if(oldR[oi]===undefined) return;
            const oldNorm=oldSent.normalize('NFC');
            const starts=[];
            for(let p=oldNorm.indexOf(' ');;p=oldNorm.indexOf(' ',p+1)){
                const hit=byText.get(p<0 ? oldNorm : oldNorm.slice(0,p));
                if(hit) starts.push(...hit);
                if(p<0) break;
            }
            starts.sort((a,b)=>a-b);
            for(const start of starts){
                let combined=newS[start];
                for(let end=start;end<newS.length;end++){
                    if(combined.normalize('NFC')===oldNorm){
                        let pos=0;
                        for(let k=start;k<=end;k++){
                            if(res[k]===undefined){
                                const extracted=(oldR[oi]||oldSent).substring(pos,pos+newS[k].length).trim();
                                if(extracted) res[k]=extracted;
                            }
                            pos+=newS[k].length+1;
                        }
                        return;
                    }
                    if(combined.length>oldNorm.length+2) break;
                    if(end+1<newS.length) combined+=' '+newS[end+1];
                }
            }
        });
    }

    function switchViewMode(newMode){
        viewMode=newMode;maxLineLength=newMode==='double'?40:80;
        applyAdaptiveLayout();  // Phase 2: 고정값 대신 화면 기반 그룹 수
        safeSetItem('typing_view_mode',viewMode);
        if(modeToggleBtn)modeToggleBtn.textContent=viewMode==='double'?'단면 보기':'양면 보기';
        practiceArea.classList.toggle('single-page',viewMode==='single');
        if(Object.keys(dynamicGroups).length>0)resegmentAllFiles(newMode);
        if(isPracticeActive&&rawFileContent){
            // 전환 전 상태 저장
            const oldSentences=[...sentences];
            const oldResults={...inputResults};
            const charOffset=oldSentences.slice(0,currentIndex).reduce((s,t)=>s+t.length+1,0);

            // 현재 입력 중인 내용도 보존
            const curInp=document.getElementById(`input-${currentIndex}`);
            if(curInp&&!curInp.disabled&&curInp.value){
                keepPartial(curInp.value,currentIndex);
            }

            // 새 분절로 재파싱
            applyParsed(currentNorm ? parseNormalizedEntry(currentNorm,maxLineLength,rawFileContent) : parseContentToUnits(rawFileContent,maxLineLength,srcTypeFor(currentFileKey)));
        applyCorrectionsToParsed();
            currentIndex=getIndexFromOffset(sentences,charOffset);
            // 재분절로 인덱스가 바뀌었다 — 보관분의 주인을 새 위치로 옮긴다
            if(activeSentencePartialText) activeSentencePartialIndex=currentIndex;

            // 완료된 입력 결과 재매핑
            inputResults={};
            speedResults={};

            // Case 1: 동일 내용 문장 직접 매핑
            // 같은 문장이 여러 번 나오면(시편 "할렐루야!"·"셀라"·후렴구) 내용만으로는
            // 구분되지 않는다 → 등장 순번(n번째 ↔ n번째)으로 짝지어야 한다.
            // 내용만 키로 쓰면 한 번 친 후렴이 나머지 전부를 '입력 완료'로 만든다.
            const oldOcc=occurrenceMap(oldSentences,s=>s.normalize('NFC'));
            pairByOccurrence(sentences,s=>s.normalize('NFC'),oldOcc,(ni,oi)=>{
                if(oldResults[oi]!==undefined) inputResults[ni]=oldResults[oi];
            });

            // Case 2·3: 블럭이 합쳐지거나(양면→단면) 나뉜 경우(단면→양면)
            remapJoinSplit(oldSentences,oldResults,sentences,inputResults);

            if(currentFileKey){
                // 재분절로 번호가 줄 수 있다 — DB 파일의 진행률 후퇴 가드를 우회해 새 번호로 확정
                safeResetProgress(currentFileKey);
                safeSetItem(currentFileKey,currentIndex);
                safeSetItem(currentResultsKey,JSON.stringify(inputResults));
                localStorage.removeItem(currentSpeedsKey);ProgressDB.remove(currentSpeedsKey);   // 옛 번호 기준 속도는 DB에서도 지운다
            }
            practiceArea.innerHTML='';
            renderRows();updateStats();updatePaginationButtons();
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  현재 파일 재파싱 (구분기호 설정 변경 시)
    // ═══════════════════════════════════════════════════════════

    // 라벨 제거 본문을 키로 입력 기록을 재매핑해 진행을 보존한다.
    function reparseAfterLabelModeChange(){
        const oldSentences=[...sentences];
        const oldResults={...inputResults};
        const oldSpeeds={...speedResults};

        // 입력 중이던 내용 보존 — 참조는 입력 대상이 아니므로 앞의 장절 타이핑분은 떼어낸다
        const curInp=document.getElementById(`input-${currentIndex}`);
        if(curInp&&!curInp.disabled&&curInp.value){
            let kept=curInp.value;
            const pm=extractLabel(kept);
            if(pm)kept=pm.body;
            keepPartial(kept,currentIndex);
        }

        applyParsed(currentNorm ? parseNormalizedEntry(currentNorm,maxLineLength,rawFileContent) : parseContentToUnits(rawFileContent,maxLineLength,srcTypeFor(currentFileKey)));
        applyCorrectionsToParsed();

        // 라벨(앞)·성경인용(앞뒤)을 제거한 순수 본문 — 방식 전환 시 기록 매칭 키
        const coreKey=s=>{
            let t=s;
            const bh=t.match(BIBLE_CITE_HEAD_RE); if(bh) t=t.slice(bh[0].length);
            const m=extractLabel(t); if(m) t=m.body;
            const bm=t.match(BIBLE_CITE_RE); if(bm) t=t.slice(0,bm.index);
            return t.normalize('NFC').trim();
        };
        // 반복 후렴(시편 "할렐루야!"·"셀라" 등)은 coreKey가 같으므로 등장 순번으로 짝짓는다.
        // 특히 label 모드는 절번호까지 떼어내므로 서로 다른 절이 같은 키가 되기 쉽다.
        const oldHits=oldSentences.map((s,i)=>{
            if(oldResults[i]===undefined)return undefined;
            let r=oldResults[i];
            const m=extractLabel(s);
            // full→label: 입력 기록에 포함된 장절 타이핑분 제거
            if(m&&r)r=r.replace(new RegExp('^\\s*'+escapeRegExp(m.label)+'\\s*'),'');
            // full→label: 입력 기록 앞·끝의 성경인용 타이핑분 제거
            const bh=r.match(BIBLE_CITE_HEAD_RE); if(bh) r=r.slice(bh[0].length).trimStart();
            const bm=r.match(BIBLE_CITE_RE); if(bm) r=r.slice(0,bm.index).trimEnd();
            return {r,spd:oldSpeeds[i]};
        });
        const oldOcc=occurrenceMap(oldSentences,coreKey);
        inputResults={};speedResults={};
        pairByOccurrence(sentences,coreKey,oldOcc,(i,oi)=>{
            const hit=oldHits[oi];
            if(hit===undefined)return;
            inputResults[i]=hit.r;
            if(hit.spd!==undefined)speedResults[i]=hit.spd;
        });

        // 진행 위치: 첫 미완료 문장 (선형 진행이므로 재개 지점과 일치)
        let ni=0;
        while(ni<sentences.length&&inputResults[ni]!==undefined)ni++;
        currentIndex=ni;
        // 재파싱으로 인덱스가 바뀌었다 — 보관분의 주인을 새 위치로 옮긴다
        if(activeSentencePartialText) activeSentencePartialIndex=currentIndex;

        if(currentFileKey){
            safeResetProgress(currentFileKey);   // 재파싱으로 번호가 줄 수 있다 — DB 후퇴 가드 우회
            safeSetItem(currentFileKey,currentIndex);
            safeSetItem(currentResultsKey,JSON.stringify(inputResults));
            safeSetItem(currentSpeedsKey,JSON.stringify(speedResults));
        }
        practiceArea.innerHTML='';
        practiceArea.scrollTop=0;
        currentSentenceStartTime=null;
        renderRows();updateStats();updatePaginationButtons();
    }

    function getIndexFromOffset(arr,offset){
        let cur=0;for(let i=0;i<arr.length;i++){if(cur+arr[i].length>=offset)return i;cur+=arr[i].length+1;}
        return Math.max(0,arr.length-1);
    }

    // ═══════════════════════════════════════════════════════════
    //  분절 규칙 버전 이전 — 진행 기록 보존
    //  파일별 typing_segv_* 가 SEG_VERSION 보다 낮으면, 같은 원문을 그 파일의 옛 규칙(v1·v2…)으로 다시 나눠
    //  옛 블럭 ↔ 새 블럭을 '공백 뺀 글자 위치'로 맞춘 뒤 입력 기록·속도·진행 위치를 옮긴다.
    //  newSentences 는 교정 레이어를 덧입히기 전의 배열이어야 한다(옛 블럭도 교정 전 원문).
    // ═══════════════════════════════════════════════════════════
    // 문자열 r 에서 '공백 뺀 글자 위치' [a, b) 구간을 공백 포함 원래 모양으로 잘라낸다
    function cutByKey(r, a, b){
        let out='', k=0;
        for(let i=0;i<r.length;i++){
            const ch=r[i];
            if(/\s/.test(ch)){ if(k>a && k<b) out+=ch; continue; }
            if(k>=a && k<b) out+=ch;
            k++;
        }
        return out.trim();
    }
    function migrateSegmentation(fileKey, resultsKey, speedsKey, norm, raw, newSentences){
        if(!fileKey) return;
        const vk='typing_segv_'+fileIdOf(fileKey);
        const v=parseInt(localStorage.getItem(vk)||ProgressDB.getFromMem(vk)||'1',10)||1;
        if(v>=SEG_VERSION) return;
        const progRaw=localStorage.getItem(fileKey)||ProgressDB.getFromMem(fileKey);
        const oldRes=restoreObj(resultsKey);
        if(progRaw!=null || Object.keys(oldRes).length){
            let oldS;
            segRules=v;   // 옛 규칙으로 옛 블럭을 재현
            try{ oldS=(norm ? parseNormalizedEntry(norm,maxLineLength,raw) : parseContentToUnits(raw,maxLineLength,srcTypeFor(fileKey))).sentences; }
            finally{ segRules=SEG_VERSION; }
            const oldSpd=restoreObj(speedsKey);
            const key=s=>s.replace(/\s+/g,'').normalize('NFC');
            // 옛 블럭을 한 줄 글자열로 이어 붙이고 각 블럭의 [시작, 끝) 위치를 기록
            let stream=''; const st=[], en=[];
            for(const s of oldS){ st.push(stream.length); stream+=key(s); en.push(stream.length); }
            const res={}, spd={}, newEnd=[];
            let ptr=0, oi=0;
            newSentences.forEach((s,ni)=>{
                const k=key(s);
                let pos=k ? stream.indexOf(k,ptr) : -1, end=pos+k.length, loose=false;
                if(pos<0 && k.length>=8){
                    // 통째로 못 찾으면 앞머리·끝부분으로 위치를 잡는다 — 블럭 중간에서 글자가 빠진 경우
                    // (v1 은 "…희망한다. ―알버트 아인슈타인" 처럼 출처가 본문에 남았고, v3 는 출처를 빼고 다음 줄을 붙인다)
                    const n=Math.min(12, Math.floor(k.length/2));
                    const p1=stream.indexOf(k.slice(0,n),ptr);
                    const p2=p1<0 ? -1 : stream.indexOf(k.slice(-n),p1+n);
                    if(p2>=0 && p2+n-p1 <= k.length*2){ pos=p1; end=p2+n; loose=true; }   // 너무 먼 곳은 다른 블럭
                }
                if(pos<0){ newEnd.push(-1); return; }   // 끝내 못 찾음 — 미완료, 진행 위치도 여기서 멈춘다
                ptr=end; newEnd.push(end);
                while(oi<oldS.length && en[oi]<=pos) oi++;
                const cov=[]; for(let j=oi;j<oldS.length&&st[j]<end;j++) cov.push(j);
                if(!cov.length || cov.some(j=>oldRes[j]===undefined)) return;   // 덮는 옛 블럭이 모두 완료여야 완료
                if(loose){
                    // 글자가 빠진 블럭 — 덮은 옛 블럭을 모두 정확히 쳤으면 새 원문으로, 아니면 친 내용을 그대로 이어 붙인다(오타 표시 유지)
                    res[ni]=cov.every(j=>samePlain(oldRes[j],oldS[j])) ? s : cov.map(j=>oldRes[j]).join(' ');
                    return;
                }
                if(cov.length===1 && st[cov[0]]===pos && en[cov[0]]===end){
                    res[ni]=oldRes[cov[0]];
                    if(oldSpd[cov[0]]!==undefined) spd[ni]=oldSpd[cov[0]];
                    return;
                }
                // 경계가 어긋난 경우(나뉨·합쳐짐·걸침) — 옛 블럭마다 새 블럭과 겹치는 구간의 입력만 잘라 이어 붙인다
                const parts=cov.map(j=>{
                    const r=oldRes[j], L=(en[j]-st[j])||1, rk=key(r).length;
                    const a=Math.max(pos,st[j])-st[j], b=Math.min(end,en[j])-st[j];
                    if(a===0 && b===L) return r;
                    return cutByKey(r, Math.round(a*rk/L), Math.round(b*rk/L));
                });
                res[ni]=parts.filter(Boolean).join(' ')||s;
            });
            // 진행 위치: 옛 진행 위치의 글자 위치를 새 블럭 번호로 환산
            const oldIdx=parseInt(progRaw,10);
            let newIdx=0;
            if(!isNaN(oldIdx)){
                const off=oldIdx>=oldS.length ? stream.length : st[Math.max(0,oldIdx)];
                // 못 찾은 블럭(newEnd -1)에서 멈춘다 — 치지 않은 블럭을 건너뛰어 완료로 넘기지 않도록
                while(newIdx<newSentences.length && newEnd[newIdx]>=0 && newEnd[newIdx]<=off) newIdx++;
                if(oldIdx>=oldS.length){
                    // 완독 파일은 완독 그대로 — 옛 블럭을 모두 쳤으므로 대응을 못 찾은 새 블럭도 완료로 둔다
                    newIdx=newSentences.length;
                    newSentences.forEach((t,i)=>{ if(res[i]===undefined) res[i]=t; });
                }
            }
            // DB 파일의 진행률 후퇴 가드를 우회해 새 번호로 확정 (블럭이 합쳐지면 번호가 줄어든다)
            safeResetProgress(fileKey);
            if(newIdx>0) safeSetItem(fileKey,newIdx);
            safeSetItem(resultsKey,JSON.stringify(res));
            safeSetItem(speedsKey,JSON.stringify(spd));
            console.info(`[필사타자] 분절 규칙 v${v}→v${SEG_VERSION} 이전: ${fileIdOf(fileKey)} 블럭 ${oldS.length}→${newSentences.length}, 진행 ${isNaN(oldIdx)?'-':oldIdx}→${newIdx}`);
        }
        safeSetItem(vk,String(SEG_VERSION));
    }

    // 목록에서 파싱한 파일의 진행 기록 이전 — 파일을 열기 전에도 목록의 %·장절 표시가 새 번호 기준이 되게 한다.
    // 교정 레이어를 덧입히기 전의 fo.sentences 여야 한다(목록 파싱 직후 호출). 원문이 없으면 건너뛴다.
    function migrateFo(fo){
        if(!fo.sentences || !fo.sentences.length) return;
        migrateSegmentation(fo.key, fo.resultsKey, fo.resultsKey.replace('typing_results_','typing_speeds_'),
                            fo.norm||null, fo.rawContent||'', fo.sentences);
    }

    function resegmentAllFiles(newMode){
        const newMax=newMode==='double'?40:80;
        for(const sub in dynamicGroups)for(const fo of dynamicGroups[sub]){
            if(!fo.rawContent)continue;
            const p=fo.norm ? parseNormalizedEntry(fo.norm,newMax,fo.rawContent) : parseContentToUnits(fo.rawContent,newMax,srcTypeFor(fo.key));
            Object.assign(fo,{sentences:p.sentences,sentenceHeadings:p.sentenceHeadings,sentenceBreaks:p.sentenceBreaks,sentenceContinuation:p.sentenceContinuation,sentenceContinues:p.sentenceContinues,sentenceLabels:p.sentenceLabels,sentenceSources:p.sentenceSources});
            if(fo.key===currentFileKey) applyCorrectionsTo(fo.sentences);   // 현재 파일이면 교정 유지
            fo.currentIndex=clampIndex(localStorage.getItem(fo.key)||ProgressDB.getFromMem(fo.key),fo.sentences.length);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  폴더 목록 / 모달
    // ═══════════════════════════════════════════════════════════

    directoryInput.addEventListener('change',async(e)=>{
        const files=Array.from(e.target.files);if(!files.length)return;
        const rootName=files[0]?.webkitRelativePath?.split('/')[0]||'폴더 목록';
        // 작업폴더 자신을 고른 경우: 목록만 새로고침한다.
        // 이 경로는 파일을 정제해 작업폴더에 다시 쓰므로, 그대로 두면 사용자가 넣어둔
        // 원본이 정제본으로 덮어써지고 하위 폴더 구조도 최상위로 뭉개진다.
        if(WorkspaceFS.connected() && rootName===WorkspaceFS.name()){
            directoryInput.value='';
            await openWorkspaceLibrary('📁 작업폴더의 파일은 원본 그대로 표시합니다');
            return;
        }
        currentParentFolderName=rootName;
        const groups={};
        const allowedExt=/\.(txt|md|markdown|docx|pdf|hwpx)$/i;
        for(const file of files){
            if(!allowedExt.test(file.name)||file.name.startsWith('.'))continue;
            const parts=file.webkitRelativePath.split('/');
            const sub=parts.length>2?parts[1]:'기본';
            if(!groups[sub])groups[sub]=[];groups[sub].push(file);
        }
        for(const sub in groups)groups[sub].sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
        dynamicGroups={};
        const enc=encodingSelect.value,tasks=[];
        const totalFiles=Object.values(groups).reduce((s,a)=>s+a.length,0);
        if(totalFiles>0) showLoading(`폴더에서 ${totalFiles}개 파일을 불러오는 중…`);
        for(const sub in groups){
            dynamicGroups[sub]=[];
            for(const file of groups[sub]){
                // 키: 폴더 내 상대경로(루트폴더 제외) 사용 — 파일 내용 수정 후에도 기록 유지
                const relPath=(file.webkitRelativePath||file.name).split('/').slice(1).join('/')||file.name;
                const relDir=relPath.split('/').slice(0,-1).join('/');
                const fo={file,relDir,sentences:[],sentenceHeadings:{},sentenceBreaks:new Set(),sentenceContinuation:new Set(),sentenceContinues:new Set(),sentenceLabels:{},sentenceSources:{},currentIndex:0,key:`typing_progress_${relPath}`,resultsKey:`typing_results_${relPath}`,displayName:file.name.replace(/\.[^.]+$/,''),rawContent:'',completionCount:0,completionDates:[]};
                dynamicGroups[sub].push(fo);
                tasks.push((async()=>{
                    try{
                        const ext=(file.name.split('.').pop()||'').toLowerCase();
                        let raw;
                        if(ext==='txt'){ raw=await readFileAsText(file,enc); }
                        else { raw=await extractTextByFormat(file,ext); }
                        // 폴더 일괄 로드는 기본(general) 프리셋으로 자동 정제
                        fo.rawContent=cleanExtractedText(raw,ext,'general').text;
                        fo.norm=await getNormalizedEntry(fo.key,fo.rawContent);
                        const p=parseNormalizedEntry(fo.norm,maxLineLength,fo.rawContent);
                        Object.assign(fo,{sentences:p.sentences,sentenceHeadings:p.sentenceHeadings,sentenceBreaks:p.sentenceBreaks,sentenceContinuation:p.sentenceContinuation,sentenceContinues:p.sentenceContinues,sentenceLabels:p.sentenceLabels,sentenceSources:p.sentenceSources});
                        // 구 키 마이그레이션 (5종 전부)
                        const ck=fo.resultsKey.replace('typing_results_','typing_count_');
                        const dk=fo.resultsKey.replace('typing_results_','typing_dates_');
                        const sk=fo.resultsKey.replace('typing_results_','typing_speeds_');
                        [fo.key, fo.resultsKey, ck, dk, sk].forEach(migrateToNewKey);
                        const lsp=k=>localStorage.getItem(k)||ProgressDB.getFromMem(k);
                        migrateFo(fo);   // 목록 % 가 새 문장 번호 기준이 되도록 진행 기록을 미리 이전
                        fo.currentIndex=clampIndex(lsp(fo.key),fo.sentences.length);
                        const cc=parseInt(lsp(ck)||'0',10);
                        fo.completionCount=isNaN(cc)?0:cc;
                        try{fo.completionDates=JSON.parse(lsp(dk)||'[]');}catch{fo.completionDates=[];}
                    }catch(err){console.error(`Error: ${file.name}`,err);}
                })());
            }
        }
        await Promise.all(tasks);

        // 작업폴더 연결 시: 폴더 파일들을 작업폴더로 가져와(.txt 저장) 라이브러리에 누적하고
        // 이후에는 작업폴더 기준으로 목록을 표시한다 (다시 지정 없이 이어서 필사).
        if(WorkspaceFS.connected()){
            let saved=0;
            for(const sub in dynamicGroups)
                for(const fo of dynamicGroups[sub])
                    // 원래 하위 폴더 구조를 유지한다 — 최상위로 평평하게 저장하면 같은 이름 파일이 "이름 (2)"로 갈려
                    // 어느 폴더 것인지 알 수 없게 된다 (예: 성경/서문.txt · 명언/서문.txt)
                    if(fo.rawContent && await WorkspaceFS.writeText(fo.displayName, fo.rawContent, null, fo.relDir)) saved++;
            hideLoading();
            await loadWorkspaceIntoGroups();
            const wsubs=Object.keys(dynamicGroups).sort();currentActiveTab=wsubs[0]||'';
            renderDynamicTabs(wsubs);openBibleModal();directoryInput.value='';
            showSaveToast(`📁 작업폴더에 ${saved}개 파일을 추가했습니다`);
            return;
        }
        hideLoading();
        isWorkspaceMode=false;
        const mt=document.getElementById('modalTitle');if(mt)mt.textContent=currentParentFolderName;
        if(viewListBtn&&Object.keys(dynamicGroups).length>0)viewListBtn.style.display='inline-flex';

        // ── 세션 복원용 저장 (폴더 목록 모드) ─────────────────
        // 덮어쓰지 않고 기존 기록과 병합 (다중 PC 기록 누적)
        {
            // 기존 폴더 메타 불러오기 (없으면 빈 구조)
            let existingMeta=null;
            try{existingMeta=JSON.parse(localStorage.getItem('typing_folder_meta')||ProgressDB.getFromMem('typing_folder_meta')||'null');}catch{}
            const folderMeta=existingMeta||{parentName:currentParentFolderName,groups:{}};
            folderMeta.parentName=currentParentFolderName; // 최신 폴더명 업데이트

            for(const [sub,files] of Object.entries(dynamicGroups)){
                const newEntries=files.map(fo=>({displayName:fo.displayName,key:fo.key,resultsKey:fo.resultsKey}));
                if(!folderMeta.groups[sub]){
                    // 새 그룹: 그대로 추가
                    folderMeta.groups[sub]=newEntries;
                } else {
                    // 기존 그룹: key 기준 병합 (새 파일 추가, 기존 파일 업데이트)
                    const keyMap=new Map(folderMeta.groups[sub].map((f,i)=>[f.key,i]));
                    for(const nf of newEntries){
                        if(keyMap.has(nf.key)) folderMeta.groups[sub][keyMap.get(nf.key)]=nf;
                        else folderMeta.groups[sub].push(nf);
                    }
                }
                // 파일 콘텐츠: 기존 것 삭제 없이 새것만 추가/갱신
                files.forEach(fo=>{if(fo.rawContent)saveBulkContent('typing_folder_content_'+fo.key,fo.rawContent);});
            }
            safeSetItem('typing_folder_meta',JSON.stringify(folderMeta));
            safeSetItem('typing_last_mode','folder');
        }

        const subs=Object.keys(dynamicGroups).sort();currentActiveTab=subs[0]||'';
        renderDynamicTabs(subs);openBibleModal();directoryInput.value='';
    });

    const readFileAsText=(file,enc)=>new Promise((res,rej)=>{const r=new FileReader();r.onload=ev=>res(ev.target.result);r.onerror=rej;r.readAsText(file,enc);});

    function openBibleModal(){
        const mt=document.getElementById('modalTitle');
        if(mt)mt.textContent=currentParentFolderName||'폴더 목록';
        updateModalModeUI();
        bibleModal.style.display='flex';
        renderDynamicGrid();
    }

    // 목록 모달의 버튼·안내를 현재 모드(작업폴더 / 일반 폴더목록)에 맞춰 전환
    function updateModalModeUI(){
        const refreshBtn=document.getElementById('wsRefreshBtn');
        const changeBtn =document.getElementById('wsChangeBtn');
        const dirBtn    =document.getElementById('changeDirBtn');
        const hint      =document.getElementById('wsHint');
        const ws = isWorkspaceMode && WorkspaceFS.connected();
        if(refreshBtn) refreshBtn.style.display = ws?'':'none';
        if(changeBtn)  changeBtn.style.display  = ws?'':'none';
        if(dirBtn)     dirBtn.style.display     = ws?'none':'';
        if(hint){
            if(ws){
                hint.style.display='';
                hint.innerHTML =
                    `<span class="ws-hint-path">📂 ${escapeHtml(WorkspaceFS.name())} 폴더</span>` +
                    `<span class="ws-hint-desc">탐색기에서 이 폴더에 <b>.txt / .md</b> 파일을 넣거나 빼고 <b>[🔄 새로고침]</b>을 누르면 목록에 반영됩니다.</span>`;
            } else hint.style.display='none';
        }
    }
    const closeBibleModal=()=>bibleModal.style.display='none';

    listBtn.addEventListener('click',()=>directoryInput.click());
    viewListBtn?.addEventListener('click',()=>{if(!Object.keys(dynamicGroups).length)return;updateDynamicProgressCache();const subs=Object.keys(dynamicGroups).sort();if(!subs.includes(currentActiveTab))currentActiveTab=subs[0];renderDynamicTabs(subs);openBibleModal();});
    changeDirBtn?.addEventListener('click',()=>directoryInput.click());
    modalClose?.addEventListener('click',closeBibleModal);
    window.addEventListener('click',e=>{if(e.target===bibleModal)closeBibleModal();});

    function updateDynamicProgressCache(){
        for(const sub in dynamicGroups)for(const fo of dynamicGroups[sub]){
            const ls=k=>localStorage.getItem(k)||ProgressDB.getFromMem(k);
            fo.currentIndex=clampIndex(ls(fo.key),fo.sentences.length);
            const ck=fo.resultsKey.replace('typing_results_','typing_count_');
            const dk=fo.resultsKey.replace('typing_results_','typing_dates_');
            const cc=parseInt(ls(ck)||'0',10);
            fo.completionCount=isNaN(cc)?0:cc;
            try{fo.completionDates=JSON.parse(ls(dk)||'[]');}catch{fo.completionDates=[];}
        }
    }

    function renderDynamicTabs(subs){
        const tabs=document.querySelector('.modal-tabs');if(!tabs)return;
        tabs.innerHTML='';if(subs.length<=1){tabs.style.display='none';return;}tabs.style.display='flex';
        subs.forEach(sub=>{
            const btn=document.createElement('button');
            btn.className='tab-btn'+(sub===currentActiveTab?' active':'');btn.textContent=sub;
            btn.addEventListener('click',()=>{currentActiveTab=sub;tabs.querySelectorAll('.tab-btn').forEach(b=>b.classList.toggle('active',b.textContent===sub));renderDynamicGrid();});
            tabs.appendChild(btn);
        });
    }

    // 목록 항목의 원본 확장자 (파일객체 → 작업폴더 경로 → 진행률 키 순으로 탐색)
    function fileExtOf(fo){
        const src = fo.fileName || fo.file?.name || fo.filePath || fo.key || '';
        const m = String(src).match(/\.([a-z0-9]{1,8})$/i);
        return m ? m[1].toLowerCase() : '';
    }

    function renderDynamicGrid(){
        if(!bibleGrid)return;bibleGrid.innerHTML='';
        const list=dynamicGroups[currentActiveTab]||[];
        // 작업폴더가 비었을 때: 파일 넣는 방법 안내
        if(!list.length && isWorkspaceMode && WorkspaceFS.connected()){
            const empty=document.createElement('div');
            empty.className='ws-empty';
            empty.innerHTML=`<div class="ws-empty-icon">📂</div>`+
                `<p class="ws-empty-text">아직 텍스트 파일이 없습니다</p>`+
                `<p class="ws-empty-hint">탐색기에서 <b>${escapeHtml(WorkspaceFS.name())}</b> 폴더에 <b>.txt / .md</b> 파일을 넣고<br><b>[🔄 새로고침]</b>을 누르세요.</p>`;
            bibleGrid.appendChild(empty);
            return;
        }
        list.forEach(fo=>{
            const item=document.createElement('div');item.className='bible-item clickable';
            const left=document.createElement('div');left.className='bible-left-container';
            const name=document.createElement('span');name.className='bible-book-name';name.textContent=fo.displayName;left.appendChild(name);
            // 원본 형식 표시 — 이름에서 확장자를 떼고 보여주므로 칩으로 되살린다
            // (key/경로에 확장자가 남아 있어 복원된 목록에서도 표시된다)
            const ext=fileExtOf(fo);
            if(ext){const e=document.createElement('span');e.className='bible-ext ext-'+ext;e.textContent=ext.toUpperCase();name.appendChild(e);}
            if(fo.completionCount>0){const h=document.createElement('span');h.className='bible-history-text';const last=fo.completionDates?.slice(-1)[0]||'';h.textContent=`🏆 완독 ${fo.completionCount}회${last?' · 최근 '+last:''}`;left.appendChild(h);}
            const right=document.createElement('div');right.className='bible-right-container';
            const prog=document.createElement('span');prog.className='bible-progress-text';
            const badge=document.createElement('span');badge.className='badge';
            const{sentences:sents,currentIndex:ci}=fo;
            // 총 문장 수: 열려 있으면 실제 값, 아니면 마지막으로 열었을 때 기록해 둔 값
            // (아직 열지 않은 파일도 %를 보여주기 위함 — 없으면 파일 크기로 대체)
            const total=sents.length||getStoredTotal(fo.resultsKey);
            const pct=total?Math.min(100,Math.round(ci/total*100)):null;
            if(!total){
                // 총 문장 수를 모르는 파일 — 한 번도 연 적이 없다
                prog.textContent=ci>0?`${ci}줄까지 진행`:(fo.pending?fmtFileSize(fo.fileSize):'대기');
                badge.textContent=ci>0?'진행중':(fo.pending?'대기':'미입력');
                badge.classList.add(ci>0?'in-progress':'not-started');
            }
            else if(!fo.pending&&!sents.length){prog.textContent=ci>0?'원문 없음 (기록 보존됨)':'내용 없음';badge.textContent='원문 필요';badge.classList.add('not-started');}
            // 완독 후에는 진행률이 0으로 초기화된다 — 누적 횟수가 있으면 '미입력'이 아니라 달성 이력을 보여준다
            else if(ci===0&&fo.completionCount>0){prog.textContent=`0% · 총 ${total}문장`;badge.textContent=`완독 ${fo.completionCount}회`;badge.classList.add('completed');}
            else if(ci===0){prog.textContent=`0% · 총 ${total}문장`;badge.textContent='미입력';badge.classList.add('not-started');}
            else if(ci>=total){prog.textContent=`100% · ${total}/${total}`;badge.textContent='완료';badge.classList.add('completed');}
            else{
                // 성경류는 장·절이 현재 위치를 더 잘 알려준다 — %와 함께 보여준다
                let cv=null;
                if(sents.length)for(let i=ci;i>=0;i--){const lbl=fo.sentenceLabels&&fo.sentenceLabels[i]?fo.sentenceLabels[i]+' ':'';cv=getChapterVerse(lbl+(sents[i]||''));if(cv)break;}
                prog.textContent=`${pct}% · ${ci}/${total}${cv?' · '+cv:''}`;
                badge.textContent='진행중';badge.classList.add('in-progress');
            }
            right.appendChild(prog);right.appendChild(badge);
            // 작업폴더 파일: 목록에서 바로 삭제 (실제 PC 파일 제거)
            if(fo.isWorkspace && WorkspaceFS.connected()){
                const del=document.createElement('button');
                del.className='ws-del-btn';del.textContent='✕';
                del.title='작업폴더에서 이 파일 삭제';
                del.addEventListener('click',async ev=>{
                    ev.stopPropagation();
                    if(!confirm(`'${fo.filePath||fo.fileName}' 을(를) 작업폴더에서 삭제할까요?\n\nPC의 실제 파일이 삭제됩니다. (진행 기록은 남습니다)`))return;
                    const ok=await WorkspaceFS.remove(fo.filePath||fo.fileName);
                    if(ok){ await loadWorkspaceIntoGroups(); renderDynamicGrid(); showSaveToast('🗑 파일이 삭제되었습니다'); }
                    else showSaveToast('⚠ 삭제하지 못했습니다');
                });
                right.appendChild(del);
            }
            item.appendChild(left);item.appendChild(right);
            item.addEventListener('click',()=>loadDynamicBook(fo));
            bibleGrid.appendChild(item);
        });
    }

    // 파일 크기 표기 (아직 열지 않은 작업폴더 파일의 목록 표시용)
    function fmtFileSize(b){
        if(!b) return '';
        if(b<1024) return b+' B';
        if(b<1048576) return (b/1024).toFixed(0)+' KB';
        return (b/1048576).toFixed(1)+' MB';
    }

    function getChapterVerse(s){if(!s)return null;const m=s.match(/(?:[가-힣]+)?\s*(\d+)\s*:\s*(\d+)/)||s.match(/(\d+)\s*장\s*(\d+)\s*절/);return m?`${m[1]}장 ${m[2]}절`:null;}

    async function loadDynamicBook(fo){
        // 작업폴더 파일은 목록에 파일명만 있고 내용은 열 때 읽는다
        // (파일 수백 개·수백 MB 폴더에서도 목록이 즉시 뜨도록)
        if(fo.pending && fo.handle){
            const mb=(fo.fileSize||0)/1048576;
            if(mb>3 && !confirm(`'${fo.displayName}' 은(는) ${mb.toFixed(1)}MB로 매우 큽니다.\n\n여는 데 시간이 걸리고 브라우저가 느려질 수 있습니다.\n계속하시겠습니까?`)) return;
            showLoading(`'${fo.displayName}' 여는 중…`);
            try{
                const text=await WorkspaceFS.readFileText(fo.handle);
                if(text){
                    fo.rawContent=text;
                    fo.norm=await getNormalizedEntry(fo.key,text);
                    // 목록에서 연 파일은 미리보기 모달이 없다 — 최초 정규화 시 유형을 통지 (무음 변형 방지)
                    if(fo.norm._fresh && fo.norm.type!=='raw' && fo.norm.type!=='std'){
                        showSaveToast(`📑 '${SRC_TYPE_LABELS[fo.norm.type]}' 유형으로 자동 정규화되었습니다`
                            + (fo.norm.type==='ocr' ? ' — 영문 전용 줄은 타이핑에서 제외됩니다' : ''));
                    }
                    const p=parseNormalizedEntry(fo.norm,maxLineLength,fo.rawContent);
                    Object.assign(fo,{sentences:p.sentences,sentenceHeadings:p.sentenceHeadings,
                        sentenceBreaks:p.sentenceBreaks,sentenceContinuation:p.sentenceContinuation,
                        sentenceContinues:p.sentenceContinues,sentenceLabels:p.sentenceLabels,sentenceSources:p.sentenceSources});
                    fo.currentIndex=clampIndex(localStorage.getItem(fo.key)||ProgressDB.getFromMem(fo.key),fo.sentences.length);
                    fo.pending=false;
                }
            } finally { hideLoading(); }
        }
        // 원문을 못 읽은 파일은 열지 않는다 — 열면 currentIndex 0으로 연습이 시작돼
        // 자동 저장이 기존 진행률을 0으로 덮어쓴다
        if(!fo.sentences.length){
            alert('이 파일의 원문을 불러오지 못했습니다.\n\n파일이 비어 있거나 읽을 수 없습니다.\n진행 기록은 그대로 보존됩니다.');
            return;
        }
        // 다른 파일로 전환 전 현재 세션 저장
        if(isPracticeActive && startTime && currentIndex > 0) saveSession();
        currentFileKey=fo.key;currentResultsKey=fo.resultsKey;currentSpeedsKey=fo.resultsKey.replace('typing_results_','typing_speeds_');
        rawFileContent=fo.rawContent||'';
        currentNorm=fo.norm||null;
        await loadCorrections(fo.key);                       // 교정 레이어 로드
        applyParsed({sentences:fo.sentences,sentenceHeadings:fo.sentenceHeadings,sentenceBreaks:fo.sentenceBreaks,sentenceContinuation:fo.sentenceContinuation,sentenceContinues:fo.sentenceContinues,sentenceLabels:fo.sentenceLabels||{},sentenceSources:fo.sentenceSources||{}});
        // 분절 규칙 변경 시 진행 기록 이전 — 이전 뒤 진행 위치를 다시 읽는다
        migrateSegmentation(fo.key, fo.resultsKey, currentSpeedsKey, fo.norm||null, fo.rawContent||'', sentences);
        fo.currentIndex=clampIndex(localStorage.getItem(fo.key)||ProgressDB.getFromMem(fo.key),fo.sentences.length);
        applyCorrectionsToParsed();                          // 교정 덧입히기
        const ci=Math.max(0,Math.min(fo.currentIndex||0,fo.sentences.length));
        const restore=restoreObj;  // 손상 시 백업 보존 + 통지 (영구 손실 방지)
        if(ci>=sentences.length&&sentences.length>0){
            if(confirm('이미 완료한 파일입니다. 처음부터 다시 시작하시겠습니까?')){
                currentIndex=0;inputResults={};speedResults={};
                safeResetProgress(fo.key);localStorage.removeItem(fo.resultsKey);localStorage.removeItem(currentSpeedsKey);ProgressDB.remove(fo.resultsKey);ProgressDB.remove(currentSpeedsKey);fo.currentIndex=0;
            }else{currentIndex=ci;inputResults=restore(fo.resultsKey);speedResults=restore(currentSpeedsKey);}
        }else{currentIndex=ci;inputResults=restore(fo.resultsKey);speedResults=restore(currentSpeedsKey);}
        // fo.file은 복원 시 null일 수 있으므로 displayName을 우선 폴백으로 사용
        const dispName=fo.file?.name||fo.displayName;
        if(currentFileNameEl)currentFileNameEl.textContent=dispName;
        document.title=`보이스필사 — ${dispName}`;fileInput.value='';
        // 이어하기 포인터 — 다음 실행 시 이 파일부터 자동 재개
        try{ safeSetItem('typing_last_dynamic_key', fo.key); }catch{}
        startPractice();closeBibleModal();
    }

    // ═══════════════════════════════════════════════════════════
    //  작업폴더(라이브러리) 통합 — dynamicGroups 재사용
    // ═══════════════════════════════════════════════════════════

    // 작업폴더 내 .txt 파일 전체를 dynamicGroups로 로드한다.
    // 진행률 키는 파일명 기반이라 기존 단일/폴더 기록과 그대로 호환된다.
    async function loadWorkspaceIntoGroups(){
        showLoading('작업폴더 목록을 읽는 중…');
        let files=[];
        try{ files = await WorkspaceFS.listTextFiles(); } finally { hideLoading(); }
        isWorkspaceMode = true;
        currentParentFolderName = '📁 ' + (WorkspaceFS.name() || '작업폴더');
        dynamicGroups = {};
        for(const f of files){
            // 하위 폴더 첫 단계를 그룹(탭)으로 — [목록지정]과 동일한 규칙
            const seg = f.path.split('/');
            const sub = seg.length>1 ? seg[0] : '기본';
            if(!dynamicGroups[sub]) dynamicGroups[sub]=[];
            const fo = {
                file:null, sentences:[], sentenceHeadings:{},
                sentenceBreaks:new Set(), sentenceContinuation:new Set(), sentenceContinues:new Set(),
                sentenceLabels:{}, sentenceSources:{},
                currentIndex:0,
                key:`typing_progress_${f.path}`, resultsKey:`typing_results_${f.path}`,
                displayName:f.name.replace(/\.[^.]+$/,''),
                rawContent:'',                       // 내용은 파일을 열 때 로드 (pending)
                fileName:f.name, filePath:f.path, fileSize:f.size, handle:f.handle,
                isWorkspace:true, pending:true,
                completionCount:0, completionDates:[]
            };
            const ck=fo.resultsKey.replace('typing_results_','typing_count_');
            const dk=fo.resultsKey.replace('typing_results_','typing_dates_');
            const sk=fo.resultsKey.replace('typing_results_','typing_speeds_');
            [fo.key, fo.resultsKey, ck, dk, sk].forEach(migrateToNewKey);
            const lsp=k=>localStorage.getItem(k)||ProgressDB.getFromMem(k);
            fo.currentIndex=clampIndex(lsp(fo.key), 0);   // 문장 수는 열어야 알 수 있어 저장값을 보존
            const cc=parseInt(lsp(ck)||'0',10); fo.completionCount=isNaN(cc)?0:cc;
            try{fo.completionDates=JSON.parse(lsp(dk)||'[]');}catch{fo.completionDates=[];}
            dynamicGroups[sub].push(fo);
        }
        const subs=Object.keys(dynamicGroups).sort();
        if(!subs.includes(currentActiveTab)) currentActiveTab = subs[0]||'';
        if(viewListBtn && files.length) viewListBtn.style.display='inline-flex';
        renderDynamicTabs(subs);
        safeSetItem('typing_last_mode','workspace');
        return files.length;
    }

    // 현재 활성 파일 다음에 올 파일(원문이 준비된)을 dynamicGroups 순서로 탐색
    function findNextFile(){
        const flat=[];
        for(const s of Object.keys(dynamicGroups).sort())
            for(const fo of dynamicGroups[s]) flat.push(fo);
        const idx=flat.findIndex(fo=>fo.key===currentFileKey);
        if(idx<0) return null;
        // pending(아직 열지 않은 작업폴더 파일)도 대상 — 열 때 내용을 읽는다
        for(let i=idx+1;i<flat.length;i++) if(flat[i].sentences.length||flat[i].pending) return flat[i];
        return null;
    }

    // ═══════════════════════════════════════════════════════════
    //  Phase 2: 해상도·줌 적응형 레이아웃
    //  Bug#1: 단일 resize 채널 + 250ms 디바운스 (무한루프/먹통 방지)
    // ═══════════════════════════════════════════════════════════

    // 화면 높이 기반 프로파일 (폰트·줄높이 자동 결정)
    // 글자가 크면 한 줄을 읽는 데 눈이 더 많이 움직여 몰입이 끊긴다 → 본문 크기는 한 단계 낮게 잡는다.
    function getScreenProfile(){
        const h=window.innerHeight;
        if(h<650)  return {name:'compact',     font:13, line:1.5};
        if(h<800)  return {name:'standard',    font:14, line:1.6};
        if(h<1050) return {name:'comfortable', font:15, line:1.7};
        if(h<1400) return {name:'spacious',    font:16, line:1.75};
        return         {name:'ultra',       font:17, line:1.8};
    }

    // Bug#8: 2줄 조회 + 2줄 입력 기준으로 그룹 높이 산정 → 세로 스크롤바 소멸
    function calculateDynamicGroups(profile){
        const topBar=document.querySelector('.top-bar');
        const pagin =document.querySelector('.pagination');
        const topH=topBar?topBar.offsetHeight:40;
        const pagH=pagin ?pagin.offsetHeight :52;
        const safety=48;  // practiceArea 패딩 + 안전 여유
        const available=window.innerHeight-topH-pagH-safety;

        const lineH=profile.font*profile.line;
        const groupGap=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--group-gap'))||14;
        const rowPad=20;  // .row 패딩·선 15 + 조회↔입력 간격(≈줄높이×0.38) 반영
        // 한 그룹 = 조회 L줄 + 입력 max(L,2)줄 + 간격 (L = 조회글 최소 줄 수, 보기 옵션. 입력 상자는 최소 두 줄)
        const L=Math.max(1,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--min-lines'))||1);
        const estimatedRowHeight=(lineH*(L+Math.max(L,2)))+groupGap+rowPad;

        const rowsPerCol=Math.max(2,Math.floor(available/estimatedRowHeight));
        const cols=(viewMode==='double'&&window.innerWidth>=900)?2:1;
        return rowsPerCol*cols;
    }

    // ── 화면 최적화 ────────────────────────────────────────────
    // calculateDynamicGroups는 "조회 2줄 + 입력 2줄" 추정식이라 실제 행 높이와 어긋난다.
    // (짧은 문장이면 화면 아래가 비고, 제목·구분선이 많으면 스크롤이 생긴다)
    // [화면 최적화]는 렌더된 행을 실측해 한 화면 블럭 수를 다시 잡는다.
    // 창 높이·보기 모드가 달라지면 실측값은 무의미하므로 {h,m,n} 으로 함께 저장해 검증한다.
    let fitOverride=null;
    try{ fitOverride=JSON.parse(localStorage.getItem('typing_fit_rows')||'null'); }catch{}
    const fitValid=()=>!!fitOverride&&fitOverride.h===window.innerHeight&&fitOverride.m===viewMode&&fitOverride.n>0;

    // ── 보기 옵션 (사용자 지정 간격) ───────────────────────────
    // 화면 프로파일이 정한 값보다 사용자 설정이 우선한다. 없으면 프로파일 값 그대로.
    // gap:null = 자동 — 책 필사 화면처럼 문단 여백이 "한 줄 높이"와 같도록 글자 크기에서 구한다.
    // 실제 문단 여백 = --group-gap + .row 위아래 패딩·선(17px) 이므로 그만큼 뺀 값이 --group-gap.
    const VIEW_DEFAULTS = { line:1.5, gap:null, minLines:1 };
    const autoGap = (font,line)=>Math.max(0,Math.round(font*line-17));
    let viewOpts = { ...VIEW_DEFAULTS };
    readViewOptsFromLS();
    const effectiveGap = profile=>viewOpts.gap ?? autoGap(profile.font, viewOpts.line ?? profile.line);

    function readViewOptsFromLS(){
        try{
            const saved=JSON.parse(localStorage.getItem('typing_view_opts')
                || ProgressDB.getFromMem('typing_view_opts') || 'null');
            if(saved) viewOpts={ ...VIEW_DEFAULTS, ...saved };
        }catch{}
    }

    // 보기 옵션 창의 슬라이더·버튼을 현재 값과 맞춘다 (창이 없으면 조용히 통과)
    function syncViewUI(){
        const lineR=document.getElementById('lineHeightRange');
        const gapR =document.getElementById('groupGapRange');
        const lineV=document.getElementById('lineHeightVal');
        const gapV =document.getElementById('groupGapVal');
        if(lineR) lineR.value = viewOpts.line;
        const gap = effectiveGap(getScreenProfile());
        if(gapR)  gapR.value  = gap;
        if(lineV) lineV.textContent = Number(viewOpts.line).toFixed(2);
        if(gapV)  gapV.textContent  = gap + 'px';
        document.getElementById('minLinesButtons')?.querySelectorAll('.preset-btn').forEach(b=>
            b.classList.toggle('active', +b.dataset.minlines === +viewOpts.minLines));
    }

    // 값 저장 + 화면 반영 (저장은 localStorage → 동기화 DB가 자동으로 함께 싣는다)
    function applyViewOpts(){
        safeSetItem('typing_view_opts', JSON.stringify(viewOpts));
        redrawWithViewOpts();
    }
    function redrawWithViewOpts(){
        syncViewUI();
        applyAdaptiveLayout();
        if(isPracticeActive && sentences.length){
            const cur=document.getElementById(`input-${currentIndex}`);
            if(cur && !cur.disabled && cur.value) keepPartial(cur.value,currentIndex);
            practiceArea.innerHTML='';
            renderRows(); updateStats(); updatePaginationButtons();
        }
    }
    // 동기화 DB에서 다른 PC의 보기 옵션이 들어왔을 때 — 즉시 화면에 반영
    function reloadViewOptsFromLS(){
        readViewOptsFromLS();
        redrawWithViewOpts();
    }

    // 폰트 변수 + sentencesPerPage 적용. 변경 여부 반환.
    function applyAdaptiveLayout(){
        const profile=getScreenProfile();
        document.documentElement.style.setProperty('--font-size',profile.font+'px');
        document.documentElement.style.setProperty('--line-height',viewOpts.line ?? profile.line);
        document.documentElement.style.setProperty('--group-gap',effectiveGap(profile)+'px');
        document.documentElement.style.setProperty('--min-lines',viewOpts.minLines);
        const newCount=fitValid()?fitOverride.n:calculateDynamicGroups({...profile, line:viewOpts.line ?? profile.line});
        const changed=newCount!==sentencesPerPage;
        sentencesPerPage=newCount;
        return changed;
    }

    // 실측 기반 재계산 → 저장 → 현재 페이지 다시 그리기
    function optimizeScreen(){
        if(!isPracticeActive||!sentences.length){showZoomToast('파일을 먼저 불러오세요');return;}
        const rows=[...practiceArea.querySelectorAll('.row')];
        if(!rows.length)return;
        const gap=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--group-gap'))||14;
        const cols=(viewMode==='double'&&window.innerWidth>=900)?2:1;
        // 제목·구분선까지 포함한 실제 점유 높이를 '한 열에 쌓인 행 수'로 나눈다
        const sec=practiceArea.querySelector('.sentences-section');
        if(!sec)return;
        const rowsInCol=Math.max(1,Math.ceil(rows.length/cols));
        const avg=(sec.getBoundingClientRect().height+gap)/rowsInCol; // 행 + 행간
        if(avg<=0)return;
        // clientHeight 는 패딩 포함 → 패딩(16+8)과 섹션 아래 여백을 뺀 값이 실제 가용 높이
        const availH=practiceArea.clientHeight-24-gap;
        const fit=Math.max(1,Math.floor(availH/avg))*cols;

        fitOverride={h:window.innerHeight,m:viewMode,n:fit};
        safeSetItem('typing_fit_rows',JSON.stringify(fitOverride));
        sentencesPerPage=fit;

        practiceArea.innerHTML='';
        practiceArea.scrollTop=0;
        renderRows();updateStats();updatePaginationButtons();
        showZoomToast(`📐 화면 최적화 — 한 화면 ${fit}블럭`);
    }

    let toastTimer=null;
    function showZoomToast(msg){
        if(!zoomToast)return;
        zoomToast.textContent=msg||`🔍 ${Math.round(window.devicePixelRatio*100)}% · ${sentencesPerPage}그룹`;
        zoomToast.classList.add('show');clearTimeout(toastTimer);
        toastTimer=setTimeout(()=>zoomToast.classList.remove('show'),1600);
    }

    // Bug#1: 표준 resize 이벤트 단일 채널 + 디바운스 250ms
    let resizeTimer=null;
    window.addEventListener('resize',()=>{
        clearTimeout(resizeTimer);
        resizeTimer=setTimeout(()=>{
            const changed=applyAdaptiveLayout();
            if(isPracticeActive&&sentences.length){
                // Fix 6: 현재 입력 중인 내용 보존
                const curInp=document.getElementById(`input-${currentIndex}`);
                if(curInp&&!curInp.disabled&&curInp.value){
                    keepPartial(curInp.value,currentIndex);
                }
                practiceArea.innerHTML='';
                renderRows();updateStats();updatePaginationButtons();
            }
            showZoomToast();
        },250);  // 휠 조작이 멈춘 최종 시점에 1회만 리플로우
    });

    // 초기 1회 적용
    applyAdaptiveLayout();

    // ── 보기 옵션 창 (⚙ 설정 › 보기 옵션) ──────────────────────
    // 값을 바꾸면 CSS 변수 → 페이지 블럭 수 재계산 → 현재 화면 다시 그리기 순으로 반영한다.
    {
        const modal   = document.getElementById('viewOptModal');
        const lineR   = document.getElementById('lineHeightRange');
        const gapR    = document.getElementById('groupGapRange');
        const minBtns = document.getElementById('minLinesButtons');

        syncViewUI();

        document.getElementById('viewOptBtn')?.addEventListener('click', ()=>{
            document.getElementById('settingsMenu').style.display='none';
            syncViewUI();
            modal.style.display='flex';
        });
        document.getElementById('viewOptClose')?.addEventListener('click', ()=>{ modal.style.display='none'; });
        modal?.addEventListener('click', e=>{ if(e.target===modal) modal.style.display='none'; });

        lineR?.addEventListener('input', ()=>{ viewOpts.line=parseFloat(lineR.value); applyViewOpts(); });
        gapR ?.addEventListener('input', ()=>{ viewOpts.gap =parseInt(gapR.value,10);  applyViewOpts(); });
        minBtns?.addEventListener('click', e=>{
            const b=e.target.closest('.preset-btn'); if(!b) return;
            viewOpts.minLines=+b.dataset.minlines; applyViewOpts();
        });
        document.getElementById('viewOptReset')?.addEventListener('click', ()=>{
            viewOpts={ ...VIEW_DEFAULTS };
            // 실측 저장값(화면 최적화)도 함께 버린다 — 옛 간격 기준이라 더는 맞지 않는다
            fitOverride=null; try{ localStorage.removeItem('typing_fit_rows'); }catch{}
            applyViewOpts();
            showZoomToast('기본값으로 되돌렸습니다');
        });
    }

    // ═══════════════════════════════════════════════════════════
    //  Phase 4: 학습 대시보드
    // ═══════════════════════════════════════════════════════════
    const dashboardModal = document.getElementById('dashboardModal');
    document.getElementById('dashboardBtn')?.addEventListener('click', openDashboard);
    document.getElementById('dashboardClose')?.addEventListener('click', ()=>{ dashboardModal.style.display='none'; });
    window.addEventListener('click', e=>{ if(e.target===dashboardModal) dashboardModal.style.display='none'; });

    function loadSessions(){
        try{
            const ls=localStorage.getItem('typing_sessions');
            const raw=ls||(ProgressDB.getFromMem('typing_sessions'));
            // 이미 저장된 0초 세션은 표시·통계에서만 뺀다 (저장 기록은 append-only — 수정하지 않음).
            // durationSec 이 없는 옛 기록은 그대로 보인다.
            return JSON.parse(raw||'[]').filter(s=>s.durationSec===undefined || s.durationSec>0);
        }catch{ return []; }
    }

    // 이 PC 시간대 기준 'YYYY-MM-DD' — 세션 date 는 UTC ISO 라 앞 10자를 자르면 한국에선 오전 9시가 날짜 경계가 된다
    function localDay(t){
        const d=new Date(t);
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }

    // 전체 파일의 누적 완독 기록 (typing_count_* / typing_dates_*) 집계
    function getAllCompletions(){
        const files=[]; let total=0;
        for(let i=0;i<localStorage.length;i++){
            const k=localStorage.key(i);
            if(!k||!k.startsWith('typing_count_'))continue;
            const n=parseInt(localStorage.getItem(k)||'0',10);
            if(!n||isNaN(n))continue;
            const name=k.slice('typing_count_'.length);
            const dates=restoreArr('typing_dates_'+name);
            files.push({name, count:n, last:dates.slice(-1)[0]||''});
            total+=n;
        }
        files.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'ko',{numeric:true}));
        return {total, files};
    }

    function openDashboard(){
        const sessions = loadSessions();
        const live = getLiveSessionEntry(); // 저장하지 않고 실시간 표시만
        // 통계 카드·차트·캘린더는 live 포함해 계산 (오늘 연습시간 등 반영)
        const displaySessions = live ? [...sessions, live] : sessions;
        // 모달을 먼저 표시한다 — 차트는 canvas.clientWidth로 크기를 잡는데
        // display:none 상태에서 그리면 clientWidth가 0이라 캔버스가 비어버린다.
        dashboardModal.style.display='flex';
        // display 변경 직후에는 레이아웃이 아직 반영되지 않아 clientWidth가 여전히 0이다.
        // 다음 프레임(레이아웃 확정 후)에 그려야 차트가 정상 크기로 나온다.
        requestAnimationFrame(()=>{
            renderDashCards(displaySessions);
            renderDashChart(displaySessions);
            renderDashCalendar(displaySessions);
            renderDashTable(sessions, live); // 이력 테이블은 저장된 기록 + live 별도 표시
        });
    }

    function renderDashCards(sessions){
        const el=document.getElementById('dashCards'); if(!el) return;
        const today=localDay(new Date());
        const todaySess=sessions.filter(s=>localDay(s.date)===today);
        const todayMin=Math.round(todaySess.reduce((a,s)=>a+(s.durationSec||0),0)/60);
        // 이번 주 평균 타수
        const weekAgo=new Date(Date.now()-7*864e5).toISOString();
        const weekSess=sessions.filter(s=>s.date>=weekAgo);
        const weekAvg=weekSess.length?Math.round(weekSess.reduce((a,s)=>a+(s.avgSpeed||0),0)/weekSess.length):0;
        const totalFiles=sessions.length;
        const avgAcc=sessions.length?(sessions.reduce((a,s)=>a+(s.accuracy||0),0)/sessions.length).toFixed(1):'0';
        const done=getAllCompletions();
        const cards=[
            {v:`${todayMin}분`, l:'오늘 연습 시간'},
            {v:`${weekAvg}`, l:'이번 주 평균 타수'},
            {v:`${totalFiles}`, l:'누적 완료 세션'},
            {v:`${done.total}회`, l:`누적 완독 (파일 ${done.files.length}개)`},
            {v:`${avgAcc}%`, l:'평균 정확도'},
        ];
        el.innerHTML=cards.map(c=>`<div class="dash-card"><div class="dash-card-value">${c.v}</div><div class="dash-card-label">${c.l}</div></div>`).join('');
    }

    function renderDashChart(sessions){
        const canvas=document.getElementById('dashChart'); if(!canvas) return;
        const ctx=canvas.getContext('2d');
        // clientWidth가 0이면(레이아웃 미확정) 부모 폭으로 폴백 — 캔버스가 비는 것 방지
        const cw=canvas.clientWidth||canvas.parentElement?.clientWidth||600;
        const W=canvas.width=cw*2; const H=canvas.height=180*2; ctx.scale(1,1);
        ctx.clearRect(0,0,W,H);
        // 최근 14일 일별 평균 타수
        const days=[];
        for(let i=13;i>=0;i--){ const d=localDay(Date.now()-i*864e5); days.push(d); }
        const dayAvg=days.map(d=>{
            const ss=sessions.filter(s=>localDay(s.date)===d);
            return ss.length?Math.round(ss.reduce((a,s)=>a+(s.avgSpeed||0),0)/ss.length):0;
        });
        const maxV=Math.max(100,...dayAvg);
        const pad=40*2, plotW=W-pad*1.5, plotH=H-pad*1.5, x0=pad, y0=H-pad;
        const css=getComputedStyle(document.documentElement);
        const accent=css.getPropertyValue('--accent').trim()||'#4F86F7';
        const muted=css.getPropertyValue('--ink-faint').trim()||'#aaa';
        // 축
        ctx.strokeStyle=muted; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x0,H-pad); ctx.lineTo(W-pad/2,H-pad); ctx.stroke();
        // 데이터 라인
        ctx.strokeStyle=accent; ctx.lineWidth=4; ctx.beginPath();
        dayAvg.forEach((v,i)=>{
            const x=x0+(plotW/13)*i, y=y0-(v/maxV)*plotH;
            i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
        });
        ctx.stroke();
        // 점
        ctx.fillStyle=accent;
        dayAvg.forEach((v,i)=>{ const x=x0+(plotW/13)*i, y=y0-(v/maxV)*plotH; ctx.beginPath(); ctx.arc(x,y,5,0,7); ctx.fill(); });
        // 최대값 라벨
        ctx.fillStyle=muted; ctx.font='20px sans-serif'; ctx.fillText(`최대 ${maxV}타`, x0, 28);
    }

    function renderDashCalendar(sessions){
        const el=document.getElementById('dashCalendar'); if(!el) return;
        const byDay={};
        sessions.forEach(s=>{ const d=localDay(s.date); byDay[d]=(byDay[d]||0)+1; });
        let html='';
        for(let i=83;i>=0;i--){
            const d=localDay(Date.now()-i*864e5);
            const c=byDay[d]||0;
            const lv=c===0?'':c===1?'lv1':c===2?'lv2':c<=4?'lv3':'lv4';
            html+=`<div class="dash-cal-cell ${lv}" title="${d}: ${c}회"></div>`;
        }
        el.innerHTML=html;
    }

    function renderDashTable(sessions, live){
        const el=document.getElementById('dashTable'); if(!el) return;
        const fmt=s=>{
            const d=new Date(s.date);
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
        };
        // 완독으로 끝난 세션만 회차를 표시 (구버전 기록엔 completedNo가 없어 빈칸)
        const doneCell=s=>s.completedNo?`<span title="이 세션에서 완독했습니다">🏆 ${s.completedNo}회차</span>`:'<span style="opacity:.35">–</span>';
        let liveRow='';
        if(live){
            const min=Math.floor((live.durationSec||0)/60), sec=(live.durationSec||0)%60;
            liveRow=`<tr style="background:var(--accent-faint,rgba(79,134,247,0.07))"><td>${fmt(live)} <span style="color:var(--accent,#4F86F7);font-size:11px;font-weight:700">● 진행중</span></td><td>${escapeHtml(live.file||'-')}</td><td>${doneCell(live)}</td><td>${min}분 ${sec}초</td><td>${live.avgSpeed||0} 타/분</td><td>${live.accuracy||0}%</td></tr>`;
        }
        if(!sessions.length && !live){ el.innerHTML='<tr><td class="dash-empty">아직 완료한 세션이 없습니다.</td></tr>'; return; }
        const rows=[...sessions].reverse().slice(0,100).map(s=>{
            const min=Math.floor((s.durationSec||0)/60), sec=(s.durationSec||0)%60;
            return `<tr><td>${fmt(s)}</td><td>${escapeHtml(s.file||'-')}</td><td>${doneCell(s)}</td><td>${min}분 ${sec}초</td><td>${s.avgSpeed||0} 타/분</td><td>${s.accuracy||0}%</td></tr>`;
        }).join('');
        el.innerHTML=`<thead><tr><th>날짜</th><th>파일</th><th>완독</th><th>시간</th><th>평균타수</th><th>정확도</th></tr></thead><tbody>${liveRow}${rows}</tbody>`;
    }

    document.getElementById('dashCsvBtn')?.addEventListener('click', ()=>{
        const sessions=loadSessions();
        if(!sessions.length){ alert('내보낼 세션 기록이 없습니다.'); return; }
        const header='날짜,파일,완독회차,소요초,평균타수,최고타수,정확도,문장수\n';
        const body=sessions.map(s=>`${s.date},"${(s.file||'').replace(/"/g,'""')}",${s.completedNo||''},${s.durationSec||0},${s.avgSpeed||0},${s.peakSpeed||0},${s.accuracy||0},${s.sentences||0}`).join('\n');
        const blob=new Blob(['﻿'+header+body],{type:'text/csv;charset=utf-8'});
        const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
        a.download=`필사타이핑_세션이력_${localDay(new Date())}.csv`;
        a.click(); URL.revokeObjectURL(a.href);
    });

    // ═══════════════════════════════════════════════════════════
    //  Phase 5: 다크 모드
    // ═══════════════════════════════════════════════════════════
    // ── 화면 설정(폰): 배색 4종 + 스타일. 배색은 phone_palette 에 저장한다 — PC용 앱의 typing_theme 과 분리
    //    (예전 값 'light'/'dark' 는 모던 라이트/다크로 읽는다). 스타일은 phone_style 에 저장.
    const themeToggleBtn=document.getElementById('themeToggleBtn');
    const PALETTES = ['modern-light','modern-dark','slate','paper'];
    const THEME_COLOR = { 'modern-light':'#FAFAFC', 'modern-dark':'#18181C', 'slate':'#EEF1F5', 'paper':'#F0E9D9' };
    const STYLE_DEFAULT = { radius:'round', field:'fill', size:'normal', sound:'amen', soundVol:'normal' };
    function normPalette(t){ return t==='dark' ? 'modern-dark' : PALETTES.includes(t) ? t : 'modern-light'; }
    function applyTheme(theme){
        const p = normPalette(theme);
        document.body.dataset.palette = p;
        document.body.classList.toggle('dark', p==='modern-dark');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[p]);
        if(themeToggleBtn) themeToggleBtn.textContent = '🎨';
        syncLookSheet();
    }
    function readStyle(){ try { return { ...STYLE_DEFAULT, ...JSON.parse(localStorage.getItem('phone_style')||'{}') }; } catch(e) { return { ...STYLE_DEFAULT }; } }
    function applyStyle(st){
        for(const k of Object.keys(STYLE_DEFAULT)) document.body.dataset[k] = st[k];
        // 두 손가락으로 정한 글자 크기(fontPx)가 있으면 보통·크게 대신 그 크기를 쓴다
        if(st.fontPx){ document.documentElement.style.setProperty('--font-size', st.fontPx+'px', 'important'); document.body.dataset.size = 'custom'; }
        else document.documentElement.style.removeProperty('--font-size');
        syncLookSheet();
        // 글자 크기가 바뀌면 입력칸 높이를 조회글에 다시 맞춘다
        if(typeof syncInputHeights==='function') requestAnimationFrame(()=>{ try{ syncInputHeights(); }catch(e){} });
    }
    function syncLookSheet(){
        document.querySelectorAll('#lookSheet .look-seg[data-key]').forEach(seg=>{
            const cur = document.body.dataset[seg.dataset.key];
            seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.v===cur)));
        });
    }
    // 저장값 또는 시스템 설정
    let savedTheme=localStorage.getItem('phone_palette');
    if(!savedTheme) savedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'modern-dark' : 'modern-light';
    applyTheme(savedTheme);
    applyStyle(readStyle());
    const lookSheet=document.getElementById('lookSheet');
    const openLook=()=>{ if(lookSheet){ syncLookSheet(); lookSheet.hidden=false; } };
    themeToggleBtn?.addEventListener('click', openLook);
    document.getElementById('mobileSettingsBtn')?.addEventListener('click', openLook);
    document.getElementById('lookClose')?.addEventListener('click', ()=>{ lookSheet.hidden=true; });
    lookSheet?.addEventListener('click', e=>{
        if(e.target===lookSheet){ lookSheet.hidden=true; return; }   // 바깥(어두운 부분)을 누르면 닫기
        // 더 보기(보기 옵션·정제 옵션·대시보드·초기화): 설정 창을 닫고 각 버튼의 원래 동작이 이어진다
        if(e.target.closest('.look-actions button')){ lookSheet.hidden=true; return; }
        const b=e.target.closest('.look-seg[data-key] button'); if(!b) return;
        const key=b.closest('.look-seg').dataset.key, v=b.dataset.v;
        if(key==='palette'){ safeSetItem('phone_palette', v); applyTheme(v); }
        else { const st=readStyle(); st[key]=v; if(key==='size') delete st.fontPx; safeSetItem('phone_style', JSON.stringify(st)); applyStyle(st); }
    });

    // ── 두 손가락 글자 크기 — 필사 화면에서 벌리면 커지고 모으면 작아진다(14~32px).
    //    움직이는 동안 바로 바꾸고, 손을 떼면 phone_style.fontPx 에 저장한다.
    //    브라우저의 화면 확대는 style.css 의 touch-action 으로 막는다.
    const pinchFontPx = (px, d0, d1) => Math.round(Math.min(32, Math.max(14, px * d1 / d0)));
    {
        const pa = document.getElementById('practiceArea');
        const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
        let pinch = null;
        pa?.addEventListener('touchstart', e => {
            if(e.touches.length !== 2) return;
            const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--font-size')) || 18;
            pinch = { d0: dist(e.touches) || 1, px, last: 0 };
        }, { passive: true });
        pa?.addEventListener('touchmove', e => {
            if(!pinch || e.touches.length !== 2) return;
            const px = pinchFontPx(pinch.px, pinch.d0, dist(e.touches));
            if(px !== pinch.last){ pinch.last = px; document.documentElement.style.setProperty('--font-size', px + 'px', 'important'); }
        }, { passive: true });
        const end = e => {
            if(!pinch || e.touches.length >= 2) return;
            const px = pinch.last; pinch = null;
            if(px){ const st = readStyle(); st.fontPx = px; safeSetItem('phone_style', JSON.stringify(st)); applyStyle(st); }
        };
        pa?.addEventListener('touchend', end);
        pa?.addEventListener('touchcancel', end);
    }
    // ── 두 손가락 글자 크기 끝

    // ═══════════════════════════════════════════════════════════
    //  폰트 선택 기능
    // ═══════════════════════════════════════════════════════════
    const FONTS = {
        seoul: {
            name:   '서울한강 장체EB',
            family: "'서울한강 장체EB', 'SeoulHangang Jangche EB', serif",
            cdn:    '', // 로컬 폰트 — CDN 불필요
        },
        nanumgothic: {
            name:   '나눔고딕',
            family: "'Nanum Gothic', 'NanumGothic', '나눔고딕', sans-serif",
            cdn:    'https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@700&display=swap',
        },
        nanummyeongjo: {
            name:   '나눔명조',
            family: "'Nanum Myeongjo', 'NanumMyeongjo', '나눔명조', serif",
            cdn:    'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@700&display=swap',
        },
        malgun: {
            name:   '맑은 고딕',
            family: "'Malgun Gothic', 'MalgunGothic', sans-serif",
            cdn:    '', // 시스템 폰트
        },
        pretendard: {
            name:   'Pretendard',
            family: "'Pretendard', 'Pretendard Variable', sans-serif",
            cdn:    'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css',
        },
    };

    const fontSelect    = document.getElementById('fontSelect');
    const fontLinkEl    = document.getElementById('fontLink');
    const sysFontBtn    = document.getElementById('sysFontBtn');
    const sysFontModal  = document.getElementById('sysFontModal');
    const sysFontList   = document.getElementById('sysFontList');
    const sysFontSearch = document.getElementById('sysFontSearch');
    const sysFontCount  = document.getElementById('sysFontCount');
    const fontInputOverlay = document.getElementById('fontInputOverlay');
    const fontCustomInput  = document.getElementById('fontCustomInput');
    const fontInputPreview = document.getElementById('fontInputPreview');
    const loadedFonts   = new Set(['seoul', 'malgun']);
    let allSystemFonts  = []; // queryLocalFonts 결과 캐시

    // ── 폰트 CSS 변수 적용 공통 함수 ──────────────────────────
    function applyFontFamily(familyStr, saveKey) {
        document.documentElement.style.setProperty('--font-typing', familyStr);
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
            syncInputHeights();
            practiceArea.querySelectorAll('.row').forEach(syncOneInput);
        });
        if (saveKey) safeSetItem('typing_font', saveKey);
        if (saveKey) safeSetItem('typing_font_family', familyStr);
    }

    // ── 사전 정의 폰트 적용 ───────────────────────────────────
    function applyFont(key) {
        const f = FONTS[key];
        if (!f) return;
        if (f.cdn && !loadedFonts.has(key)) {
            fontLinkEl.href = f.cdn;
            loadedFonts.add(key);
        }
        applyFontFamily(f.family, key);
    }

    // ── 드롭다운 변경 ─────────────────────────────────────────
    fontSelect?.addEventListener('change', function(e) {
        if (e.target.value === '__custom__') {
            // 직접 입력 모드
            e.target.value = localStorage.getItem('typing_font') || 'seoul'; // 선택 원복
            openFontInput();
        } else {
            applyFont(e.target.value);
        }
    });

    // ══════════════════════════════════════════════════════════
    //  폰트 직접 입력
    // ══════════════════════════════════════════════════════════
    function openFontInput() {
        const cur = localStorage.getItem('typing_font_custom') || '';
        fontCustomInput.value = cur;
        updateFontPreview(cur || '서울한강 장체EB');
        fontInputOverlay.style.display = 'flex';
        setTimeout(() => fontCustomInput.focus(), 80);
    }

    function updateFontPreview(name) {
        if (!fontInputPreview) return;
        fontInputPreview.style.fontFamily = name ? `'${name}', serif` : 'serif';
        fontInputPreview.textContent = name
            ? `가나다라마바사 AaBbCc 123  — ${name}`
            : '가나다라마바사 AaBbCc 123';
    }

    fontCustomInput?.addEventListener('input', function() {
        updateFontPreview(this.value.trim());
    });

    document.getElementById('fontInputCancel')?.addEventListener('click', () => {
        fontInputOverlay.style.display = 'none';
    });

    document.getElementById('fontInputApply')?.addEventListener('click', () => {
        applyCustomFont(fontCustomInput.value.trim());
    });

    fontCustomInput?.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); applyCustomFont(this.value.trim()); }
        if (e.key === 'Escape') fontInputOverlay.style.display = 'none';
    });

    function applyCustomFont(name) {
        if (!name) return;
        const family = `'${name}', serif`;
        applyFontFamily(family, '__custom__');
        safeSetItem('typing_font_custom', name);
        fontInputOverlay.style.display = 'none';
        // 드롭다운에 "직접입력: 폰트명" 표시
        updateCustomOption(name);
        if (fontSelect) fontSelect.value = '__custom__';
    }

    function updateCustomOption(name) {
        let opt = fontSelect?.querySelector('option[value="__custom__"]');
        if (opt) opt.text = name ? `✏ ${name}` : '✏ 직접 입력…';
    }

    // ══════════════════════════════════════════════════════════
    //  시스템 폰트 (queryLocalFonts API)
    // ══════════════════════════════════════════════════════════
    const supportsLocalFonts = typeof window.queryLocalFonts === 'function';
    if (supportsLocalFonts && sysFontBtn) sysFontBtn.style.display = 'inline-flex';

    sysFontBtn?.addEventListener('click', openSysFontModal);

    // queryLocalFonts 는 대부분 영문 패밀리명을 돌려주므로 한글 이름을 직접 매핑
    const KO_FONT_NAMES = {
        'Malgun Gothic':'맑은 고딕', 'Malgun Gothic Semilight':'맑은 고딕 Semilight',
        'Batang':'바탕', 'BatangChe':'바탕체', 'Gungsuh':'궁서', 'GungsuhChe':'궁서체',
        'Dotum':'돋움', 'DotumChe':'돋움체', 'Gulim':'굴림', 'GulimChe':'굴림체', 'New Gulim':'새굴림',
        'HYGothic-Extra':'HY견고딕', 'HYGothic-Medium':'HY중고딕', 'HYGraphic-Medium':'HY그래픽M',
        'HYGungSo-Bold':'HY궁서B', 'HYHeadLine-Medium':'HY헤드라인M', 'HYPMokGak-Bold':'HY목각파임B',
        'HYPost-Light':'HY엽서L', 'HYPost-Medium':'HY엽서M', 'HYShortSamul-Light':'HY얕은샘물L',
        'HYSinMyeongJo-Medium':'HY신명조',
        'Headline R':'헤드라인R', 'Expo M':'엑스포M', 'Ami R':'아미R', 'Pyunji R':'편지R',
        'Nanum Gothic':'나눔고딕', 'NanumGothic':'나눔고딕',
        'Nanum Myeongjo':'나눔명조', 'NanumMyeongjo':'나눔명조',
        'Nanum Barun Gothic':'나눔바른고딕', 'NanumBarunGothic':'나눔바른고딕',
        'Nanum Square':'나눔스퀘어', 'NanumSquare':'나눔스퀘어',
        'Nanum Pen Script':'나눔손글씨 펜', 'Nanum Brush Script':'나눔손글씨 붓',
        'KoPub Batang':'KoPub 바탕', 'KoPub Dotum':'KoPub 돋움',
        'KoPubWorld Batang':'KoPub World 바탕', 'KoPubWorld Dotum':'KoPub World 돋움',
    };

    // 한글 글리프 보유 여부 — 대체 글꼴과 폭이 다른지로 판별
    // ponytail: 시스템 기본 한글 글꼴(보통 맑은 고딕)은 폭이 같아 false 가 나오지만 KO_FONT_NAMES 로 커버됨
    let hangulProbeCtx = null;
    function hasHangul(fam) {
        if (KO_FONT_NAMES[fam] || /[가-힣]/.test(fam)) return true;
        if (!hangulProbeCtx) hangulProbeCtx = document.createElement('canvas').getContext('2d');
        const safe = fam.replace(/["\\]/g, '');
        const w = stack => { hangulProbeCtx.font = `24px ${stack}`; return hangulProbeCtx.measureText('한글맑음').width; };
        return w(`"${safe}", monospace`) !== w('monospace')
            || w(`"${safe}", serif`)     !== w('serif');
    }

    function getRecentFonts() {
        try { return JSON.parse(localStorage.getItem('typing_font_recent') || '[]'); }
        catch { return []; }
    }
    function pushRecentFont(fam) {
        const list = [fam, ...getRecentFonts().filter(x => x !== fam)].slice(0, 6);
        safeSetItem('typing_font_recent', JSON.stringify(list));
    }

    async function openSysFontModal() {
        sysFontModal.style.display = 'flex';
        if (allSystemFonts.length === 0) {
            sysFontList.innerHTML = '<div style="padding:20px;color:var(--ink-muted);text-align:center">폰트 목록을 불러오는 중…</div>';
            try {
                const raw = await window.queryLocalFonts();
                // family 기준 중복 제거 → 표시명/한글지원 판정 → 표시명 정렬
                allSystemFonts = [...new Set(raw.map(f => String(f.family)))]
                    .map(family => ({ family, label: KO_FONT_NAMES[family] || family, ko: hasHangul(family) }))
                    .sort((a, b) => a.label.localeCompare(b.label, 'ko'));
            } catch (err) {
                sysFontList.innerHTML = `<div style="padding:20px;color:var(--error);text-align:center">폰트 접근이 거부됐습니다.<br><small>${escapeHtml(err.message)}</small></div>`;
                return;
            }
        }
        renderSysFontList(allSystemFonts, false);
    }

    // 신뢰불가 폰트명(queryLocalFonts)을 DOM API로 안전하게 삽입 (innerHTML 보간 제거)
    function makeSysFontItem(f, active) {
        const item = document.createElement('div');
        item.className = 'sys-font-item' + (f.family === active ? ' active' : '');
        item.dataset.family = f.family;
        item.title = f.family;
        const name = document.createElement('span');
        name.className = 'sys-font-name';
        // 속성-전용 setter라 따옴표/역슬래시만 제거하면 CSS 주입 차단
        name.style.fontFamily = `"${f.family.replace(/["\\]/g,'')}", serif`;
        name.textContent = f.label;
        item.appendChild(name);
        if (f.ko && !/[가-힣]/.test(f.label)) { // 이름이 영문뿐인 한글 글꼴은 한글 모양도 함께
            const preview = document.createElement('span');
            preview.className = 'sys-font-preview';
            preview.style.fontFamily = name.style.fontFamily;
            preview.textContent = '가나다 Aa';
            item.appendChild(preview);
        }
        return item;
    }

    function renderSysFontList(fonts, isSearch) {
        if (!sysFontList) return;
        const active = localStorage.getItem('typing_font_custom') || '';
        sysFontCount.textContent = `${fonts.length}개`;
        sysFontList.innerHTML = '';
        const frag = document.createDocumentFragment();
        const addSection = (title, list) => {
            if (!list.length) return;
            const h = document.createElement('div');
            h.className = 'sys-font-section';
            h.textContent = `${title} (${list.length})`;
            frag.appendChild(h);
            list.forEach(f => frag.appendChild(makeSysFontItem(f, active)));
        };
        if (isSearch) {
            addSection('검색 결과', fonts);
        } else {
            const recentSet = new Set(getRecentFonts());
            const recent = getRecentFonts().map(n => fonts.find(f => f.family === n)).filter(Boolean);
            const rest = fonts.filter(f => !recentSet.has(f.family));
            addSection('최근에 사용한 글꼴', recent);
            addSection('한글 글꼴', rest.filter(f => f.ko));
            addSection('모든 글꼴', rest.filter(f => !f.ko));
        }
        sysFontList.appendChild(frag);
    }

    sysFontList?.addEventListener('click', e => {
        const item = e.target.closest('.sys-font-item');
        if (!item) return;
        applyCustomFont(item.dataset.family);
        pushRecentFont(item.dataset.family);
        sysFontModal.style.display = 'none';
        sysFontList.querySelectorAll('.sys-font-item.active').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
    });

    sysFontSearch?.addEventListener('input', function() {
        const q = this.value.trim().toLowerCase();
        const filtered = q
            ? allSystemFonts.filter(f => f.family.toLowerCase().includes(q) || f.label.toLowerCase().includes(q))
            : allSystemFonts;
        renderSysFontList(filtered, !!q);
    });

    document.getElementById('sysFontClose')?.addEventListener('click', () => {
        sysFontModal.style.display = 'none';
    });
    window.addEventListener('click', e => {
        if (e.target === sysFontModal) sysFontModal.style.display = 'none';
        if (e.target === fontInputOverlay) fontInputOverlay.style.display = 'none';
    });

    // ── 저장된 폰트 복원 ──────────────────────────────────────
    const savedFont = localStorage.getItem('typing_font') || 'seoul';
    if (savedFont === '__custom__') {
        const customName = localStorage.getItem('typing_font_custom') || '';
        if (customName) {
            updateCustomOption(customName);
            if (fontSelect) fontSelect.value = '__custom__';
            applyFontFamily(`'${customName}', serif`, '__custom__');
        } else {
            if (fontSelect) fontSelect.value = 'seoul';
            applyFont('seoul');
        }
    } else {
        if (fontSelect) fontSelect.value = savedFont;
        applyFont(savedFont);
    }

    // ═══════════════════════════════════════════════════════════
    //  세션 복원 — 페이지 재구동 시 이전 파일/목록 자동 복원
    // ═══════════════════════════════════════════════════════════

    async function restoreLastSession(){
        const lastMode=localStorage.getItem('typing_last_mode')
                    || ProgressDB.getFromMem('typing_last_mode');
        if(!lastMode) return;

        if(lastMode==='workspace'){
            // 작업폴더 복원: 권한 상태에 따라 자동 로드 또는 재요청 유도
            const st = await WorkspaceFS.tryRestore();
            updateWsUI(st);
            if(st==='ok'){
                const n = await loadWorkspaceIntoGroups();
                // 마지막 필사 파일이 미완료면 이어서 자동 재개 (다시 지정 없이 끊김없이)
                const lastKey = localStorage.getItem('typing_last_dynamic_key')
                             || ProgressDB.getFromMem('typing_last_dynamic_key');
                if(lastKey){
                    const flat=[];
                    for(const s of Object.keys(dynamicGroups)) for(const fo of dynamicGroups[s]) flat.push(fo);
                    const fo=flat.find(f=>f.key===lastKey && (f.pending || (f.sentences.length && (f.currentIndex||0)<f.sentences.length)));
                    if(fo){ await loadDynamicBook(fo); return; }
                }
                if(n>0) console.info(`[필사타자] 작업폴더 복원 완료: ${n}개 파일`);
            } else if(st==='needs-permission'){
                showSaveToast('🔓 작업폴더 접근 권한이 필요합니다. 설정(⚙)에서 권한을 재요청하세요.');
            }
            return;
        }

        if(lastMode==='folder'){
            // 폴더 목록 복원 (파일 객체 없이 텍스트 콘텐츠로 재구성)
            isWorkspaceMode=false;
            try{
                const metaStr = localStorage.getItem('typing_folder_meta')
                             || ProgressDB.getFromMem('typing_folder_meta');
                if(!metaStr) return;
                const meta=JSON.parse(metaStr);
                currentParentFolderName=meta.parentName||'폴더';
                dynamicGroups={};
                for(const [sub,files] of Object.entries(meta.groups||{})){
                    dynamicGroups[sub]=[];
                    for(const fm of files){
                        const rawContent = await loadBulkContent('typing_folder_content_'+fm.key);
                        const fo={
                            file:null,
                            sentences:[],sentenceHeadings:{},
                            sentenceBreaks:new Set(),sentenceContinuation:new Set(),sentenceContinues:new Set(),
                            sentenceLabels:{},sentenceSources:{},
                            currentIndex:0,
                            key:fm.key,resultsKey:fm.resultsKey,
                            displayName:fm.displayName,
                            rawContent:rawContent,
                            completionCount:0,completionDates:[]
                        };
                        if(rawContent){
                            fo.norm=await getNormalizedEntry(fm.key,rawContent);
                            const p=parseNormalizedEntry(fo.norm,maxLineLength,fo.rawContent);
                            Object.assign(fo,{sentences:p.sentences,sentenceHeadings:p.sentenceHeadings,
                                sentenceBreaks:p.sentenceBreaks,sentenceContinuation:p.sentenceContinuation,
                                sentenceContinues:p.sentenceContinues,
                                sentenceLabels:p.sentenceLabels,sentenceSources:p.sentenceSources});
                        }
                        migrateFo(fo);   // 목록 % 가 새 문장 번호 기준이 되도록 진행 기록을 미리 이전
                        const lsp=k=>localStorage.getItem(k)||ProgressDB.getFromMem(k);
                        fo.currentIndex=clampIndex(lsp(fo.key),fo.sentences.length);
                        const ck=fo.resultsKey.replace('typing_results_','typing_count_');
                        const dk=fo.resultsKey.replace('typing_results_','typing_dates_');
                        const cc=parseInt(lsp(ck)||'0',10); fo.completionCount=isNaN(cc)?0:cc;
                        try{fo.completionDates=JSON.parse(lsp(dk)||'[]');}catch{fo.completionDates=[];}
                        dynamicGroups[sub].push(fo);
                    }
                }
                const mt=document.getElementById('modalTitle');
                if(mt)mt.textContent=currentParentFolderName;
                if(viewListBtn&&Object.keys(dynamicGroups).length>0)viewListBtn.style.display='inline-flex';
                const total=Object.values(dynamicGroups).flat().length;
                console.info(`[필사타자] 폴더 목록 복원 완료: ${total}개 파일`);
            }catch(e){console.warn('[필사타자] 폴더 복원 실패',e);}

        }else if(lastMode==='single'){
            // 단일 파일 복원
            try{
                const metaStr = localStorage.getItem('typing_last_file_meta')
                             || ProgressDB.getFromMem('typing_last_file_meta');
                const content = await loadBulkContent('typing_last_file_content');
                if(!metaStr||!content) return;
                const meta=JSON.parse(metaStr);
                currentFileKey=meta.key;
                currentResultsKey=meta.resultsKey;
                currentSpeedsKey=meta.speedsKey;
                if(currentFileNameEl)currentFileNameEl.textContent=meta.name;
                document.title=`보이스필사 — ${meta.name}`;
                await processContent(content);
                console.info(`[필사타자] 단일 파일 복원 완료: ${meta.name}`);
            }catch(e){console.warn('[필사타자] 파일 복원 실패',e);}
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  설정 메뉴 + ProgressDB UI 연결
    // ═══════════════════════════════════════════════════════════
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsMenu = document.getElementById('settingsMenu');
    const dbStatusDot = document.getElementById('dbStatusDot');
    const dbNewBtn    = document.getElementById('dbNewBtn');
    const dbOpenBtn   = document.getElementById('dbOpenBtn');
    const dbPermBtn   = document.getElementById('dbPermBtn');
    const dbDisconBtn = document.getElementById('dbDisconBtn');

    function updateDBUI(state) {
        if (!dbStatusDot) return;
        if (!ProgressDB.supported) {
            dbStatusDot.textContent = '';
            return;
        }
        if (state === 'ok' || ProgressDB.connected()) {
            dbStatusDot.textContent = '🟢';
            dbStatusDot.title = 'DB 연결됨';
            dbStatusDot.className = 'dot-ok';
            if (dbPermBtn)   dbPermBtn.style.display   = 'none';
            if (dbDisconBtn) dbDisconBtn.style.display = '';
        } else if (state === 'needs-permission') {
            dbStatusDot.textContent = '🔓';
            dbStatusDot.title = 'DB 권한 필요';
            dbStatusDot.className = 'dot-warn';
            if (dbPermBtn)   dbPermBtn.style.display   = '';
            if (dbDisconBtn) dbDisconBtn.style.display = 'none';
        } else {
            dbStatusDot.textContent = '⚪';
            dbStatusDot.title = 'DB 미연결';
            dbStatusDot.className = '';
            if (dbPermBtn)   dbPermBtn.style.display   = 'none';
            if (dbDisconBtn) dbDisconBtn.style.display = 'none';
        }
    }

    // ── 작업폴더(WorkspaceFS) UI 연결 ───────────────────────
    const workspaceBtn = document.getElementById('workspaceBtn');
    const wsStatusDot  = document.getElementById('wsStatusDot');
    const wsPickBtn    = document.getElementById('wsPickBtn');
    const wsPermBtn    = document.getElementById('wsPermBtn');
    const wsDisconBtn  = document.getElementById('wsDisconBtn');

    function updateWsUI(state){
        // 미지원 브라우저(Firefox/Safari): 작업폴더 UI 숨김
        if(!WorkspaceFS.supported){
            if(workspaceBtn) workspaceBtn.style.display='none';
            if(wsPickBtn)    wsPickBtn.style.display='none';
            if(wsStatusDot)  wsStatusDot.textContent='';
            return;
        }
        if(workspaceBtn) workspaceBtn.style.display='inline-flex';
        const connected = state==='ok' || WorkspaceFS.connected();
        const needsPerm = state==='needs-permission' || (WorkspaceFS.needsPermission() && !connected);
        if(connected){
            if(wsStatusDot){ wsStatusDot.textContent='🟢'; wsStatusDot.title='작업폴더 연결됨'; }
            if(wsPickBtn)    wsPickBtn.textContent='📁 작업폴더 변경';
            if(wsPermBtn)    wsPermBtn.style.display='none';
            if(wsDisconBtn)  wsDisconBtn.style.display='';
            if(workspaceBtn) workspaceBtn.textContent='📁 '+(WorkspaceFS.name()||'작업폴더');
        } else if(needsPerm){
            if(wsStatusDot){ wsStatusDot.textContent='🔓'; wsStatusDot.title='작업폴더 권한 필요'; }
            if(wsPickBtn)    wsPickBtn.textContent='📁 작업폴더 지정';
            if(wsPermBtn)    wsPermBtn.style.display='';
            if(wsDisconBtn)  wsDisconBtn.style.display='';
            if(workspaceBtn) workspaceBtn.textContent='🔓 작업폴더';
        } else {
            if(wsStatusDot){ wsStatusDot.textContent='⚪'; wsStatusDot.title='작업폴더 미지정'; }
            if(wsPickBtn)    wsPickBtn.textContent='📁 작업폴더 지정';
            if(wsPermBtn)    wsPermBtn.style.display='none';
            if(wsDisconBtn)  wsDisconBtn.style.display='none';
            if(workspaceBtn) workspaceBtn.textContent='📁 작업폴더';
        }
    }

    // 작업폴더 목록을 갱신하고 라이브러리 모달 열기
    async function openWorkspaceLibrary(toast){
        const n = await loadWorkspaceIntoGroups();
        const subs = Object.keys(dynamicGroups).sort();
        if(!subs.includes(currentActiveTab)) currentActiveTab = subs[0]||'';
        renderDynamicTabs(subs); openBibleModal();
        if(toast) showSaveToast(typeof toast==='string' ? toast : `📁 작업폴더 · ${n}개 파일`);
        return n;
    }

    // 헤더 [📁 작업폴더] 버튼 — 상태별 동작
    workspaceBtn?.addEventListener('click', async ()=>{
        if(WorkspaceFS.connected()){
            await openWorkspaceLibrary(false);              // 이미 연결됨 → 최신 목록으로 라이브러리 열기
        } else if(WorkspaceFS.needsPermission()){
            const ok = await WorkspaceFS.requestPermission();// 권한 재확인 필요
            updateWsUI(ok?'ok':'denied');
            if(ok) await openWorkspaceLibrary(`📁 작업폴더 연결`);
        } else {
            const ok = await WorkspaceFS.pick();             // 최초 지정
            updateWsUI(ok?'ok':null);
            if(ok) await openWorkspaceLibrary(`📁 '${WorkspaceFS.name()}' 폴더 연결 완료`);
        }
    });

    // 설정 메뉴 — 작업폴더 지정/변경
    wsPickBtn?.addEventListener('click', async ()=>{
        settingsMenu.style.display='none';
        const ok = await WorkspaceFS.pick();
        updateWsUI(ok?'ok':null);
        if(ok) await openWorkspaceLibrary(`📁 '${WorkspaceFS.name()}' 폴더 연결 완료`);
    });

    // 설정 메뉴 — 권한 재요청
    wsPermBtn?.addEventListener('click', async ()=>{
        settingsMenu.style.display='none';
        const ok = await WorkspaceFS.requestPermission();
        updateWsUI(ok?'ok':'denied');
        if(ok) await openWorkspaceLibrary(`✅ 작업폴더 권한 확인`);
    });

    // 설정 메뉴 — 연결 해제 (폴더·파일은 삭제하지 않음)
    wsDisconBtn?.addEventListener('click', async ()=>{
        settingsMenu.style.display='none';
        await WorkspaceFS.disconnect();
        updateWsUI(null);
        isWorkspaceMode=false;
        if(localStorage.getItem('typing_last_mode')==='workspace') localStorage.removeItem('typing_last_mode');
        showSaveToast('🔌 작업폴더 연결이 해제되었습니다. (폴더·파일은 그대로입니다)');
    });

    // 목록 모달 — 🔄 새로고침 (탐색기에서 직접 넣거나 뺀 파일을 반영)
    document.getElementById('wsRefreshBtn')?.addEventListener('click', async ()=>{
        const n = await loadWorkspaceIntoGroups();
        updateModalModeUI();
        renderDynamicGrid();
        showSaveToast(`🔄 새로고침 완료 · ${n}개 파일`);
    });

    // 목록 모달 — 📁 폴더 변경 (위치 확인 겸용: 마지막 위치에서 탐색창이 열린다)
    document.getElementById('wsChangeBtn')?.addEventListener('click', async ()=>{
        const ok = await WorkspaceFS.pick();
        updateWsUI(ok?'ok':null);
        if(ok) await openWorkspaceLibrary('📁 작업폴더가 변경되었습니다');
    });

    // ⚙ 설정 버튼 — 메뉴 토글
    settingsBtn?.addEventListener('click', () => {
        if (!settingsMenu) return;
        const visible = settingsMenu.style.display !== 'none';
        settingsMenu.style.display = visible ? 'none' : 'block';
    });

    // 메뉴 바깥 클릭 시 닫기
    document.addEventListener('click', e => {
        if (settingsMenu && !settingsBtn?.contains(e.target) && !settingsMenu.contains(e.target)) {
            settingsMenu.style.display = 'none';
        }
    });

    // 권한 재요청 (메뉴 내부)
    dbPermBtn?.addEventListener('click', async () => {
        settingsMenu.style.display = 'none';
        const ok = await ProgressDB.requestPermission();
        updateDBUI(ok ? 'ok' : 'denied');
        if (ok) showSaveToast('✅ DB 연결 완료. 이전 진행 기록을 불러왔습니다.');
    });

    dbNewBtn?.addEventListener('click', async () => {
        settingsMenu.style.display = 'none';
        const ok = await ProgressDB.create();
        updateDBUI(ok ? 'ok' : null);
        if (ok) showSaveToast('✅ DB 파일 생성 완료. 현재 진행 기록이 저장되었습니다.');
    });

    dbOpenBtn?.addEventListener('click', async () => {
        settingsMenu.style.display = 'none';
        const ok = await ProgressDB.open();
        updateDBUI(ok ? 'ok' : null);
        if (ok) {
            showSaveToast('✅ DB 파일 연결 완료. 이전 진행 기록을 불러왔습니다.');
            await restoreLastSession();
        }
    });

    dbDisconBtn?.addEventListener('click', async () => {
        settingsMenu.style.display = 'none';
        await ProgressDB.disconnect();
        updateDBUI('disconnected');
        showSaveToast('🔌 DB 파일 연결이 해제되었습니다.');
    });

    // 폰: 시작은 항상 불러오기 화면. 마지막 세션·DB·작업폴더를 자동 복원하지 않는다.
    // (PC 에서 index.html 을 파일로 열면 PC용 필사타자와 저장소를 같이 써서 PC 앱의 마지막 화면·DB 연결이 열렸다)
    // 같은 파일을 다시 불러오면 processContent 가 '이어서 하시겠습니까?' 로 진행 기록을 이어 준다.
    updateWsUI(null);

});
