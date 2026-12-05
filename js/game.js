/**
 * 커리어 디펜더즈: 슬롯 워즈 (Career Defenders: Slot Wars)
 * 2022 개정 교육과정 고등학교 '성공적인 직업생활' 퀴즈 + 슬롯머신 횡스크롤 라인 워게임
 *
 * 이 파일은 게임 규칙(퀴즈·슬롯·전투 시뮬레이션)과 DOM UI를 담당한다.
 * 전장 그리기는 js/battle3d.js(Three.js)가 맡는다 (ADR-009).
 */

(function () {
  "use strict";

  const DATA = window.CURRICULUM_DATA || { units: [], quizzes: [] };
  const FIELD_W = 1360;
  const TICK_MS = 1000 / 60;

  // ==================== 직업/진로 테마 영웅 6종 정의 (ADR-003) ====================
  const HERO_TYPES = [
    {
      id: "safety",
      name: "산업안전관리자",
      role: "근접 탱커, 넉백",
      color: "#f28c28",
      hp: 420,
      atk: 34,
      range: 55,
      speed: 1.05,
      atkCooldown: 55,
      knockback: 10,
      quotes: ["하인리히 1:29:300 예방!", "작업중지권 발동!", "MSDS 안전수칙 준수!", "무재해 현장 수호!"],
      desc: "튼튼한 체력과 안전 방패로 맨 앞줄을 지키고, 적을 밀어냅니다. Ⅴ단원 산업안전보건과 연결돼요."
    },
    {
      id: "labor",
      name: "공인노무사",
      role: "중거리 딜러, 기절",
      color: "#e9b73c",
      hp: 250,
      atk: 54,
      range: 145,
      speed: 1.15,
      atkCooldown: 52,
      stunChance: 0.35,
      quotes: ["근로계약서 서면 교부!", "연소근로자 1일 7시간!", "주휴수당 지급 명령!", "부당해고 구제 신청!"],
      desc: "근로기준법 법봉을 던져 적을 맞히고, 일정 확률로 기절시킵니다. Ⅴ단원 근로기준법과 노동인권에 해당해요."
    },
    {
      id: "ai_eng",
      name: "AI 엔지니어",
      role: "원거리 광역 레이저",
      color: "#38d6f0",
      hp: 190,
      atk: 62,
      range: 235,
      speed: 1.0,
      atkCooldown: 60,
      aoeRadius: 65,
      quotes: ["디지털 전환(DX) 가동!", "스마트 자동화 드론!", "알고리즘 최적화!", "빅데이터 정밀 타격!"],
      desc: "뒤에서 드론 레이저를 쏴 주변 적을 한꺼번에 공격합니다. Ⅵ단원 디지털 전환과 미래 직업에 해당해요."
    },
    {
      id: "founder",
      name: "스타트업 창업가",
      role: "고속 돌격, 연타",
      color: "#ff6b3d",
      hp: 290,
      atk: 48,
      range: 70,
      speed: 1.65,
      atkCooldown: 38,
      quotes: ["슘페터 기업가정신!", "창조적 파괴 돌격!", "특허, 지식재산권 확보!", "블루오션 개척!"],
      desc: "로켓 배낭으로 빠르게 돌진해 연속으로 찌릅니다. Ⅲ단원 취업과 창업에 해당해요."
    },
    {
      id: "counselor",
      name: "진로상담교사",
      role: "아군 회복",
      color: "#b68cff",
      hp: 210,
      atk: 32,
      healAmount: 38,
      range: 200,
      speed: 1.0,
      atkCooldown: 58,
      quotes: ["홀랜드 RIASEC 코칭!", "슈퍼의 탐색기 응원!", "SWOT 강점 분석!", "나-전달법 공감 치유!"],
      desc: "가장 많이 다친 아군을 치료하고, 나침반 지팡이로 적을 견제합니다. Ⅰ, Ⅱ, Ⅳ단원 진로 설계와 직업윤리에 해당해요."
    },
    {
      id: "ncs_master",
      name: "NCS 마스터",
      role: "전설 올라운더, 광역 기절",
      color: "#ff5cb4",
      hp: 580,
      atk: 88,
      range: 185,
      speed: 1.3,
      atkCooldown: 44,
      aoeRadius: 85,
      stunChance: 0.4,
      quotes: ["NCS 10대 직업기초능력!", "STAR 기법 완벽 구현!", "4대 사회보험 완전 보장!", "커리어 그랜드슬램!"],
      desc: "10대 직업기초능력을 모두 갖춘 전설 영웅. 넓은 범위 충격파로 여러 적을 동시에 기절시킵니다. 전 단원을 아울러요."
    }
  ];
  const heroById = Object.fromEntries(HERO_TYPES.map((h) => [h.id, h]));

  // ==================== 사운드 엔진 (Web Audio API) ====================
  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    }
    playTone(freq, type = "sine", duration = 0.12, vol = 0.12, delay = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }
    quizCorrect() {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.playTone(n, "triangle", i === 3 ? 0.25 : 0.14, 0.15, i * 0.08));
    }
    quizWrong() {
      this.playTone(220, "sawtooth", 0.18, 0.12, 0);
      this.playTone(174.61, "sawtooth", 0.28, 0.12, 0.15);
    }
    reelTick() {
      this.playTone(380 + Math.random() * 220, "square", 0.04, 0.05, 0);
    }
    reelStop() {
      this.playTone(240, "square", 0.08, 0.1, 0);
    }
    jackpot() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((n, i) => this.playTone(n, "square", 0.16, 0.14, i * 0.09));
    }
    cannon() {
      this.playTone(140, "sawtooth", 0.45, 0.22, 0);
      this.playTone(95, "square", 0.55, 0.2, 0.1);
      this.playTone(60, "sine", 0.8, 0.3, 0.3);
    }
    summon() {
      this.playTone(660, "sine", 0.1, 0.08, 0);
      this.playTone(990, "sine", 0.14, 0.08, 0.06);
    }
  }
  const sfx = new SoundFX();

  // ==================== 게임 상태 ====================
  const state = {
    currentUnitId: 1,
    allUnitsQuizMode: false,
    clearedStages: JSON.parse(localStorage.getItem("cd_cleared_stages") || "[]"),
    wrongQuizIds: JSON.parse(localStorage.getItem("cd_wrong_quizzes") || "[]"),

    spinTokens: 3,
    careerCoins: 150,
    quizCombo: 0,
    maxCombo: 0,
    upgradeLevel: 1,
    cannonCharge: 0,

    quizCorrectCount: 0,
    quizTotalCount: 0,
    unitsSummonedCount: 0,

    allyBaseHp: 1600,
    allyBaseMaxHp: 1600,
    enemyBaseHp: 1200,
    enemyBaseMaxHp: 1200,

    allies: [],
    enemies: [],

    enemySpawnTimer: 0,
    enemyWaveCount: 0,
    bossSpawned: false,
    isSpinning: false,
    gameOver: false,

    currentQuiz: null,
    quizAnswered: false,
    quizDeck: []
  };

  // ==================== DOM ====================
  const $ = (id) => document.getElementById(id);
  const el = {
    canvas: $("battleCanvas"),
    fxLayer: $("fxLayer"),
    flashLayer: $("flashLayer"),
    allyHpBar: $("allyHpBar"),
    allyHpText: $("allyHpText"),
    enemyHpBar: $("enemyHpBar"),
    enemyHpText: $("enemyHpText"),
    enemyBaseName: $("enemyBaseName"),
    stageTitle: $("currentStageTitle"),
    stageNum: $("stageNumText"),
    spinTokens: $("spinTokenText"),
    coins: $("careerCoinText"),
    combo: $("quizComboText"),
    comboFill: $("comboFill"),
    jackpot: $("jackpotRateText"),
    allyCount: $("allyUnitCount"),
    enemyCount: $("enemyUnitCount"),
    upgradeLv: $("upgradeLvText"),
    cannonText: $("cannonChargeText"),
    cannonPips: $("cannonPips"),
    wrongBadge: $("wrongCountBadge"),
    synergyRail: $("synergyRail"),
    shieldAlert: $("shieldAlert"),
    btnSpinOnce: $("btnSpinOnce"),
    btnSpinTriple: $("btnSpinTriple"),
    btnQuickGuard: $("btnQuickGuard"),
    btnUpgrade: $("btnUpgradeBase"),
    btnCannon: $("btnBaseCannon"),
    slotMsg: $("slotResultBanner"),
    reels: $("slotFrame"),
    quizStd: $("quizStandardTag"),
    quizKw: $("quizKeywordTag"),
    quizScope: $("quizFilterIndicator"),
    quizNo: $("quizNoText"),
    quizQ: $("quizQuestionText"),
    quizOpts: $("quizOptionsGrid"),
    quizFb: $("quizFeedbackText"),
    btnNext: $("btnNextQuiz")
  };
  const comboEl = document.querySelector(".res.combo");

  // ==================== 3D 렌더러 연결 ====================
  const noop = () => {};
  let R = {
    setStage: noop, sync: noop, render: noop, clear: noop, floatText: noop, floatTextOn: noop,
    particles: noop, attackFx: noop, baseHitFx: noop, healFx: noop, shieldBreakFx: noop, cannonFx: noop
  };
  if (window.Battle3D && window.Battle3D.supported()) {
    try {
      R = window.Battle3D.create(el.canvas, el.fxLayer, el.flashLayer);
    } catch (err) {
      console.error(err);
      $("webglFallback").classList.remove("hidden");
    }
  } else {
    $("webglFallback").classList.remove("hidden");
  }

  let PORTRAITS = { hero: {}, boss: {} };
  try {
    if (window.Battle3D && window.Battle3D.supported()) {
      PORTRAITS = window.Battle3D.makePortraits(HERO_TYPES.map((h) => h.id), DATA.units);
    }
  } catch (err) {
    console.warn("초상화 생성 실패", err);
  }
  const heroImg = (id) => PORTRAITS.hero[id] || `assets/sprites/hero_${id}.svg`;
  const bossImg = (id) => PORTRAITS.boss[id] || `assets/sprites/boss_${id}.svg`;

  // ==================== 유틸 ====================
  const textCache = new Map();
  function setText(node, value) {
    const v = String(value);
    if (textCache.get(node) !== v) {
      node.textContent = v;
      textCache.set(node, v);
    }
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ==================== 스테이지 ====================
  function getStageMeta(unitId) {
    return DATA.units.find((u) => u.id === unitId) || DATA.units[0];
  }

  function startStage(unitId) {
    state.currentUnitId = unitId;
    const stageMeta = getStageMeta(unitId);

    Object.assign(state, {
      spinTokens: 3,
      careerCoins: 150,
      quizCombo: 0,
      maxCombo: 0,
      upgradeLevel: 1,
      cannonCharge: 0,
      quizCorrectCount: 0,
      quizTotalCount: 0,
      unitsSummonedCount: 0,
      allyBaseMaxHp: 1600,
      allyBaseHp: 1600,
      enemyBaseMaxHp: stageMeta.recommendedHp || 1500,
      enemyBaseHp: stageMeta.recommendedHp || 1500,
      allies: [],
      enemies: [],
      enemySpawnTimer: 60,
      enemyWaveCount: 0,
      bossSpawned: false,
      gameOver: false
    });

    R.setStage(stageMeta);
    document.documentElement.style.setProperty("--enemy", stageMeta.bossColor || "#8a3ffc");

    spawnAllyUnit(HERO_TYPES[0], 1, "초기 경비 투입!");
    spawnEnemyUnit(false);

    buildQuizDeck();
    loadNextQuiz();
    updateHUD();
  }

  // ==================== 퀴즈 (OMR 답안지) ====================
  function buildQuizDeck() {
    let pool = DATA.quizzes.slice();
    if (!state.allUnitsQuizMode) {
      const unitPool = pool.filter((q) => q.unit === state.currentUnitId);
      if (unitPool.length > 0) pool = unitPool;
    }
    state.quizDeck = shuffle(pool);
  }

  const DEFAULT_HINT =
    '<span class="hint">숫자 <kbd>1</kbd>~<kbd>4</kbd>로 답을 고르고, <kbd>Space</kbd>로 다음 문제, <kbd>S</kbd>로 슬롯을 돌릴 수 있어요.</span>';

  function loadNextQuiz() {
    if (state.quizDeck.length === 0) buildQuizDeck();
    const rawQuiz = state.quizDeck.pop();
    // 보기 순서 셔플 (AGENTS.md 3-4: 번호 암기 방지)
    const indices = shuffle([0, 1, 2, 3]);
    state.currentQuiz = {
      ...rawQuiz,
      shuffledOptions: indices.map((i) => rawQuiz.options[i]),
      shuffledAnswer: indices.indexOf(rawQuiz.answer)
    };
    state.quizAnswered = false;

    setText(el.quizStd, rawQuiz.standard);
    setText(el.quizKw, rawQuiz.keyword);
    setText(el.quizScope, state.allUnitsQuizMode ? "전 단원에서 출제 중" : `${state.currentUnitId}단원만 출제 중`);
    el.quizScope.title = state.allUnitsQuizMode ? "눌러서 현재 단원만 내기" : "눌러서 전 단원에서 섞어 내기";
    setText(el.quizNo, state.quizTotalCount + 1);
    el.quizQ.textContent = rawQuiz.question;

    el.quizOpts.innerHTML = "";
    state.currentQuiz.shuffledOptions.forEach((optText, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.className = "ans";
      btn.innerHTML = `<span class="bub">${idx + 1}</span><span class="txt">${escapeHtml(optText)}</span>`;
      btn.addEventListener("click", () => handleQuizAnswer(idx));
      li.appendChild(btn);
      el.quizOpts.appendChild(li);
    });

    el.quizFb.innerHTML = DEFAULT_HINT;
    el.btnNext.hidden = true;
  }

  const MARK_CIRCLE =
    '<svg class="grade" viewBox="0 0 58 58" preserveAspectRatio="none" aria-hidden="true"><path d="M16 9 C 32 1, 55 10, 52 31 C 49 51, 20 56, 8 40 C 0 27, 11 11, 30 7"/></svg>';
  const MARK_SLASH =
    '<svg class="grade" viewBox="0 0 58 58" preserveAspectRatio="none" aria-hidden="true"><path d="M6 52 C 20 38, 38 20, 54 5"/></svg>';

  function handleQuizAnswer(selectedIdx) {
    if (state.quizAnswered || state.gameOver) return;
    state.quizAnswered = true;
    state.quizTotalCount++;

    const q = state.currentQuiz;
    const btns = el.quizOpts.querySelectorAll(".ans");
    btns.forEach((b) => (b.disabled = true));
    const chosen = btns[selectedIdx];
    chosen.classList.add("marked");
    const correctBtn = btns[q.shuffledAnswer];
    correctBtn.classList.add("correct");
    correctBtn.querySelector(".bub").insertAdjacentHTML("beforeend", MARK_CIRCLE);

    const explanation = `<span class="note">${escapeHtml(q.explanation)}</span>`;

    if (selectedIdx === q.shuffledAnswer) {
      sfx.quizCorrect();
      state.quizCorrectCount++;
      state.quizCombo++;
      state.maxCombo = Math.max(state.maxCombo, state.quizCombo);

      const bonusToken = state.quizCombo >= 3 && state.quizCombo % 3 === 0 ? 2 : 1;
      const earnedCoins = 80 + Math.min(state.quizCombo * 15, 90);
      state.spinTokens += bonusToken;
      state.careerCoins += earnedCoins;
      state.cannonCharge = Math.min(3, state.cannonCharge + 1);

      // 학습 각성: 필드 위 아군 소량 회복
      state.allies.forEach((a) => {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.12));
        R.healFx(a);
      });

      // ADR-006: 보스 실드 파괴
      state.enemies.forEach((e) => {
        if (e.isBoss && e.shieldActive) {
          e.shieldActive = false;
          const breakDmg = Math.round(e.maxHp * 0.25);
          e.hp = Math.max(1, e.hp - breakDmg);
          e.stunTimer = 180;
          R.shieldBreakFx(e);
          R.floatTextOn(e, `실드 파괴 -${breakDmg}`, "shield");
        }
      });

      R.floatText(260, 70, `정답! 토큰 +${bonusToken}`, "gold", true);
      el.quizFb.innerHTML = `<span class="verdict ok">정답</span>${state.quizCombo}연속 정답. 토큰 +${bonusToken}, 자금 +${earnedCoins}G<br/>${explanation}`;
    } else {
      sfx.quizWrong();
      chosen.classList.add("wrong");
      chosen.querySelector(".bub").insertAdjacentHTML("beforeend", MARK_SLASH);
      state.quizCombo = 0;
      state.careerCoins += 25;

      if (!state.wrongQuizIds.includes(q.id)) {
        state.wrongQuizIds.push(q.id);
        localStorage.setItem("cd_wrong_quizzes", JSON.stringify(state.wrongQuizIds));
      }
      el.quizFb.innerHTML = `<span class="verdict no">오답</span>오답노트에 저장했어요. 격려 자금 +25G<br/>${explanation}`;
    }

    el.btnNext.hidden = false;
    updateHUD();
  }

  // ==================== 슬롯머신 (ADR-001) ====================
  function getJackpotProbability() {
    return Math.min(0.65, 0.2 + state.quizCombo * 0.07);
  }

  function cellHtml(hero) {
    return `<div class="cell"><img src="${heroImg(hero.id)}" alt="" /><span>${hero.name}</span></div>`;
  }

  function setReelIdle(idx, hero) {
    const reel = $(`reel${idx}`);
    const strip = reel.querySelector(".reel-strip");
    strip.style.transition = "none";
    strip.style.transform = "translateY(0)";
    strip.innerHTML = cellHtml(hero);
    reel.dataset.hero = hero.id;
  }

  function rollSlotOutcome(forceHighTier = false) {
    const jackpotProb = getJackpotProbability();
    const roll = Math.random();
    if (forceHighTier || roll < jackpotProb) {
      const chosen = pick(HERO_TYPES);
      return { reels: [chosen, chosen, chosen], matchType: 3, mainHero: chosen };
    }
    if (roll < jackpotProb + 0.42) {
      const main = pick(HERO_TYPES);
      let sub = pick(HERO_TYPES);
      if (sub.id === main.id) sub = HERO_TYPES[(HERO_TYPES.indexOf(main) + 1) % HERO_TYPES.length];
      return { reels: Math.random() < 0.5 ? [main, main, sub] : [sub, main, main], matchType: 2, mainHero: main, subHero: sub };
    }
    const pool = shuffle(HERO_TYPES.slice());
    return { reels: [pool[0], pool[1], pool[2]], matchType: 1, mainHero: pool[1], subHero: pool[0] };
  }

  function spinSlotMachine(isTripleHyper = false) {
    const cost = isTripleHyper ? 3 : 1;
    if (state.isSpinning || state.gameOver || state.spinTokens < cost) return;

    state.spinTokens -= cost;
    state.isSpinning = true;
    updateHUD();

    el.reels.classList.remove("jackpot");
    el.slotMsg.textContent = isTripleHyper ? "하이퍼 스핀! ★3 챔피언이 확정이에요." : "슬롯이 돌아가는 중…";

    const outcome = rollSlotOutcome(isTripleHyper);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastStop = 0;

    [0, 1, 2].forEach((idx) => {
      const reel = $(`reel${idx}`);
      reel.classList.remove("win");
      const strip = reel.querySelector(".reel-strip");
      const current = heroById[reel.dataset.hero] || HERO_TYPES[idx];
      const filler = [];
      const count = 12 + idx * 6;
      for (let i = 0; i < count; i++) filler.push(pick(HERO_TYPES));
      const seq = [current, ...filler, outcome.reels[idx]];
      strip.style.transition = "none";
      strip.style.transform = "translateY(0)";
      strip.innerHTML = seq.map(cellHtml).join("");
      const cellH = reel.clientHeight;
      const dur = reduce ? 10 : 900 + idx * 380;
      lastStop = Math.max(lastStop, dur);
      void strip.offsetHeight;
      reel.classList.add("spinning");
      strip.style.transition = `transform ${dur}ms cubic-bezier(0.12, 0.62, 0.2, 1.04)`;
      strip.style.transform = `translateY(${-(seq.length - 1) * cellH}px)`;
      setTimeout(() => {
        reel.classList.remove("spinning");
        setReelIdle(idx, outcome.reels[idx]);
        sfx.reelStop();
      }, dur + 30);
    });

    const ticker = setInterval(() => sfx.reelTick(), 70);
    setTimeout(() => {
      clearInterval(ticker);
      finalizeSlotSummon(outcome, isTripleHyper);
    }, lastStop + 80);
  }

  function finalizeSlotSummon(outcome, isTripleHyper) {
    state.isSpinning = false;
    const reelEls = [0, 1, 2].map((i) => $(`reel${i}`));
    const m = outcome.mainHero;
    const s = outcome.subHero;

    if (outcome.matchType === 3) {
      sfx.jackpot();
      el.reels.classList.add("jackpot");
      reelEls.forEach((r) => r.classList.add("win"));
      spawnAllyUnit(m, 3, `★3 ${m.quotes[0]}`);
      if (isTripleHyper) {
        spawnAllyUnit(HERO_TYPES[0], 2, "하이퍼 호위대 출격!");
        spawnAllyUnit(HERO_TYPES[2], 2, "하이퍼 드론 지원!");
        el.slotMsg.innerHTML = `<b>하이퍼 잭팟.</b> ★3 ${m.name}와 ★2 호위대 두 명이 함께 출격했어요.`;
      } else {
        el.slotMsg.innerHTML = `<b>세 칸 일치.</b> ★3 챔피언 ${m.name} 출격! 체력과 공격력이 2.2배예요.`;
      }
    } else if (outcome.matchType === 2) {
      sfx.summon();
      reelEls.forEach((r, i) => outcome.reels[i].id === m.id && r.classList.add("win"));
      spawnAllyUnit(m, 2, `★2 ${m.quotes[0]}`);
      spawnAllyUnit(s, 1, s.quotes[1]);
      el.slotMsg.innerHTML = `<b>두 칸 일치.</b> ★2 베테랑 ${m.name}와 ${s.name}가 출격했어요.`;
    } else {
      sfx.summon();
      spawnAllyUnit(m, 1, m.quotes[0]);
      spawnAllyUnit(s, 1, s.quotes[0]);
      el.slotMsg.innerHTML = `${m.name}와 ${s.name}가 전선에 합류했어요.`;
    }

    // ADR-006: 3콤보 이상 피버 보너스
    if (state.quizCombo >= 3) {
      state.careerCoins += 45;
      R.floatText(300, 95, "연속 정답 보너스 +45G", "gold");
    }
    updateHUD();
  }

  // ==================== 시너지 (ADR-006) ====================
  const SYNERGIES = [
    { key: "laborSafety", a: "safety", b: "labor", name: "노동인권 안전 수호", effect: "받는 피해 -20%" },
    { key: "digitalUnicorn", a: "ai_eng", b: "founder", name: "디지털 유니콘", effect: "공격력 +20%" },
    { key: "ncsMastery", a: "counselor", b: "ncs_master", name: "NCS 커리어 마스터", effect: "지속 회복" }
  ];
  let synergyCache = { laborSafety: false, digitalUnicorn: false, ncsMastery: false };
  function computeSynergies() {
    const ids = new Set(state.allies.map((a) => a.id));
    const out = {};
    SYNERGIES.forEach((s) => (out[s.key] = ids.has(s.a) && ids.has(s.b)));
    return out;
  }

  // ==================== 유닛 생성 ====================
  function spawnAllyUnit(heroDef, starRank = 1, spawnQuote = "") {
    const lvMult = 1 + (state.upgradeLevel - 1) * 0.15;
    const starMult = starRank === 3 ? 2.2 : starRank === 2 ? 1.5 : 1.0;
    const totalMult = lvMult * starMult;
    const maxHp = Math.round(heroDef.hp * totalMult);
    state.allies.push({
      team: "ally",
      id: heroDef.id,
      name: heroDef.name,
      color: heroDef.color,
      star: starRank,
      x: 115 + Math.random() * 20,
      y: LANE(),
      maxHp,
      hp: maxHp,
      atk: Math.round(heroDef.atk * totalMult),
      healAmount: heroDef.healAmount ? Math.round(heroDef.healAmount * totalMult) : 0,
      range: heroDef.range,
      speed: heroDef.speed,
      atkCooldownMax: heroDef.atkCooldown,
      atkTimer: 10,
      aoeRadius: heroDef.aoeRadius || 0,
      stunChance: heroDef.stunChance || 0,
      knockback: heroDef.knockback || 0,
      quotes: heroDef.quotes,
      speech: spawnQuote || heroDef.quotes[0],
      speechTimer: 130,
      stunTimer: 0,
      animPhase: Math.random() * Math.PI * 2
    });
    state.unitsSummonedCount++;
  }

  function LANE() {
    return 138 + (Math.random() * 20 - 10);
  }

  function spawnEnemyUnit(isBoss = false) {
    const stageMeta = getStageMeta(state.currentUnitId);
    const stageScale = 1 + (state.currentUnitId - 1) * 0.22;

    if (isBoss) {
      const bossHp = Math.round(680 * stageScale);
      state.enemies.push({
        team: "enemy",
        isBoss: true,
        name: stageMeta.bossName,
        x: FIELD_W - 125,
        y: 138,
        maxHp: bossHp,
        hp: bossHp,
        atk: Math.round(45 * stageScale),
        range: 95,
        speed: 0.65,
        atkCooldownMax: 65,
        atkTimer: 20,
        speech: `나는 ${stageMeta.bossName}! 너희의 진로를 가로막겠다!`,
        speechTimer: 220,
        stunTimer: 0,
        animPhase: 0
      });
      R.floatText(FIELD_W - 300, 60, `단원 보스 ${stageMeta.bossName} 등장`, "danger", true);
      return;
    }

    const idx = Math.floor(Math.random() * stageMeta.enemyNames.length);
    const isRanged = idx === 1;
    const isTank = idx === 2;
    const baseHp = isTank ? 280 : isRanged ? 145 : 195;
    const baseAtk = isTank ? 24 : isRanged ? 28 : 21;

    state.enemies.push({
      team: "enemy",
      isBoss: false,
      archetype: idx,
      name: stageMeta.enemyNames[idx],
      x: FIELD_W - 120 - Math.random() * 15,
      y: LANE(),
      maxHp: Math.round(baseHp * stageScale),
      hp: Math.round(baseHp * stageScale),
      atk: Math.round(baseAtk * stageScale),
      range: isRanged ? 160 : 52,
      speed: isTank ? 0.75 : 1.0,
      atkCooldownMax: isRanged ? 65 : 52,
      atkTimer: 15,
      speech: "",
      speechTimer: 0,
      stunTimer: 0,
      animPhase: Math.random() * Math.PI * 2
    });
  }

  // ==================== 전투 시뮬레이션 (고정 60틱) ====================
  function updateBattle() {
    if (state.gameOver) return;

    state.enemySpawnTimer--;
    if (state.enemySpawnTimer <= 0) {
      state.enemyWaveCount++;
      spawnEnemyUnit(false);
      if (!state.bossSpawned && (state.enemyWaveCount >= 5 || state.enemyBaseHp < state.enemyBaseMaxHp * 0.65)) {
        state.bossSpawned = true;
        spawnEnemyUnit(true);
      }
      state.enemySpawnTimer = Math.max(210, 340 - state.currentUnitId * 15);
    }

    const enemyBaseX = FIELD_W - 95;
    const allyBaseX = 95;
    const synergies = computeSynergies();
    synergyCache = synergies;

    // 1. 아군
    for (let i = state.allies.length - 1; i >= 0; i--) {
      const u = state.allies[i];
      if (u.hp <= 0) {
        state.allies.splice(i, 1);
        continue;
      }
      if (synergies.ncsMastery && Math.random() < 0.03 && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + 4);
      }
      u.animPhase += 0.14;
      if (u.attackAnimTimer > 0) u.attackAnimTimer--;
      if (u.hitFlashTimer > 0) u.hitFlashTimer--;
      if (u.speechTimer > 0) u.speechTimer--;
      if (u.stunTimer > 0) {
        u.stunTimer--;
        continue;
      }
      if (u.atkTimer > 0) u.atkTimer--;

      let target = null;
      let minDist = Infinity;
      for (const e of state.enemies) {
        const dist = e.x - u.x;
        if (dist >= -25 && dist <= u.range && dist < minDist) {
          minDist = dist;
          target = e;
        }
      }
      const canHitBase = enemyBaseX - u.x <= u.range;

      if (target || canHitBase) {
        if (u.atkTimer <= 0) {
          u.atkTimer = u.atkCooldownMax;
          u.attackAnimTimer = 18;

          if (u.healAmount > 0) {
            let wounded = null;
            for (const ally of state.allies) {
              if (ally.hp < ally.maxHp && (!wounded || ally.hp / ally.maxHp < wounded.hp / wounded.maxHp)) {
                wounded = ally;
              }
            }
            if (wounded) {
              wounded.hp = Math.min(wounded.maxHp, wounded.hp + u.healAmount);
              R.healFx(wounded);
              R.floatTextOn(wounded, `+${u.healAmount}`, "heal");
            }
          }

          if (target) {
            performAttack(u, target, synergies);
          } else {
            state.enemyBaseHp = Math.max(0, state.enemyBaseHp - u.atk);
            R.baseHitFx("enemy");
            R.floatText(enemyBaseX - 40, 105 + (Math.random() * 30 - 15), `-${u.atk}`, "gold");
            if (state.enemyBaseHp <= 0) {
              handleStageEnd(true);
              return;
            }
          }

          if (Math.random() < 0.22 && u.quotes && u.quotes.length) {
            u.speech = pick(u.quotes);
            u.speechTimer = 95;
          }
        }
      } else {
        u.x = Math.min(enemyBaseX - 35, u.x + u.speed);
      }
    }

    // 2. 적군
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        const rewardG = e.isBoss ? 120 : 30;
        state.careerCoins += rewardG;
        R.floatTextOn(e, `+${rewardG}G`, "gold");
        state.enemies.splice(i, 1);
        continue;
      }

      if (e.isBoss && !e.shieldTriggered && e.hp <= e.maxHp * 0.5) {
        e.shieldTriggered = true;
        e.shieldActive = true;
        e.speech = "불공정 계약 실드! 문제를 못 풀면 뚫지 못한다!";
        e.speechTimer = 260;
        R.floatTextOn(e, "실드 발동", "shield");
      }

      e.animPhase += 0.12;
      if (e.attackAnimTimer > 0) e.attackAnimTimer--;
      if (e.hitFlashTimer > 0) e.hitFlashTimer--;
      if (e.speechTimer > 0) e.speechTimer--;
      if (e.stunTimer > 0) {
        e.stunTimer--;
        continue;
      }
      if (e.atkTimer > 0) e.atkTimer--;

      let target = null;
      let minDist = Infinity;
      for (const a of state.allies) {
        const dist = e.x - a.x;
        if (dist >= -25 && dist <= e.range && dist < minDist) {
          minDist = dist;
          target = a;
        }
      }
      const canHitBase = e.x - allyBaseX <= e.range;

      if (target || canHitBase) {
        if (e.atkTimer <= 0) {
          e.atkTimer = e.atkCooldownMax;
          e.attackAnimTimer = 18;
          const incomingMult = synergies.laborSafety ? 0.8 : 1.0;
          const dmg = Math.max(1, Math.round(e.atk * incomingMult));
          if (target) {
            target.hp -= dmg;
            target.hitFlashTimer = 8;
            R.attackFx(e, target);
            R.floatTextOn(target, `-${dmg}`, "hurt");
          } else {
            state.allyBaseHp = Math.max(0, state.allyBaseHp - dmg);
            R.baseHitFx("ally");
            R.floatText(allyBaseX + 30, 105 + (Math.random() * 30 - 15), `-${dmg}`, "hurt");
            if (state.allyBaseHp <= 0) {
              handleStageEnd(false);
              return;
            }
          }
        }
      } else {
        e.x = Math.max(allyBaseX + 35, e.x - e.speed);
      }
    }
  }

  function performAttack(attacker, defender, synergies) {
    const rawDmg = Math.round(attacker.atk * (synergies.digitalUnicorn ? 1.2 : 1.0));
    R.attackFx(attacker, defender);

    if (attacker.aoeRadius > 0) {
      state.enemies.forEach((e) => {
        if (Math.abs(e.x - defender.x) <= attacker.aoeRadius) {
          const effDmg = e.shieldActive ? Math.max(1, Math.round(rawDmg * 0.35)) : rawDmg;
          e.hp -= effDmg;
          e.hitFlashTimer = 8;
          if (attacker.stunChance && Math.random() < attacker.stunChance) e.stunTimer = 55;
        }
      });
      R.floatTextOn(defender, `-${rawDmg}`, defender.shieldActive ? "shield" : "dmg");
    } else {
      const effDmg = defender.shieldActive ? Math.max(1, Math.round(rawDmg * 0.35)) : rawDmg;
      defender.hp -= effDmg;
      defender.hitFlashTimer = 8;
      if (attacker.knockback > 0) defender.x = Math.min(FIELD_W - 105, defender.x + attacker.knockback);
      if (attacker.stunChance && Math.random() < attacker.stunChance) {
        defender.stunTimer = 65;
        R.floatTextOn(defender, "기절", "gold");
      }
      R.floatTextOn(defender, `-${effDmg}`, defender.shieldActive ? "shield" : "dmg");
    }
  }

  // ==================== 전술 명령 ====================
  function fireBaseCannon() {
    if (state.cannonCharge < 3 || state.gameOver) return;
    sfx.cannon();
    state.cannonCharge = 0;
    const dmg = 180 + state.currentUnitId * 45;
    R.cannonFx(state.enemies);
    state.enemies.forEach((e) => {
      e.hp -= dmg;
      e.stunTimer = 80;
      e.x = Math.min(FIELD_W - 105, e.x + 45);
    });
    state.enemyBaseHp = Math.max(1, state.enemyBaseHp - Math.round(dmg * 0.6));
    R.floatText(FIELD_W / 2, 70, `노동청 시정명령! 적 전체 -${dmg}`, "danger", true);
    updateHUD();
  }

  function spawnQuickGuard() {
    if (state.careerCoins < 100 || state.gameOver) return;
    state.careerCoins -= 100;
    sfx.summon();
    spawnAllyUnit(HERO_TYPES[0], 1, "긴급 안전관리 투입!");
    updateHUD();
  }

  function upgradeCareerCompetency() {
    if (state.careerCoins < 150 || state.gameOver) return;
    state.careerCoins -= 150;
    state.upgradeLevel++;
    sfx.quizCorrect();
    state.allies.forEach((a) => {
      a.maxHp = Math.round(a.maxHp * 1.15);
      a.hp = Math.min(a.maxHp, Math.round(a.hp * 1.25));
      a.atk = Math.round(a.atk * 1.15);
      R.healFx(a);
    });
    R.floatText(300, 80, `직무역량 Lv.${state.upgradeLevel}, 전군 공격과 체력 +15%`, "info", true);
    updateHUD();
  }

  // ==================== HUD ====================
  let lastSynergyKey = "";
  let lastShield = null;
  function updateHUD() {
    const stageMeta = getStageMeta(state.currentUnitId);
    setText(el.stageNum, stageMeta.id);
    setText(el.stageTitle, stageMeta.title);
    setText(el.enemyBaseName, stageMeta.bossName);

    el.allyHpBar.style.width = `${Math.max(0, (state.allyBaseHp / state.allyBaseMaxHp) * 100)}%`;
    setText(el.allyHpText, `${state.allyBaseHp} / ${state.allyBaseMaxHp}`);
    el.enemyHpBar.style.width = `${Math.max(0, (state.enemyBaseHp / state.enemyBaseMaxHp) * 100)}%`;
    setText(el.enemyHpText, `${state.enemyBaseHp} / ${state.enemyBaseMaxHp}`);

    setText(el.spinTokens, state.spinTokens);
    setText(el.coins, state.careerCoins);
    setText(el.combo, state.quizCombo);
    const jp = getJackpotProbability();
    setText(el.jackpot, `${Math.round(jp * 100)}%`);
    el.comboFill.style.width = `${((jp - 0.2) / 0.45) * 100}%`;
    comboEl.classList.toggle("fever", state.quizCombo >= 3);

    setText(el.allyCount, `출격 ${state.allies.length}`);
    setText(el.enemyCount, `적 ${state.enemies.length}`);
    setText(el.upgradeLv, state.upgradeLevel);
    setText(el.cannonText, state.cannonCharge >= 3 ? "지금 발사할 수 있어요" : `정답 ${3 - state.cannonCharge}개 더`);
    el.cannonPips.querySelectorAll("i").forEach((p, i) => p.classList.toggle("on", i < state.cannonCharge));
    setText(el.wrongBadge, state.wrongQuizIds.length);

    el.btnSpinOnce.disabled = state.isSpinning || state.spinTokens < 1;
    el.btnSpinTriple.disabled = state.isSpinning || state.spinTokens < 3;
    el.btnQuickGuard.disabled = state.careerCoins < 100;
    el.btnUpgrade.disabled = state.careerCoins < 150;
    el.btnCannon.disabled = state.cannonCharge < 3;

    const synKey = SYNERGIES.filter((s) => synergyCache[s.key]).map((s) => s.key).join(",");
    if (synKey !== lastSynergyKey) {
      lastSynergyKey = synKey;
      el.synergyRail.innerHTML = SYNERGIES.filter((s) => synergyCache[s.key])
        .map((s) => `<span class="syn"><i>${s.effect}</i>${s.name}</span>`)
        .join("");
    }
    const shieldOn = state.enemies.some((e) => e.isBoss && e.shieldActive);
    if (shieldOn !== lastShield) {
      lastShield = shieldOn;
      el.shieldAlert.classList.toggle("hidden", !shieldOn);
    }
  }

  function handleStageEnd(isVictory) {
    state.gameOver = true;
    const stageMeta = getStageMeta(state.currentUnitId);
    if (isVictory && !state.clearedStages.includes(state.currentUnitId)) {
      state.clearedStages.push(state.currentUnitId);
      localStorage.setItem("cd_cleared_stages", JSON.stringify(state.clearedStages));
    }
    updateHUD();
    const stamp = $("resultModalEmoji");
    stamp.textContent = isVictory ? "합격" : "재도전";
    stamp.classList.toggle("fail", !isVictory);
    $("resultModalTitle").textContent = isVictory ? `${stageMeta.id}단원 클리어` : `${stageMeta.id}단원 방어 실패`;
    $("resultModalDesc").textContent = isVictory
      ? `${stageMeta.bossName}을(를) 물리치고 ${stageMeta.title} 단원을 통과했어요.`
      : "학교가 무너졌어요. 오답노트의 해설을 읽고 다시 도전해 보세요.";
    const accuracy = state.quizTotalCount > 0 ? Math.round((state.quizCorrectCount / state.quizTotalCount) * 100) : 0;
    $("resultModalStats").innerHTML = `
      <div><dt>정답률</dt><dd>${accuracy}%</dd></div>
      <div><dt>맞힌 문제</dt><dd>${state.quizCorrectCount} / ${state.quizTotalCount}</dd></div>
      <div><dt>최대 연속 정답</dt><dd>${state.maxCombo}</dd></div>
      <div><dt>소환한 영웅</dt><dd>${state.unitsSummonedCount}</dd></div>
      <div class="wide"><dt>이 단원의 성취기준</dt><dd>${stageMeta.standards.map(escapeHtml).join("<br/>")}</dd></div>
    `;
    $("btnNextStage").textContent = isVictory ? "다음 단원으로" : "다른 단원 고르기";
    $("resultModal").dataset.victory = isVictory ? "1" : "0";
    openModal("resultModal");
  }

  // ==================== 모달 ====================
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    const m = $(id);
    m.classList.remove("hidden");
    const first = m.querySelector("button, input");
    if (first) first.focus();
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  const anyModalOpen = () => Array.from(document.querySelectorAll(".modal")).some((m) => !m.classList.contains("hidden"));

  function renderHeroTray() {
    const tray = $("heroRosterStrip");
    tray.innerHTML = "";
    HERO_TYPES.forEach((h) => {
      const b = document.createElement("button");
      b.className = "fig";
      b.title = `${h.name}: ${h.role}`;
      b.innerHTML = `<img src="${heroImg(h.id)}" alt="" /><span>${h.name}</span>`;
      b.addEventListener("click", openHeroGuideModal);
      tray.appendChild(b);
    });
  }

  function openStageModal() {
    const grid = $("stageSelectGrid");
    const chk = $("chkAllUnitsQuiz");
    chk.checked = state.allUnitsQuizMode;
    grid.innerHTML = "";
    DATA.units.forEach((u) => {
      const card = document.createElement("button");
      card.className = "stage-card" + (u.id === state.currentUnitId ? " current" : "");
      card.innerHTML = `
        <div class="stage-art" style="background: color-mix(in srgb, ${u.bossColor} 30%, #eef1f4)">
          <span class="n">${u.id}</span>
          <img src="${bossImg(u.id)}" alt="" />
          ${state.clearedStages.includes(u.id) ? '<span class="cleared">통과</span>' : ""}
        </div>
        <h3>${escapeHtml(u.title)}</h3>
        <p>${escapeHtml(u.subtitle)}</p>
        <div class="boss">보스 ${escapeHtml(u.bossName)}, 기지 내구도 ${u.recommendedHp}</div>
      `;
      card.addEventListener("click", () => {
        state.allUnitsQuizMode = chk.checked;
        closeModal("stageModal");
        startStage(u.id);
      });
      grid.appendChild(card);
    });
    openModal("stageModal");
  }

  function openStudyModal(filterUnit = "all") {
    const tabsEl = $("studyFilterTabs");
    const listEl = $("studyListContainer");
    const tabs = [
      { id: "all", label: `전체 ${DATA.quizzes.length}문항` },
      { id: "wrong", label: `내 오답 ${state.wrongQuizIds.length}` },
      ...DATA.units.map((u) => ({ id: u.id, label: `${u.id}단원` }))
    ];
    tabsEl.innerHTML = "";
    tabs.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "tab" + (filterUnit === t.id ? " on" : "");
      btn.textContent = t.label;
      btn.addEventListener("click", () => openStudyModal(t.id));
      tabsEl.appendChild(btn);
    });

    let items = DATA.quizzes;
    if (filterUnit === "wrong") items = DATA.quizzes.filter((q) => state.wrongQuizIds.includes(q.id));
    else if (typeof filterUnit === "number") items = DATA.quizzes.filter((q) => q.unit === filterUnit);

    listEl.innerHTML = items.length
      ? items
          .map(
            (q) => `
        <article class="study-item">
          <div class="study-head"><span>${escapeHtml(q.standard)} ${escapeHtml(q.keyword)}</span><span>${q.unit}단원</span></div>
          <div class="study-q">${escapeHtml(q.question)}</div>
          <div class="study-a">정답: ${escapeHtml(q.options[q.answer])}</div>
          <div class="study-exp">${escapeHtml(q.explanation)}</div>
        </article>`
          )
          .join("")
      : `<div class="empty">${filterUnit === "wrong" ? "아직 틀린 문제가 없어요. 문제를 풀다 틀리면 여기에 모여요." : "이 조건에 맞는 문항이 없어요."}</div>`;

    if ($("studyModal").classList.contains("hidden")) openModal("studyModal");
  }

  function openHeroGuideModal() {
    const body = $("heroGuideBody");
    body.innerHTML = `
      <div class="rule-box">
        <h3>슬롯 규칙</h3>
        세 칸이 같으면 <b>★3 챔피언</b> 한 명 (체력, 공격력 2.2배).<br/>
        두 칸이 같으면 <b>★2 베테랑</b> (1.5배)과 지원 영웅 한 명.<br/>
        모두 다르면 영웅 두 명이 함께 나와요.<br/>
        연속으로 맞힐수록 세 칸 일치 확률이 <b>20%에서 최대 65%</b>까지 올라가요.
      </div>
      <div class="hero-grid">
        ${HERO_TYPES.map(
          (h) => `
          <div class="hero-card">
            <img src="${heroImg(h.id)}" alt="${h.name}" />
            <div>
              <h4>${h.name}</h4>
              <div class="role">${h.role}</div>
              <p>${h.desc}</p>
              <div class="stats"><span>체력 ${h.hp}</span><span>공격 ${h.atk}</span><span>사거리 ${h.range}</span></div>
            </div>
          </div>`
        ).join("")}
      </div>
      <div class="syn-list">
        <h3>함께 출격하면 생기는 시너지</h3>
        ${SYNERGIES.map((s) => `${heroById[s.a].name} + ${heroById[s.b].name}: <b>${s.name}</b>, ${s.effect}`).join("<br/>")}
      </div>
    `;
    openModal("heroGuideModal");
  }

  // ==================== 이벤트 ====================
  function bindEvents() {
    el.btnSpinOnce.addEventListener("click", () => spinSlotMachine(false));
    el.btnSpinTriple.addEventListener("click", () => spinSlotMachine(true));
    el.btnQuickGuard.addEventListener("click", spawnQuickGuard);
    el.btnUpgrade.addEventListener("click", upgradeCareerCompetency);
    el.btnCannon.addEventListener("click", fireBaseCannon);
    el.btnNext.addEventListener("click", loadNextQuiz);
    el.quizScope.addEventListener("click", () => {
      state.allUnitsQuizMode = !state.allUnitsQuizMode;
      buildQuizDeck();
      loadNextQuiz();
    });

    $("btnStageModal").addEventListener("click", openStageModal);
    $("btnStudyModal").addEventListener("click", () => openStudyModal("all"));
    $("btnHeroGuideModal").addEventListener("click", openHeroGuideModal);

    const btnSound = $("btnSoundToggle");
    btnSound.addEventListener("click", () => {
      sfx.enabled = !sfx.enabled;
      btnSound.setAttribute("aria-pressed", String(sfx.enabled));
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close")));
    });
    document.querySelectorAll(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m && m.id !== "resultModal") closeModal(m.id);
      });
    });

    $("btnRetryStage").addEventListener("click", () => {
      closeModal("resultModal");
      startStage(state.currentUnitId);
    });
    $("btnNextStage").addEventListener("click", () => {
      closeModal("resultModal");
      if ($("resultModal").dataset.victory === "1") {
        startStage(state.currentUnitId < DATA.units.length ? state.currentUnitId + 1 : 1);
      } else {
        openStageModal();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal").forEach((m) => {
          if (!m.classList.contains("hidden") && m.id !== "resultModal") closeModal(m.id);
        });
        return;
      }
      if (anyModalOpen()) return;
      if (["1", "2", "3", "4"].includes(e.key) && !state.quizAnswered) {
        const btns = el.quizOpts.querySelectorAll(".ans");
        const b = btns[parseInt(e.key, 10) - 1];
        if (b) b.click();
      } else if ((e.code === "Space" || e.code === "Enter") && state.quizAnswered) {
        if (document.activeElement && document.activeElement.tagName === "BUTTON" && e.code === "Enter") return;
        e.preventDefault();
        loadNextQuiz();
      } else if (e.key === "s" || e.key === "S") {
        spinSlotMachine(false);
      }
    });
  }

  // ==================== 메인 루프 ====================
  let lastTs = 0;
  let acc = 0;
  let hudTick = 0;
  function loop(ts) {
    const dt = lastTs ? Math.min(ts - lastTs, 250) : TICK_MS;
    lastTs = ts;
    acc += dt;
    let steps = 0;
    while (acc >= TICK_MS && steps < 8) {
      updateBattle();
      acc -= TICK_MS;
      steps++;
    }
    if (steps >= 8) acc = 0;
    if (++hudTick % 3 === 0 || steps === 0) updateHUD();
    R.sync(state);
    R.render(dt);
    requestAnimationFrame(loop);
  }

  renderHeroTray();
  HERO_TYPES.slice(0, 3).forEach((h, i) => setReelIdle(i, h));
  bindEvents();
  startStage(1);
  requestAnimationFrame(loop);
})();
