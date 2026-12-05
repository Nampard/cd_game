# AGENTS.md — 프로젝트 에이전트 작업 규약

본 문서는 **〈커리어 디펜더즈: 슬롯 워즈 (2022 개정 교육과정 고등학교 '성공적인 직업생활' 퀴즈 워게임)〉** 프로젝트에서 작업하는 AI 에이전트 및 개발자가 반드시 준수해야 하는 최우선 작업 규약입니다.

---

## 1. 핵심 참조 문서 및 의사결정 우선순위

모든 작업을 시작하기 전에 아래 두 문서를 반드시 먼저 확인하고 동기화해야 합니다.

1. **[adr.md](file:///Users/nampard/project/gem_game/adr.md) (아키텍처 결정 기록 — 최우선 준수)**
   * 사용자가 직접 확정한 4대 핵심 기획·아키텍처 결정(`ADR-001` ~ `ADR-004`)과 기술 스택 결정(`ADR-005`)이 기록되어 있습니다.
   * **불변 원칙 요약:**
     * **ADR-001 (코어 루프):** 퀴즈 정답 → 코인/스핀 토큰 획득 & 콤보 누적 → 슬롯머신 회전(콤보 비례 잭팟 확률 상승) → 유닛 소환
     * **ADR-002 (전투 방식):** 횡스크롤 라인 배틀 (냥코대전쟁/팔라독 스타일, 좌측 아군 기지 ↔ 우측 적 기지)
     * **ADR-003 (영웅 컨셉):** '성공적인 직업생활' 교과 연계 직업/진로 테마 영웅 6종 (안전관리자, 공인노무사, AI 엔지니어, 스타트업 창업가, 진로상담교사, NCS 마스터)
     * **ADR-004 (교과 범위):** 2022 개정 교육과정 전 단원(6대 대단원) 통합 지원 + 단원별 스테이지 선택 기능
   * 새로운 아키텍처 변경이나 기획 결정이 발생할 경우, 코드를 수정하기 전 또는 직후에 반드시 [adr.md](file:///Users/nampard/project/gem_game/adr.md)에 신규 ADR 항목(`ADR-006` 등)으로 기록합니다.

2. **[roadmap.md](file:///Users/nampard/project/gem_game/roadmap.md) (프로젝트 로드맵)**
   * 현재 달성된 마일스톤(`Phase 1~2`)과 향후 고도화 단계(`Phase 3~5`)를 관리합니다.
   * 기능을 완료하거나 새로운 작업 단계가 추가될 때마다 [roadmap.md](file:///Users/nampard/project/gem_game/roadmap.md)의 체크박스(`- [x]`)와 진행 상태를 즉시 업데이트합니다.

---

## 2. 디렉토리 및 파일 구조 규약

```text
/Users/nampard/project/gem_game/
├── agents.md                  # [본 문서] 에이전트 작업 규약 및 가이드라인
├── adr.md                     # 아키텍처 및 사용자 기획 결정 기록 (ADR-001 ~ ADR-009)
├── roadmap.md                 # 단계별 개발 로드맵 및 진행 현황
├── index.html                 # 메인 게임 엔트리 (별도 번들러 없이 즉시 실행 가능해야 함)
├── assets/
│   └── sprites/               # 직업 영웅 6종, 보스 6종, 기지 등 커스텀 SVG 그래픽 에셋
├── css/
│   └── style.css              # 아케이드 워게임 UI, 슬롯머신 애니메이션, 반응형 스타일
├── js/
│   ├── vendor/three.min.js    # Three.js r170 (file:// 실행용 클래식 스크립트, window.THREE)
│   ├── battle3d.js            # Three.js 3D 디오라마 전장 렌더러, 절차적 영웅·적·보스 모델, 이펙트, 초상화 생성 (ADR-009)
│   ├── sprites.js             # [레거시] 2D 관절 렌더러 — 현재 index.html에서 로드하지 않음
│   └── game.js                # 60틱 고정 스텝 전투 규칙, 슬롯머신, OMR 퀴즈 컨트롤러, 사운드 엔진
├── scripts/
│   ├── crawl_curriculum.py    # 2022 개정 교육과정 크롤러 및 퀴즈 데이터 빌더
│   └── generate_assets.py     # 유닛·보스·기지 SVG 그래픽 에셋 생성 및 sprites.js 빌더
└── data/
    ├── curriculum_quiz.json   # 구조화된 교육과정 단원 및 퀴즈 원본 JSON
    └── curriculum_quiz.js     # 브라우저 로컬 실행을 위한 window.CURRICULUM_DATA 스크립트
```

---

## 3. 교육과정 및 퀴즈 데이터 규약 (Data Integrity Rules)

1. **2022 개정 교육과정 정합성:**
   * 모든 퀴즈 문항은 2022 개정 교육과정 고등학교 **'성공적인 직업생활'** (및 연계 전문 공통 과목인 노동인권과 산업안전보건, 디지털과 직업생활) 성취기준에 부합해야 합니다.
2. **문항 필수 스키마:**
   * 각 문항은 반드시 `id`, `unit` (1~6단원), `standard` (`[성직 01-01]` 형식), `question`, `options` (4지선다 배열), `answer` (정답 인덱스 0~3), `explanation` (학습용 상세 해설), `keyword` (핵심 개념어)를 모두 포함해야 합니다.
3. **데이터 동기화 파이프라인:**
   * 문항을 추가·수정할 때는 [scripts/crawl_curriculum.py](file:///Users/nampard/project/gem_game/scripts/crawl_curriculum.py)를 수정한 뒤 실행(`python3 scripts/crawl_curriculum.py`)하여 `data/curriculum_quiz.json`과 `data/curriculum_quiz.js`가 항상 동일한 데이터를 유지하도록 합니다.
4. **암기 방지 셔플:**
   * 인게임 출제 시 정답 번호(`1~4`)만 외워서 푸는 것을 방지하기 위해 보기(`options`) 순서를 런타임에 동적 셔플하여 출제해야 합니다.

---

## 4. 코드 품질 및 검증 규약 (Code & Verification Rules)

1. **무의존성 즉시 실행 (Zero-Build Portability):**
   * 학교 실습실이나 학생 개인 PC에서 서버 구축 없이 [index.html](file:///Users/nampard/project/gem_game/index.html)만 열어도 모든 기능(전투, 퀴즈, 슬롯, 효과음, 오답노트)이 100% 동작해야 합니다 (`file://` 프로토콜 호환성 유지).
2. **외부 에셋 의존성 최소화:**
   * 이미지 깨짐이나 오디오 파일 누락을 방지하기 위해 캐릭터·이펙트는 Three.js 프리미티브로 절차적으로 생성하고(`js/battle3d.js`, 외부 모델·텍스처 파일 금지), 효과음은 Web Audio API 신디사이저(`SoundFX` 클래스)로 생성합니다.
   * Three.js는 반드시 로컬 `js/vendor/three.min.js`(클래식 스크립트)로 로드합니다. ES 모듈(`type="module"`)이나 CDN 의존은 `file://` 실행을 깨뜨리므로 쓰지 않습니다.
3. **구문 및 동작 검증 필수:**
   * JavaScript 파일 수정 후에는 반드시 구문 검사(예: JavaScriptCore `jsc -e "checkSyntax(...)"` 또는 브라우저 검증)를 수행하여 런타임 에러가 없음을 확인합니다.
4. **문서 최신화 의무:**
   * 코드 변경이 아키텍처나 기획 요소에 영향을 주면 [adr.md](file:///Users/nampard/project/gem_game/adr.md)를 갱신하고, 로드맵 항목을 구현했으면 [roadmap.md](file:///Users/nampard/project/gem_game/roadmap.md)에 즉시 반영합니다.
