// =============================================================================
// PROJECT GRIM Ver.9.2 — FINAL RELEASE CANDIDATE (Formal Sprite & Scale Registry)
// URLs resolve relative to this module (e.g. './img/actors/grim_run.png').
// Leave any slot null to use the built-in procedural Western-cartoon artwork.
//
// Each image slot accepts EITHER:
//   - a simple path string: './img/actors/grim_run.png'
//   - or a full descriptor object:
//     {
//       src: './img/actors/grim_run.png', // image path relative to assets.js
//       width: 42, height: 52,            // optional logical draw size override
//       scale: 1,                         // optional uniform scale multiplier
//       anchorX: 0.5, anchorY: 1,         // 0..1 anchor (0.5, 1 = bottom-center)
//       pivotX: 0.5, pivotY: 0.5,         // optional rotation/scale pivot (defaults to anchor)
//       offsetX: 0, offsetY: 0,           // optional logical pixel offset
//       rotation: 0,                      // optional static rotation (radians)
//       frames: 4, fps: 12,               // optional horizontal spritesheet strip
//       flipX: false,                     // optional horizontal flip
//       alpha: 1,                         // optional opacity (0..1)
//       fit: 'floor',                     // backgrounds only: 'floor' (y=0..400) or 'full' (0..520)
//       speed: 0.34,                      // backgrounds/foregrounds parallax speed override
//       sliceLeft: 0.25, sliceRight: 0.25,// collapsibles 3-slice cap ratio (0..0.45) or px (>1)
//     }
//
// Multi-layer parallax background format per theme:
//   backgrounds.tomb = {
//     far:  { src: './img/bg/tomb_far.png',  speed: 0.12, fit: 'floor' },
//     mid:  { src: './img/bg/tomb_mid.png',  speed: 0.34, fit: 'floor' },
//     near: { src: './img/bg/tomb_near.png', speed: 0.62, fit: 'floor' },
//   }
//   (A single integrated entry { src: './img/bg/tomb.png', fit: 'floor' } is also supported.)
// =============================================================================

// -----------------------------------------------------------------------------
// Centralized Visual Balance & Scale Configuration (Purely visual — NEVER alters physics/hitboxes)
// -----------------------------------------------------------------------------
export const VISUAL_SCALE = {
  actors: {
    baseWidth: 42,
    baseHeight: 52,
    hero: 1.22,           // Grim: 51.2 x 63.4 logical frame (~58.6px visible; clears y=58..62 high arrows)
    dead: 1.22,           // Standard dead (all 25 IDs): 51.2 x 63.4 logical frame
    leaderMul: 1.06,      // Signature stage bosses/leaders (~1.29x total presence without hitbox mismatch)
    leaderIds: ['pharaoh', 'guardian', 'headless', 'captain', 'general', 'emperor', 'chief', 'keeper', 'king'],
    overrides: {},        // Optional per-actorId visual scale overrides (e.g. { king: 1.32 })
  },
  sack: {
    width: 30,
    height: 33,
    offsetX: -17,
    offsetY: -23,
    anchorX: 0.62,
    anchorY: 0.48,
    pivotX: 0.76,
    pivotY: 0.42,
  },
  ko: {
    baseWidth: 42,
    baseHeight: 48,
    hero: 1.24,
    dead: 1.22,
    leader: 1.28,
  },
  projectiles: {
    slender: { w: 1.24, h: 1.48, maxH: 26 }, // arrow, arrowRain, poisonArrow, spear
    rolling: 1.20,                            // boulder, rock, barrel, snowball, ironBall, skull, lavaBall
    flying: 1.18,                             // axe, boomerang, cannonball, fireball, ghostSwarm, icicle, statue, ember
    overrides: {
      spear: { w: 1.18, h: 1.36, maxH: 24 },
      snowball: 1.20,
      boulder: 1.22,
      cannonball: 1.20,
    },
  },
  traps: {
    creature: 1.22,         // mimic, snake, chomp, hand
    mimicFrame: { w: 1.25, h: 54, offsetY: 2 }, // Unified 160x192 frame for base & open (zero size pop)
    large: {
      press: 1.06,          // Slight monumental polish without exceeding lethal column width
      dominoW: 1.12,
      dominoH: 1.04,
      barrelBomb: 1.14,
      gear: 1.10,
      pendulum: 1.15,
      seesaw: 1.06,
      spawnerDecor: 1.14,
    },
    floor: {
      switchW: 1.06,
      switchH: 18,
      springW: 1.08,
      springH: 1.08,
      spikeH: 1.06,
      goalW: 96,
      goalH: 168,
    },
  },
  ui: {
    heroChevronY: -69,
    waitArcY: -62,
    waitLabelY: -84,
    deadHpBaseY: 66,
    deadHpTallY: 72,
    deadHpStaggerUp: -12,
    deadHpStaggerDown: 2,
    heartScale: 1.08,
  },
  backdrop: {
    nearAlpha: 0.90,        // Slightly softer near architectural layer so characters & traps pop forward
    playVeilAlpha: 0.21,    // Gentle play-corridor atmospheric depth separation
    foregroundAlpha: 0.88,  // Crisp framing without competing with HUD or gameplay action
  },
  vfx: {
    scale: 1.16,
  },
};

