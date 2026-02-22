// ═══════════════════════════════════════════════════════════════
// Polymer Wars — English Language Pack
// ═══════════════════════════════════════════════════════════════

import type { TranslationSet } from "./types.js";

export const en: TranslationSet = {
  // ── Common ──
  game_title: "POLYMER WARS",
  game_subtitle: "⚔  The Plastic War  ⚔",
  connecting: "Connecting...",
  connected: "✓ Connected",
  retry: "RETRY",

  // ── Login Scene ──
  login_title: "LOGIN",
  register_title: "REGISTER",
  username: "Username:",
  password: "Password:",
  display_name: "Display Name:",
  login_btn: "LOGIN",
  register_btn: "REGISTER",
  play_as_guest: "PLAY AS GUEST",
  no_account: "No account? Register →",
  have_account: "Have an account? Login →",
  login_or_register: "Login or register to play",
  restoring_session: "⏳ Restoring session...",
  logging_in: "⏳ Logging in...",
  creating_account: "⏳ Creating account...",
  fill_all_fields: "❌ Please fill in all fields",
  cannot_connect: "❌ Cannot connect to server",
  welcome: "✓ Welcome,",

  // ── Menu Scene ──
  name_label: "Name:",
  rename: "✏ Rename",
  enter_name_prompt: "Enter your name:",
  create_game: "CREATE GAME",
  join_game: "JOIN GAME",
  spectate: "👁 SPECTATE",
  change_mode: "◀ CHANGE MODE ▶",
  ready: "✓ READY",
  not_ready: "○ NOT READY",
  start: "▶ START",
  leave_room: "✕ LEAVE ROOM",
  mode_label: "Mode:",
  enter_room_id: "Enter Room ID:",
  enter_room_spectate: "Enter Room ID to spectate:",
  creating_room: "⏳ Creating room...",
  joining_room: "⏳ Joining room",
  spectating_room: "⏳ Spectating room",
  connecting_server: "⏳ Connecting to server...",
  connected_create_join: "✓ Connected — Create or join a game",
  failed_connect: "✕ Failed to connect. Is the server running?",
  host_start_msg: "You are the host. Press START when ready.",
  wait_host_msg: "Waiting for host to start...",
  room_label: "🔑 Room:",
  game_starting: "🚀 Game starting...",
  you: "(You)",
  host_badge: "HOST",
  players_header: "PLAYERS",

  // ── Game Mode Labels ──
  mode_ffa: "Free For All",
  mode_4v4: "4 vs 4",
  mode_2v2v2v2: "2v2v2v2",
  mode_koth: "King of the Hill",

  // ── Faction Select ──
  choose_faction: "CHOOSE YOUR FACTION",
  faction_subtitle: "Each faction grants unique bonuses and a glow identity",
  confirm_faction: "CONFIRM FACTION",
  difficulty_label: "Difficulty:",
  balanced: "Balanced",

  // ── HUD: Build Panel ──
  build_title: "🏗 BUILD",
  train_title: "⚔ TRAIN",

  // ── HUD: Buildings ──
  bld_processor: "Processor",
  bld_processor_desc: "Generates Plastic over time.\nPlace near garbage dumps\nfor scavenger delivery.",
  bld_barracks: "Barracks",
  bld_barracks_desc: "Trains infantry combat units:\nGrunt, Sharpshooter,\nSuicide Bomber.",
  bld_vehicle_factory: "Vehicle Fac.",
  bld_vehicle_factory_desc: "Produces heavy vehicles:\nBulldozer, Sprayer,\nRecycler Drone.",
  bld_tower: "Tower",
  bld_tower_desc: "Auto-attacks enemies in range.\nLong range, moderate DPS.\nGreat for base defense.",
  bld_bunker: "Bunker",
  bld_bunker_desc: "Underground turret, high DPS.\nShort range. Can tunnel\nunits between bunkers.",

  // Building requirements/unlocks
  requires_hq1: "HQ (Tier 1)",
  requires_hq2: "HQ (Tier 2)",
  unlocks_plastic: "Plastic income",
  unlocks_infantry: "Infantry units",
  unlocks_vehicles: "Vehicle units",
  unlocks_defense: "Area defense",
  unlocks_tunnel: "Tunnel network",

  // ── HUD: Units ──
  unit_scavenger: "Scavenger",
  unit_grunt: "Grunt",
  unit_sharpshooter: "Sharpshooter",
  unit_bomber: "Bomber",
  unit_bulldozer: "Bulldozer",
  unit_sprayer: "Sprayer",
  unit_recycler: "Recycler",

  // ── HUD: Building Info Modal ──
  cost_label: "Cost:",
  hp_label: "HP:",
  hotkey_label: "Hotkey:",
  requires_label: "▸ Requires",
  unlocks_label: "▸ Unlocks",
  build_btn: "🔨 BUILD",
  no_funds: "💰 No Funds",
  locked: "🔒 Locked",
  max_tier: "Max tier reached",

  // ── HUD: Upgrade Panel ──
  hq_tier: "🏰 HQ Tier",
  upgrade_to: "Upgrade to T",
  upgrade_hq: "[ UPGRADE HQ ]",
  refine_electric: "⚡ REFINE ELECTRIC",
  refine_ratio: "→",
  refine_100: "[ REFINE 100🟡 ]",
  refine_all: "[ REFINE ALL ]",
  you_have: "You have:",

  // ── HUD: Build Mode ──
  placing: "🔨 PLACING:",
  click_place_cancel: "— Click to place, ESC/Right-click to cancel",
  target: "🎯 TARGET:",
  click_fire_cancel: "— Click to fire, ESC/Right-click to cancel",

  // ── HUD: Diplomacy ──
  diplomacy_title: "🤝 DIPLOMACY",
  no_alliance: "No Alliance",
  allied_with: "Allied:",
  betray: "[BETRAY]",
  ally: "[ALLY]",
  distress: "[ 🆘 DISTRESS ]",
  alliance_formed: "🤝 Alliance formed!",
  alliance_broken: "💔 Alliance broken:",
  requests_help: "requests help!",

  // ── HUD: Super Weapons ──
  sw_molten: "💣 MOLTEN",
  sw_emp: "⚡ EMP",
  sw_freeze: "❄ FREEZE",
  sw_fired_molten: "fired Molten Plastic Bomb!",
  sw_fired_emp: "fired Polymer EMP!",
  sw_fired_freeze: "used Resource Freeze!",

  // ── HUD: Events ──
  event_acid_rain: "☢ ACID RAIN — Tower turrets damaged!",
  event_earthquake: "🌍 EARTHQUAKE — Bunkers revealed!",
  event_garbage_ship: "🚢 GARBAGE SHIP — Resources at center!",
  event_toxic_storm: "🌪 TOXIC STORM — Area blocked!",

  // ── HUD: KOTH ──
  koth_title: "⛰ KING OF THE HILL",
  koth_contested: "⚔ Contested",
  koth_controlled_by: "🏳 Controlled by:",

  // ── HUD: Chat ──
  chat_prompt: "Press Enter to chat",
  chat_input_prompt: "Chat message:",

  // ── HUD: Day/Night ──
  dawn: "🌅 Dawn",
  day: "☀ Day",
  dusk: "🌆 Dusk",
  night: "🌙 Night",

  // ── HUD: Build Guide ──
  guide_step1: "① Build a Processor [Q]",
  guide_step1_desc: "Collect resources! Place near garbage dumps.",
  guide_step2: "② Train Scavengers [Shift+1]",
  guide_step2_desc: "Send them to garbage dumps to gather Plastic 🟡.",
  guide_step3: "③ Build Barracks [W]",
  guide_step3_desc: "Train combat units to defend your base.",
  guide_step4: "④ Train Grunts [Shift+2]",
  guide_step4_desc: "Your first combat units. Attack or defend!",
  guide_step5: "⑤ Upgrade HQ to Tier 2",
  guide_step5_desc: "Click your HQ → Upgrade. Unlocks Electric ⚡ refining!",
  guide_step6: "⑥ Refine Electric ⚡",
  guide_step6_desc: "Click HQ → Refine: Convert Plastic 🟡 into Electric ⚡.",
  guide_done: "✓ You're on your own now!",
  guide_done_desc: "Build more, refine Electric, and conquer!",

  // ── Game Over ──
  victory: "🏆 VICTORY!",
  defeated: "💀 DEFEATED",
  victory_msg: "You are the last one standing.",
  defeated_msg: "Your HQ has been destroyed.",
  back_to_menu: "[ BACK TO MENU ]",

  // ── Boot Scene ──
  initializing: "INITIALIZING POLYMER WARS...",

  // ── Misc ──
  player: "Player",
  unknown: "Unknown",
  reconnected: "reconnected!",
  language_btn: "🌐 VI",

  // ── Pollution ──
  pollution_critical: "☢ CRITICAL",
  pollution_high: "☢ HIGH",
  pollution_medium: "☢ MEDIUM",

  // ── Tooltip / Stats Labels ──
  plastic: "Plastic",
  electric: "Electric",
  from_barracks: "Barracks",
  from_vehicle_factory: "Vehicle Factory",
  from_hq: "HQ",
  stat_hp: "HP",
  stat_dps: "DPS",
  stat_speed: "Speed",
};
