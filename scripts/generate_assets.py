#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
커리어 디펜더즈: 슬롯 워즈 — 그래픽 에셋 생성기 (ADR-007)
- 직업 영웅 6종, 단원 보스 6종, 아군/적군 기지 커스텀 SVG 그래픽 에셋을 assets/sprites/ 에 생성
- 슬롯머신/도감 UI용 SVG Data-URI 맵과 전장 2D 다관절(보행·공격·피격·스킬) 캐릭터 애니메이션 엔진을 js/sprites.js 로 빌드
"""

import base64
import json
import os

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITE_DIR = os.path.join(ROOT_DIR, "assets", "sprites")
JS_DIR = os.path.join(ROOT_DIR, "js")
os.makedirs(SPRITE_DIR, exist_ok=True)

HERO_SVGS = {
    "safety": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_s" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#22c55e" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_s)" stroke="#22c55e" stroke-width="3"/>
  <!-- 몸통 (형광 안전조끼) -->
  <rect x="38" y="62" width="44" height="38" rx="10" fill="#15803d" stroke="#052e16" stroke-width="2.5"/>
  <rect x="44" y="62" width="8" height="38" fill="#fde047"/>
  <rect x="68" y="62" width="8" height="38" fill="#fde047"/>
  <rect x="38" y="78" width="44" height="7" fill="#fde047"/>
  <!-- 얼굴 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#431407" stroke-width="2.5"/>
  <circle cx="54" cy="44" r="2.6" fill="#1e293b"/>
  <circle cx="66" cy="44" r="2.6" fill="#1e293b"/>
  <path d="M54 51 Q60 55 66 51" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- 노란 산업안전모 -->
  <path d="M38 38 C38 22, 82 22, 82 38 Z" fill="#facc15" stroke="#422006" stroke-width="2.5"/>
  <rect x="34" y="36" width="52" height="5" rx="2.5" fill="#eab308" stroke="#422006" stroke-width="2"/>
  <!-- 안전 십자 마크 -->
  <rect x="57" y="25" width="6" height="10" fill="#16a34a"/>
  <rect x="55" y="27" width="10" height="6" fill="#16a34a"/>
  <!-- 안전 방패 -->
  <path d="M18 56 L42 56 L42 84 L30 98 L18 84 Z" fill="#10b981" stroke="#ecfdf5" stroke-width="2.5"/>
  <path d="M26 72 L30 77 L36 67" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>
  <!-- 안전 렌치 -->
  <rect x="83" y="54" width="7" height="32" rx="3" fill="#94a3b8" stroke="#1e293b" stroke-width="2"/>
  <circle cx="86.5" cy="51" r="8" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/>
  <rect x="84" y="43" width="5" height="7" fill="#0f172a"/>
</svg>""",

    "labor": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_l" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#eab308" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_l)" stroke="#eab308" stroke-width="3"/>
  <!-- 정장 몸통 -->
  <rect x="38" y="62" width="44" height="38" rx="9" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="52,62 68,62 60,82" fill="#f8fafc"/>
  <polygon points="58,64 62,64 63,84 60,88 57,84" fill="#dc2626"/>
  <!-- 노무사 황금 배지 -->
  <circle cx="71" cy="72" r="4" fill="#fbbf24" stroke="#78350f" stroke-width="1.2"/>
  <!-- 얼굴 및 안경 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#431407" stroke-width="2.5"/>
  <path d="M41 36 C41 21, 79 21, 79 36 C72 31, 48 31, 41 36 Z" fill="#1e293b"/>
  <rect x="47" y="40" width="11" height="8" rx="2" fill="none" stroke="#fbbf24" stroke-width="2.2"/>
  <rect x="62" y="40" width="11" height="8" rx="2" fill="none" stroke="#fbbf24" stroke-width="2.2"/>
  <line x1="58" y1="44" x2="62" y2="44" stroke="#fbbf24" stroke-width="2.2"/>
  <path d="M55 53 L65 53" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
  <!-- 근로기준법전 (왼손) -->
  <rect x="17" y="60" width="22" height="28" rx="3" fill="#b91c1c" stroke="#fef08a" stroke-width="2"/>
  <text x="28" y="78" font-size="11" font-weight="bold" fill="#fef08a" text-anchor="middle">法</text>
  <!-- 정의의 법봉 (오른손) -->
  <rect x="87" y="54" width="6" height="36" rx="2" fill="#78350f" stroke="#451a03" stroke-width="1.8"/>
  <rect x="78" y="44" width="24" height="12" rx="4" fill="#f59e0b" stroke="#451a03" stroke-width="2"/>