const LEADER_ID_SET = new Set(VISUAL_SCALE.actors.leaderIds);

export function isLeaderActor(id) {
  return LEADER_ID_SET.has(id);
}

export function getActorVisualScale(body) {
  if (!body) return VISUAL_SCALE.actors.dead;
  if (body.isHero) return VISUAL_SCALE.actors.overrides[body.id] ?? VISUAL_SCALE.actors.hero;
  if (VISUAL_SCALE.actors.overrides[body.id] !== undefined) return VISUAL_SCALE.actors.overrides[body.id];
  const base = VISUAL_SCALE.actors.dead;
  return isLeaderActor(body.id) ? base * VISUAL_SCALE.actors.leaderMul : base;
}

export function getActorHeadOffset(body) {
  const tall = body.look === 'crown' || body.look === 'horn' || body.look === 'helm' || isLeaderActor(body.id);
  return tall ? VISUAL_SCALE.ui.deadHpTallY : VISUAL_SCALE.ui.deadHpBaseY;
}

export const assets = {
  // ---------------------------------------------------------------------------
  // 1. Actors — Hero (grim) + all 25 unique Dead IDs across Stages 1-7
  //    (FINAL STAGE automatically reuses pharaoh, mummy, shaman, headless,
  //     captain, chief, emperor, king.)
  //    Supported pose keys: run, base, jump, fall, land, hurt, defeat, clear, death, sack
  // ---------------------------------------------------------------------------
  actors: {
    // Hero: グリム・バックリー
    // Transparent-margin compensations keep boots flush on floor & body size seamless across poses.
    grim: {
      base: null,
      run: { src: './public/assets/aistudio/grim_run_901e672c.webp', offsetY: 4 },
      jump: { src: './public/assets/aistudio/grim_jump_bdf90ccc.webp', scale: 1.04, offsetX: 1, offsetY: 8.5 },
      fall: null,
      land: null,
      clear: { src: './public/assets/aistudio/grim_clear_27d509c9.webp', scale: 1.14, offsetY: 3.6 },
      death: './public/assets/aistudio/grim_death_f7177eb8.webp',
      sack: './public/assets/aistudio/grim_sack_5b603c47.webp',
    },

    // STAGE 1: ファラオの地下墓室 (tomb)
    // Run sprites carry top transparent headroom in their 256x320 frames; scale/offsetY normalizes visible height & grounding.
    pharaoh: {
      run: { src: './public/assets/aistudio/pharaoh_run_f8b161cf.webp', scale: 1.40, offsetY: 4.7 },
      defeat: './public/assets/aistudio/pharaoh_defeat_159b3c3f.webp',
    }, // 怒れるファラオ (FINAL再利用)
    mummy: {
      run: { src: './public/assets/aistudio/mummy_run_5f15b0d4.webp', scale: 1.48, offsetY: 4.7 },
      defeat: './public/assets/aistudio/mummy_defeat_e79f5f01.webp',
    }, // 古代のミイラ (FINAL再利用)
    soldier: {
      run: { src: './public/assets/aistudio/soldier_run_fc8ae7c1.webp', scale: 1.26, offsetY: 4.0 },
      defeat: './public/assets/aistudio/soldier_defeat_58fafe04.webp',
    }, // 骸骨兵士

    // STAGE 2: 呪われた密林神殿 (jungle)
    spear: {
      run: { src: './public/assets/aistudio/spear_run_8f1d2956.webp', scale: 1.24, offsetY: 8.6 },
      defeat: './public/assets/aistudio/spear_defeat_737efeff.webp',
    }, // 古代の槍兵
    mask: {
      run: { src: './public/assets/aistudio/mask_run_3e4424d0.webp', scale: 1.28, offsetY: 6.6 },
      defeat: './public/assets/aistudio/mask_defeat_69c8726a.webp',
    }, // 仮面の戦士
    shaman: {
      run: { src: './public/assets/aistudio/shaman_run_79c93cb4.webp', scale: 1.24, offsetY: 7.4 },
      defeat: './public/assets/aistudio/shaman_defeat_96fae7ba.webp',
    }, // 神殿の呪術師 (FINAL再利用)
    guardian: {
      run: { src: './public/assets/aistudio/guardian_run_f630ee5e.webp', scale: 1.28, offsetY: 5.6 },
      defeat: './public/assets/aistudio/guardian_defeat_41c45b0b.webp',
    }, // 神殿の守護者

    // STAGE 3: 中世の地下納骨堂 (crypt)
    knight: {
      run: { src: './public/assets/aistudio/knight_run_d0d271f5.webp', scale: 1.34, offsetY: 4.3 },
      defeat: './public/assets/aistudio/knight_defeat_0eff82a3.webp',
    }, // 重装甲の骸骨騎士
    headless: {
      run: { src: './public/assets/aistudio/headless_run_750dcb55.webp', scale: 1.40, offsetY: 4.7 },
      defeat: './public/assets/aistudio/headless_defeat_f3494e63.webp',
    }, // 首なし騎士 (FINAL再利用)

    // STAGE 4: 海賊たちの船墓場 (wreck)
    captain: {
      run: { src: './public/assets/aistudio/captain_run_032343bc.webp', scale: 1.12, offsetY: 3.8 },
      defeat: './public/assets/aistudio/captain_defeat_df4f3559.webp',
    }, // 骸骨船長 (FINAL再利用)
    pirate: {
      run: { src: './public/assets/aistudio/pirate_run_eeb083cb.webp', scale: 1.26, offsetY: 4.0 },
      defeat: './public/assets/aistudio/pirate_defeat_4b09ee2f.webp',
    }, // 片腕の海賊
    gunner: {
      run: { src: './public/assets/aistudio/gunner_run_1a66798d.webp', scale: 1.24, offsetY: 5.7 },
      defeat: './public/assets/aistudio/gunner_defeat_ba1ede74.webp',
    }, // 骸骨砲手
    navigator: {
      run: { src: './public/assets/aistudio/navigator_run_8e957c6d.webp', scale: 1.09, offsetY: 3.5 },
      defeat: './public/assets/aistudio/navigator_defeat_25df3d74.webp',
    }, // 亡霊航海士
    sailor: {
      run: { src: './public/assets/aistudio/sailor_run_cccfea0f.webp', scale: 1.03, offsetY: 3.3 },
      defeat: './public/assets/aistudio/sailor_defeat_3f08fa83.webp',
    }, // 骸骨船員 (ST4内×2体再利用)

    // STAGE 5: 東洋の皇帝陵 (palace)
    jiangshi: {
      run: { src: './public/assets/aistudio/jiangshi_run_33f4dabe.webp', scale: 1.15, offsetY: 3.7 },
      defeat: './public/assets/aistudio/jiangshi_defeat_5bc20e38.webp',
    }, // キョンシー
    general: {
      run: { src: './public/assets/aistudio/general_run_5a490a37.webp', scale: 1.38, offsetY: 4.6 },
      defeat: './public/assets/aistudio/general_defeat_254defed.webp',
    }, // 死者の武将
    emperor: {
      run: { src: './public/assets/aistudio/emperor_run_1cddbc94.webp', scale: 1.24, offsetY: 4.2 },
      defeat: './public/assets/aistudio/emperor_defeat_df5c4437.webp',
    }, // 怒れる皇帝 (FINAL再利用)

    // STAGE 6: 凍りついた古代墳墓 (ice)
    viking: {
      run: { src: './public/assets/aistudio/viking_run_751f0f09.webp', scale: 1.30, offsetY: 4.1 },
      defeat: './public/assets/aistudio/viking_defeat_482394a8.webp',
    }, // 骸骨ヴァイキング (ST6内×2体再利用)
    warrior: {
      run: { src: './public/assets/aistudio/warrior_run_e598496c.webp', scale: 1.32, offsetY: 4.2 },
      defeat: './public/assets/aistudio/warrior_defeat_55960646.webp',
    }, // 不死の戦士
    priest: {
      run: { src: './public/assets/aistudio/priest_run_5019d28a.webp', scale: 1.28, offsetY: 4.1 },
      defeat: './public/assets/aistudio/priest_defeat_cf1b7996.webp',
    }, // 亡霊の祭司
    chief: {
      run: { src: './public/assets/aistudio/chief_run_485e4667.webp', scale: 1.42, offsetY: 4.8 },
      defeat: './public/assets/aistudio/chief_defeat_f53c89b3.webp',
    }, // 死者の族長 (FINAL再利用)

    // STAGE 7: 冥界の王墓 (lava)
    mage: {
      run: { src: './public/assets/aistudio/mage_run_cfa8ec19.webp', scale: 1.48, offsetY: 4.7 },
      defeat: './public/assets/aistudio/mage_defeat_aff46b09.webp',
    }, // 死者の魔術師
    executioner: {
      run: { src: './public/assets/aistudio/executioner_run_d064e09c.webp', scale: 1.34, offsetY: 4.3 },
      defeat: './public/assets/aistudio/executioner_defeat_51b70ecd.webp',
    }, // 骸骨の死刑執行人
    keeper: {
      run: { src: './public/assets/aistudio/keeper_run_facc14d8.webp', scale: 1.42, offsetY: 4.8 },
      defeat: './public/assets/aistudio/keeper_defeat_d6fecc79.webp',
    }, // 冥界の番人
    king: {
      run: { src: './public/assets/aistudio/king_run_5f2220e4.webp', scale: 1.54, offsetY: 5.2 },
      defeat: './public/assets/aistudio/king_defeat_cbfc9b9f.webp',
    }, // 冥界の王 (FINAL再利用)
  },

  // ---------------------------------------------------------------------------
  // 2. Traps, Projectiles & Spawner Decorations
  // ---------------------------------------------------------------------------
  traps: {
    // Projectiles — Shared & Stage-specific (rotating styles auto-spin around center)
    arrow: './public/assets/aistudio/arrow_8565e7ad.webp', // ST1,5,6,F (左向き)
    poisonArrow: './public/assets/aistudio/poisonArrow_a49fde3a.webp',  // ST2 (左向き)
    boulder: './public/assets/aistudio/boulder_397f06eb.webp', // ST1,F (回転)
    rock: null,         // ST2 (回転; boulderと同一パス指定で共用可)
    cannonball: './public/assets/aistudio/cannonball_ec59c414.webp',   // ST4,F (回転)
    spear: './public/assets/aistudio/spear_da360b04.webp',        // ST5,F (左向き)
    boomerang: './public/assets/aistudio/boomerang_4d3011ff.webp',    // ST5,F (回転)
    icicle: './public/assets/aistudio/icicle_1493d1f6.webp',       // ST6,F (下向き)
    axe: './public/assets/aistudio/axe_2153124d.webp',          // ST3 (回転)
    ironBall: './public/assets/aistudio/ironBall_01bd73b2.webp',     // ST3 (回転)
    barrel: './public/assets/aistudio/barrel_ea698598.webp',       // ST4 (回転)
    statue: './public/assets/aistudio/statue_cb663e53.webp',       // ST5 (下向き)
    snowball: './public/assets/aistudio/snowball_85c4ea12.webp',     // ST6 (回転)
    ghostSwarm: './public/assets/aistudio/ghostSwarm_88a81cbf.webp', // FINAL (左向き)
    skull: './public/assets/aistudio/skull_ecfef54c.webp',           // FINAL (回転)
    fireball: null,     // ST5,7 (任意: 未登録時は動的炎描画)
    lavaBall: null,     // ST7 (任意: 未登録時は動的溶岩弾描画)
    ember: null,        // ST7 (任意: 未登録時は動的火の粉描画)

    // Placed Traps & Interactive Gimmicks (single entry OR state/part object)
    switch: {
      base: './public/assets/aistudio/switch_base_56de9211.webp',
      pressed: './public/assets/aistudio/switch_pressed_0167179c.webp',
    },                                                    // ST1,2,3,5
    domino: {
      base: './public/assets/aistudio/domino_f0ac69c7.webp',
      falling: null,
    },                                                    // ST1,2,3,5,6,F (底辺中央軸回転)
    barrelBomb: {
      base: './public/assets/aistudio/barrelBomb_base_88c023fd.webp',
      fuse: './public/assets/aistudio/barrelBomb_fuse_10de2c20.webp',
    },                                                    // ST4,F
    mimic: {
      base: './public/assets/aistudio/mimic_base_8e4ac7c8.webp',
      warning: null,
      open: './public/assets/aistudio/mimic_open_c8da5298.webp',
    },                                                    // ST1
    press: {
      base: './public/assets/aistudio/press_47da8b1d.webp',
      head: null,
      shaft: null,
    },                                                    // ST1 (統合base OR 分割head+shaft)
    chomp: {
      base: './public/assets/aistudio/chomp_base_794e4e19.webp',
      warning: null,
      open: './public/assets/aistudio/chomp_open_d031640f.webp',
      stem: null,
    },                                                    // ST2
    snake: {
      base: './public/assets/aistudio/snake_61777a46.webp',
      warning: null,
    },                                                    // ST2,F
    gear: { base: './public/assets/aistudio/gear_0c6c7417.webp' },                                 // ST3 (中央軸回転)
    pulse: { base: './public/assets/aistudio/pulse_2fa78de8.webp' },                                // ST3
    pendulum: { hammer: './public/assets/aistudio/pendulum_hammer_22ea290b.webp', axe: null, rigging: null }, // ST3 (hammer頭部; 鎖・支点は自動)
    hand: {
      base: './public/assets/aistudio/hand_f6d09b04.webp',
      warning: null,
    },                                                    // ST7,F
    seesaw: {
      plank: { src: './public/assets/aistudio/seesaw_plank_3941cf96.webp', height: 20 },
      fulcrum: './public/assets/aistudio/seesaw_fulcrum_be3e8bc8.webp',
    },                                                    // ST4 (板＋三角支点)
    spring: {
      base: './public/assets/aistudio/spring_base_df492cc3.webp',
      extended: './public/assets/aistudio/spring_extended_4bfa45a3.webp',
    },                                                    // ST6

    // Spawner Mouth Decorations (推奨)
    spawnerDecor: {
      cannon: './public/assets/aistudio/cannon_b5a37365.webp',      // ST4,F 大砲発射口
      statueMouth: { src: './public/assets/aistudio/statueMouth_28f4dac9.webp', width: 52, height: 52 }, // ST5 石像の口発射口
    },
  },

  // ---------------------------------------------------------------------------
  // 3. 3-Layer Parallax Backgrounds by Theme (horizontally seamless loops)
  //    Supports { far, mid, near } OR a single entry directly on backgrounds.<theme>
  // ---------------------------------------------------------------------------
  backgrounds: {
    tomb: {
      far: { src: './public/assets/aistudio/tomb_far_458eec27.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/tomb_mid_43849ad1.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/tomb_near_67ded675.webp', fit: 'floor' },
    },
    jungle: {
      far: { src: './public/assets/aistudio/jungle_far_fb8d8046.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/jungle_mid_79fedf8b.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/jungle_near_241e8857.webp', fit: 'floor' },
    },
    crypt: {
      far: { src: './public/assets/aistudio/crypt_far_d533365a.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/crypt_mid_525486fa.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/crypt_near_c18bd507.webp', fit: 'floor' },
    },
    wreck: {
      far: { src: './public/assets/aistudio/wreck_far_ad59ceed.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/wreck_mid_11cb137b.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/wreck_near_95b0682f.webp', fit: 'floor' },
    },
    palace: {
      far: { src: './public/assets/aistudio/palace_far_8fc7a58d.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/palace_mid_82572ee5.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/palace_near_298a8d45.webp', fit: 'floor' },
    },
    ice: {
      far: { src: './public/assets/aistudio/ice_far_ee306c03.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/ice_mid_16ebe460.webp', fit: 'floor' },
      near: { src: './public/assets/aistudio/ice_near_5c3ab029.webp', fit: 'floor' },
    },
    lava: {
      far: { src: './public/assets/aistudio/lava_far_d01e1f0e.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/lava_mid_d946ba73.webp', fit: 'floor', offsetY: 30 },
      near: { src: './public/assets/aistudio/lava_near_b590b7cf.webp', fit: 'floor', y: 0, height: 471 },
    },
    vault: {
      far: { src: './public/assets/aistudio/vault_far_68978ba3.webp', fit: 'floor' },
      mid: { src: './public/assets/aistudio/vault_mid_e964ae8c.webp', fit: 'floor', offsetY: 12 },
      near: { src: './public/assets/aistudio/vault_near_94b51ea4.webp', fit: 'floor' },
    },
  },

  // ---------------------------------------------------------------------------
  // 4. Foreground Overlays by Theme (1.25x parallax, center y=80..390 transparent)
  // ---------------------------------------------------------------------------
  foregrounds: {
    tomb: './public/assets/aistudio/tomb_fg_48958329.webp',
    jungle: './public/assets/aistudio/jungle_fg_125149ce.webp',
    crypt: './public/assets/aistudio/crypt_fg_7c64581f.webp',
    wreck: './public/assets/aistudio/wreck_fg_18b98998.webp',
    palace: './public/assets/aistudio/palace_fg_038502aa.webp',
    ice: './public/assets/aistudio/ice_fg_71744581.webp',
    lava: './public/assets/aistudio/lava_fg_094587f4.webp',
    vault: './public/assets/aistudio/vault_fg_e8c5ecb5.webp',
  },

  // ---------------------------------------------------------------------------
  // 5. Ground Tile Strips by Theme (horizontally seamless, logical height 120px)
  // ---------------------------------------------------------------------------
  ground: {
    tomb: './public/assets/aistudio/ground_tomb_7eac4cf4.webp',
    jungle: './public/assets/aistudio/ground_jungle_1203b6c5.webp',
    crypt: './public/assets/aistudio/ground_crypt_35b4488b.webp',
    wreck: './public/assets/aistudio/ground_wreck_82be2b83.webp',
    palace: './public/assets/aistudio/ground_palace_b15e2f55.webp',
    ice: './public/assets/aistudio/ground_ice_166037c4.webp',
    lava: './public/assets/aistudio/ground_lava_23e354a0.webp',
    vault: './public/assets/aistudio/ground_vault_c8a9a3fd.webp',
  },

  // ---------------------------------------------------------------------------
  // 6. Terrain — Collapsibles (3-slice), Environmental Zones, Pit Caps & Exit Gate
  // ---------------------------------------------------------------------------
  terrain: {
    collapsibles: {
      stone: {
        base: { src: './public/assets/aistudio/collapse_stone_fae69fac.webp', sliceLeft: 0.14, sliceRight: 0.14 },
        cracked: null,
      }, // ST1,3,5,7,F
      bridge: {
        base: { src: './public/assets/aistudio/collapse_bridge_3f9af59b.webp', sliceLeft: 0.14, sliceRight: 0.14 },
        cracked: null,
      }, // ST2
      deck: {
        base: { src: './public/assets/aistudio/collapse_deck_04398256.webp', sliceLeft: 0.14, sliceRight: 0.14, height: 46 },
        cracked: null,
      }, // ST4
      ice: {
        base: { src: './public/assets/aistudio/collapse_ice_1f28d063.webp', sliceLeft: 0.14, sliceRight: 0.14, height: 38 },
        cracked: null,
      }, // ST6
    },
    zones: {
      quicksand: './public/assets/aistudio/zone_quicksand_b2fb83ac.webp', // ST2,F
      conveyor: { base: './public/assets/aistudio/zone_conveyor_88744e7b.webp', fast: null, slow: null }, // ST3 (単一登録も可)
      iceSlip: { src: './public/assets/aistudio/zone_iceSlip_ffa436fb.webp', height: 30 }, // ST6
    },
    pitCaps: {
      stone: null, // 石崖 (ST1,2,3,5,7,F; 右端は左右反転して共用)
      wood: './public/assets/aistudio/pit_cap_wood_72ef2ff1.webp',  // 折れ甲板 (ST4 / deck pit)
      ice: './public/assets/aistudio/pit_cap_ice_666ab37f.webp',   // 氷崖 (ST6)
    },
    goal: {
      base: './public/assets/aistudio/goal_gate_c6877816.webp', // 全8ステージ共通 出口ゲート (テーマ別キー tomb 等を足せば個別差替も可)
    },
  },

  // ---------------------------------------------------------------------------
  // 7. Optional Effect Sprites, Panel Artwork & UI
  // ---------------------------------------------------------------------------
  effects: {},
  panels: {
    title: './public/assets/aistudio/title_a16f9a20.png',
    intro: null, // 全ステージ共通フォールバック導入画像 (任意)
    introByStage: {
      // 正式ストーリーイラスト (2240x1040px / 縦横比 28:13)
      // 優先順位: introByStage[theme] -> panels.intro -> ステージ初期盤面フォールバック
      tomb: './public/assets/aistudio/intro_tomb_98b0f569.webp',     // STAGE 1 (OP兼用)
      jungle: './public/assets/aistudio/intro_jungle_ec3d6daa.webp', // STAGE 2
      crypt: './public/assets/aistudio/intro_crypt_7904efe1.webp',   // STAGE 3
      wreck: './public/assets/aistudio/intro_wreck_cea1bc89.webp',   // STAGE 4
      palace: './public/assets/aistudio/intro_palace_f606baf9.webp', // STAGE 5
      ice: './public/assets/aistudio/intro_ice_ea165099.webp',       // STAGE 6
      lava: './public/assets/aistudio/intro_lava_93778ca7.webp',     // STAGE 7
      vault: './public/assets/aistudio/intro_vault_6e04ea47.webp',   // FINAL STAGE
    },
    cleared: null,
    failed: null,
    ending: './public/assets/aistudio/ending_beb2471b.png',
  },
  ui: {
    logo: './public/assets/aistudio/logo_987d1df5.webp',
    jumpButton: './public/assets/aistudio/jump_button_529484d7.webp',
    jumpButtonPressed: './public/assets/aistudio/jump_button_pressed_b8d6ce0e.webp',
  },

  // ---------------------------------------------------------------------------
  // 8. Optional Formal Audio Files (keys match sound.js themes / SFX names)
  // ---------------------------------------------------------------------------
  audio: {
    music: {},
    effects: {},
    ambience: {},
  },
};

