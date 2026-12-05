/**
 * battle3d.js — Three.js 3D 디오라마 전장 렌더러 (ADR-009)
 *
 * 게임 로직(js/game.js)은 기존의 2D 좌표계(가로 0~1360, 레인 y≈128~148)를 그대로 쓰고,
 * 이 파일은 그 좌표를 3D 월드로 옮겨 장난감 같은 디오라마로 그린다.
 *   - 로직 → 렌더러:  sync(state) 매 프레임 호출, 이펙트는 attackFx/particles/floatText 등 개별 호출
 *   - 렌더러는 게임 상태를 절대 바꾸지 않는다 (순수 표현 계층)
 * 외부 파일 없이 file:// 에서 동작하도록 모든 모델은 프리미티브로 절차적 생성한다.
 */
(function () {
  "use strict";

  const THREE = window.THREE;
  const FIELD_W = 1360;
  const LANE_Y = 138;

  // ---------- 좌표 변환 ----------
  const wx = (x) => (x - FIELD_W / 2) / 34;
  const wz = (y) => (y - LANE_Y) * 0.13;
  const wh = (y) => Math.max(0.2, (142 - y) / 24);

  // ---------- 공용 지오메트리 캐시 ----------
  const geoCache = new Map();
  function G(key, make) {
    let g = geoCache.get(key);
    if (!g) {
      g = make();
      geoCache.set(key, g);
    }
    return g;
  }
  const sphere = (r, w = 18, h = 14) => G(`s${r}_${w}_${h}`, () => new THREE.SphereGeometry(r, w, h));
  const box = (x, y, z) => G(`b${x}_${y}_${z}`, () => new THREE.BoxGeometry(x, y, z));
  const capsule = (r, l) => G(`c${r}_${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 12));
  const cyl = (rt, rb, h, s = 16) => G(`y${rt}_${rb}_${h}_${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
  const cone = (r, h, s = 14) => G(`k${r}_${h}_${s}`, () => new THREE.ConeGeometry(r, h, s));
  const torus = (r, t) => G(`t${r}_${t}`, () => new THREE.TorusGeometry(r, t, 8, 24));
  const octa = (r) => G(`o${r}`, () => new THREE.OctahedronGeometry(r, 0));
  const ico = (r, d = 0) => G(`i${r}_${d}`, () => new THREE.IcosahedronGeometry(r, d));

  const WHITE = new THREE.Color(0xffffff);

  function makeMatFactory(list) {
    return function M(color, opts) {
      const m = new THREE.MeshStandardMaterial(
        Object.assign({ color, roughness: 0.55, metalness: 0.04 }, opts || {})
      );
      list.push(m);
      return m;
    };
  }

  function mesh(geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  }

  function pivot(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  function shade(hex, amt) {
    const c = new THREE.Color(hex);
    if (amt >= 0) c.lerp(WHITE, amt);
    else c.lerp(new THREE.Color(0x141820), -amt);
    return c;
  }

  // ---------- 캔버스 텍스처 ----------
  const texCache = new Map();
  function labelTexture(text, opts = {}) {
    const key = `${text}|${opts.bg || ""}|${opts.fg || ""}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const isWord = [...text].length > 2;
    if (opts.bg) {
      g.fillStyle = opts.bg;
      g.beginPath();
      g.arc(64, 64, 60, 0, Math.PI * 2);
      g.fill();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (isWord) {
      g.fillStyle = opts.fg || "#fff";
      g.font = "900 30px 'Pretendard Variable', Pretendard, sans-serif";
      g.fillText(text, 64, 66, 112);
    } else {
      g.font = "84px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      g.fillText(text, 64, 72);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
    return t;
  }

  function windowTexture(wall, lit, dark) {
    const key = `win${wall}${lit}${dark}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = wall;
    g.fillRect(0, 0, 64, 128);
    for (let y = 8; y < 120; y += 18) {
      for (let x = 7; x < 60; x += 17) {
        g.fillStyle = Math.random() < 0.55 ? lit : dark;
        g.fillRect(x, y, 10, 11);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    texCache.set(key, t);
    return t;
  }

  function skyTexture(top, bottom) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, top);
    grd.addColorStop(1, bottom);
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // ---------- 스테이지 테마 ----------
  const THEMES = {
    dawn: { sky: ["#7fb6dd", "#fbd9bd"], ground: "#8dc26f", city: "#c9b8d8", lit: "#ffe7a8", night: false },
    cyber: { sky: ["#3a4aa6", "#a493e6"], ground: "#6aa58c", city: "#4b4f8f", lit: "#8ef0ff", night: true },
    city: { sky: ["#6fb2e3", "#dff0f8"], ground: "#93c46a", city: "#aebfcc", lit: "#fff3c4", night: false },
    office: { sky: ["#93ccd6", "#eef6ef"], ground: "#a5cb78", city: "#bccbc4", lit: "#fff6d6", night: false },
    factory: { sky: ["#df946a", "#f7d9ab"], ground: "#b8a86b", city: "#9a8478", lit: "#ffd27a", night: false },
    future: { sky: ["#272b66", "#c76fb7"], ground: "#5c8c99", city: "#3f3a73", lit: "#ff9ff0", night: true }
  };

  // =====================================================================
  // 캐릭터 모델 빌더
  // =====================================================================
  function buildHumanoid(cfg, M) {
    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);
    const body = pivot(rig, 0, 0, 0);

    const pants = M(cfg.pants);
    const shoeM = M(cfg.shoes || "#2a2f3a");
    const legL = pivot(body, 0, 0.52, 0.14);
    const legR = pivot(body, 0, 0.52, -0.14);
    [legL, legR].forEach((leg) => {
      leg.add(mesh(capsule(0.11, 0.26), pants, 0, -0.22, 0));
      leg.add(mesh(box(0.26, 0.1, 0.18), shoeM, 0.05, -0.46, 0));
    });

    const outfit = M(cfg.outfit);
    const torso = mesh(capsule(0.28, 0.3), outfit, 0, 0.9, 0);
    torso.scale.set(0.95, 1, 1.05);
    body.add(torso);

    const skin = M(cfg.skin || "#f2c9a0");
    const head = pivot(body, 0, 1.5, 0);
    head.add(mesh(sphere(0.36), skin));
    if (cfg.hair) {
      const hairM = M(cfg.hair);
      const hair = mesh(
        G("hair", () => new THREE.SphereGeometry(0.385, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        hairM
      );
      hair.rotation.z = 0.5;
      hair.position.x = -0.02;
      head.add(hair);
      if (cfg.longHair) head.add(mesh(sphere(0.3), hairM, -0.2, -0.2, 0));
    }
    const eyeM = M("#1c2230", { roughness: 0.3 });
    head.add(mesh(sphere(0.048, 8, 6), eyeM, 0.33, 0.02, 0.13));
    head.add(mesh(sphere(0.048, 8, 6), eyeM, 0.33, 0.02, -0.13));
    const cheek = M("#f29a9a", { roughness: 0.9 });
    head.add(mesh(sphere(0.05, 8, 6), cheek, 0.3, -0.1, 0.22));
    head.add(mesh(sphere(0.05, 8, 6), cheek, 0.3, -0.1, -0.22));

    const sleeve = M(cfg.sleeve || cfg.outfit);
    const armF = pivot(body, 0, 1.12, 0.37);
    const armB = pivot(body, 0, 1.12, -0.37);
    [armF, armB].forEach((arm) => {
      arm.add(mesh(capsule(0.085, 0.26), sleeve, 0, -0.19, 0));
      arm.add(mesh(sphere(0.1, 10, 8), skin, 0, -0.42, 0));
    });
    const handF = pivot(armF, 0, -0.44, 0);
    const handB = pivot(armB, 0, -0.44, 0);

    return { root, rig, body, head, torso, legL, legR, armF, armB, handF, handB, extras: {} };
  }

  const HERO_BUILDERS = {
    safety(M) {
      const h = buildHumanoid({ outfit: "#f28c28", pants: "#2b3a55", hair: "#3b2a20" }, M);
      const band = M("#e9f2f2", { roughness: 0.25, metalness: 0.3 });
      const stripe = mesh(cyl(0.3, 0.3, 0.06, 18), band, 0, 0.88, 0);
      stripe.scale.set(0.97, 1, 1.07);
      h.body.add(stripe);
      const hat = M("#ffd12a", { roughness: 0.35 });
      h.head.add(mesh(G("dome", () => new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), hat, 0, 0.06, 0));
      h.head.add(mesh(cyl(0.47, 0.47, 0.04, 20), hat, 0.08, 0.07, 0));
      h.head.add(mesh(box(0.5, 0.06, 0.08), hat, 0, 0.42, 0));
      const shield = new THREE.Group();
      shield.add(mesh(box(0.08, 0.8, 0.6), M("#4a6fa5", { metalness: 0.4, roughness: 0.35 })));
      shield.add(mesh(box(0.1, 0.62, 0.12), M("#ffd12a"), 0.01, 0, 0));
      shield.add(mesh(box(0.1, 0.12, 0.44), M("#ffd12a"), 0.01, 0, 0));
      shield.position.set(0.18, -0.05, 0.08);
      h.handF.add(shield);
      h.extras.shield = shield;
      return h;
    },
    labor(M) {
      const h = buildHumanoid({ outfit: "#24325a", pants: "#1e2740", hair: "#141821", shoes: "#111" }, M);
      h.body.add(mesh(box(0.06, 0.34, 0.22), M("#ffffff"), 0.26, 0.98, 0));
      h.body.add(mesh(box(0.07, 0.3, 0.08), M("#c8323f"), 0.29, 0.95, 0));
      const glass = M("#1c2230", { metalness: 0.6, roughness: 0.2 });
      h.head.add(mesh(torus(0.075, 0.015), glass, 0.34, 0.03, 0.13));
      h.head.add(mesh(torus(0.075, 0.015), glass, 0.34, 0.03, -0.13));
      const gavel = new THREE.Group();
      const wood = M("#7a4a2a", { roughness: 0.45 });
      gavel.add(mesh(cyl(0.035, 0.035, 0.6, 8), wood, 0, 0.2, 0));
      const headG = mesh(cyl(0.11, 0.11, 0.34, 14), wood, 0, 0.5, 0);
      headG.rotation.x = Math.PI / 2;
      gavel.add(headG);
      const gold = M("#e9b73c", { metalness: 0.8, roughness: 0.25 });
      const r1 = mesh(cyl(0.115, 0.115, 0.04, 14), gold, 0, 0.5, 0.12);
      r1.rotation.x = Math.PI / 2;
      const r2 = r1.clone();
      r2.position.z = -0.12;
      gavel.add(r1, r2);
      gavel.rotation.z = -0.5;
      h.handF.add(gavel);
      return h;
    },
    ai_eng(M) {
      const h = buildHumanoid({ outfit: "#2d3748", pants: "#4a5568", hair: "#6b4f3a", sleeve: "#35425a" }, M);
      h.body.add(mesh(box(0.08, 0.16, 0.42), M("#38d6f0", { emissive: "#38d6f0", emissiveIntensity: 0.6 }), 0.26, 0.82, 0));
      h.head.add(mesh(box(0.12, 0.13, 0.5), M("#0e2533", { emissive: "#38d6f0", emissiveIntensity: 1.1, roughness: 0.2 }), 0.31, 0.04, 0));
      const phones = mesh(torus(0.38, 0.04), M("#1c2230"), 0, 0.05, 0);
      phones.rotation.y = Math.PI / 2;
      phones.scale.set(1, 1, 1);
      h.head.add(phones);
      const tablet = mesh(box(0.06, 0.36, 0.28), M("#1c2230", { emissive: "#2a8fd6", emissiveIntensity: 0.5 }), 0.1, 0, 0);
      tablet.rotation.z = 0.6;
      h.handF.add(tablet);
      // 자율주행 드론
      const drone = new THREE.Group();
      const dm = M("#e8edf3", { metalness: 0.5, roughness: 0.3 });
      drone.add(mesh(box(0.34, 0.12, 0.34), dm));
      drone.add(mesh(sphere(0.08, 10, 8), M("#38d6f0", { emissive: "#38d6f0", emissiveIntensity: 1.6 }), 0.17, -0.02, 0));
      const rotors = [];
      [[0.24, 0.24], [0.24, -0.24], [-0.24, 0.24], [-0.24, -0.24]].forEach(([x, z]) => {
        drone.add(mesh(box(0.05, 0.05, 0.05), dm, x * 0.7, 0.04, z * 0.7));
        const rot = mesh(cyl(0.13, 0.13, 0.015, 12), M("#1c2230", { transparent: true, opacity: 0.55 }), x, 0.08, z);
        rotors.push(rot);
        drone.add(rot);
      });
      drone.position.set(-0.3, 2.45, 0.35);
      h.root.add(drone);
      h.extras.drone = drone;
      h.extras.muzzle = drone;
      return h;
    },
    founder(M) {
      const h = buildHumanoid({ outfit: "#ff6b3d", pants: "#3a5f99", hair: "#2a1d14", shoes: "#f4f4f4" }, M);
      const hood = mesh(torus(0.22, 0.08), M("#e0552a"), -0.1, 1.2, 0);
      hood.rotation.y = Math.PI / 2;
      h.body.add(hood);
      const pack = new THREE.Group();
      pack.add(mesh(cyl(0.16, 0.16, 0.62, 14), M("#f4f6f8", { metalness: 0.3, roughness: 0.3 })));
      pack.add(mesh(cone(0.16, 0.26, 14), M("#d6334a"), 0, 0.44, 0));
      const flame = mesh(cone(0.12, 0.4, 10), M("#ffb020", { emissive: "#ff7a00", emissiveIntensity: 2.2, transparent: true, opacity: 0.9 }), 0, -0.5, 0);
      flame.rotation.x = Math.PI;
      flame.castShadow = false;
      pack.add(flame);
      pack.position.set(-0.36, 1.0, 0);
      h.body.add(pack);
      h.extras.flame = flame;
      const lance = new THREE.Group();
      lance.add(mesh(cyl(0.04, 0.04, 1.3, 8), M("#c9ced6", { metalness: 0.7, roughness: 0.3 }), 0, 0.2, 0));
      lance.add(mesh(cone(0.1, 0.3, 10), M("#d6334a"), 0, 0.98, 0));
      lance.rotation.z = -1.1;
      h.handF.add(lance);
      return h;
    },
    counselor(M) {
      const h = buildHumanoid({ outfit: "#8e5bd9", pants: "#3f3a57", hair: "#5a3420", longHair: true }, M);
      const cap = M("#1c2230");
      h.head.add(mesh(cyl(0.3, 0.32, 0.12, 16), cap, 0, 0.32, 0));
      const board = mesh(box(0.72, 0.04, 0.72), cap, 0, 0.4, 0);
      board.rotation.y = Math.PI / 4;
      h.head.add(board);
      h.head.add(mesh(box(0.04, 0.26, 0.04), M("#ffd12a"), 0.28, 0.28, 0.2));
      const staff = new THREE.Group();
      staff.add(mesh(cyl(0.035, 0.035, 1.5, 8), M("#7a4a2a"), 0, 0.3, 0));
      const ring = mesh(torus(0.2, 0.035), M("#e9b73c", { metalness: 0.8, roughness: 0.25 }), 0, 1.15, 0);
      staff.add(ring);
      const needle = mesh(octa(0.12), M("#ff5c74", { emissive: "#ff5c74", emissiveIntensity: 0.7 }), 0, 1.15, 0);
      needle.scale.set(0.5, 1.6, 0.5);
      staff.add(needle);
      staff.rotation.z = -0.2;
      h.handF.add(staff);
      h.extras.needle = needle;
      h.extras.muzzle = ring;
      return h;
    },
    ncs_master(M) {
      const h = buildHumanoid({ outfit: "#c2307f", pants: "#5b1a43", hair: "#e8e1d4", shoes: "#e9b73c" }, M);
      const gold = M("#e9b73c", { metalness: 0.85, roughness: 0.22 });
      const trim = mesh(cyl(0.31, 0.31, 0.08, 18), gold, 0, 0.66, 0);
      h.body.add(trim);
      const crown = new THREE.Group();
      crown.add(mesh(cyl(0.26, 0.28, 0.14, 16, true), gold));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        crown.add(mesh(cone(0.06, 0.18, 6), gold, Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24));
      }
      crown.add(mesh(octa(0.06), M("#3fe0ff", { emissive: "#3fe0ff", emissiveIntensity: 1.2 }), 0.27, 0.05, 0));
      crown.position.y = 0.34;
      h.head.add(crown);
      const cape = mesh(
        G("cape", () => new THREE.PlaneGeometry(0.9, 1.1, 1, 6)),
        M("#8a1550", { side: THREE.DoubleSide, roughness: 0.8 }),
        -0.3, 0.75, 0
      );
      cape.rotation.y = Math.PI / 2;
      h.body.add(cape);
      h.extras.cape = cape;
      const scepter = new THREE.Group();
      scepter.add(mesh(cyl(0.04, 0.04, 1.1, 8), gold, 0, 0.25, 0));
      const crystal = mesh(octa(0.18), M("#3fe0ff", { emissive: "#3fe0ff", emissiveIntensity: 1.4, roughness: 0.1 }), 0, 0.95, 0);
      crystal.scale.y = 1.5;
      scepter.add(crystal);
      scepter.rotation.z = -0.3;
      h.handF.add(scepter);
      h.extras.crystal = crystal;
      h.extras.muzzle = crystal;
      return h;
    }
  };

  function emojiBadge(text, scale = 0.6) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTexture(text, { bg: "rgba(28,34,48,0.85)" }), depthWrite: false })
    );
    sp.scale.set(scale, scale, 1);
    return sp;
  }

  function buildEnemy(stage, idx, M) {
    const tint = stage.bossColor || "#8a3ffc";
    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);
    const body = pivot(rig, 0, 0, 0);
    const parts = { root, rig, body, extras: {} };
    const eyeW = M("#ffffff", { roughness: 0.2 });
    const pupil = M("#1c2230");

    if (idx === 0) {
      // 슬라임: 말랑한 반구
      const goo = M(shade(tint, 0.25), { roughness: 0.25, transparent: true, opacity: 0.92 });
      const blob = mesh(sphere(0.6, 22, 16), goo, 0, 0.45, 0);
      blob.scale.set(1, 0.78, 1);
      body.add(blob);
      parts.blob = blob;
      [0.16, -0.16].forEach((z) => {
        body.add(mesh(sphere(0.13, 12, 10), eyeW, 0.45, 0.6, z));
        body.add(mesh(sphere(0.065, 8, 6), pupil, 0.55, 0.6, z));
      });
      body.add(mesh(box(0.05, 0.05, 0.2), pupil, 0.56, 0.38, 0));
      parts.head = pivot(body, 0, 1.1, 0);
    } else if (idx === 1) {
      // 떠다니는 유령/박쥐형 원거리병
      const skin = M(shade(tint, -0.15), { roughness: 0.45 });
      const float = pivot(body, 0, 0.75, 0);
      float.add(mesh(sphere(0.42, 18, 14), skin));
      const tail = mesh(cone(0.34, 0.6, 14), skin, 0, -0.42, 0);
      tail.rotation.x = Math.PI;
      float.add(tail);
      const wingM = M(shade(tint, -0.4), { side: THREE.DoubleSide });
      const wingL = pivot(float, -0.05, 0.1, 0.35);
      const wingR = pivot(float, -0.05, 0.1, -0.35);
      wingL.add(mesh(box(0.42, 0.04, 0.5), wingM, 0, 0, 0.22));
      wingR.add(mesh(box(0.42, 0.04, 0.5), wingM, 0, 0, -0.22));
      [0.14, -0.14].forEach((z) => {
        float.add(mesh(sphere(0.1, 10, 8), M("#ffe14d", { emissive: "#ffcc00", emissiveIntensity: 0.9 }), 0.35, 0.06, z));
      });
      parts.float = float;
      parts.wingL = wingL;
      parts.wingR = wingR;
      parts.head = pivot(body, 0, 1.5, 0);
      parts.extras.muzzle = float;
    } else {
      // 골렘: 블록을 쌓은 탱커
      const stone = M(shade(tint, -0.55), { roughness: 0.85, flatShading: true });
      const legL = pivot(body, 0, 0.45, 0.22);
      const legR = pivot(body, 0, 0.45, -0.22);
      legL.add(mesh(box(0.3, 0.45, 0.3), stone, 0, -0.22, 0));
      legR.add(mesh(box(0.3, 0.45, 0.3), stone, 0, -0.22, 0));
      body.add(mesh(box(0.85, 0.75, 0.8), stone, 0, 0.85, 0));
      const head = pivot(body, 0.05, 1.42, 0);
      head.add(mesh(box(0.5, 0.42, 0.5), stone));
      head.add(mesh(box(0.06, 0.08, 0.36), M(tint, { emissive: tint, emissiveIntensity: 1.6 }), 0.26, 0.02, 0));
      const armF = pivot(body, 0, 1.1, 0.55);
      const armB = pivot(body, 0, 1.1, -0.55);
      [armF, armB].forEach((a) => {
        a.add(mesh(box(0.26, 0.5, 0.26), stone, 0, -0.25, 0));
        a.add(mesh(box(0.38, 0.34, 0.38), stone, 0.02, -0.6, 0));
      });
      parts.legL = legL;
      parts.legR = legR;
      parts.armF = armF;
      parts.armB = armB;
      parts.head = pivot(body, 0, 1.9, 0);
    }
    const emo = (stage.enemyEmojis || [])[idx];
    if (emo) {
      const b = emojiBadge(emo, 0.55);
      b.position.set(0, idx === 1 ? 1.55 : idx === 2 ? 2.15 : 1.25, 0);
      rig.add(b);
    }
    rig.rotation.y = Math.PI;
    return parts;
  }

  // 단원 보스 6종: 단원 주제에 맞는 서로 다른 실루엣
  function buildBoss(stage, M) {
    const tint = stage.bossColor || "#8a3ffc";
    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);
    const body = pivot(rig, 0, 0, 0);
    const P = { root, rig, body, extras: {} };
    const skin = M(tint, { roughness: 0.5, flatShading: true });
    const dark = M(shade(tint, -0.55), { roughness: 0.7, flatShading: true });
    const light = M(shade(tint, 0.4), { roughness: 0.5, flatShading: true });
    const glow = M("#ffe14d", { emissive: "#ffcc00", emissiveIntensity: 2 });
    const ink = M("#1c2230");
    const white = M("#f6f4ef", { roughness: 0.4 });

    const legs = (mat, r = 0.18, z = 0.32, foot = true) => {
      P.legL = pivot(body, 0, 0.55, z);
      P.legR = pivot(body, 0, 0.55, -z);
      [P.legL, P.legR].forEach((l) => {
        l.add(mesh(capsule(r, 0.3), mat, 0, -0.25, 0));
        if (foot) l.add(mesh(box(0.44, 0.14, 0.32), mat, 0.08, -0.52, 0));
      });
    };
    const arms = (y, z, upper, fist, fistGeo) => {
      P.armF = pivot(body, 0, y, z);
      P.armB = pivot(body, 0, y, -z);
      [P.armF, P.armB].forEach((a) => {
        a.add(mesh(capsule(0.15, 0.45), upper, 0, -0.42, 0));
        a.add(mesh(fistGeo || ico(0.26, 0), fist, 0.04, -0.85, 0));
      });
    };

    switch (stage.id) {
      case 1: {
        // 무기력 슬럼프 괴수: 축 늘어진 나무늘보, 수면 모자
        legs(dark, 0.2, 0.36, false);
        const belly = mesh(sphere(0.95, 22, 16), skin, 0, 1.05, 0);
        belly.scale.set(1, 0.9, 1);
        body.add(belly);
        body.add(mesh(sphere(0.62, 18, 14), light, 0.42, 0.95, 0));
        P.head = pivot(body, 0.15, 2.0, 0);
        P.head.add(mesh(sphere(0.55, 20, 16), skin));
        P.head.add(mesh(sphere(0.36, 16, 12), light, 0.3, -0.06, 0));
        [0.2, -0.2].forEach((z) => {
          P.head.add(mesh(sphere(0.09, 10, 8), ink, 0.5, 0.08, z));
          P.head.add(mesh(box(0.1, 0.05, 0.22), dark, 0.53, 0.14, z));
        });
        const cap = mesh(cone(0.42, 0.9, 14), M("#3b6fd8"), -0.15, 0.55, 0);
        cap.rotation.z = 0.9;
        P.head.add(cap);
        P.head.add(mesh(sphere(0.12, 10, 8), white, -0.6, 0.62, 0));
        arms(1.55, 0.95, skin, dark, cone(0.2, 0.4, 6));
        P.armF.rotation.x = 0.2;
        break;
      }
      case 2: {
        // 적성혼란 미궁 골렘: 미로 문양이 빛나는 석상
        const rune = M("#7cc7ff", { emissive: "#58b4ff", emissiveIntensity: 1.8 });
        legs(dark, 0.22, 0.36);
        body.add(mesh(box(1.35, 1.25, 1.05), skin, 0, 1.2, 0));
        [[0.68, 1.45, 0.3, 0.06, 0.5], [0.68, 1.1, -0.2, 0.06, 0.6], [0.68, 0.85, 0.15, 0.06, 0.35]].forEach(([x, y, z, h, w]) => {
          body.add(mesh(box(0.04, h, w), rune, x, y, z));
        });
        body.add(mesh(box(0.04, 0.5, 0.06), rune, 0.68, 1.2, 0.3));
        body.add(mesh(box(0.04, 0.45, 0.06), rune, 0.68, 1.0, -0.45));
        P.head = pivot(body, 0.05, 2.15, 0);
        P.head.add(mesh(box(0.75, 0.6, 0.75), dark));
        P.head.add(mesh(sphere(0.16, 12, 10), rune, 0.38, 0.02, 0));
        body.add(mesh(ico(0.42, 0), dark, 0, 1.95, 0.8));
        body.add(mesh(ico(0.42, 0), dark, 0, 1.95, -0.8));
        arms(1.75, 0.85, dark, skin, box(0.5, 0.45, 0.5));
        break;
      }
      case 3: {
        // 압박면접 탈락 마왕: 정장, 안경, 불합격 서류판
        const suit = M("#1f2a44", { roughness: 0.6 });
        legs(suit, 0.17, 0.3);
        const torso = mesh(capsule(0.62, 0.5), suit, 0, 1.25, 0);
        body.add(torso);
        body.add(mesh(box(0.1, 0.7, 0.4), white, 0.58, 1.35, 0));
        body.add(mesh(box(0.12, 0.6, 0.12), M("#d6334a"), 0.63, 1.3, 0));
        P.head = pivot(body, 0.1, 2.2, 0);
        P.head.add(mesh(sphere(0.6, 20, 16), skin));
        [0.22, -0.22].forEach((z) => {
          P.head.add(mesh(torus(0.13, 0.025), ink, 0.56, 0.08, z));
          P.head.add(mesh(sphere(0.07, 8, 6), glow, 0.55, 0.08, z));
          const h = mesh(cone(0.13, 0.6, 8), white, -0.05, 0.55, z * 1.8);
          h.rotation.x = z > 0 ? 0.4 : -0.4;
          P.head.add(h);
        });
        P.head.add(mesh(box(0.1, 0.06, 0.36), ink, 0.58, -0.22, 0));
        arms(1.75, 0.72, suit, skin, sphere(0.2, 10, 8));
        const clip = new THREE.Group();
        clip.add(mesh(box(0.06, 0.7, 0.55), M("#8a6646")));
        clip.add(mesh(box(0.07, 0.55, 0.45), white, 0.01, -0.03, 0));
        const x1 = mesh(box(0.08, 0.5, 0.07), M("#d6334a"), 0.03, -0.03, 0);
        x1.rotation.x = 0.7;
        const x2 = x1.clone();
        x2.rotation.x = -0.7;
        clip.add(x1, x2);
        clip.position.set(0.2, -0.95, 0.05);
        P.armF.add(clip);
        break;
      }
      case 4: {
        // 사내갈등 무임승차자: 두 얼굴 가면을 쓴 망토 유령
        P.legL = pivot(body, 0, 0.5, 0.2);
        P.legR = pivot(body, 0, 0.5, -0.2);
        const robe = mesh(cone(1.05, 2.2, 16), dark, 0, 1.15, 0);
        body.add(robe);
        P.head = pivot(body, 0.05, 2.2, 0);
        P.head.add(mesh(sphere(0.55, 18, 14), skin));
        const hood = mesh(G("hood", () => new THREE.SphereGeometry(0.62, 18, 12, Math.PI * 0.6, Math.PI * 1.8, 0, Math.PI * 0.7)), dark);
        P.head.add(hood);
        const mask = mesh(G("mask", () => new THREE.SphereGeometry(0.46, 18, 12, -Math.PI / 2, Math.PI, 0, Math.PI)), white, 0.12, -0.02, 0);
        mask.scale.set(0.45, 1.05, 1);
        P.head.add(mask);
        const half = mesh(G("maskHalf", () => new THREE.SphereGeometry(0.465, 18, 12, -Math.PI / 2, Math.PI / 2, 0, Math.PI)), ink, 0.12, -0.02, 0);
        half.scale.set(0.46, 1.06, 1.01);
        P.head.add(half);
        P.head.add(mesh(box(0.06, 0.07, 0.14), glow, 0.33, 0.1, 0.17));
        P.head.add(mesh(box(0.06, 0.07, 0.14), M("#ff5c74", { emissive: "#ff2244", emissiveIntensity: 1.5 }), 0.33, 0.1, -0.17));
        arms(1.75, 0.7, skin, light, cone(0.22, 0.5, 8));
        break;
      }
      case 5: {
        // 악덕 블랙기업 사장: 실크햇, 망토, 서류가방
        const tux = M("#1a1d26", { roughness: 0.5 });
        legs(tux, 0.17, 0.3);
        body.add(mesh(capsule(0.6, 0.5), tux, 0, 1.25, 0));
        body.add(mesh(box(0.1, 0.75, 0.5), M("#8f1d2c"), 0.56, 1.3, 0));
        body.add(mesh(box(0.12, 0.12, 0.3), white, 0.6, 1.62, 0));
        const cape = mesh(G("bossCape", () => new THREE.PlaneGeometry(1.8, 2.0, 1, 6)), M("#6d0f1f", { side: THREE.DoubleSide, roughness: 0.8 }), -0.62, 1.1, 0);
        cape.rotation.y = Math.PI / 2;
        body.add(cape);
        P.extras.cape = cape;
        P.head = pivot(body, 0.1, 2.15, 0);
        P.head.add(mesh(sphere(0.52, 18, 14), M("#e8dcd4")));
        [0.18, -0.18].forEach((z) => {
          P.head.add(mesh(sphere(0.08, 8, 6), M("#ff2244", { emissive: "#ff2244", emissiveIntensity: 1.8 }), 0.47, 0.08, z));
          const fang = mesh(cone(0.04, 0.14, 6), white, 0.47, -0.2, z * 0.5);
          fang.rotation.z = Math.PI;
          P.head.add(fang);
        });
        P.head.add(mesh(cyl(0.62, 0.62, 0.05, 20), tux, 0, 0.36, 0));
        P.head.add(mesh(cyl(0.38, 0.4, 0.7, 18), tux, 0, 0.72, 0));
        P.head.add(mesh(cyl(0.405, 0.405, 0.12, 18), M("#c8323f"), 0, 0.45, 0));
        arms(1.75, 0.7, tux, M("#e8dcd4"), sphere(0.2, 10, 8));
        const bag = new THREE.Group();
        bag.add(mesh(box(0.5, 0.4, 0.18), M("#5a3a22", { roughness: 0.4 })));
        bag.add(mesh(box(0.12, 0.08, 0.2), M("#e9b73c", { metalness: 0.8 }), 0, 0.12, 0));
        bag.position.set(0.1, -1.1, 0.05);
        P.armF.add(bag);
        break;
      }
      default: {
        // AI 대체 쇼크 타이탄: 크롬 메카, 코어 발광, 팔 캐논
        const chrome = M("#cfd6e0", { metalness: 0.75, roughness: 0.25 });
        const core = M(tint, { emissive: tint, emissiveIntensity: 2.2 });
        P.legL = pivot(body, 0, 0.6, 0.38);
        P.legR = pivot(body, 0, 0.6, -0.38);
        [P.legL, P.legR].forEach((l) => {
          l.add(mesh(box(0.34, 0.5, 0.34), dark, 0, -0.25, 0));
          l.add(mesh(box(0.5, 0.16, 0.42), chrome, 0.06, -0.54, 0));
        });
        body.add(mesh(box(1.25, 1.2, 1.0), chrome, 0, 1.25, 0));
        body.add(mesh(sphere(0.26, 16, 12), core, 0.6, 1.3, 0));
        body.add(mesh(box(0.6, 0.45, 0.6), dark, 0, 1.95, 0.85));
        body.add(mesh(box(0.6, 0.45, 0.6), dark, 0, 1.95, -0.85));
        P.head = pivot(body, 0.05, 2.15, 0);
        P.head.add(mesh(box(0.7, 0.55, 0.65), chrome));
        P.head.add(mesh(box(0.06, 0.14, 0.55), M("#3fe0ff", { emissive: "#3fe0ff", emissiveIntensity: 2 }), 0.36, 0.04, 0));
        P.head.add(mesh(cyl(0.025, 0.025, 0.5, 6), dark, -0.1, 0.5, 0.2));
        P.head.add(mesh(sphere(0.07, 8, 6), core, -0.1, 0.77, 0.2));
        P.armF = pivot(body, 0, 1.75, 0.95);
        P.armB = pivot(body, 0, 1.75, -0.95);
        P.armB.add(mesh(box(0.3, 0.8, 0.3), chrome, 0, -0.45, 0));
        P.armB.add(mesh(box(0.42, 0.36, 0.42), dark, 0, -0.95, 0));
        const gun = mesh(cyl(0.2, 0.26, 1.0, 12), dark, 0, -0.55, 0);
        P.armF.add(gun);
        const muzzle = mesh(cyl(0.16, 0.16, 0.06, 12), core, 0, -1.07, 0);
        P.armF.add(muzzle);
        P.extras.muzzle = muzzle;
      }
    }
    if (!P.extras.muzzle) P.extras.muzzle = P.head;
    const face = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTexture(stage.bossEmoji || "👹", { bg: "rgba(255,255,255,0.92)", fg: "#1c2230" }), depthWrite: false })
    );
    face.scale.set(0.7, 0.7, 1);
    face.position.set(0, 3.35, 0);
    rig.add(face);
    rig.rotation.y = Math.PI;
    return P;
  }

  // =====================================================================
  // 메인 렌더러
  // =====================================================================
  class BattleRenderer {
    constructor(canvas, fxLayer, flashLayer) {
      this.canvas = canvas;
      this.fxLayer = fxLayer;
      this.flashLayer = flashLayer;
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(30, 2, 0.5, 200);
      this.camDir = new THREE.Vector3(0, 0.3, 1).normalize();
      this.camTarget = new THREE.Vector3(0, 1.5, -0.6);
      this.camDist = 28;
      this.shake = 0;

      this.views = new Map();
      this.dying = [];
      this.projectiles = [];
      this.fades = [];
      this.ambient = [];
      this.frame = 0;
      this.time = 0;
      this.tmpV = new THREE.Vector3();

      this._lights();
      this._particlePool();
      this.stageGroup = new THREE.Group();
      this.scene.add(this.stageGroup);

      this._resize = this._resize.bind(this);
      if (window.ResizeObserver) {
        new ResizeObserver(this._resize).observe(canvas.parentElement);
      }
      window.addEventListener("resize", this._resize);
      this._resize();
    }

    _lights() {
      this.hemi = new THREE.HemisphereLight(0xdfefff, 0x6b7a4a, 1.25);
      this.scene.add(this.hemi);
      const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
      sun.position.set(-9, 18, 12);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 1024);
      const sc = sun.shadow.camera;
      sc.left = -24;
      sc.right = 24;
      sc.top = 10;
      sc.bottom = -10;
      sc.near = 1;
      sc.far = 60;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
      this.scene.add(sun);
      this.sun = sun;
    }

    _resize() {
      const el = this.canvas.parentElement;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      this.w = w;
      this.h = h;
      this.renderer.setSize(w, h, false);
      const aspect = w / h;
      this.camera.aspect = aspect;
      const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * aspect);
      const need = 20.5 / Math.tan(half);
      this.camDist = THREE.MathUtils.clamp(need, 20, 30);
      // 좁은 화면: 전장 전체 대신 교전 지점을 따라간다
      this.follow = need > 30 ? Math.min(1, (need - 30) / 20) : 0;
      this.followSpan = Math.max(0, 20.5 - Math.tan(half) * this.camDist);
      this.camera.updateProjectionMatrix();
    }

    // ---------------- 스테이지(디오라마 세트) ----------------
    setStage(stage) {
      this.clear();
      this.stage = stage;
      const T = THEMES[stage.bgTheme] || THEMES.city;
      this.theme = T;
      const g = this.stageGroup;
      g.children.slice().forEach((c) => g.remove(c));
      this.ambient = [];
      const mats = [];
      const M = makeMatFactory(mats);
      if (this.stageMats) this.stageMats.forEach((m) => m.dispose());
      this.stageMats = mats;

      this.scene.background = skyTexture(T.sky[0], T.sky[1]);
      this.scene.fog = new THREE.Fog(T.sky[1], 40, 90);
      this.hemi.color.set(T.night ? 0xb8c4ff : 0xdfefff);
      this.hemi.intensity = T.night ? 0.9 : 1.25;
      this.sun.intensity = T.night ? 1.4 : 2.3;

      // 디오라마 판: 잔디 윗면 + 흙 단면 + 나무 받침
      const slab = new THREE.Mesh(box(46, 1.2, 11), [
        M("#7d5a3c"), M("#7d5a3c"), M(T.ground, { roughness: 0.95 }), M("#6b4b31"), M("#8a6646"), M("#7d5a3c")
      ]);
      slab.position.set(0, -0.6, -0.8);
      slab.receiveShadow = true;
      g.add(slab);
      const plinth = mesh(box(47, 0.5, 11.6), M("#3f2c1e", { roughness: 0.5 }), 0, -1.45, -0.8);
      plinth.castShadow = false;
      g.add(plinth);
      // 지층 줄무늬
      const strata = mesh(box(46.05, 0.12, 0.02), M("#a37b55"), 0, -0.75, 4.71);
      strata.castShadow = false;
      g.add(strata);

      // 도로
      const road = mesh(box(44, 0.04, 3.3), M("#5d6470", { roughness: 0.9 }), 0, 0.02, 0);
      road.receiveShadow = true;
      road.castShadow = false;
      g.add(road);
      const lineM = M("#f2f2ea", { roughness: 0.8 });
      [1.62, -1.62].forEach((z) => {
        const l = mesh(box(44, 0.05, 0.07), lineM, 0, 0.03, z);
        l.castShadow = false;
        l.receiveShadow = true;
        g.add(l);
      });
      for (let x = -15; x <= 15; x += 2.2) {
        const d = mesh(box(1.1, 0.05, 0.09), M("#ffd84a"), x, 0.03, 0);
        d.castShadow = false;
        d.receiveShadow = true;
        g.add(d);
      }

      // 원경 도시 블록
      const winTex = windowTexture(T.city, T.lit, T.night ? "#1c1f3a" : "#7d8ea0");
      for (let x = -20; x <= 20; x += 2.1) {
        if (Math.abs(x) > 15.5 && Math.random() < 0.5) continue;
        const hgt = 1.2 + Math.random() * 2.2;
        const wid = 1.4 + Math.random() * 0.6;
        const mtl = M("#ffffff", {
          map: winTex,
          emissive: T.night ? "#ffffff" : "#000000",
          emissiveMap: T.night ? winTex : null,
          emissiveIntensity: T.night ? 0.55 : 0,
          roughness: 0.8
        });
        const b = mesh(box(wid, hgt, 1.4), mtl, x + Math.random() * 0.4, hgt / 2, -5.4 - Math.random() * 1.0);
        b.receiveShadow = true;
        g.add(b);
      }

      // 나무와 덤불
      const leafCols = T.night ? ["#2f7a6a", "#3c8f7a"] : ["#4f9a4a", "#6cb35a", "#3f8a52"];
      const trunk = M("#6b4b31");
      const leafMats = leafCols.map((c) => M(c, { roughness: 0.8, flatShading: true }));
      const addTree = (x, z, s) => {
        const t = new THREE.Group();
        t.add(mesh(cyl(0.08, 0.1, 0.5, 6), trunk, 0, 0.25, 0));
        const lm = leafMats[Math.floor(Math.random() * leafMats.length)];
        if (Math.random() < 0.5) {
          t.add(mesh(cone(0.5, 1.1, 7), lm, 0, 0.95, 0));
          t.add(mesh(cone(0.38, 0.8, 7), lm, 0, 1.45, 0));
        } else {
          t.add(mesh(ico(0.55, 0), lm, 0, 1.0, 0));
        }
        t.position.set(x, 0, z);
        t.scale.setScalar(s);
        g.add(t);
      };
      for (let x = -14; x <= 14; x += 1.6) {
        addTree(x + Math.random() * 0.6, -2.6 - Math.random() * 0.9, 0.8 + Math.random() * 0.5);
      }
      for (let x = -13; x <= 13; x += 3.4) {
        if (Math.random() < 0.6) addTree(x + Math.random(), 3.4 + Math.random() * 0.6, 0.55 + Math.random() * 0.25);
        else g.add(mesh(ico(0.3, 0), leafMats[0], x, 0.2, 3.6));
      }

      // 구름
      const cloudM = M("#ffffff", { roughness: 1, transparent: true, opacity: T.night ? 0.35 : 0.92 });
      for (let i = 0; i < 6; i++) {
        const c = new THREE.Group();
        for (let k = 0; k < 4; k++) {
          const s = mesh(sphere(0.6 + Math.random() * 0.5, 12, 10), cloudM, k * 0.7 - 1, Math.random() * 0.3, Math.random() * 0.3);
          s.castShadow = false;
          c.add(s);
        }
        c.position.set(-22 + i * 8 + Math.random() * 3, 7.5 + Math.random() * 2.5, -9 - Math.random() * 4);
        c.userData.speed = 0.004 + Math.random() * 0.006;
        g.add(c);
        this.ambient.push({ type: "cloud", obj: c });
      }

      this._buildSchool(M, g);
      this._buildTower(M, g, stage);
    }

    _buildSchool(M, g) {
      const s = new THREE.Group();
      const wall = M("#f3f1ec");
      const blue = M("#2f6fed", { roughness: 0.45 });
      const winTex = windowTexture("#f3f1ec", "#9fd3ff", "#6fa6d6");
      const front = M("#ffffff", { map: winTex });
      const main = new THREE.Mesh(box(3.6, 2.3, 2.2), [wall, wall, wall, wall, front, wall]);
      main.position.y = 1.15;
      main.castShadow = main.receiveShadow = true;
      s.add(main);
      const roof = mesh(G("roof", () => new THREE.CylinderGeometry(1.35, 1.35, 3.8, 3)), blue, 0, 2.62, 0);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.x = Math.PI / 2;
      roof.scale.set(1, 1, 0.45);
      s.add(roof);
      const tower = mesh(box(1, 1.3, 1), wall, 0, 3.2, 0.6);
      s.add(tower);
      s.add(mesh(cone(0.78, 0.8, 4), blue, 0, 4.25, 0.6));
      const face = mesh(cyl(0.34, 0.34, 0.06, 20), M("#ffffff"), 0, 3.3, 1.12);
      face.rotation.x = Math.PI / 2;
      s.add(face);
      const handM = M("#1c2230");
      const hand = mesh(box(0.04, 0.26, 0.03), handM, 0, 3.4, 1.16);
      s.add(hand);
      s.add(mesh(box(0.2, 0.04, 0.03), handM, 0.08, 3.3, 1.16));
      s.add(mesh(box(0.7, 0.9, 0.08), M("#2b4a8a"), 0.5, 0.45, 1.12));
      // 깃발
      s.add(mesh(cyl(0.035, 0.035, 2.4, 6), M("#c9ced6", { metalness: 0.6 }), 1.55, 3.4, 0.9));
      const flag = mesh(G("flag", () => new THREE.PlaneGeometry(0.9, 0.55, 8, 1)), M("#2f6fed", { side: THREE.DoubleSide }), 2.0, 4.3, 0.9);
      flag.castShadow = false;
      s.add(flag);
      this.ambient.push({ type: "flag", obj: flag });
      s.position.set(wx(40), 0, -0.9);
      s.rotation.y = 0.35;
      g.add(s);
      this.schoolPos = new THREE.Vector3(wx(65), 1.4, 0);
    }

    _buildTower(M, g, stage) {
      const tint = stage.bossColor || "#8a3ffc";
      const t = new THREE.Group();
      const stone = M(shade(tint, -0.6), { roughness: 0.8, flatShading: true });
      const trim = M(shade(tint, -0.2), { flatShading: true });
      t.add(mesh(cyl(1.5, 1.9, 1, 8), stone, 0, 0.5, 0));
      t.add(mesh(cyl(1.15, 1.4, 3.6, 8), stone, 0, 2.8, 0));
      t.add(mesh(cyl(1.5, 1.2, 0.5, 8), trim, 0, 4.8, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        t.add(mesh(cone(0.18, 0.7, 5), trim, Math.cos(a) * 1.35, 5.35, Math.sin(a) * 1.35));
      }
      const eye = mesh(sphere(0.45, 18, 14), M(tint, { emissive: tint, emissiveIntensity: 2.2 }), -0.45, 3.2, 0.95);
      t.add(eye);
      t.add(mesh(sphere(0.2, 10, 8), M("#1c2230"), -0.7, 3.2, 1.25));
      this.ambient.push({ type: "eye", obj: eye });
      // 떠다니는 파편
      for (let i = 0; i < 3; i++) {
        const shard = mesh(octa(0.28), trim, 0, 0, 0);
        t.add(shard);
        this.ambient.push({ type: "shard", obj: shard, phase: (i / 3) * Math.PI * 2 });
      }
      const sign = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: labelTexture(stage.bossEmoji || "👹", { bg: "rgba(255,255,255,0.92)", fg: "#1c2230" }), depthWrite: false })
      );
      sign.scale.set(1.3, 1.3, 1);
      sign.position.set(0, 6.4, 0);
      t.add(sign);
      t.position.set(wx(1325), 0, -0.9);
      g.add(t);
      this.towerPos = new THREE.Vector3(wx(1295), 2, 0);
    }

    // ---------------- 액터 동기화 ----------------
    _createView(a) {
      const mats = [];
      const M = makeMatFactory(mats);
      let parts;
      let kind;
      if (a.team === "ally") {
        parts = (HERO_BUILDERS[a.id] || HERO_BUILDERS.safety)(M);
        kind = "hero";
      } else if (a.isBoss) {
        parts = buildBoss(this.stage, M);
        kind = "boss";
      } else {
        parts = buildEnemy(this.stage, a.archetype || 0, M);
        kind = "enemy" + (a.archetype || 0);
      }
      const root = parts.root;
      const U = 1.45;
      const scale = U * (a.isBoss ? 1.55 : a.team === "ally" ? [1, 1, 1.22, 1.5][a.star || 1] : 1);
      parts.rig.scale.setScalar(scale);
      root.position.set(wx(a.x), 0, wz(a.y));
      this.scene.add(root);

      // 별 등급 받침 링
      if (a.star >= 2) {
        const ringM = new THREE.MeshBasicMaterial({
          color: a.star === 3 ? 0xffd84a : 0xe8eef5,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide
        });
        mats.push(ringM);
        const ring = new THREE.Mesh(G("starRing", () => new THREE.RingGeometry(0.5, 0.62, 28)), ringM);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.06;
        ring.scale.setScalar(scale);
        root.add(ring);
        parts.starRing = ring;
      }

      // 체력바 (빌보드)
      const hpG = new THREE.Group();
      const barW = a.isBoss ? 2.2 : 0.9;
      const bgM = new THREE.MeshBasicMaterial({ color: 0x1c2230, transparent: true, opacity: 0.75, depthTest: false });
      const fillM = new THREE.MeshBasicMaterial({
        color: a.team === "ally" ? 0x5b93ff : a.isBoss ? 0xffd84a : 0xff5c74,
        depthTest: false
      });
      mats.push(bgM, fillM);
      const bg = new THREE.Mesh(G(`hpbg${barW}`, () => new THREE.PlaneGeometry(barW + 0.08, 0.16)), bgM);
      const fill = new THREE.Mesh(G(`hpf${barW}`, () => new THREE.PlaneGeometry(barW, 0.1)), fillM);
      fill.position.z = 0.001;
      bg.renderOrder = 10;
      fill.renderOrder = 11;
      hpG.add(bg, fill);
      const topY = (a.isBoss ? 2.85 : a.team === "ally" ? 2.2 : 1.85) * scale;
      hpG.position.y = topY;
      root.add(hpG);

      // 기절 별
      const stun = new THREE.Group();
      const starM = new THREE.MeshBasicMaterial({ color: 0xffe14d });
      mats.push(starM);
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(octa(0.09), starM);
        st.position.set(Math.cos((i / 3) * 6.28) * 0.35, 0, Math.sin((i / 3) * 6.28) * 0.35);
        stun.add(st);
      }
      stun.position.y = topY - 0.15;
      stun.visible = false;
      root.add(stun);

      let shield = null;
      if (a.isBoss) {
        const shM = new THREE.MeshStandardMaterial({
          color: 0xb07cff,
          emissive: 0x8a3ffc,
          emissiveIntensity: 0.8,
          transparent: true,
          opacity: 0.28,
          depthWrite: false
        });
        const wireM = new THREE.MeshBasicMaterial({ color: 0xd6b6ff, wireframe: true, transparent: true, opacity: 0.6 });
        mats.push(shM, wireM);
        shield = new THREE.Group();
        shield.add(new THREE.Mesh(sphere(2.3, 28, 20), shM));
        shield.add(new THREE.Mesh(ico(2.35, 1), wireM));
        shield.position.y = 1.35 * scale;
        shield.scale.setScalar(scale * 0.62);
        shield.visible = false;
        root.add(shield);
      }

      const v = {
        actor: a,
        parts,
        root,
        mats,
        kind,
        scale,
        hpFill: fill,
        hpG,
        hpW: barW,
        topY,
        stun,
        shield,
        lastX: root.position.x,
        bubble: null,
        bubbleText: "",
        seen: this.frame,
        age: 0
      };
      mats.forEach((m) => {
        if (m.emissive) m.userData.e0 = { c: m.emissive.clone(), i: m.emissiveIntensity };
      });
      this.views.set(a, v);
      this.summonFx(a);
      return v;
    }

    sync(state) {
      this.frame++;
      const list = state.allies.concat(state.enemies);
      let fa = 115;
      let fe = FIELD_W - 120;
      for (const a of state.allies) fa = Math.max(fa, a.x);
      for (const e of state.enemies) fe = Math.min(fe, e.x);
      this.focusX = wx(Math.min((fa + Math.max(fa, fe)) / 2, fa + 220));
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        let v = this.views.get(a);
        if (!v) v = this._createView(a);
        v.seen = this.frame;
        this._animateActor(v);
      }
      for (const [a, v] of this.views) {
        if (v.seen !== this.frame) {
          this.views.delete(a);
          if (v.bubble) v.bubble.remove();
          v.death = 0;
          this.dying.push(v);
        }
      }
    }

    _animateActor(v) {
      const a = v.actor;
      const p = v.parts;
      v.age++;
      const tx = wx(a.x);
      const tz = wz(a.y);
      const root = v.root;
      root.position.x += (tx - root.position.x) * 0.5;
      root.position.z += (tz - root.position.z) * 0.2;
      const moving = Math.abs(tx - v.lastX) > 0.004 && !(a.stunTimer > 0);
      v.lastX = tx;
      const ph = a.animPhase || 0;
      const t = this.time;
      const dir = a.team === "ally" ? 1 : -1;

      // 소환 직후 튀어오르기
      const pop = Math.min(1, v.age / 14);
      const popS = 1 + Math.sin(pop * Math.PI) * 0.25;
      p.rig.scale.setScalar(v.scale * (pop < 1 ? Math.max(0.05, pop) * popS : 1));

      // 보행 / 대기
      const swing = moving ? Math.sin(ph * 1.4) * 0.7 : 0;
      if (p.legL) {
        p.legL.rotation.z = swing;
        p.legR.rotation.z = -swing;
      }
      if (p.armB) p.armB.rotation.z = -swing * 0.8;
      p.body.position.y = moving ? Math.abs(Math.sin(ph * 1.4)) * 0.08 : Math.sin(t * 2 + ph) * 0.015;

      // 공격 모션
      const atk = a.attackAnimTimer > 0 ? 1 - a.attackAnimTimer / 18 : 0;
      let armAngle = moving ? swing * 0.8 : 0;
      let lunge = 0;
      if (atk > 0) {
        if (atk < 0.25) armAngle = THREE.MathUtils.lerp(0, -1.5, atk / 0.25);
        else if (atk < 0.55) armAngle = THREE.MathUtils.lerp(-1.5, 2.0, (atk - 0.25) / 0.3);
        else armAngle = THREE.MathUtils.lerp(2.0, 0, (atk - 0.55) / 0.45);
        lunge = Math.sin(atk * Math.PI) * 0.18;
      }
      if (p.armF) p.armF.rotation.z = armAngle;
      p.body.position.x = lunge;

      // 원형별 고유 모션
      if (p.blob) {
        const sq = moving ? Math.sin(ph * 1.6) : Math.sin(t * 3 + ph) * 0.3;
        p.blob.scale.set(1 + sq * 0.08 + lunge, 0.78 - sq * 0.08, 1 + sq * 0.08);
        p.body.position.y = Math.max(0, sq) * 0.15;
      }
      if (p.float) {
        p.float.position.y = 0.8 + Math.sin(t * 3 + ph) * 0.1;
        const flap = Math.sin(t * 14 + ph) * 0.6;
        p.wingL.rotation.x = flap;
        p.wingR.rotation.x = -flap;
      }
      const ex = p.extras || {};
      if (ex.drone) {
        ex.drone.position.y = 2.45 + Math.sin(t * 3 + ph) * 0.12;
        ex.drone.position.x = -0.3 + (atk > 0 ? 0.3 : 0);
        ex.drone.children.forEach((c, i) => {
          if (c.geometry && c.geometry.type === "CylinderGeometry") c.rotation.y += 0.9 + i * 0.01;
        });
      }
      if (ex.flame) {
        const f = 0.8 + Math.random() * 0.5 + (moving ? 0.4 : 0);
        ex.flame.scale.set(1, f, 1);
      }
      if (ex.needle) ex.needle.rotation.y = t * 3;
      if (ex.crystal) {
        ex.crystal.rotation.y = t * 2;
        ex.crystal.position.y = 0.95 + Math.sin(t * 2.5) * 0.05;
      }
      if (ex.cape) ex.cape.rotation.x = Math.sin(t * 3 + ph) * 0.08 + (moving ? 0.25 : 0);
      if (ex.shield && atk > 0) ex.shield.position.x = 0.18 + lunge * 1.5;
      if (p.starRing) p.starRing.rotation.z = t * 1.5;

      // 피격 플래시 / 젖혀짐
      const hit = a.hitFlashTimer > 0 ? a.hitFlashTimer / 8 : 0;
      if (hit > 0 || v.wasHit) {
        for (let i = 0; i < v.mats.length; i++) {
          const m = v.mats[i];
          const e0 = m.userData.e0;
          if (!e0) continue;
          m.emissive.copy(e0.c).lerp(WHITE, hit);
          m.emissiveIntensity = Math.max(e0.i, hit * 0.9);
        }
        v.wasHit = hit > 0;
      }
      p.rig.rotation.z = -dir * hit * 0.28 * (a.isBoss ? 0.4 : 1);

      // 기절
      const stunned = a.stunTimer > 0;
      v.stun.visible = stunned;
      if (stunned) {
        v.stun.rotation.y = t * 6;
        p.rig.rotation.x = Math.sin(t * 9) * 0.08;
      } else {
        p.rig.rotation.x = 0;
      }

      if (v.shield) {
        v.shield.visible = !!a.shieldActive;
        if (a.shieldActive) {
          v.shield.rotation.y = t * 0.8;
          v.shield.children[1].rotation.x = t * 0.5;
          const s = 1 + Math.sin(t * 4) * 0.03;
          v.shield.scale.setScalar(s);
        }
      }

      // 체력바
      const pct = Math.max(0, Math.min(1, a.hp / a.maxHp));
      v.hpG.visible = a.isBoss || pct < 0.999;
      v.hpFill.scale.x = Math.max(0.001, pct);
      v.hpFill.position.x = -(1 - pct) * v.hpW / 2;
      v.hpG.quaternion.copy(this.camera.quaternion);

      // 말풍선
      const wantBubble = a.speechTimer > 0 && a.speech && (a.team === "ally" || a.isBoss);
      if (wantBubble) {
        if (!v.bubble) {
          v.bubble = document.createElement("div");
          v.bubble.className = "bubble" + (a.isBoss ? " boss" : a.team === "enemy" ? " enemy" : "");
          this.fxLayer.appendChild(v.bubble);
        }
        if (v.bubbleText !== a.speech) {
          v.bubble.textContent = a.speech;
          v.bubbleText = a.speech;
        }
        const sp = this.project(root.position.x, v.topY + (a.isBoss ? 1.0 : 0.45), root.position.z);
        v.bubble.style.left = sp.x + "px";
        v.bubble.style.top = sp.y + "px";
        v.bubble.style.opacity = a.speechTimer < 15 ? a.speechTimer / 15 : 1;
      } else if (v.bubble) {
        v.bubble.remove();
        v.bubble = null;
        v.bubbleText = "";
      }
    }

    // ---------------- 이펙트 ----------------
    project(x, y, z) {
      this.tmpV.set(x, y, z).project(this.camera);
      return { x: (this.tmpV.x + 1) * 0.5 * this.w, y: (1 - this.tmpV.y) * 0.5 * this.h };
    }

    floatText(lx, ly, text, tone = "dmg", big = false) {
      const s = this.project(wx(lx), wh(ly), 0.6);
      this._ftAt(s.x, s.y, text, tone, big);
    }

    floatTextOn(actor, text, tone = "dmg") {
      const v = this.views.get(actor);
      const x = v ? v.root.position.x : wx(actor.x);
      const y = v ? v.topY + 0.3 : 2.2;
      const s = this.project(x + (Math.random() - 0.5) * 0.4, y, v ? v.root.position.z : 0);
      this._ftAt(s.x, s.y, text, tone, false);
    }

    _ftAt(x, y, text, tone, big) {
      if (this.fxLayer.childElementCount > 60) return;
      const el = document.createElement("div");
      el.className = `ft ${tone}${big ? " big" : ""}`;
      el.textContent = text;
      el.style.left = Math.max(60, Math.min(this.w - 60, x)) + "px";
      el.style.top = y + "px";
      el.addEventListener("animationend", () => el.remove());
      this.fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 2500);
    }

    _particlePool() {
      this.pool = [];
      const geo = box(0.13, 0.13, 0.13);
      for (let i = 0; i < 320; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
        m.visible = false;
        this.scene.add(m);
        this.pool.push({ m, life: 0, vx: 0, vy: 0, vz: 0, g: 0.012 });
      }
      this.poolIdx = 0;
    }

    burst(x, y, z, color, count = 8, opts = {}) {
      const col = new THREE.Color(color);
      for (let i = 0; i < count; i++) {
        const p = this.pool[this.poolIdx];
        this.poolIdx = (this.poolIdx + 1) % this.pool.length;
        p.m.material.color.copy(col);
        p.m.material.opacity = 1;
        p.m.position.set(x, y, z);
        const sp = opts.speed || 0.12;
        p.vx = (Math.random() - 0.5) * sp * 2;
        p.vy = opts.up ? Math.random() * sp + 0.03 : (Math.random() - 0.2) * sp * 1.6;
        p.vz = (Math.random() - 0.5) * sp * 2;
        p.g = opts.up ? -0.001 : 0.012;
        p.life = p.max = 26 + Math.random() * 16;
        p.m.scale.setScalar(opts.size || 1);
        p.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        p.m.visible = true;
      }
    }

    particles(lx, ly, color, count) {
      this.burst(wx(lx), wh(ly), 0.3, color, count);
    }

    _actorPos(a, h = 1.0) {
      const v = this.views.get(a);
      if (v) return new THREE.Vector3(v.root.position.x, h * (v.scale || 1), v.root.position.z);
      return new THREE.Vector3(wx(a.x), h, wz(a.y));
    }

    _muzzle(a) {
      const v = this.views.get(a);
      const mz = v && v.parts.extras && v.parts.extras.muzzle;
      if (mz) {
        const out = new THREE.Vector3();
        mz.getWorldPosition(out);
        return out;
      }
      return this._actorPos(a, 1.3);
    }

    ring(x, z, color, maxR = 1.6, life = 22, y = 0.08) {
      const m = new THREE.Mesh(
        G("fxring", () => new THREE.RingGeometry(0.75, 1, 40)),
        new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      this.scene.add(m);
      this.fades.push({ m, life, max: life, grow: maxR, kind: "ring" });
    }

    beam(from, to, color, width = 0.07, life = 12) {
      const dir = new THREE.Vector3().subVectors(to, from);
      const len = dir.length();
      const m = new THREE.Mesh(
        cyl(1, 1, 1, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      m.scale.set(width, len, width);
      m.position.copy(from).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      this.scene.add(m);
      this.fades.push({ m, life, max: life, kind: "beam", w: width });
      const core = m.clone();
      core.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
      core.scale.set(width * 0.35, len, width * 0.35);
      this.scene.add(core);
      this.fades.push({ m: core, life, max: life, kind: "beam", w: width * 0.35 });
    }

    shoot(from, to, color, opts = {}) {
      const geo = opts.geo || sphere(0.14, 10, 8);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
      m.position.copy(from);
      this.scene.add(m);
      this.projectiles.push({ m, from: from.clone(), to: to.clone(), t: 0, dur: opts.dur || 14, arc: opts.arc || 0, spin: opts.spin || 0, color, onEnd: opts.onEnd });
    }

    attackFx(att, def) {
      const to = this._actorPos(def, def.isBoss ? 1.2 : 0.9);
      const hitAt = () => this.burst(to.x, to.y, to.z + 0.2, att.team === "ally" ? att.color : "#ff5c74", 6);
      if (att.team === "ally") {
        switch (att.id) {
          case "ai_eng": {
            const from = this._muzzle(att);
            this.beam(from, to, 0x38d6f0, 0.08);
            this.ring(to.x, to.z, 0x38d6f0, 1.8);
            hitAt();
            break;
          }
          case "ncs_master": {
            const from = this._muzzle(att);
            this.beam(from, to, 0xff5cb4, 0.12, 14);
            this.ring(to.x, to.z, 0xff5cb4, 2.4, 26);
            this.ring(to.x, to.z, 0x3fe0ff, 1.4, 18);
            this.burst(to.x, to.y, to.z, "#3fe0ff", 10);
            break;
          }
          case "labor": {
            const from = this._actorPos(att, 1.6);
            this.shoot(from, to, 0xe9b73c, { geo: box(0.16, 0.3, 0.16), arc: 1.4, spin: 0.5, dur: 16, onEnd: hitAt });
            break;
          }
          case "counselor": {
            const from = this._muzzle(att);
            this.shoot(from, to, 0xb68cff, { dur: 18, arc: 0.6, onEnd: hitAt });
            break;
          }
          default: {
            hitAt();
            this.ring(to.x, to.z, 0xffffff, 0.9, 12);
          }
        }
      } else {
        if (def && att.range > 90) {
          const from = this._muzzle(att);
          this.shoot(from, to, 0x3a1b5c, { dur: 16, arc: 0.3, onEnd: hitAt });
        } else {
          hitAt();
          if (att.isBoss) {
            this.ring(to.x, to.z, 0xffd84a, 2.2, 20);
            this.shake = Math.max(this.shake, 6);
          }
        }
      }
    }

    baseHitFx(side) {
      const p = side === "enemy" ? this.towerPos : this.schoolPos;
      this.burst(p.x + (side === "enemy" ? -0.8 : 0.8), p.y + Math.random(), 0.5, side === "enemy" ? "#ffd84a" : "#ff5c74", 6);
    }

    healFx(target) {
      const p = this._actorPos(target, 0.5);
      this.burst(p.x, p.y, p.z, "#7cf0a4", 8, { up: true, speed: 0.05, size: 0.8 });
      this.ring(p.x, p.z, 0x7cf0a4, 1.0, 18);
    }

    summonFx(a) {
      const x = wx(a.x);
      const z = wz(a.y);
      const col = a.team === "ally" ? (a.star === 3 ? 0xffd84a : 0x9fd3ff) : a.isBoss ? 0xff3b5c : 0x6b4bb0;
      const m = new THREE.Mesh(
        cyl(0.7, 0.7, 6, 20),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      m.position.set(x, 3, z);
      this.scene.add(m);
      this.fades.push({ m, life: 26, max: 26, kind: "pillar" });
      this.ring(x, z, col, a.star === 3 || a.isBoss ? 3 : 1.6, 28);
      if (a.star === 3) this.burst(x, 1, z, "#ffd84a", 24, { up: true, speed: 0.12 });
      if (a.isBoss) this.shake = 20;
    }

    shieldBreakFx(boss) {
      const p = this._actorPos(boss, 1.1);
      this.burst(p.x, p.y, p.z, "#d6b6ff", 30, { speed: 0.25 });
      this.burst(p.x, p.y, p.z, "#9fd3ff", 20, { speed: 0.2 });
      this.ring(p.x, p.z, 0xd6b6ff, 4, 30);
      this.shake = 16;
    }

    cannonFx(enemies) {
      this.flashLayer.classList.remove("on");
      void this.flashLayer.offsetWidth;
      this.flashLayer.classList.add("on");
      this.shake = 34;
      const sealTex = labelTexture("시정명령", { bg: "#d6334a", fg: "#ffffff" });
      const targets = enemies.length ? enemies.map((e) => ({ x: wx(e.x), z: wz(e.y) })) : [{ x: this.towerPos.x - 1.5, z: 0 }];
      targets.forEach((tp, i) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(cyl(0.8, 0.9, 0.7, 24), new THREE.MeshStandardMaterial({ color: 0xd6334a, roughness: 0.4 }));
        const top = new THREE.Mesh(
          G("sealTop", () => new THREE.CircleGeometry(0.8, 24)),
          new THREE.MeshBasicMaterial({ map: sealTex, transparent: true })
        );
        top.rotation.x = -Math.PI / 2;
        top.position.y = 0.36;
        const handle = new THREE.Mesh(cyl(0.18, 0.25, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x7a4a2a }));
        handle.position.y = 0.8;
        g.add(body, top, handle);
        g.position.set(tp.x, 14 + i * 1.5, tp.z);
        g.rotation.set(0.3, 0, 0.2);
        this.scene.add(g);
        this.projectiles.push({
          m: g,
          stamp: true,
          from: g.position.clone(),
          to: new THREE.Vector3(tp.x, 0.35, tp.z),
          t: 0,
          dur: 16 + i * 2,
          arc: 0,
          onEnd: () => {
            this.ring(tp.x, tp.z, 0xd6334a, 3.2, 26);
            this.burst(tp.x, 0.6, tp.z, "#ff5c74", 16, { speed: 0.22 });
            this.fades.push({ m: g, life: 30, max: 30, kind: "stamp" });
          }
        });
      });
    }

    clear() {
      for (const [, v] of this.views) this._disposeView(v);
      this.views.clear();
      this.dying.forEach((v) => this._disposeView(v));
      this.dying = [];
      this.projectiles.forEach((p) => this._disposeObj(p.m));
      this.projectiles = [];
      this.fades.forEach((f) => this._disposeObj(f.m));
      this.fades = [];
      this.pool.forEach((p) => {
        p.life = 0;
        p.m.visible = false;
      });
      this.fxLayer.innerHTML = "";
    }

    _disposeObj(o) {
      this.scene.remove(o);
      o.traverse((c) => {
        if (c.material) {
          (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => m.dispose());
        }
      });
    }

    _disposeView(v) {
      this.scene.remove(v.root);
      v.mats.forEach((m) => m.dispose());
      v.root.traverse((c) => {
        if (c.isSprite && c.material) c.material.dispose();
      });
      if (v.bubble) v.bubble.remove();
    }

    // ---------------- 프레임 ----------------
    render(dt) {
      const step = Math.min(dt, 50) / 16.67;
      this.time += dt / 1000;
      const t = this.time;

      // 쓰러지는 유닛
      for (let i = this.dying.length - 1; i >= 0; i--) {
        const v = this.dying[i];
        v.death += step;
        const k = v.death / 22;
        if (v.death < 1.5) {
          const p = v.root.position;
          this.burst(p.x, 1, p.z, v.actor.team === "ally" ? "#9fd3ff" : v.actor.isBoss ? "#ffd84a" : "#c9a3ff", v.actor.isBoss ? 34 : 12, { speed: 0.16 });
          if (v.actor.isBoss) this.shake = 26;
        }
        v.parts.rig.rotation.z = (v.actor.team === "ally" ? 1 : -1) * Math.min(1, k * 2) * 1.4;
        v.root.position.y = -k * 0.6;
        v.root.scale.setScalar(Math.max(0.01, 1 - k));
        v.hpG.visible = false;
        v.stun.visible = false;
        if (k >= 1) {
          this._disposeView(v);
          this.dying.splice(i, 1);
        }
      }

      // 투사체
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += step;
        const k = Math.min(1, p.t / p.dur);
        const e = p.stamp ? k * k : k;
        p.m.position.lerpVectors(p.from, p.to, e);
        p.m.position.y += Math.sin(k * Math.PI) * p.arc;
        if (p.spin) p.m.rotation.z += p.spin * step;
        if (p.stamp) p.m.rotation.x *= 0.9;
        if (k >= 1) {
          if (p.onEnd) p.onEnd();
          if (!p.stamp) this._disposeObj(p.m);
          this.projectiles.splice(i, 1);
        }
      }

      // 페이드 이펙트
      for (let i = this.fades.length - 1; i >= 0; i--) {
        const f = this.fades[i];
        f.life -= step;
        const k = Math.max(0, f.life / f.max);
        const mats = [];
        f.m.traverse((c) => c.material && mats.push(c.material));
        if (f.kind === "ring") {
          f.m.scale.setScalar(0.2 + (1 - k) * f.grow);
          mats.forEach((m) => (m.opacity = k));
        } else if (f.kind === "beam") {
          f.m.scale.x = f.m.scale.z = f.w * (0.4 + k);
          mats.forEach((m) => (m.opacity = k));
        } else if (f.kind === "pillar") {
          f.m.scale.set(1 - (1 - k) * 0.7, 1, 1 - (1 - k) * 0.7);
          mats.forEach((m) => (m.opacity = k * 0.5));
        } else if (f.kind === "stamp") {
          if (k < 0.5) {
            f.m.position.y += 0.15 * step;
            mats.forEach((m) => {
              m.transparent = true;
              m.opacity = k * 2;
            });
          }
        }
        if (f.life <= 0) {
          this._disposeObj(f.m);
          this.fades.splice(i, 1);
        }
      }

      // 파티클
      for (let i = 0; i < this.pool.length; i++) {
        const p = this.pool[i];
        if (p.life <= 0) continue;
        p.life -= step;
        p.vy -= p.g * step;
        p.m.position.x += p.vx * step;
        p.m.position.y += p.vy * step;
        p.m.position.z += p.vz * step;
        if (p.m.position.y < 0.06) {
          p.m.position.y = 0.06;
          p.vy *= -0.3;
          p.vx *= 0.7;
          p.vz *= 0.7;
        }
        p.m.rotation.x += 0.1 * step;
        p.m.material.opacity = Math.min(1, p.life / 12);
        if (p.life <= 0) p.m.visible = false;
      }

      // 배경 애니메이션
      for (const a of this.ambient) {
        if (a.type === "cloud") {
          a.obj.position.x += a.obj.userData.speed * step * 4;
          if (a.obj.position.x > 26) a.obj.position.x = -26;
        } else if (a.type === "flag") {
          const pos = a.obj.geometry.attributes.position;
          if (!a.base) a.base = pos.array.slice();
          for (let k = 0; k < pos.count; k++) {
            const x = a.base[k * 3];
            pos.array[k * 3 + 2] = a.base[k * 3 + 2] + Math.sin(t * 5 + x * 5) * 0.08 * (x + 0.45);
          }
          pos.needsUpdate = true;
        } else if (a.type === "eye") {
          a.obj.material.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.8;
        } else if (a.type === "shard") {
          const ang = t * 0.8 + a.phase;
          a.obj.position.set(Math.cos(ang) * 2.1, 4 + Math.sin(t * 2 + a.phase) * 0.4, Math.sin(ang) * 2.1);
          a.obj.rotation.y = t * 2;
        }
      }

      // 카메라
      const cx = Math.sin(t * 0.15) * 0.35;
      const target = this.tmpTarget || (this.tmpTarget = new THREE.Vector3());
      target.copy(this.camTarget);
      target.x += cx;
      if (this.follow > 0 && this.focusX !== undefined) {
        this.camX = this.camX === undefined ? this.focusX : this.camX + (this.focusX - this.camX) * 0.03;
        target.x += THREE.MathUtils.clamp(this.camX, -this.followSpan, this.followSpan);
      }
      this.camera.position.copy(target).addScaledVector(this.camDir, this.camDist);
      if (this.shake > 0) {
        const s = Math.min(1, this.shake / 20) * 0.35;
        this.camera.position.x += (Math.random() - 0.5) * s;
        this.camera.position.y += (Math.random() - 0.5) * s;
        this.shake -= step;
      }
      this.camera.lookAt(target);
      this.renderer.render(this.scene, this.camera);
    }
  }

  // =====================================================================
  // 초상화 생성: 슬롯 릴·도감·스테이지 카드에 같은 3D 모델을 이미지로 사용
  // =====================================================================
  function makePortraits(heroIds, stages) {
    const out = { hero: {}, boss: {} };
    let r;
    try {
      const c = document.createElement("canvas");
      r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch (e) {
      return out;
    }
    r.setPixelRatio(1);
    r.setSize(256, 256, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a7a, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 6);
    scene.add(key);
    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    const shoot = (obj, turn) => {
      obj.rotation.y = turn;
      scene.add(obj);
      obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj);
      const size = bb.getSize(new THREE.Vector3());
      const center = bb.getCenter(new THREE.Vector3());
      const dist = (Math.max(size.y, size.x) / 2 / Math.tan(THREE.MathUtils.degToRad(14))) * 0.98;
      cam.position.set(center.x, center.y + size.y * 0.08, center.z + dist);
      cam.lookAt(center);
      r.render(scene, cam);
      const url = r.domElement.toDataURL("image/png");
      scene.remove(obj);
      return url;
    };

    heroIds.forEach((id) => {
      const mats = [];
      const h = HERO_BUILDERS[id](makeMatFactory(mats));
      out.hero[id] = shoot(h.root, -0.75);
      mats.forEach((m) => m.dispose());
    });
    stages.forEach((st) => {
      const mats = [];
      const b = buildBoss(st, makeMatFactory(mats));
      out.boss[st.id] = shoot(b.root, 1.05);
      mats.forEach((m) => m.dispose());
    });
    r.dispose();
    if (r.forceContextLoss) r.forceContextLoss();
    return out;
  }

  function supported() {
    if (!THREE) return false;
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  window.Battle3D = {
    supported,
    create(canvas, fxLayer, flashLayer) {
      return new BattleRenderer(canvas, fxLayer, flashLayer);
    },
    makePortraits,
    FIELD_W
  };
})();