</svg>""",

    "ai_eng": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_a" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_a)" stroke="#38bdf8" stroke-width="3"/>
  <!-- 사이버 재킷 -->
  <rect x="38" y="62" width="44" height="38" rx="10" fill="#0284c7" stroke="#082f49" stroke-width="2.5"/>
  <path d="M50 62 L50 100 M70 62 L70 100" stroke="#38bdf8" stroke-width="2.5"/>
  <circle cx="60" cy="78" r="6" fill="#7dd3fc" stroke="#0c4a6e" stroke-width="2"/>
  <!-- 얼굴 + 사이버 고글 바이저 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#082f49" stroke-width="2.5"/>
  <path d="M40 37 C40 20, 80 20, 80 37 Z" fill="#0ea5e9" stroke="#082f49" stroke-width="2"/>
  <rect x="44" y="38" width="32" height="11" rx="5" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.2"/>
  <line x1="49" y1="43.5" x2="71" y2="43.5" stroke="#a5f3fc" stroke-width="2.5" stroke-linecap="round"/>
  <!-- 자율주행 AI 드론 -->
  <ellipse cx="92" cy="34" rx="14" ry="7" fill="#38bdf8" stroke="#082f49" stroke-width="2"/>
  <circle cx="92" cy="34" r="4" fill="#f43f5e"/>
  <line x1="78" y1="27" x2="86" y2="27" stroke="#bae6fd" stroke-width="2.5"/>
  <line x1="98" y1="27" x2="106" y2="27" stroke="#bae6fd" stroke-width="2.5"/>
</svg>""",

    "founder": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_f" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f97316" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_f)" stroke="#f97316" stroke-width="3"/>
  <!-- 로켓 부스터 팩 -->
  <rect x="28" y="60" width="12" height="28" rx="4" fill="#64748b" stroke="#1e293b" stroke-width="2"/>
  <polygon points="29,88 39,88 34,104" fill="#fbbf24"/>
  <!-- 스타트업 후드티 -->
  <rect x="38" y="62" width="44" height="38" rx="10" fill="#ea580c" stroke="#431407" stroke-width="2.5"/>
  <text x="60" y="85" font-size="11" font-weight="900" fill="#fff7ed" text-anchor="middle">CEO</text>
  <!-- 얼굴 & 헤드셋 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#431407" stroke-width="2.5"/>
  <path d="M40 34 C45 18, 78 18, 80 35 C70 29, 50 29, 40 34 Z" fill="#9a3412"/>
  <circle cx="54" cy="44" r="2.6" fill="#1e293b"/>
  <circle cx="66" cy="44" r="2.6" fill="#1e293b"/>
  <path d="M53 51 Q60 57 67 51" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- 혁신의 로켓 창 -->
  <polygon points="92,28 102,52 96,52 96,92 88,92 88,52 82,52" fill="#fb923c" stroke="#fff7ed" stroke-width="2"/>