const images = new Map();
const brokenSources = new Set();

export function normalizeEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') return { src: entry };
  if (typeof entry === 'object' && typeof entry.src === 'string' && entry.src.length > 0) {
    return entry;
  }
  return null;
}

export function getLoadedImage(src) {
  if (!src || typeof src !== 'string' || brokenSources.has(src)) return null;
  if (!images.has(src)) {
    try {
      const resolvedUrl = new URL(src, import.meta.url).href;
      const image = new Image();
      image.onerror = () => {
        brokenSources.add(src);
      };
      image.src = resolvedUrl;
      images.set(src, image);
    } catch {
      brokenSources.add(src);
      return null;
    }
  }
  const image = images.get(src);
  if (!image || brokenSources.has(src)) return null;
  return image.complete && image.naturalWidth > 0 ? image : null;
}

export function hasAsset(entry) {
  const norm = normalizeEntry(entry);
  return Boolean(norm && getLoadedImage(norm.src));
}

export function preloadAsset(rawEntry, onReady = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry) return false;
  if (getLoadedImage(entry.src)) {
    if (onReady) onReady(true);
    return true;
  }
  const image = images.get(entry.src);
  if (image && onReady && !brokenSources.has(entry.src)) {
    image.addEventListener('load', () => onReady(true), { once: true });
    image.addEventListener('error', () => onReady(false), { once: true });
  }
  return false;
}

