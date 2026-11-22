/**
 * 커리어 디펜더즈: 슬롯 워즈 (Career Defenders: Slot Wars)
 * 2022 개정 교육과정 고등학교 '성공적인 직업생활' 퀴즈 + 슬롯머신 횡스크롤 라인 워게임
 */

(function () {
  "use strict";

  const DATA = window.CURRICULUM_DATA || { units: [], quizzes: [] };

  // ==================== 직업/진로 테마 영웅 6종 정의 ====================
  const HERO_TYPES = [
    {
      id: "safety",
      name: "산업안전관리자",
      emoji: "🛡️",
      role: "근접 탱커 · 보호막",
      color: "#22c55e",
      hp: 420,
      atk: 34,
      range: 55,
      speed: 1.05,
      atkCooldown: 55,
      knockback: 10,
      quotes: ["하인리히 1:29:300 예방!", "작업중지권 발동!", "MSDS 안전수칙 준수!", "무재해 현장 수호!"],
      desc: "강력한 체력과 안전 방패로 최전선을 지키는 탱커입니다. (Ⅴ. 근로관계와 산업안전 연계)"
    },
    {
      id: "labor",
      name: "공인노무사",
      emoji: "⚖️",
      role: "중거리 딜러 · 스턴",
      color: "#eab308",
      hp: 250,
      atk: 54,
      range: 145,
      speed: 1.15,
      atkCooldown: 52,
      stunChance: 0.35,
      quotes: ["근로계약서 서면 교부!", "연소근로자 1일 7시간!", "주휴수당 지급 명령!", "부당해고 구제 신청!"],
      desc: "근로기준법 법봉으로 적을 타격하고 일정 확률로 기절(스턴)시킵니다. (Ⅴ. 근로기준법·노동인권 연계)"
    },
    {
      id: "ai_eng",
      name: "AI 엔지니어",
      emoji: "🤖",
      role: "원거리 광역 레이저",
      color: "#38bdf8",
      hp: 190,
      atk: 62,
      range: 235,
      speed: 1.0,
      atkCooldown: 60,
      aoeRadius: 65,
      quotes: ["디지털 전환(DX) 가동!", "스마트 자동화 드론!", "알고리즘 최적화!", "빅데이터 정밀 타격!"],
      desc: "후방에서 디지털 드론 레이저를 발사하여 범위 내 적들을 동시에 타격합니다. (Ⅵ. 디지털과 미래 직업 연계)"
    },
    {
      id: "founder",
      name: "스타트업 창업가",
      emoji: "🚀",
      role: "고속 돌격 · 공속버프",
      color: "#f97316",
      hp: 290,
      atk: 48,
      range: 70,
      speed: 1.65,
      atkCooldown: 38,
      quotes: ["슘페터 기업가정신!", "창조적 파괴 돌격!", "특허·지식재산권 확보!", "블루오션 개척!"],
      desc: "빠른 이동속도와 연타 공격으로 적진을 돌파하며 아군의 사기를 높입니다. (Ⅲ. 취업과 창업 연계)"
    },
    {
      id: "counselor",
      name: "진로상담교사",
      emoji: "🧭",
      role: "아군 회복 · 공격버프",
      color: "#a855f7",
      hp: 210,
      atk: 32,
      healAmount: 38,
      range: 200,
      speed: 1.0,
      atkCooldown: 58,
      quotes: ["홀랜드 RIASEC 코칭!", "슈퍼의 탐색기 응원!", "SWOT 강점 분석!", "나-전달법 공감 치유!"],
      desc: "전방 아군의 체력을 회복시키고 진로 코칭 파동으로 적을 견제합니다. (Ⅰ·Ⅱ. 진로설계와 직업윤리 연계)"
    },
    {
      id: "ncs_master",
      name: "NCS 마스터",
      emoji: "📜",
      role: "전설 올라운더 · 광역각성",
      color: "#ec4899",
      hp: 580,
      atk: 88,
      range: 185,
      speed: 1.3,
      atkCooldown: 44,
      aoeRadius: 85,
      stunChance: 0.4,
      quotes: ["NCS 10대 직업기초능력!", "STAR 기법 완벽 구현!", "4대 사회보험 완전 보장!", "커리어 그랜드슬램!"],
      desc: "10대 직업기초능력을 모두 마스터한 전설 영웅! 강력한 광역 충격파와 스턴을 동시에 구사합니다."
    }
  ];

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
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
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
      this.playTone(523.25, "triangle", 0.12, 0.15, 0);
      this.playTone(659.25, "triangle", 0.12, 0.15, 0.08);
      this.playTone(783.99, "triangle", 0.18, 0.18, 0.16);
      this.playTone(1046.5, "triangle", 0.25, 0.18, 0.24);
    }
    quizWrong() {
      this.playTone(220, "sawtooth", 0.18, 0.12, 0);
      this.playTone(174.61, "sawtooth", 0.28, 0.12, 0.15);
    }
    reelTick() {
      this.playTone(380 + Math.random() * 220, "square", 0.045, 0.06, 0);
    }
    jackpot() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, "square", 0.16, 0.14, idx * 0.09);
      });
    }
    cannon() {
      this.playTone(140, "sawtooth", 0.45, 0.22, 0);
      this.playTone(95, "square", 0.55, 0.2, 0.1);
    }
  }

  const sfx = new SoundFX();

  // ==================== 게임 상태 관리 ====================
  const state = {
    currentUnitId: 1,
    allUnitsQuizMode: false,
    clearedStages: JSON.parse(localStorage.getItem("cd_cleared_stages") || "[]"),
    wrongQuizIds: JSON.parse(localStorage.getItem("cd_wrong_quizzes") || "[]"),

    // 전투 리소스
    spinTokens: 3,
    careerCoins: 150,
    quizCombo: 0,
    maxCombo: 0,
    upgradeLevel: 1,
    cannonCharge: 0,

    // 통계
    quizCorrectCount: 0,
    quizTotalCount: 0,
    unitsSummonedCount: 0,

    // 기지 체력
    allyBaseHp: 1500,
    allyBaseMaxHp: 1500,
    enemyBaseHp: 1200,
    enemyBaseMaxHp: 1200,

    // 액터 배열
    allies: [],
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],

    // 스폰 타이머
    enemySpawnTimer: 0,
    enemyWaveCount: 0,
    bossSpawned: false,
    isSpinning: false,
    gameOver: false,
    cannonFlashTimer: 0,

    // 퀴즈 상태
    currentQuiz: null,
    quizAnswered: false,
    quizDeck: []
  };

  // ==================== DOM 요소 참조 ====================
  const canvas = document.getElementById("battleCanvas");
  const ctx = canvas.getContext("2d");

  const elAllyHpBar = document.getElementById("allyHpBar");
  const elAllyHpText = document.getElementById("allyHpText");
  const elEnemyHpBar = document.getElementById("enemyHpBar");
  const elEnemyHpText = document.getElementById("enemyHpText");
  const elEnemyBaseName = document.getElementById("enemyBaseName");
  const elCurrentStageTitle = document.getElementById("currentStageTitle");
  const elSpinTokenText = document.getElementById("spinTokenText");
  const elCareerCoinText = document.getElementById("careerCoinText");
  const elQuizComboText = document.getElementById("quizComboText");
  const elJackpotRateText = document.getElementById("jackpotRateText");
  const elAllyUnitCount = document.getElementById("allyUnitCount");
  const elEnemyUnitCount = document.getElementById("enemyUnitCount");
  const elUpgradeLvText = document.getElementById("upgradeLvText");
  const elCannonChargeText = document.getElementById("cannonChargeText");
  const elWrongCountBadge = document.getElementById("wrongCountBadge");

  const btnSpinOnce = document.getElementById("btnSpinOnce");
  const btnSpinTriple = document.getElementById("btnSpinTriple");
  const btnQuickGuard = document.getElementById("btnQuickGuard");
  const btnUpgradeBase = document.getElementById("btnUpgradeBase");
  const btnBaseCannon = document.getElementById("btnBaseCannon");
  const elSlotResultBanner = document.getElementById("slotResultBanner");
  const elSlotFrame = document.getElementById("slotFrame");

  const elQuizStandardTag = document.getElementById("quizStandardTag");
  const elQuizKeywordTag = document.getElementById("quizKeywordTag");
  const elQuizFilterIndicator = document.getElementById("quizFilterIndicator");
  const elQuizQuestionText = document.getElementById("quizQuestionText");
  const elQuizOptionsGrid = document.getElementById("quizOptionsGrid");
  const elQuizFeedbackText = document.getElementById("quizFeedbackText");
  const btnNextQuiz = document.getElementById("btnNextQuiz");

  // ==================== 스테이지 초기화 ====================
  function getStageMeta(unitId) {
    return DATA.units.find((u) => u.id === unitId) || DATA.units[0];
  }

  function startStage(unitId) {
    state.currentUnitId = unitId;
    const stageMeta = getStageMeta(unitId);

    state.spinTokens = 3;
    state.careerCoins = 150;
    state.quizCombo = 0;
    state.upgradeLevel = 1;
    state.cannonCharge = 0;
    state.quizCorrectCount = 0;
    state.quizTotalCount = 0;
    state.unitsSummonedCount = 0;

    state.allyBaseMaxHp = 1600;
    state.allyBaseHp = state.allyBaseMaxHp;
    state.enemyBaseMaxHp = stageMeta.recommendedHp || 1500;
    state.enemyBaseHp = state.enemyBaseMaxHp;

    state.allies = [];
    state.enemies = [];
    state.projectiles = [];
    state.particles = [];
    state.floatingTexts = [];

    state.enemySpawnTimer = 60;
    state.enemyWaveCount = 0;
    state.bossSpawned = false;
    state.gameOver = false;
    state.cannonFlashTimer = 0;

    // 초반 기본 호위 유닛 1기 출격
    spawnAllyUnit(HERO_TYPES[0], 1, "초기 경비 투입!");
    // 초반 적 정찰병 1기 스폰
    spawnEnemyUnit(false);

    buildQuizDeck();
    loadNextQuiz();
    updateHUD();
  }

  // ==================== 퀴즈 출제 및 정답 처리 ====================
  function buildQuizDeck() {
    let pool = DATA.quizzes.slice();
    if (!state.allUnitsQuizMode) {
      const unitPool = pool.filter((q) => q.unit === state.currentUnitId);
      if (unitPool.length > 0) pool = unitPool;
    }
    // 셔플
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    state.quizDeck = pool;
  }

  function loadNextQuiz() {
    if (state.quizDeck.length === 0) {
      buildQuizDeck();
    }
    const rawQuiz = state.quizDeck.pop();
    // 보기 순서도 랜덤 셔플하여 암기식 번호 찍기 방지
    const indices = [0, 1, 2, 3];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const shuffledOptions = indices.map((idx) => rawQuiz.options[idx]);
    const newAnswerIndex = indices.indexOf(rawQuiz.answer);

    state.currentQuiz = {
      ...rawQuiz,
      shuffledOptions,
      shuffledAnswer: newAnswerIndex
    };
    state.quizAnswered = false;

    elQuizStandardTag.textContent = rawQuiz.standard;
    elQuizKeywordTag.textContent = "핵심: " + rawQuiz.keyword;
    elQuizFilterIndicator.textContent = state.allUnitsQuizMode
      ? "전 단원 통합 출제 중 (단원 집중으로 전환)"
      : `${state.currentUnitId}단원 집중 출제 중 (전 단원으로 전환)`;
    elQuizFilterIndicator.style.cursor = "pointer";

    elQuizQuestionText.textContent = `${rawQuiz.question}`;
    elQuizOptionsGrid.innerHTML = "";

    shuffledOptions.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "quiz-option-btn";
      btn.innerHTML = `<span class="opt-num">${idx + 1}</span><span>${optText}</span>`;
      btn.addEventListener("click", () => handleQuizAnswer(idx, btn));
      elQuizOptionsGrid.appendChild(btn);
    });

    elQuizFeedbackText.innerHTML =
      "키보드 숫자키 <kbd>1</kbd>~<kbd>4</kbd>로 답안을 선택하고, <kbd>Space</kbd>로 다음 문항을 출제하거나 <kbd>S</kbd>키로 슬롯을 가동합니다.";
    btnNextQuiz.style.display = "none";
  }

  function handleQuizAnswer(selectedIdx, clickedBtn) {
    if (state.quizAnswered || state.gameOver) return;
    state.quizAnswered = true;
    state.quizTotalCount++;

    const q = state.currentQuiz;
    const optionBtns = elQuizOptionsGrid.querySelectorAll(".quiz-option-btn");
    optionBtns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.shuffledAnswer) {
        b.classList.add("correct");
      }
    });

    if (selectedIdx === q.shuffledAnswer) {
      // 정답!
      sfx.quizCorrect();
      state.quizCorrectCount++;
      state.quizCombo++;
      if (state.quizCombo > state.maxCombo) state.maxCombo = state.quizCombo;

      const bonusToken = state.quizCombo >= 3 && state.quizCombo % 3 === 0 ? 2 : 1;
      const earnedCoins = 80 + Math.min(state.quizCombo * 15, 90);
      state.spinTokens += bonusToken;
      state.careerCoins += earnedCoins;
      state.cannonCharge = Math.min(3, state.cannonCharge + 1);

      // 필드 위 아군 전원에게 '학습 각성' 소량 회복
      state.allies.forEach((a) => {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.12));
      });

      // ADR-006: 보스 불공정 실드가 켜져 있으면 퀴즈 정답으로 즉시 실드 파괴 & 그로기!
      state.enemies.forEach((e) => {
        if (e.isBoss && e.shieldActive) {
          e.shieldActive = false;
          const breakDmg = Math.round(e.maxHp * 0.25);
          e.hp = Math.max(1, e.hp - breakDmg);
          e.stunTimer = 180;
          spawnParticles(e.x, e.y - 25, "#38bdf8", 24);
          addFloatingText(
            e.x,
            e.y - 65,
            `⚡퀴즈 정답! 보스 실드 파괴 (-${breakDmg} & 대그로기!)`,
            "#38bdf8",
            19
          );
        }
      });

      addFloatingText(160, 120, `정답 확인! 토큰+${bonusToken} 자금+${earnedCoins}G`, "#4ade80", 17);

      elQuizFeedbackText.innerHTML = `
        <strong class="ok">정답 확인 (${state.quizCombo}연속 정답 · 스핀 토큰 +${bonusToken}, 자금 +${earnedCoins}G 획득)</strong><br/>
        <span><strong>성취기준 해설:</strong> ${q.explanation}</span>
      `;
    } else {
      // 오답!
      sfx.quizWrong();
      clickedBtn.classList.add("wrong");
      state.quizCombo = 0;
      state.careerCoins += 25; // 격려 코인 지급

      if (!state.wrongQuizIds.includes(q.id)) {
        state.wrongQuizIds.push(q.id);
        localStorage.setItem("cd_wrong_quizzes", JSON.stringify(state.wrongQuizIds));
      }

      addFloatingText(160, 120, "오답 기록 (해설 확인 · 격려 자금 +25G)", "#f87171", 16);

      elQuizFeedbackText.innerHTML = `
        <strong class="no">오답 기록 (오답노트에 자동 저장됨 · 기본 지원금 +25G)</strong><br/>
        <span><strong>성취기준 해설:</strong> ${q.explanation}</span>
      `;
    }

    btnNextQuiz.style.display = "inline-flex";
    updateHUD();
  }

  // ==================== 슬롯머신 & 유닛 소환 시스템 ====================
  function getJackpotProbability() {
    // 기본 20% + 콤보당 7% (최대 65%)
    return Math.min(0.65, 0.20 + state.quizCombo * 0.07);
  }

  function setReelDisplay(reelIdx, hero) {
    const reelEl = document.getElementById(`reel${reelIdx}`);
    if (!reelEl) return;
    const spriteUri =
      window.SpriteAnimator && window.SpriteAnimator.getSpriteURI(hero.id)
        ? window.SpriteAnimator.getSpriteURI(hero.id)
        : `assets/sprites/hero_${hero.id}.svg`;
    reelEl.innerHTML = `
      <img class="reel-sprite" src="${spriteUri}" alt="${hero.name}" />
      <div class="reel-name">${hero.name}</div>
      <div class="reel-role">${hero.role}</div>
    `;
  }

  function rollSlotOutcome(forceHighTier = false) {
    const jackpotProb = getJackpotProbability();
    const roll = Math.random();

    if (forceHighTier || roll < jackpotProb) {
      // 3개 모두 일치 (★3 챔피언 잭팟!)
      const chosen = HERO_TYPES[Math.floor(Math.random() * HERO_TYPES.length)];
      return { reels: [chosen, chosen, chosen], matchType: 3, mainHero: chosen };
    } else if (roll < jackpotProb + 0.42) {
      // 2개 일치 (★2 베테랑 + 서포트 1기)
      const main = HERO_TYPES[Math.floor(Math.random() * HERO_TYPES.length)];
      let sub = HERO_TYPES[Math.floor(Math.random() * HERO_TYPES.length)];
      if (sub.id === main.id) {
        sub = HERO_TYPES[(HERO_TYPES.indexOf(main) + 1) % HERO_TYPES.length];
      }
      const pattern =
        Math.random() < 0.5 ? [main, main, sub] : [sub, main, main];
      return { reels: pattern, matchType: 2, mainHero: main, subHero: sub };
    } else {
      // 각각 다른 3개 심볼 (★1 정예 2인조 분대 출격!)
      const pool = HERO_TYPES.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return {
        reels: [pool[0], pool[1], pool[2]],
        matchType: 1,
        mainHero: pool[1],
        subHero: pool[0]
      };
    }
  }

  function spinSlotMachine(isTripleHyper = false) {
    const cost = isTripleHyper ? 3 : 1;
    if (state.isSpinning || state.gameOver || state.spinTokens < cost) return;

    state.spinTokens -= cost;
    state.isSpinning = true;
    updateHUD();

    const reelEls = [
      document.getElementById("reel0"),
      document.getElementById("reel1"),
      document.getElementById("reel2")
    ];
    reelEls.forEach((el) => {
      el.classList.remove("matched");
      el.classList.add("spinning");
    });
    elSlotFrame.classList.remove("jackpot-flash");
    elSlotResultBanner.textContent = isTripleHyper
      ? "⚡ 하이퍼 3연속 슬롯 회전 중... 대군 소환 준비!"
      : "🎰 슬롯 회전 중... 어떤 직업 영웅이 나올까요?";

    const outcome = rollSlotOutcome(isTripleHyper);
    let ticks = 0;
    const maxTicks = 14;

    const timer = setInterval(() => {
      ticks++;
      sfx.reelTick();

      reelEls.forEach((el, idx) => {
        const stopTick = 6 + idx * 4;
        if (ticks < stopTick) {
          const randHero =
            HERO_TYPES[Math.floor(Math.random() * HERO_TYPES.length)];
          setReelDisplay(idx, randHero);
        } else if (ticks === stopTick) {
          el.classList.remove("spinning");
          setReelDisplay(idx, outcome.reels[idx]);
        }
      });

      if (ticks >= maxTicks) {
        clearInterval(timer);
        finalizeSlotSummon(outcome, isTripleHyper, reelEls);
      }
    }, 55);
  }

  function finalizeSlotSummon(outcome, isTripleHyper, reelEls) {
    state.isSpinning = false;

    if (outcome.matchType === 3) {
      sfx.jackpot();
      elSlotFrame.classList.add("jackpot-flash");
      reelEls.forEach((el) => el.classList.add("matched"));

      const h = outcome.mainHero;
      spawnAllyUnit(h, 3, `★3 잭팟 챔피언! ${h.quotes[0]}`);
      if (isTripleHyper) {
        // 하이퍼 스핀이면 호위 영웅 2기 추가 출격!
        spawnAllyUnit(HERO_TYPES[0], 2, "하이퍼 호위대 출격!");
        spawnAllyUnit(HERO_TYPES[2], 2, "하이퍼 드론 지원!");
        elSlotResultBanner.innerHTML = `🎉 <strong>HYPER JACKPOT!!</strong> [★3 ${h.name}] + ★2 호위대 2기 동시 출격!`;
      } else {
        elSlotResultBanner.innerHTML = `🎉 <strong>TRIPLE JACKPOT!!</strong> [★3 챔피언 ${h.emoji}${h.name}] 소환! (체력·공격력 220%!)`;
      }
    } else if (outcome.matchType === 2) {
      sfx.quizCorrect();
      reelEls.forEach((el, idx) => {
        if (outcome.reels[idx].id === outcome.mainHero.id) {
          el.classList.add("matched");
        }
      });
      const m = outcome.mainHero;
      const s = outcome.subHero;
      spawnAllyUnit(m, 2, `★2 베테랑! ${m.quotes[0]}`);
      spawnAllyUnit(s, 1, `${s.quotes[1]}`);
      elSlotResultBanner.innerHTML = `✨ <strong>DOUBLE MATCH!</strong> [★2 베테랑 ${m.emoji}${m.name}] + [★1 ${s.emoji}${s.name}] 합동 출격!`;
    } else {
      const m = outcome.mainHero;
      const s = outcome.subHero;
      spawnAllyUnit(m, 1, m.quotes[0]);
      spawnAllyUnit(s, 1, s.quotes[0]);
      elSlotResultBanner.innerHTML = `⚔️ <strong>정예 분대 소환!</strong> [★1 ${m.emoji}${m.name}] & [★1 ${s.emoji}${s.name}] 전선 합류!`;
    }

    // ADR-006: 3콤보 이상 피버 상태에서 슬롯 스핀 시 추가 피버 보너스 지급
    if (state.quizCombo >= 3) {
      state.careerCoins += 45;
      addFloatingText(220, 145, "🔥콤보 피버 스핀 보너스 +45G!", "#fbbf24", 15);
    }

    updateHUD();
  }

  // ==================== 직업 영웅 조합 시너지 판정 (ADR-006) ====================
  function getActiveSynergies() {
    const ids = new Set(state.allies.map((a) => a.id));
    return {
      laborSafety: ids.has("safety") && ids.has("labor"), // 🛡️+⚖️ 받는 피해 -20%
      digitalUnicorn: ids.has("ai_eng") && ids.has("founder"), // 🤖+🚀 공격력 +20%
      ncsMastery: ids.has("counselor") && ids.has("ncs_master") // 🧭+📜 초당 체력 재생
    };
  }

  // ==================== 아군 및 적군 유닛 생성 ====================
  function spawnAllyUnit(heroDef, starRank = 1, spawnQuote = "") {
    const lvMult = 1 + (state.upgradeLevel - 1) * 0.15;
    const starMult = starRank === 3 ? 2.2 : starRank === 2 ? 1.5 : 1.0;
    const totalMult = lvMult * starMult;

    const laneY = 138 + (Math.random() * 20 - 10);
    const unit = {
      team: "ally",
      id: heroDef.id,
      name: heroDef.name,
      emoji: heroDef.emoji,
      color: heroDef.color,
      star: starRank,
      x: 115 + Math.random() * 20,
      y: laneY,
      maxHp: Math.round(heroDef.hp * totalMult),
      hp: Math.round(heroDef.hp * totalMult),
      atk: Math.round(heroDef.atk * totalMult),
      healAmount: heroDef.healAmount
        ? Math.round(heroDef.healAmount * totalMult)
        : 0,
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
    };

    state.allies.push(unit);
    state.unitsSummonedCount++;
  }

  function spawnEnemyUnit(isBoss = false) {
    const stageMeta = getStageMeta(state.currentUnitId);
    const stageScale = 1 + (state.currentUnitId - 1) * 0.22;
    const laneY = 138 + (Math.random() * 20 - 10);

    if (isBoss) {
      const bossHp = Math.round(680 * stageScale);
      state.enemies.push({
        team: "enemy",
        isBoss: true,
        name: stageMeta.bossName,
        emoji: stageMeta.bossEmoji,
        color: stageMeta.bossColor,
        x: canvas.width - 125,
        y: 136,
        maxHp: bossHp,
        hp: bossHp,
        atk: Math.round(45 * stageScale),
        range: 95,
        speed: 0.65,
        atkCooldownMax: 65,
        atkTimer: 20,
        speech: `나는 [${stageMeta.bossName}]! 너희의 진로를 가로막겠다!`,
        speechTimer: 220,
        stunTimer: 0,
        animPhase: 0
      });
      addFloatingText(
        canvas.width - 260,
        62,
        `⚠️ 단원 보스 [${stageMeta.bossEmoji} ${stageMeta.bossName}] 등장!!`,
        "#f43f5e",
        20
      );
      return;
    }

    const idx = Math.floor(Math.random() * stageMeta.enemyNames.length);
    const eName = stageMeta.enemyNames[idx];
    const eEmoji = stageMeta.enemyEmojis[idx];
    const isRanged = idx === 1;
    const isTank = idx === 2;

    const baseHp = isTank ? 280 : isRanged ? 145 : 195;
    const baseAtk = isTank ? 24 : isRanged ? 28 : 21;

    state.enemies.push({
      team: "enemy",
      isBoss: false,
      name: eName,
      emoji: eEmoji,
      color: "#ef4444",
      x: canvas.width - 120 - Math.random() * 15,
      y: laneY,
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

  // ==================== 전투 시뮬레이션 루프 (60fps) ====================
  function updateBattle() {
    if (state.gameOver) return;

    if (state.cannonFlashTimer > 0) state.cannonFlashTimer--;

    // 적 웨이브 자동 스폰
    state.enemySpawnTimer--;
    if (state.enemySpawnTimer <= 0) {
      state.enemyWaveCount++;
      spawnEnemyUnit(false);
      // 웨이브가 진행될수록 또는 적 기지 체력이 60% 이하일 때 보스 출격
      if (
        !state.bossSpawned &&
        (state.enemyWaveCount >= 5 ||
          state.enemyBaseHp < state.enemyBaseMaxHp * 0.65)
      ) {
        state.bossSpawned = true;
        spawnEnemyUnit(true);
      }
      // 스폰 간격 (약 4.5~6초)
      state.enemySpawnTimer = Math.max(210, 340 - state.currentUnitId * 15);
    }

    const enemyBaseX = canvas.width - 95;
    const allyBaseX = 95;
    const synergies = getActiveSynergies();

    // 1. 아군 유닛 업데이트
    for (let i = state.allies.length - 1; i >= 0; i--) {
      const u = state.allies[i];
      if (u.hp <= 0) {
        spawnParticles(u.x, u.y, u.color, 10);
        state.allies.splice(i, 1);
        continue;
      }

      // ADR-006: NCS 진로 마스터 시너지 발동 시 지속 체력 회복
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

      // 사거리 내 가장 가까운 적 또는 적 기지 탐색
      let target = null;
      let minDist = Infinity;
      for (const e of state.enemies) {
        const dist = e.x - u.x;
        if (dist >= -25 && dist <= u.range && dist < minDist) {
          minDist = dist;
          target = e;
        }
      }

      const distToEnemyBase = enemyBaseX - u.x;
      const canHitBase = distToEnemyBase <= u.range;

      if (target || canHitBase) {
        // 공격 또는 힐 수행
        if (u.atkTimer <= 0) {
          u.atkTimer = u.atkCooldownMax;
          u.attackAnimTimer = 18; // ADR-007: 공격 무기 스윙/발사 모션 시작!

          // 진로상담교사(힐러)인 경우 다친 아군 회복도 동시 수행
          if (u.healAmount > 0) {
            let wounded = null;
            for (const ally of state.allies) {
              if (ally.hp < ally.maxHp) {
                if (!wounded || ally.hp / ally.maxHp < wounded.hp / wounded.maxHp) {
                  wounded = ally;
                }
              }
            }
            if (wounded) {
              wounded.hp = Math.min(wounded.maxHp, wounded.hp + u.healAmount);
              addFloatingText(
                wounded.x,
                wounded.y - 45,
                `+${u.healAmount} 치유💚`,
                "#4ade80",
                13
              );
            }
          }

          if (target) {
            performAttack(u, target);
          } else if (canHitBase) {
            state.enemyBaseHp = Math.max(0, state.enemyBaseHp - u.atk);
            spawnParticles(enemyBaseX - 15, u.y - 20, u.color, 6);
            addFloatingText(
              enemyBaseX - 30,
              110 + (Math.random() * 30 - 15),
              `-${u.atk}`,
              "#fbbf24",
              15
            );
            if (state.enemyBaseHp <= 0) {
              handleStageEnd(true);
              return;
            }
          }

          // 가끔 직업 대사 외치기
          if (Math.random() < 0.22 && u.quotes && u.quotes.length > 0) {
            u.speech = u.quotes[Math.floor(Math.random() * u.quotes.length)];
            u.speechTimer = 95;
          }
        }
      } else {
        // 전진
        u.x = Math.min(enemyBaseX - 35, u.x + u.speed);
      }
    }

    // 2. 적군 유닛 업데이트
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        spawnParticles(e.x, e.y, "#ef4444", e.isBoss ? 25 : 10);
        const rewardG = e.isBoss ? 120 : 30;
        state.careerCoins += rewardG;
        addFloatingText(e.x, e.y - 35, `격파! +${rewardG}G`, "#38bdf8", 14);
        state.enemies.splice(i, 1);
        continue;
      }

      // ADR-006: 단원 보스 체력이 50% 이하가 되면 1회 '불공정 계약 실드' 발동
      if (e.isBoss && !e.shieldTriggered && e.hp <= e.maxHp * 0.5) {
        e.shieldTriggered = true;
        e.shieldActive = true;
        e.speech = "⚠️불공정 계약 실드 가동! 퀴즈를 못 풀면 뚫지 못한다!";
        e.speechTimer = 260;
        addFloatingText(
          e.x,
          e.y - 65,
          "🛡️보스 실드 발동! 우측 퀴즈 정답 시 즉시 파괴됩니다!",
          "#a855f7",
          17
        );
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

      const distToAllyBase = e.x - allyBaseX;
      const canHitBase = distToAllyBase <= e.range;

      if (target || canHitBase) {
        if (e.atkTimer <= 0) {
          e.atkTimer = e.atkCooldownMax;
          e.attackAnimTimer = 18; // ADR-007: 적 공격 모션 시작
          const incomingMult = synergies.laborSafety ? 0.8 : 1.0;
          const finalEnemyDmg = Math.max(1, Math.round(e.atk * incomingMult));
          if (target) {
            target.hp -= finalEnemyDmg;
            target.hitFlashTimer = 8; // ADR-007: 피격 점멸 및 젖혀짐
            spawnParticles(target.x, target.y - 15, "#ef4444", 5);
            addFloatingText(
              target.x,
              target.y - 38,
              `-${finalEnemyDmg}`,
              "#f87171",
              13
            );
          } else if (canHitBase) {
            state.allyBaseHp = Math.max(0, state.allyBaseHp - finalEnemyDmg);
            spawnParticles(allyBaseX + 15, e.y - 20, "#ef4444", 6);
            addFloatingText(
              allyBaseX + 25,
              110 + (Math.random() * 30 - 15),
              `-${finalEnemyDmg}`,
              "#ef4444",
              15
            );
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

    // 3. 투사체/레이저 이펙트 업데이트
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.life--;
      if (p.life <= 0) state.projectiles.splice(i, 1);
    }

    // 4. 파티클 업데이트
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      pt.life--;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // 5. 플로팅 텍스트 업데이트
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 0.7;
      ft.life--;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    updateHUD();
  }

  function performAttack(attacker, defender) {
    const synergies = getActiveSynergies();
    const synMult = synergies.digitalUnicorn ? 1.2 : 1.0;
    const rawDmg = Math.round(attacker.atk * synMult);

    // 원거리 유닛이면 레이저/투사체 연출 추가
    if (attacker.range > 90) {
      state.projectiles.push({
        x1: attacker.x + 15,
        y1: attacker.y - 22,
        x2: defender.x,
        y2: defender.y - 20,
        color: attacker.color,
        life: 10
      });
    }

    // 광역 공격(AI 엔지니어, NCS 마스터) 처리
    if (attacker.aoeRadius > 0) {
      state.enemies.forEach((e) => {
        if (Math.abs(e.x - defender.x) <= attacker.aoeRadius) {
          const effDmg = e.shieldActive ? Math.max(1, Math.round(rawDmg * 0.35)) : rawDmg;
          e.hp -= effDmg;
          e.hitFlashTimer = 8;
          if (attacker.stunChance && Math.random() < attacker.stunChance) {
            e.stunTimer = 55;
          }
        }
      });
      spawnParticles(defender.x, defender.y - 18, attacker.color, 10);
      addFloatingText(
        defender.x,
        defender.y - 42,
        `💥광역 -${rawDmg}`,
        attacker.color,
        15
      );
    } else {
      const effDmg = defender.shieldActive
        ? Math.max(1, Math.round(rawDmg * 0.35))
        : rawDmg;
      defender.hp -= effDmg;
      defender.hitFlashTimer = 8;
      if (attacker.knockback > 0) {
        defender.x = Math.min(canvas.width - 105, defender.x + attacker.knockback);
      }
      if (attacker.stunChance && Math.random() < attacker.stunChance) {
        defender.stunTimer = 65;
        addFloatingText(defender.x, defender.y - 58, "⚖️법적제재 기절!", "#fde047", 13);
      }
      spawnParticles(defender.x, defender.y - 18, attacker.color, 6);
      addFloatingText(
        defender.x,
        defender.y - 40,
        defender.shieldActive ? `🛡️-${effDmg}` : `-${effDmg}`,
        defender.shieldActive ? "#c084fc" : "#fde047",
        14
      );
    }
  }

  // ==================== 전술 스킬: 노동청 시정명령 포격 / 긴급투입 / 강화 ====================
  function fireBaseCannon() {
    if (state.cannonCharge < 3 || state.gameOver) return;
    sfx.cannon();
    state.cannonCharge = 0;
    state.cannonFlashTimer = 28;

    const dmg = 180 + state.currentUnitId * 45;
    state.enemies.forEach((e) => {
      e.hp -= dmg;
      e.stunTimer = 80;
      e.x = Math.min(canvas.width - 105, e.x + 45);
      spawnParticles(e.x, e.y - 20, "#f43f5e", 14);
    });

    state.enemyBaseHp = Math.max(1, state.enemyBaseHp - Math.round(dmg * 0.6));
    addFloatingText(
      canvas.width / 2,
      85,
      `🚨 노동청 특별근로감독 시정명령 폭격!! (적 전체 -${dmg} & 기절!)`,
      "#fda4af",
      20
    );
    updateHUD();
  }

  function spawnQuickGuard() {
    if (state.careerCoins < 100 || state.gameOver) return;
    state.careerCoins -= 100;
    sfx.reelTick();
    spawnAllyUnit(HERO_TYPES[0], 1, "긴급 안전관리 투입!");
    addFloatingText(150, 140, "🛡️ 안전관리자 긴급 출격!", "#4ade80", 15);
    updateHUD();
  }

  function upgradeCareerCompetency() {
    if (state.careerCoins < 150 || state.gameOver) return;
    state.careerCoins -= 150;
    state.upgradeLevel++;
    sfx.quizCorrect();

    // 현재 출격 중인 아군도 체력 회복 및 공격력 상승
    state.allies.forEach((a) => {
      a.maxHp = Math.round(a.maxHp * 1.15);
      a.hp = Math.min(a.maxHp, Math.round(a.hp * 1.25));
      a.atk = Math.round(a.atk * 1.15);
    });

    addFloatingText(
      260,
      110,
      `📈 직무역량 Lv.${state.upgradeLevel} 달성! 전군 공격·체력 +15%!`,
      "#38bdf8",
      17
    );
    updateHUD();
  }

  // ==================== 캔버스 렌더링 ====================
  function renderBattle() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. 배경 하늘 그라데이션
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, "#0b132b");
    skyGrad.addColorStop(0.68, "#1c2541");
    skyGrad.addColorStop(0.69, "#0f172a");
    skyGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 노동청 포격 플래시 효과
    if (state.cannonFlashTimer > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${state.cannonFlashTimer * 0.012})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // 배경 빌딩 실루엣
    ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
    for (let x = 140; x < canvas.width - 140; x += 110) {
      const h = 38 + ((x * 37) % 46);
      ctx.fillRect(x, 148 - h, 75, h);
    }

    // 바닥 도로 라인 (하단 불필요 여백 제거 및 컴팩트화)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 148, canvas.width, canvas.height - 148);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 148);
    ctx.lineTo(canvas.width, 148);
    ctx.stroke();

    // 도로 중앙 점선
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(100, 166);
    ctx.lineTo(canvas.width - 100, 166);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. 아군 기지 (좌측) & 적 기지 (우측)
    drawBase(65, 146, "🏫", "드림 커리어 본부", "#22c55e", state.allyBaseHp, state.allyBaseMaxHp);
    const stageMeta = getStageMeta(state.currentUnitId);
    drawBase(
      canvas.width - 65,
      146,
      stageMeta.bossEmoji,
      stageMeta.bossName,
      "#ef4444",
      state.enemyBaseHp,
      state.enemyBaseMaxHp
    );

    // 3. 투사체/레이저 그리기
    state.projectiles.forEach((p) => {
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.stroke();
      ctx.restore();
    });

    // 4. 유닛 그리기 (y좌표 순 정렬로 원근감 표현)
    const allActors = [...state.allies, ...state.enemies].sort((a, b) => a.y - b.y);
    allActors.forEach((u) => drawUnit(u));

    // 5. 파티클 그리기
    state.particles.forEach((pt) => {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6. 플로팅 텍스트 그리기
    state.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.font = `900 ${ft.size}px 'Pretendard', sans-serif`;
      ctx.fillStyle = ft.color;
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      ctx.textAlign = "center";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // 7. ADR-006: 활성화된 직업 영웅 조합 시너지 배지 렌더링
    const syn = getActiveSynergies();
    const badges = [];
    if (syn.laborSafety) badges.push("🛡️+⚖️ 노동인권·안전 시너지 (피해 -20%)");
    if (syn.digitalUnicorn) badges.push("🤖+🚀 디지털 유니콘 시너지 (공격력 +20%)");
    if (syn.ncsMastery) badges.push("🧭+📜 NCS 마스터 시너지 (전군 지속회복)");

    if (badges.length > 0) {
      ctx.save();
      let bx = 135;
      ctx.font = "800 11.5px 'Pretendard', sans-serif";
      badges.forEach((bText) => {
        const tw = ctx.measureText(bText).width + 18;
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx, 12, tw, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e0f2fe";
        ctx.textAlign = "left";
        ctx.fillText(bText, bx + 9, 28);
        bx += tw + 8;
      });
      ctx.restore();
    }
  }

  function drawBase(x, y, emoji, label, color, hp, maxHp) {
    ctx.save();
    // 기지 타워 본체 (컴팩트 전장 비율)
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - 40, y - 92, 80, 100, 10);
    ctx.fill();
    ctx.stroke();

    // 기지 아이콘
    ctx.font = "34px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(emoji, x, y - 34);

    // 기지 체력바
    const pct = Math.max(0, hp / maxHp);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(x - 34, y - 83, 68, 8);
    ctx.fillStyle = color;
    ctx.fillRect(x - 34, y - 83, 68 * pct, 8);

    ctx.font = "800 11px 'Pretendard', sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(label, x, y - 98);
    ctx.restore();
  }

  function drawUnit(u) {
    // ADR-007: 2D 다관절(보행·공격 무기 스윙·피격·드론·방패) 캐릭터 애니메이션 엔진 호출
    if (window.SpriteAnimator && window.SpriteAnimator.drawCharacter) {
      window.SpriteAnimator.drawCharacter(ctx, u);
      return;
    }
  }

  function spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4.5,
        vy: (Math.random() - 0.8) * 4,
        size: 2 + Math.random() * 2.5,
        color,
        life: 18 + Math.random() * 12
      });
    }
  }

  function addFloatingText(x, y, text, color = "#fff", size = 14) {
    state.floatingTexts.push({ x, y, text, color, size, life: 48 });
  }

  // ==================== HUD 및 모달 업데이트 ====================
  function updateHUD() {
    const stageMeta = getStageMeta(state.currentUnitId);
    elCurrentStageTitle.textContent = `STAGE 0${stageMeta.id} — ${stageMeta.title}`;
    elEnemyBaseName.textContent = `${stageMeta.bossName}`;

    const allyPct = Math.max(0, (state.allyBaseHp / state.allyBaseMaxHp) * 100);
    elAllyHpBar.style.width = `${allyPct}%`;
    elAllyHpText.textContent = `${state.allyBaseHp} / ${state.allyBaseMaxHp}`;

    const enemyPct = Math.max(0, (state.enemyBaseHp / state.enemyBaseMaxHp) * 100);
    elEnemyHpBar.style.width = `${enemyPct}%`;
    elEnemyHpText.textContent = `${state.enemyBaseHp} / ${state.enemyBaseMaxHp}`;

    elSpinTokenText.textContent = state.spinTokens;
    elCareerCoinText.textContent = state.careerCoins;
    elQuizComboText.textContent = state.quizCombo;
    elJackpotRateText.textContent = `3매치 ${Math.round(getJackpotProbability() * 100)}%`;

    elAllyUnitCount.textContent = `출격 ${state.allies.length}기`;
    elEnemyUnitCount.textContent = `적군 ${state.enemies.length}기`;
    elUpgradeLvText.textContent = state.upgradeLevel;
    elCannonChargeText.textContent = `${state.cannonCharge}/3 충전`;
    elWrongCountBadge.textContent = state.wrongQuizIds.length;

    btnSpinOnce.disabled = state.isSpinning || state.spinTokens < 1;
    btnSpinTriple.disabled = state.isSpinning || state.spinTokens < 3;
    btnQuickGuard.disabled = state.careerCoins < 100;
    btnUpgradeBase.disabled = state.careerCoins < 150;
    btnBaseCannon.disabled = state.cannonCharge < 3;
  }

  function handleStageEnd(isVictory) {
    state.gameOver = true;
    const stageMeta = getStageMeta(state.currentUnitId);

    if (isVictory && !state.clearedStages.includes(state.currentUnitId)) {
      state.clearedStages.push(state.currentUnitId);
      localStorage.setItem("cd_cleared_stages", JSON.stringify(state.clearedStages));
    }

    const modal = document.getElementById("resultModal");
    document.getElementById("resultModalTitle").textContent = isVictory
      ? `🎉 STAGE ${stageMeta.id} 클리어!`
      : `💦 STAGE ${stageMeta.id} 방어 실패`;
    document.getElementById("resultModalEmoji").textContent = isVictory ? "🏆" : "🛡️";
    document.getElementById("resultModalDesc").textContent = isVictory
      ? `[${stageMeta.title}] 단원의 보스 '${stageMeta.bossName}'을(를) 물리치고 성공적인 직업생활 역량을 증명했습니다!`
      : `적의 공세에 기지가 무너졌습니다. 퀴즈 해설과 교과 도감을 확인한 뒤 다시 도전해 보세요!`;

    const accuracy =
      state.quizTotalCount > 0
        ? Math.round((state.quizCorrectCount / state.quizTotalCount) * 100)
        : 0;

    document.getElementById("resultModalStats").innerHTML = `
      <div>✅ <strong>퀴즈 정답률:</strong> ${state.quizCorrectCount} / ${state.quizTotalCount}문항 (${accuracy}%)</div>
      <div>🔥 <strong>최대 연속 콤보:</strong> ${state.maxCombo}콤보</div>
      <div>🦸 <strong>소환한 직업 영웅:</strong> 총 ${state.unitsSummonedCount}기</div>
      <div>📘 <strong>학습 성취기준:</strong> ${stageMeta.standards.join(", ")}</div>
    `;

    modal.classList.remove("hidden");
  }

  // ==================== 영웅 미니 로스터 & 도감 모달 ====================
  function renderHeroRosterStrip() {
    const strip = document.getElementById("heroRosterStrip");
    strip.innerHTML = "";
    HERO_TYPES.forEach((h) => {
      const chip = document.createElement("div");
      chip.className = "roster-chip";
      chip.title = `${h.name} (${h.role}): ${h.desc}`;
      const spriteUri =
        window.SpriteAnimator && window.SpriteAnimator.getSpriteURI(h.id)
          ? window.SpriteAnimator.getSpriteURI(h.id)
          : `assets/sprites/hero_${h.id}.svg`;
      chip.innerHTML = `<img class="roster-sprite" src="${spriteUri}" alt="${h.name}" /><span class="n">${h.name}</span>`;
      chip.addEventListener("click", () => openHeroGuideModal());
      strip.appendChild(chip);
    });
  }

  function openStageModal() {
    const grid = document.getElementById("stageSelectGrid");
    const chk = document.getElementById("chkAllUnitsQuiz");
    chk.checked = state.allUnitsQuizMode;

    grid.innerHTML = "";
    DATA.units.forEach((u) => {
      const isCleared = state.clearedStages.includes(u.id);
      const bossSprite =
        window.SpriteAnimator && window.SpriteAnimator.getSpriteURI(`boss_${u.id}`)
          ? window.SpriteAnimator.getSpriteURI(`boss_${u.id}`)
          : `assets/sprites/boss_${u.id}.svg`;
      const card = document.createElement("div");
      card.className =
        "stage-select-card" + (u.id === state.currentUnitId ? " active-stage" : "");
      card.innerHTML = `
        <div class="stage-card-top">
          <span class="tag-standard">STAGE 0${u.id} ${isCleared ? "· 클리어 완료" : ""}</span>
          <img class="boss-card-sprite" src="${bossSprite}" alt="${u.bossName}" />
        </div>
        <h3>${u.title}</h3>
        <p>${u.subtitle}</p>
        <div style="font-size:0.78rem;color:#b45309;font-weight:800;">
          단원 보스: ${u.bossName} (내구도 ${u.recommendedHp})
        </div>
      `;
      card.addEventListener("click", () => {
        state.allUnitsQuizMode = chk.checked;
        document.getElementById("stageModal").classList.add("hidden");
        startStage(u.id);
      });
      grid.appendChild(card);
    });

    document.getElementById("stageModal").classList.remove("hidden");
  }

  function openStudyModal(filterUnit = "all") {
    const tabsEl = document.getElementById("studyFilterTabs");
    const listEl = document.getElementById("studyListContainer");

    const tabs = [
      { id: "all", label: `전체 문항 (${DATA.quizzes.length})` },
      { id: "wrong", label: `❌ 내 오답노트 (${state.wrongQuizIds.length})` },
      ...DATA.units.map((u) => ({ id: u.id, label: `${u.id}단원` }))
    ];

    tabsEl.innerHTML = "";
    tabs.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "tab-chip" + (filterUnit === t.id ? " active" : "");
      btn.textContent = t.label;
      btn.addEventListener("click", () => openStudyModal(t.id));
      tabsEl.appendChild(btn);
    });

    let items = DATA.quizzes;
    if (filterUnit === "wrong") {
      items = DATA.quizzes.filter((q) => state.wrongQuizIds.includes(q.id));
    } else if (typeof filterUnit === "number") {
      items = DATA.quizzes.filter((q) => q.unit === filterUnit);
    }

    listEl.innerHTML = "";
    if (items.length === 0) {
      listEl.innerHTML = `<div style="padding:24px;text-align:center;color:#94a3b8;">해당 조건의 문항이 없습니다. 문제를 풀며 오답을 정복해 보세요!</div>`;
    } else {
      items.forEach((q) => {
        const div = document.createElement("div");
        div.className = "study-item";
        div.innerHTML = `
          <div class="study-item-head">
            <span>${q.standard} · 핵심키워드: ${q.keyword}</span>
            <span>${q.unit}단원</span>
          </div>
          <div class="study-item-q">Q. ${q.question}</div>
          <div class="study-item-a">✔ 정답: ${q.options[q.answer]}</div>
          <div class="study-item-exp">📘 해설: ${q.explanation}</div>
        `;
        listEl.appendChild(div);
      });
    }

    document.getElementById("studyModal").classList.remove("hidden");
  }

  function openHeroGuideModal() {
    const body = document.getElementById("heroGuideBody");
    const heroCards = HERO_TYPES.map((h) => {
      const spriteUri =
        window.SpriteAnimator && window.SpriteAnimator.getSpriteURI(h.id)
          ? window.SpriteAnimator.getSpriteURI(h.id)
          : `assets/sprites/hero_${h.id}.svg`;
      return `
      <div class="study-item" style="display:flex;flex-direction:row;align-items:center;gap:16px;">
        <img src="${spriteUri}" alt="${h.name}" style="width:62px;height:62px;flex-shrink:0;background:#161a22;padding:4px;border-radius:6px;" />
        <div style="flex:1;display:flex;flex-direction:column;gap:5px;">
          <div class="study-item-head">
            <span style="font-size:1rem;color:#141619;font-weight:900;">${h.name}</span>
            <span>${h.role}</span>
          </div>
          <div class="study-item-exp" style="color:#374151;">${h.desc}</div>
          <div style="font-size:0.78rem;color:#1d4ed8;font-weight:700;">
            기본 체력 ${h.hp} · 공격력 ${h.atk} · 사거리 ${h.range} · 출격 구호: "${h.quotes[0]}"
          </div>
        </div>
      </div>
    `;
    }).join("");

    body.innerHTML = `
      <div class="study-item" style="border-left:4px solid #1d4ed8;background:#f8faff;">
        <div class="study-item-q" style="color:#141619;">슬롯머신 매치 등급 및 퀴즈 콤보 확률 보정</div>
        <div class="study-item-exp" style="color:#262930;">
          • <strong>3개 심볼 일치 (트리플 잭팟):</strong> <strong>★3 챔피언 영웅</strong> 소환 (체력·공격력 220%)<br/>
          • <strong>2개 심볼 일치 (더블 매치):</strong> <strong>★2 베테랑 영웅(150%) + ★1 지원 영웅</strong> 총 2기 동시 출격<br/>
          • <strong>각기 다른 심볼 (일반 편성):</strong> <strong>★1 정예 영웅 2인조 분대</strong> 즉시 합류 (매 스핀 확정 출격)<br/>
          • <strong>연속 정답 콤보 보너스:</strong> 연속으로 문제를 맞힐 때마다 3매치 잭팟 확률이 <strong>20%에서 최대 65%</strong>까지 상승합니다.
        </div>
      </div>
      ${heroCards}
    `;
    document.getElementById("heroGuideModal").classList.remove("hidden");
  }

  // ==================== 이벤트 리스너 바인딩 ====================
  function bindEvents() {
    btnSpinOnce.addEventListener("click", () => spinSlotMachine(false));
    btnSpinTriple.addEventListener("click", () => spinSlotMachine(true));
    btnQuickGuard.addEventListener("click", spawnQuickGuard);
    btnUpgradeBase.addEventListener("click", upgradeCareerCompetency);
    btnBaseCannon.addEventListener("click", fireBaseCannon);
    btnNextQuiz.addEventListener("click", loadNextQuiz);

    elQuizFilterIndicator.addEventListener("click", () => {
      state.allUnitsQuizMode = !state.allUnitsQuizMode;
      buildQuizDeck();
      loadNextQuiz();
    });

    document.getElementById("btnStageModal").addEventListener("click", openStageModal);
    document.getElementById("btnStudyModal").addEventListener("click", () => openStudyModal("all"));
    document.getElementById("btnHeroGuideModal").addEventListener("click", openHeroGuideModal);

    const btnSound = document.getElementById("btnSoundToggle");
    btnSound.addEventListener("click", () => {
      sfx.enabled = !sfx.enabled;
      btnSound.textContent = sfx.enabled ? "음향 켜짐" : "음향 꺼짐";
    });

    document.querySelectorAll(".btn-close-modal").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-close");
        if (targetId) document.getElementById(targetId).classList.add("hidden");
      });
    });

    document.getElementById("btnRetryStage").addEventListener("click", () => {
      document.getElementById("resultModal").classList.add("hidden");
      startStage(state.currentUnitId);
    });

    document.getElementById("btnNextStage").addEventListener("click", () => {
      document.getElementById("resultModal").classList.add("hidden");
      const nextId = state.currentUnitId < DATA.units.length ? state.currentUnitId + 1 : 1;
      startStage(nextId);
    });

    // 키보드 단축키 (1~4: 퀴즈 정답, Space: 다음 문제, S: 슬롯 스핀)
    window.addEventListener("keydown", (e) => {
      // 모달이 열려 있으면 무시
      const anyModalOpen = Array.from(
        document.querySelectorAll(".modal-backdrop")
      ).some((m) => !m.classList.contains("hidden"));
      if (anyModalOpen) return;

      if (["1", "2", "3", "4"].includes(e.key) && !state.quizAnswered) {
        const idx = parseInt(e.key, 10) - 1;
        const btns = elQuizOptionsGrid.querySelectorAll(".quiz-option-btn");
        if (btns[idx]) btns[idx].click();
      } else if ((e.code === "Space" || e.code === "Enter") && state.quizAnswered) {
        e.preventDefault();
        loadNextQuiz();
      } else if (e.key === "s" || e.key === "S") {
        spinSlotMachine(false);
      }
    });
  }

  // ==================== 메인 루프 시작 ====================
  function loop() {
    updateBattle();
    renderBattle();
    requestAnimationFrame(loop);
  }

  renderHeroRosterStrip();
  bindEvents();
  startStage(1);
  requestAnimationFrame(loop);
})();