</svg>""",

    "counselor": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_c" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_c)" stroke="#a855f7" stroke-width="3"/>
  <!-- 상담교사 케이프 로브 -->
  <path d="M34 98 L42 62 L78 62 L86 98 Z" fill="#7e22ce" stroke="#3b0764" stroke-width="2.5"/>
  <path d="M55 62 L65 62 L63 98 L57 98 Z" fill="#f3e8ff"/>
  <!-- 얼굴 & 학사모/베레모 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#3b0764" stroke-width="2.5"/>
  <polygon points="60,16 88,28 60,38 32,28" fill="#581c87" stroke="#f3e8ff" stroke-width="1.8"/>
  <line x1="84" y1="29" x2="84" y2="43" stroke="#fbbf24" stroke-width="2.5"/>
  <circle cx="54" cy="44" r="2.5" fill="#1e293b"/>
  <circle cx="66" cy="44" r="2.5" fill="#1e293b"/>
  <path d="M54 51 Q60 56 66 51" stroke="#1e293b" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <!-- 진로 나침반 스태프 -->
  <rect x="88" y="48" width="5" height="46" rx="2" fill="#d8b4fe" stroke="#3b0764" stroke-width="1.8"/>
  <circle cx="90.5" cy="40" r="12" fill="#faf5ff" stroke="#9333ea" stroke-width="2.5"/>
  <polygon points="90.5,30 94,40 90.5,50 87,40" fill="#ec4899"/>
</svg>""",

    "ncs_master": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg_n" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ec4899" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="54" fill="url(#bg_n)" stroke="#fbbf24" stroke-width="3.5"/>
  <!-- 마스터 망토 & 황금 아머 -->
  <path d="M28 98 L38 60 L82 60 L92 98 Z" fill="#be185d" stroke="#500724" stroke-width="2.5"/>
  <rect x="40" y="62" width="40" height="36" rx="8" fill="#fbbf24" stroke="#78350f" stroke-width="2.5"/>
  <text x="60" y="85" font-size="12" font-weight="900" fill="#78350f" text-anchor="middle">NCS</text>
  <!-- 얼굴 & 마스터 왕관 -->
  <circle cx="60" cy="44" r="18" fill="#fed7aa" stroke="#78350f" stroke-width="2.5"/>
  <polygon points="40,34 45,16 55,27 60,14 65,27 75,16 80,34" fill="#fbbf24" stroke="#78350f" stroke-width="2"/>
  <circle cx="60" cy="24" r="3" fill="#f43f5e"/>
  <circle cx="54" cy="44" r="2.8" fill="#be185d"/>
  <circle cx="66" cy="44" r="2.8" fill="#be185d"/>
  <path d="M54 52 Q60 57 66 52" stroke="#78350f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- NCS 황금 홀 -->
  <rect x="90" y="46" width="6" height="48" rx="3" fill="#fbbf24" stroke="#78350f" stroke-width="2"/>
  <polygon points="93,22 104,35 93,48 82,35" fill="#38bdf8" stroke="#fef08a" stroke-width="2.2"/>
</svg>"""
}

BOSS_SVGS = {
    "boss_1": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#2e1065" stroke="#8b5cf6" stroke-width="3.5"/>
  <ellipse cx="60" cy="70" rx="36" ry="30" fill="#6d28d9" stroke="#1e1b4b" stroke-width="3"/>
  <circle cx="46" cy="58" r="7" fill="#ddd6fe"/><circle cx="46" cy="60" r="3" fill="#1e1b4b"/>
  <circle cx="74" cy="58" r="7" fill="#ddd6fe"/><circle cx="74" cy="60" r="3" fill="#1e1b4b"/>
  <line x1="38" y1="53" x2="54" y2="56" stroke="#1e1b4b" stroke-width="3.5"/>
  <line x1="82" y1="53" x2="66" y2="56" stroke="#1e1b4b" stroke-width="3.5"/>
  <ellipse cx="60" cy="76" rx="12" ry="7" fill="#1e1b4b"/>
  <text x="86" y="34" font-size="18" font-weight="900" fill="#c4b5fd">Zzz</text>
</svg>""",
    "boss_2": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#172554" stroke="#3b82f6" stroke-width="3.5"/>
  <rect x="28" y="32" width="64" height="66" rx="12" fill="#475569" stroke="#0f172a" stroke-width="3"/>
  <polygon points="40,54 54,58 42,64" fill="#38bdf8"/>
  <polygon points="80,54 66,58 78,64" fill="#38bdf8"/>
  <rect x="42" y="76" width="36" height="10" fill="#0f172a"/>
  <text x="60" y="27" font-size="18" font-weight="900" fill="#60a5fa" text-anchor="middle">???</text>