/**
 * Returns prioritized panel artwork entries for a scene mode & stage theme.
 * Intro priority: panels.introByStage[theme] -> panels.intro -> none (live stage fallback).
 */
export function getPanelCandidates(mode, theme = null) {
  const out = [];
  if (mode === 'intro') {
    const stageEntry = theme ? normalizeEntry(assets.panels?.introByStage?.[theme]) : null;
    if (stageEntry) out.push(stageEntry);
    const sharedEntry = normalizeEntry(assets.panels?.intro);
    if (sharedEntry) out.push(sharedEntry);
    return out;
  }
  const direct = normalizeEntry(assets.panels?.[mode]);
  if (direct) out.push(direct);
  return out;
}

/**
 * Resolves the highest-priority loaded panel artwork entry for title / intro / ending.
 */
export function resolvePanelAsset(mode, theme = null) {
  return pickLoadedEntry(getPanelCandidates(mode, theme));
}

function pickLoadedEntry(candidates) {
  for (const raw of candidates) {
    const entry = normalizeEntry(raw);
    if (entry && getLoadedImage(entry.src)) return entry;
  }
  return null;
}

/**
 * Resolves an actor pose entry with graceful loaded-state fallback:
 *   exact state -> (fall->jump, land->run) -> run -> base -> null
 */
