// ═══════════════════════════════════════════════════════════════
// Polymer Wars — i18n Type Definitions
// ═══════════════════════════════════════════════════════════════

export type Language = "en" | "vi";

export interface TranslationSet {
  // ── Common ──
  game_title: string;
  game_subtitle: string;
  connecting: string;
  connected: string;
  retry: string;

  // ── Login Scene ──
  login_title: string;
  register_title: string;
  username: string;
  password: string;
  display_name: string;
  login_btn: string;
  register_btn: string;
  play_as_guest: string;
  no_account: string;
  have_account: string;
  login_or_register: string;
  restoring_session: string;
  logging_in: string;
  creating_account: string;
  fill_all_fields: string;
  cannot_connect: string;
  welcome: string;

  // ── Menu Scene ──
  name_label: string;
  rename: string;
  enter_name_prompt: string;
  create_game: string;
  join_game: string;
  spectate: string;
  change_mode: string;
  ready: string;
  not_ready: string;
  start: string;
  leave_room: string;
  mode_label: string;
  enter_room_id: string;
  enter_room_spectate: string;
  creating_room: string;
  joining_room: string;
  spectating_room: string;
  connecting_server: string;
  connected_create_join: string;
  failed_connect: string;
  host_start_msg: string;
  wait_host_msg: string;
  room_label: string;
  game_starting: string;
  you: string;
  host_badge: string;
  players_header: string;

  // ── Game Mode Labels ──
  mode_ffa: string;
  mode_4v4: string;
  mode_2v2v2v2: string;
  mode_koth: string;

  // ── Faction Select ──
  choose_faction: string;
  faction_subtitle: string;
  confirm_faction: string;
  difficulty_label: string;
  balanced: string;

  // ── HUD: Resource Bar ──
  // (emoji-based, no text needed)

  // ── HUD: Build Panel ──
  build_title: string;
  train_title: string;

  // ── HUD: Buildings ──
  bld_processor: string;
  bld_processor_desc: string;
  bld_barracks: string;
  bld_barracks_desc: string;
  bld_vehicle_factory: string;
  bld_vehicle_factory_desc: string;
  bld_tower: string;
  bld_tower_desc: string;
  bld_bunker: string;
  bld_bunker_desc: string;

  // Building requirements/unlocks
  requires_hq1: string;
  requires_hq2: string;
  unlocks_plastic: string;
  unlocks_infantry: string;
  unlocks_vehicles: string;
  unlocks_defense: string;
  unlocks_tunnel: string;

  // ── HUD: Units ──
  unit_scavenger: string;
  unit_grunt: string;
  unit_sharpshooter: string;
  unit_bomber: string;
  unit_bulldozer: string;
  unit_sprayer: string;
  unit_recycler: string;

  // ── HUD: Building Info Modal ──
  cost_label: string;
  hp_label: string;
  hotkey_label: string;
  requires_label: string;
  unlocks_label: string;
  build_btn: string;
  no_funds: string;
  locked: string;
  max_tier: string;

  // ── HUD: Upgrade Panel ──
  hq_tier: string;
  upgrade_to: string;
  upgrade_hq: string;
  refine_electric: string;
  refine_ratio: string;
  refine_100: string;
  refine_all: string;
  you_have: string;

  // ── HUD: Build Mode ──
  placing: string;
  click_place_cancel: string;
  target: string;
  click_fire_cancel: string;

  // ── HUD: Diplomacy ──
  diplomacy_title: string;
  no_alliance: string;
  allied_with: string;
  betray: string;
  ally: string;
  distress: string;
  alliance_formed: string;
  alliance_broken: string;
  requests_help: string;

  // ── HUD: Super Weapons ──
  sw_molten: string;
  sw_emp: string;
  sw_freeze: string;
  sw_fired_molten: string;
  sw_fired_emp: string;
  sw_fired_freeze: string;

  // ── HUD: Events ──
  event_acid_rain: string;
  event_earthquake: string;
  event_garbage_ship: string;
  event_toxic_storm: string;

  // ── HUD: KOTH ──
  koth_title: string;
  koth_contested: string;
  koth_controlled_by: string;

  // ── HUD: Chat ──
  chat_prompt: string;
  chat_input_prompt: string;

  // ── HUD: Day/Night ──
  dawn: string;
  day: string;
  dusk: string;
  night: string;

  // ── HUD: Kill Feed / Ping ──
  // (emoji-based, minimal text)

  // ── HUD: Build Guide ──
  guide_step1: string;
  guide_step1_desc: string;
  guide_step2: string;
  guide_step2_desc: string;
  guide_step3: string;
  guide_step3_desc: string;
  guide_step4: string;
  guide_step4_desc: string;
  guide_step5: string;
  guide_step5_desc: string;
  guide_step6: string;
  guide_step6_desc: string;
  guide_done: string;
  guide_done_desc: string;

  // ── Game Over ──
  victory: string;
  defeated: string;
  victory_msg: string;
  defeated_msg: string;
  back_to_menu: string;

  // ── Boot Scene ──
  initializing: string;

  // ── Misc ──
  player: string;
  unknown: string;
  reconnected: string;
  language_btn: string;

  // ── Pollution ──
  pollution_critical: string;
  pollution_high: string;
  pollution_medium: string;

  // ── Tooltip / Stats Labels ──
  plastic: string;
  electric: string;
  from_barracks: string;
  from_vehicle_factory: string;
  from_hq: string;
  stat_hp: string;
  stat_dps: string;
  stat_speed: string;
}