</svg>""",
    "boss_3": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#451a03" stroke="#f59e0b" stroke-width="3.5"/>
  <polygon points="34,38 24,14 46,28" fill="#fbbf24"/>
  <polygon points="86,38 96,14 74,28" fill="#fbbf24"/>
  <circle cx="60" cy="62" r="32" fill="#dc2626" stroke="#450a0a" stroke-width="3"/>
  <polygon points="42,52 56,58 44,62" fill="#fef08a"/>
  <polygon points="78,52 64,58 76,62" fill="#fef08a"/>
  <path d="M44 78 Q60 68 76 78" stroke="#fef08a" stroke-width="4" fill="none"/>
</svg>""",
    "boss_4": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#064e3b" stroke="#10b981" stroke-width="3.5"/>
  <path d="M32 34 C32 16, 88 16, 88 34 L84 82 C60 98, 60 98, 36 82 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="3"/>
  <path d="M60 22 L60 92 L84 82 L88 34 Z" fill="#1e293b"/>
  <circle cx="47" cy="52" r="5" fill="#ef4444"/>
  <circle cx="73" cy="52" r="5" fill="#10b981"/>
  <path d="M45 72 Q60 82 75 68" stroke="#ef4444" stroke-width="3.5" fill="none"/>
</svg>""",
    "boss_5": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#450a0a" stroke="#ef4444" stroke-width="3.5"/>
  <path d="M24 98 L34 56 L86 56 L96 98 Z" fill="#111827" stroke="#dc2626" stroke-width="2.5"/>
  <circle cx="60" cy="46" r="20" fill="#fca5a5" stroke="#450a0a" stroke-width="2.5"/>
  <rect x="38" y="14" width="44" height="18" fill="#111827" stroke="#ef4444" stroke-width="2"/>
  <rect x="30" y="30" width="60" height="5" fill="#111827"/>
  <circle cx="52" cy="45" r="4" fill="#dc2626"/>
  <circle cx="68" cy="45" r="4" fill="#dc2626"/>
  <polygon points="52,56 55,63 58,56" fill="#ffffff"/>
  <polygon points="62,56 65,63 68,56" fill="#ffffff"/>
</svg>""",
    "boss_6": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="54" fill="#500724" stroke="#ec4899" stroke-width="3.5"/>
  <polygon points="60,16 94,38 86,88 34,88 26,38" fill="#334155" stroke="#f472b6" stroke-width="3"/>
  <circle cx="60" cy="54" r="16" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
  <circle cx="60" cy="54" r="8" fill="#f43f5e"/>
  <line x1="36" y1="76" x2="84" y2="76" stroke="#38bdf8" stroke-width="4"/>
</svg>"""
}


def to_data_uri(svg_str: str) -> str:
    b64 = base64.b64encode(svg_str.strip().encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{b64}"


def main():
    sprite_map = {}

    for hid, svg in HERO_SVGS.items():
        path = os.path.join(SPRITE_DIR, f"hero_{hid}.svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg.strip() + "\n")
        sprite_map[hid] = to_data_uri(svg)

    for bid, svg in BOSS_SVGS.items():
        path = os.path.join(SPRITE_DIR, f"{bid}.svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg.strip() + "\n")
        sprite_map[bid] = to_data_uri(svg)

    sprites_js_content = f"""// Auto-generated by scripts/generate_assets.py (ADR-007)
// 전용 SVG 그래픽 에셋 Data-URI 및 2D 다관절(보행·공격·피격·스킬) 캐릭터 애니메이션 렌더러

window.GAME_SPRITES = {json.dumps(sprite_map, ensure_ascii=False, indent=2)};