export function resolveActorAsset(actorId, state = 'run') {
  const slot = assets.actors?.[actorId];
  if (!slot) return null;
  const direct = normalizeEntry(slot);
  if (direct) return getLoadedImage(direct.src) ? direct : null;

  const chain = [slot[state]];
  if (state === 'fall') chain.push(slot.jump);
  if (state === 'land') chain.push(slot.run);
  if (state !== 'run') chain.push(slot.run);
  if (state !== 'base') chain.push(slot.base);
  return pickLoadedEntry(chain);
}

/**
 * Resolves a trap sprite entry (supports string, single object, OR state/part map).
 * Optional fallbackPart enables partial state sets (e.g. warning -> base, fuse -> base).
 */
export function resolveTrapAsset(kind, part = 'base', fallbackPart = null) {
  const slot = assets.traps?.[kind];
  if (!slot) return null;
  const direct = normalizeEntry(slot);
  if (direct) {
    if (part === 'base' || fallbackPart === 'base') {
      return getLoadedImage(direct.src) ? direct : null;
    }
    return null;
  }

  const chain = [slot[part]];
  if (part === 'base') chain.push(slot.idle, slot.closed);
  if (fallbackPart && fallbackPart !== part) {
    chain.push(slot[fallbackPart]);
    if (fallbackPart === 'base') chain.push(slot.idle, slot.closed);
  }
  return pickLoadedEntry(chain);
}

