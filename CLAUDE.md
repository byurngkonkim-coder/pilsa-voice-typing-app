# 필사타자_폰

- **목적**: 안드로이드 폰 Chrome 용 음성필사 웹앱 (홈 화면 추가 PWA). PC용 `../필사타자_Claude` 에서 복사해 분리한 별도 프로젝트 — **PC용 소스는 수정하지 않는다**(사용자 결정 2026-11-27).
- **공개 저장소**: 이 폴더가 그대로 GitHub Pages 로 배포된다. 개인 정보·업무 자료·개발 문서(intent·회고)는 이 폴더에 두지 않는다 → PC용 저장소 `docs/` 에 둔다.
- **테스트 명령**: `for f in scripts/test_*.js; do node "$f" || exit 1; done` (Git Bash)
- **캐시 표지**: `script.js`·`style.css` 수정 후 `index.html` 의 `?v=` 를 올린다.
- **커밋 작성자**: 이 저장소는 GitHub noreply 이메일로 커밋한다(`git config user.email` 로컬 설정).