window.SpriteAnimator = (function () {{
  "use strict";

  const imgCache = {{}};
  Object.keys(window.GAME_SPRITES).forEach((k) => {{
    const img = new Image();
    img.src = window.GAME_SPRITES[k];
    imgCache[k] = img;
  }});

  /**
   * 유닛의 관절(머리, 몸통, 양다리, 양팔, 직업 전용 무기/방패/드론)을 상태(걷기, 공격 스윙, 피격, 기절)에 맞춰 그립니다.
   */
  function drawCharacter(ctx, u) {{
    ctx.save();

    const scale = u.isBoss ? 1.55 : u.star === 3 ? 1.28 : u.star === 2 ? 1.12 : 0.96;
    const isAlly = u.team === "ally";
    const dir = isAlly ? 1 : -1;

    // 상태 판정: 공격 모션 중인지, 이동 중인지
    const isAttacking = u.attackAnimTimer && u.attackAnimTimer > 0;
    const isMoving = !isAttacking && u.stunTimer <= 0;
    const walkCycle = isMoving ? Math.sin(u.animPhase * 1.5) : 0;
    const bobY = isMoving ? Math.abs(Math.cos(u.animPhase * 1.5)) * -4 : Math.sin(u.animPhase * 0.6) * 1.5;

    // 공격 스윙 각도 (0 -> 1 -> 0)
    let swingAngle = 0;
    let thrustOffset = 0;
    if (isAttacking) {{
      const p = 1 - u.attackAnimTimer / 18; // 0.0 ~ 1.0
      swingAngle = Math.sin(p * Math.PI) * 1.35;
      thrustOffset = Math.sin(p * Math.PI) * 12;
    }}

    // 피격 시 뒤로 살짝 젖혀짐
    const hitTilt = u.hitFlashTimer && u.hitFlashTimer > 0 ? -0.18 * dir : 0;

    // 바닥 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 14, 18 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // ★3 챔피언 또는 보스 바닥 오라
    if (u.star === 3 || u.isBoss) {{
      ctx.strokeStyle = u.isBoss ? "#f43f5e" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        u.x,
        u.y + 14,
        (22 + Math.sin(u.animPhase) * 3) * scale,
        8 * scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }}

    // 캐릭터 기준 좌표계로 이동
    ctx.translate(u.x, u.y + bobY);
    ctx.rotate(hitTilt);
    ctx.scale(dir * scale, scale);

    if (isAlly) {{
      drawAllyRig(ctx, u, walkCycle, swingAngle, thrustOffset);
    }} else {{
      drawEnemyRig(ctx, u, walkCycle, swingAngle, thrustOffset);
    }}

    // 피격 플래시 오버레이
    if (u.hitFlashTimer && u.hitFlashTimer > 0) {{
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(0, -18, 22, 0, Math.PI * 2);
      ctx.fill();
    }}

    ctx.restore();

    // 보스 불공정 실드 배리어 연출 (ADR-006)
    if (u.shieldActive) {{
      ctx.save();
      ctx.strokeStyle = "#c084fc";
      ctx.fillStyle = "rgba(168, 85, 247, 0.14)";
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.arc(u.x, u.y - 16, 36 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }}

    // 상단 UI (체력바, 등급 별, 기절, 말풍선)
    drawUnitOverlayHUD(ctx, u, scale);
  }}

  function drawAllyRig(ctx, u, walkCycle, swingAngle, thrustOffset) {{
    // 1. 뒷다리
    ctx.save();
    ctx.translate(-4, -2);
    ctx.rotate(-walkCycle * 0.55);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. 앞다리
    ctx.save();
    ctx.translate(4, -2);
    ctx.rotate(walkCycle * 0.55);
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. 등 뒤 장비 (창업가 로켓 부스터 / 상담가·마스터 망토)
    if (u.id === "founder") {{
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-15, -24, 8, 18, 3);
      ctx.fill();
      ctx.stroke();
      // 부스터 불꽃
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-8, -6);
      ctx.lineTo(-11, 4 + Math.random() * 5);
      ctx.closePath();
      ctx.fill();
    }} else if (u.id === "counselor" || u.id === "ncs_master") {{
      ctx.fillStyle = u.id === "ncs_master" ? "#be185d" : "#6b21a8";
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-18 - Math.abs(walkCycle) * 4, -2);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();
    }}

    // 4. 몸통 (직업별 유니폼)
    ctx.save();
    const torsoColors = {{
      safety: "#16a34a",
      labor: "#1e293b",
      ai_eng: "#0284c7",
      founder: "#ea580c",
      counselor: "#7e22ce",
      ncs_master: "#fbbf24"
    }};
    ctx.fillStyle = torsoColors[u.id] || "#3b82f6";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -26, 22, 25, 6);
    ctx.fill();
    ctx.stroke();

    // 직업별 유니폼 디테일
    if (u.id === "safety") {{
      // 형광 안전조끼 줄무늬
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-7, -26, 3.5, 25);
      ctx.fillRect(3.5, -26, 3.5, 25);
      ctx.fillRect(-11, -13, 22, 4);
    }} else if (u.id === "labor") {{
      // 셔츠 & 빨간 넥타이 & 황금 배지
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-4, -26);
      ctx.lineTo(4, -26);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-1.5, -22, 3, 11);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(5, -20, 2, 0, Math.PI * 2);
      ctx.fill();
    }} else if (u.id === "ai_eng") {{
      // 코어 원자로 라인
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.arc(0, -14, 4, 0, Math.PI * 2);
      ctx.fill();
    }} else if (u.id === "ncs_master") {{
      // NCS 엠블럼
      ctx.fillStyle = "#be185d";
      ctx.beginPath();
      ctx.arc(0, -14, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }}
    ctx.restore();

    // 5. 머리 & 직업별 모자/헤드기어
    ctx.save();
    ctx.translate(0, -37);
    // 얼굴
    ctx.fillStyle = "#fed7aa";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 눈 (전방 응시)
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(4, -1, 1.8, 0, Math.PI * 2);
    ctx.arc(9, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (u.id === "safety") {{
      // 노란 안전모
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#422006";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -3, 12.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-13, -4, 28, 3.5);
      // 녹색 안전 십자
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(1, -11, 3, 6);
      ctx.fillRect(-0.5, -9.5, 6, 3);
    }} else if (u.id === "labor") {{
      // 단정한 헤어 & 금테 안경
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(-1, -4, 12, Math.PI, -0.1);
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(1.5, -4, 5, 4.5);
      ctx.strokeRect(7.5, -4, 4.5, 4.5);
    }} else if (u.id === "ai_eng") {{
      // 사이버 고글 바이저
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc(0, -4, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(0, -4.5, 13, 6, 2.5);
      ctx.fill();
      ctx.stroke();
    }} else if (u.id === "founder") {{
      // 스포티 헤어 & 헤드셋
      ctx.fillStyle = "#9a3412";
      ctx.beginPath();
      ctx.arc(-1, -4, 12, Math.PI, 0.1);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, -1.5, 0.4);
      ctx.stroke();
    }} else if (u.id === "counselor") {{
      // 진로 학사모
      ctx.fillStyle = "#581c87";
      ctx.strokeStyle = "#f3e8ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(15, -10);
      ctx.lineTo(0, -5);
      ctx.lineTo(-15, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }} else if (u.id === "ncs_master") {{
      // 황금 마스터 왕관
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, -6);
      ctx.lineTo(-9, -17);
      ctx.lineTo(-3, -10);
      ctx.lineTo(1, -19);
      ctx.lineTo(5, -10);
      ctx.lineTo(11, -16);
      ctx.lineTo(11, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }}
    ctx.restore();

    // 6. 오른팔 & 직업 전용 무기 (공격 시 스윙/발사 동작!)
    ctx.save();
    ctx.translate(4 + thrustOffset * 0.4, -20);
    ctx.rotate(-0.35 + swingAngle);

    // 팔
    ctx.fillStyle = "#fed7aa";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-2, -2, 11, 6, 3);
    ctx.fill();
    ctx.stroke();

    if (u.id === "safety") {{
      // 전방 녹색 안전 방패
      ctx.fillStyle = "#10b981";
      ctx.strokeStyle = "#ecfdf5";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(7, -11, 10, 24, 4);
      ctx.fill();
      ctx.stroke();
      // 흰색 십자
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(10.5, -4, 3, 10);
      ctx.fillRect(8.5, -0.5, 7, 3);
    }} else if (u.id === "labor") {{
      // 대형 황금 법봉 (Gavel)
      ctx.fillStyle = "#78350f";
      ctx.fillRect(7, -20, 3.5, 24);
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(2, -26, 14, 8, 2.5);
      ctx.fill();
      ctx.stroke();
    }} else if (u.id === "ai_eng") {{
      // 홀로그램 컨트롤러 + 상공 자율주행 드론
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(7, -5, 8, 10);
    }} else if (u.id === "founder") {{
      // 혁신 오렌지 에너지 랜스
      ctx.fillStyle = "#fb923c";
      ctx.strokeStyle = "#fff7ed";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(7, -4);
      ctx.lineTo(27, 0);
      ctx.lineTo(7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }} else if (u.id === "counselor") {{
      // 진로 나침반 스태프
      ctx.fillStyle = "#d8b4fe";
      ctx.fillRect(7, -20, 3, 28);
      ctx.fillStyle = "#ec4899";
      ctx.strokeStyle = "#faf5ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(8.5, -22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }} else if (u.id === "ncs_master") {{
      // NCS 마스터 크리스탈 홀
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(7, -22, 4, 30);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(9, -32);
      ctx.lineTo(16, -23);
      ctx.lineTo(9, -14);
      ctx.lineTo(2, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }}
    ctx.restore();

    // AI 엔지니어 전용 부유 드론 애니메이션
    if (u.id === "ai_eng") {{
      ctx.save();
      const droneY = -52 + Math.sin(u.animPhase * 2.2) * 4;
      ctx.translate(12, droneY);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#082f49";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(3, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }}
  }}

  function drawEnemyRig(ctx, u, walkCycle, swingAngle, thrustOffset) {{
    // 다리
    ctx.save();
    ctx.translate(-4, -2);
    ctx.rotate(-walkCycle * 0.5);
    ctx.fillStyle = "#450a0a";
    ctx.fillRect(-3.5, 0, 7, 14);
    ctx.restore();

    ctx.save();
    ctx.translate(4, -2);
    ctx.rotate(walkCycle * 0.5);
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(-3.5, 0, 7, 14);
    ctx.restore();

    // 몸통 (단원 보스 vs 일반 몬스터)
    ctx.save();
    ctx.fillStyle = u.isBoss ? u.color || "#dc2626" : "#991b1b";
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-13, -30, 26, 29, 8);
    ctx.fill();
    ctx.stroke();

    // 보스 뿔 & 위압감 갑옷
    if (u.isBoss) {{
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-10, -44);
      ctx.lineTo(-18, -58);
      ctx.lineTo(-3, -47);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(10, -44);
      ctx.lineTo(18, -58);
      ctx.lineTo(3, -47);
      ctx.closePath();
      ctx.fill();
    }}

    // 머리
    ctx.fillStyle = u.isBoss ? "#450a0a" : "#7f1d1d";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -39, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 붉은 안광 눈
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(4, -40, 2.5, 0, Math.PI * 2);
    ctx.arc(9, -40, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 적 공격 무기 팔 (공격 시 내려치기 동작)
    ctx.save();
    ctx.translate(6 + thrustOffset * 0.4, -22);
    ctx.rotate(-0.4 + swingAngle);
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(0, -3, 13, 6, 3);
    ctx.fill();
    ctx.stroke();

    // 불공정 해머/가시 철퇴
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(10, -14, 11, 20, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }}

  function drawUnitOverlayHUD(ctx, u, scale) {{
    ctx.save();
    const topY = u.y - 54 * scale;

    // 아군 등급 별 또는 보스 크라운
    if (u.team === "ally") {{
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = u.star === 3 ? "#f43f5e" : u.star === 2 ? "#fbbf24" : "#93c5fd";
      ctx.fillText("★".repeat(u.star), u.x, topY - 8);
    }} else if (u.isBoss) {{
      ctx.font = "900 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f43f5e";
      ctx.fillText("👑 BOSS", u.x, topY - 10);
    }}

    // 체력바
    const bw = 36 * scale;
    const pct = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(u.x - bw / 2, topY - 4, bw, 5);
    ctx.fillStyle = u.team === "ally" ? "#4ade80" : "#ef4444";
    ctx.fillRect(u.x - bw / 2, topY - 4, bw * pct, 5);

    // 기절 상태
    if (u.stunTimer > 0) {{
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText("💫기절", u.x, topY - 18);
    }}

    // 교과 키워드 말풍선
    if (u.speech && u.speechTimer > 0) {{
      ctx.font = "700 11px 'Pretendard', sans-serif";
      const textWidth = ctx.measureText(u.speech).width;
      const boxW = textWidth + 14;
      const boxX = u.x - boxW / 2;
      const boxY = topY - 38;

      ctx.fillStyle = "rgba(15, 23, 42, 0.93)";
      ctx.strokeStyle = u.color || "#38bdf8";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, 20, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(u.speech, u.x, boxY + 13);
    }}
    ctx.restore();
  }}

  return {{
    drawCharacter,
    getSpriteURI: function (key) {{
      return window.GAME_SPRITES[key] || "";
    }}
  }};
}})();
"""

    js_path = os.path.join(JS_DIR, "sprites.js")
    with open(js_path, "w", encoding="utf-8") as f:
        f.write(sprites_js_content)

    print(f"[OK] Generated {len(HERO_SVGS)} hero SVGs and {len(BOSS_SVGS)} boss SVGs in {SPRITE_DIR}")
    print(f"[OK] Built articulated sprite animator -> {js_path}")


if __name__ == "__main__":
    main()