/**
 * Resolves a spawner decoration sprite (cannon / statueMouth).
 */
export function resolveSpawnerDecorAsset(look) {
  if (!look) return null;
  return pickLoadedEntry([
    assets.traps?.spawnerDecor?.[look],
    assets.traps?.[look],
  ]);
}

/**
 * Resolves terrain sprites:
 *   group = 'ground' | 'collapsibles' | 'zones' | 'pitCaps' | 'goal'
 */
export function resolveTerrainAsset(group, key = 'base', state = 'base', fallbackState = 'base') {
  if (group === 'ground') {
    return pickLoadedEntry([assets.ground?.[key]]);
  }
  const bucket = assets.terrain?.[group];
  if (!bucket) return null;

  if (group === 'goal') {
    const direct = normalizeEntry(bucket);
    if (direct) return getLoadedImage(direct.src) ? direct : null;
    return pickLoadedEntry([bucket[key], bucket.base]);
  }

  const slot = bucket[key];
  if (!slot) return null;
  const direct = normalizeEntry(slot);
  if (direct) return getLoadedImage(direct.src) ? direct : null;

  const chain = [slot[state]];
  if (fallbackState && fallbackState !== state) chain.push(slot[fallbackState]);
  return pickLoadedEntry(chain);
}

/**
 * Draws an image or horizontal spritesheet with anchor, pivot, offset, rotation, scale & flip.
 * Returns true if the formal image was loaded and drawn, false to trigger procedural fallback.
 */
export function paintAsset(ctx, rawEntry, x, y, fallbackWidth, fallbackHeight, time = 0, opts = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const fps = opts?.fps ?? entry.fps ?? 10;
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * fps) % frames : 0;
  const sourceWidth = image.naturalWidth / frames;
  const width = (entry.width ?? fallbackWidth) * (entry.scale ?? 1);
  const height = (entry.height ?? fallbackHeight) * (entry.scale ?? 1);
  const anchorX = entry.anchorX ?? opts?.anchorX ?? 0;
  const anchorY = entry.anchorY ?? opts?.anchorY ?? 0;
  const pivotX = entry.pivotX ?? opts?.pivotX ?? anchorX;
  const pivotY = entry.pivotY ?? opts?.pivotY ?? anchorY;
  const offX = (entry.offsetX ?? 0) + (opts?.offsetX ?? 0);
  const offY = (entry.offsetY ?? 0) + (opts?.offsetY ?? 0);
  const rot = (entry.rotation ?? 0) + (opts?.rotation ?? 0);
  const scaleX = (opts?.scaleX ?? 1) * (Boolean(entry.flipX) !== Boolean(opts?.flipX) ? -1 : 1);
  const scaleY = opts?.scaleY ?? 1;
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);

  const dpx = (pivotX - anchorX) * width;
  const dpy = (pivotY - anchorY) * height;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x + offX + dpx, y + offY + dpy);
  if (rot) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.drawImage(
    image,
    frame * sourceWidth,
    0,
    sourceWidth,
    image.naturalHeight,
    -width * pivotX,
    -height * pivotY,
    width,
    height,
  );
  ctx.restore();
  return true;
}

/**
 * Draws a horizontally-looping parallax background / foreground layer seamlessly.
 */
export function paintTiledLayer(ctx, rawEntry, camera, defaultSpeed, viewW, viewH, floorY, time = 0, opts = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * (entry.fps ?? 6)) % frames : 0;
  const srcW = image.naturalWidth / frames;
  const speed = entry.speed ?? defaultSpeed;
  const targetH = entry.height ?? (entry.fit === 'floor' ? floorY : viewH);
  const aspect = srcW / Math.max(1, image.naturalHeight);
  const tileW = Math.max(32, Math.round((entry.width ?? targetH * aspect) * (entry.scale ?? 1)));
  const tileH = Math.max(16, Math.round(targetH * (entry.scale ?? 1)));
  const drawY = (entry.y ?? (entry.fit === 'floor' ? floorY - tileH : 0)) + (entry.offsetY ?? 0) + (opts?.offsetY ?? 0);
  const shift = (((camera * speed) % tileW) + tileW) % tileW;
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  for (let x = -shift - tileW; x < viewW + tileW; x += tileW) {
    ctx.drawImage(image, frame * srcW, 0, srcW, image.naturalHeight, Math.floor(x), drawY, tileW + 1, tileH);
  }
  ctx.restore();
  return true;
}

/**
 * Draws a world-locked horizontally-tiled strip clipped to (x, y, width, height).
 * Ideal for normal ground segments (locking seamlessly across pits) and scrolling zones.
 */
export function paintTiledStrip(ctx, rawEntry, x, y, width, height, worldXAtLeft = 0, time = 0, opts = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry || width <= 0 || height <= 0) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * (entry.fps ?? 8)) % frames : 0;
  const srcW = image.naturalWidth / frames;
  const tileH = Math.max(8, Math.round((entry.height ?? opts?.tileHeight ?? height) * (entry.scale ?? 1)));
  const aspect = srcW / Math.max(1, image.naturalHeight);
  const tileW = Math.max(16, Math.round((entry.width ?? tileH * aspect) * (entry.scale ?? 1)));
  const shift = ((worldXAtLeft % tileW) + tileW) % tileW;
  const offY = (entry.offsetY ?? 0) + (opts?.offsetY ?? 0);
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);
  const repeatY = Boolean(opts?.repeatY);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  const maxY = repeatY ? y + height : y + 1;
  for (let drawY = y + offY; drawY < maxY; drawY += tileH) {
    for (let drawX = x - shift; drawX < x + width + tileW; drawX += tileW) {
      ctx.drawImage(
        image,
        frame * srcW,
        0,
        srcW,
        image.naturalHeight,
        Math.floor(drawX),
        Math.floor(drawY),
        tileW + 1,
        tileH + (repeatY ? 1 : 0),
      );
    }
    if (!repeatY) break;
  }
  ctx.restore();
  return true;
}

/**
 * Draws a horizontally-resizable 3-slice platform (left cap, tiled/stretched center, right cap).
 * Ideal for variable-width collapsible platforms.
 */
export function paintThreeSlice(ctx, rawEntry, x, y, width, height, time = 0, opts = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry || width <= 0 || height <= 0) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * (entry.fps ?? 8)) % frames : 0;
  const srcW = image.naturalWidth / frames;
  const srcH = image.naturalHeight;
  const fx = frame * srcW;

  const rawL = entry.sliceLeft ?? 0.24;
  const rawR = entry.sliceRight ?? 0.24;
  const srcL = Math.max(1, Math.min(srcW * 0.45, rawL <= 1 ? srcW * rawL : rawL));
  const srcR = Math.max(1, Math.min(srcW * 0.45, rawR <= 1 ? srcW * rawR : rawR));
  const srcMid = Math.max(1, srcW - srcL - srcR);

  const drawH = (entry.height ?? height) * (entry.scale ?? 1);
  const ratio = drawH / Math.max(1, srcH);
  let dstL = Math.round(srcL * ratio);
  let dstR = Math.round(srcR * ratio);
  if (dstL + dstR > width) {
    const shrink = width / Math.max(1, dstL + dstR);
    dstL = Math.floor(dstL * shrink);
    dstR = Math.floor(dstR * shrink);
  }
  const midX = x + dstL;
  const midW = Math.max(0, width - dstL - dstR);
  const drawY = y + (entry.offsetY ?? 0) + (opts?.offsetY ?? 0);
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  // Left cap
  if (dstL > 0) {
    ctx.drawImage(image, fx, 0, srcL, srcH, x, drawY, dstL + 0.5, drawH);
  }
  // Center span (tiled cleanly or stretched if stretchCenter is set)
  if (midW > 0) {
    if (entry.stretchCenter) {
      ctx.drawImage(image, fx + srcL, 0, srcMid, srcH, midX, drawY, midW + 0.5, drawH);
    } else {
      const segW = Math.max(8, Math.round(srcMid * ratio));
      ctx.save();
      ctx.beginPath();
      ctx.rect(midX, drawY - 1, midW, drawH + 2);
      ctx.clip();
      for (let tx = midX; tx < midX + midW; tx += segW) {
        ctx.drawImage(image, fx + srcL, 0, srcMid, srcH, tx, drawY, segW + 0.8, drawH);
      }
      ctx.restore();
    }
  }
  // Right cap
  if (dstR > 0) {
    ctx.drawImage(image, fx + srcW - srcR, 0, srcR, srcH, x + width - dstR, drawY, dstR, drawH);
  }
  ctx.restore();
  return true;
}

/**
 * Draws a vertically-tiled column clipped to (x, y, width, height).
 * Ideal for extendable press shafts and plant stems.
 */
export function paintVerticalTiled(ctx, rawEntry, x, y, width, height, anchorBottom = true, time = 0, opts = null) {
  const entry = normalizeEntry(rawEntry);
  if (!entry || width <= 0 || height <= 0) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * (entry.fps ?? 8)) % frames : 0;
  const srcW = image.naturalWidth / frames;
  const srcH = image.naturalHeight;
  const drawW = (entry.width ?? width) * (entry.scale ?? 1);
  const tileH = Math.max(8, Math.round(drawW * (srcH / Math.max(1, srcW))));
  const drawX = x + (width - drawW) / 2 + (entry.offsetX ?? 0) + (opts?.offsetX ?? 0);
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 2, y, width + 4, height);
  ctx.clip();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  if (anchorBottom) {
    for (let ty = y + height - tileH; ty > y - tileH; ty -= tileH) {
      ctx.drawImage(image, frame * srcW, 0, srcW, srcH, drawX, Math.floor(ty), drawW, tileH + 1);
    }
  } else {
    for (let ty = y; ty < y + height + tileH; ty += tileH) {
      ctx.drawImage(image, frame * srcW, 0, srcW, srcH, drawX, Math.floor(ty), drawW, tileH + 1);
    }
  }
  ctx.restore();
  return true;
}
