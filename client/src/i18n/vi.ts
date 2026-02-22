// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Vietnamese Language Pack (Tiếng Việt)
// ═══════════════════════════════════════════════════════════════

import type { TranslationSet } from "./types.js";

export const vi: TranslationSet = {
  // ── Chung ──
  game_title: "POLYMER WARS",
  game_subtitle: "⚔  Cuộc Chiến Nhựa  ⚔",
  connecting: "Đang kết nối...",
  connected: "✓ Đã kết nối",
  retry: "THỬ LẠI",

  // ── Đăng Nhập ──
  login_title: "ĐĂNG NHẬP",
  register_title: "ĐĂNG KÝ",
  username: "Tên đăng nhập:",
  password: "Mật khẩu:",
  display_name: "Tên hiển thị:",
  login_btn: "ĐĂNG NHẬP",
  register_btn: "ĐĂNG KÝ",
  play_as_guest: "CHƠI CHẾ ĐỘ KHÁCH",
  no_account: "Chưa có tài khoản? Đăng ký →",
  have_account: "Đã có tài khoản? Đăng nhập →",
  login_or_register: "Đăng nhập hoặc đăng ký để chơi",
  restoring_session: "⏳ Đang khôi phục phiên...",
  logging_in: "⏳ Đang đăng nhập...",
  creating_account: "⏳ Đang tạo tài khoản...",
  fill_all_fields: "❌ Vui lòng điền đầy đủ",
  cannot_connect: "❌ Không thể kết nối máy chủ",
  welcome: "✓ Chào mừng,",

  // ── Menu ──
  name_label: "Tên:",
  rename: "✏ Đổi tên",
  enter_name_prompt: "Nhập tên của bạn:",
  create_game: "TẠO PHÒNG",
  join_game: "VÀO PHÒNG",
  spectate: "👁 XEM TRẬN",
  change_mode: "◀ ĐỔI CHẾ ĐỘ ▶",
  ready: "✓ SẴN SÀNG",
  not_ready: "○ CHƯA SẴN SÀNG",
  start: "▶ BẮT ĐẦU",
  leave_room: "✕ RỜI PHÒNG",
  mode_label: "Chế độ:",
  enter_room_id: "Nhập mã phòng:",
  enter_room_spectate: "Nhập mã phòng để xem:",
  creating_room: "⏳ Đang tạo phòng...",
  joining_room: "⏳ Đang vào phòng",
  spectating_room: "⏳ Đang xem phòng",
  connecting_server: "⏳ Đang kết nối máy chủ...",
  connected_create_join: "✓ Đã kết nối — Tạo hoặc tham gia trận",
  failed_connect: "✕ Kết nối thất bại. Máy chủ đã bật chưa?",
  host_start_msg: "Bạn là chủ phòng. Nhấn BẮT ĐẦU khi sẵn sàng.",
  wait_host_msg: "Đang chờ chủ phòng bắt đầu...",
  room_label: "🔑 Phòng:",
  game_starting: "🚀 Trận đấu bắt đầu...",
  you: "(Bạn)",
  host_badge: "CHỦ",
  players_header: "NGƯỜI CHƠI",

  // ── Chế Độ Chơi ──
  mode_ffa: "Tự Do",
  mode_4v4: "4 đấu 4",
  mode_2v2v2v2: "2v2v2v2",
  mode_koth: "Vua Đồi",

  // ── Chọn Phe ──
  choose_faction: "CHỌN PHE CỦA BẠN",
  faction_subtitle: "Mỗi phe có khả năng đặc biệt và màu sắc riêng",
  confirm_faction: "XÁC NHẬN PHE",
  difficulty_label: "Độ khó:",
  balanced: "Cân bằng",

  // ── HUD: Xây Dựng ──
  build_title: "🏗 XÂY",
  train_title: "⚔ HUẤN LUYỆN",

  // ── HUD: Công Trình ──
  bld_processor: "Xử lý",
  bld_processor_desc: "Tạo Nhựa theo thời gian.\nĐặt gần bãi rác\nđể thu hoạch.",
  bld_barracks: "Trại lính",
  bld_barracks_desc: "Huấn luyện bộ binh:\nLính, Xạ thủ,\nKamikaze.",
  bld_vehicle_factory: "Nhà máy xe",
  bld_vehicle_factory_desc: "Sản xuất xe nặng:\nXe ủi, Phun nhựa,\nMáy bay tái chế.",
  bld_tower: "Tháp canh",
  bld_tower_desc: "Tự động tấn công kẻ thù.\nTầm xa, sát thương vừa.\nPhòng thủ căn cứ tốt.",
  bld_bunker: "Hầm ngầm",
  bld_bunker_desc: "Tháp ngầm, sát thương cao.\nTầm ngắn. Có thể đào\nđường hầm giữa các hầm.",

  // Yêu cầu/Mở khóa
  requires_hq1: "BCH (Cấp 1)",
  requires_hq2: "BCH (Cấp 2)",
  unlocks_plastic: "Thu nhập Nhựa",
  unlocks_infantry: "Bộ binh",
  unlocks_vehicles: "Xe chiến đấu",
  unlocks_defense: "Phòng thủ khu vực",
  unlocks_tunnel: "Mạng đường hầm",

  // ── HUD: Quân ──
  unit_scavenger: "Thu gom",
  unit_grunt: "Lính",
  unit_sharpshooter: "Xạ thủ",
  unit_bomber: "Kamikaze",
  unit_bulldozer: "Xe ủi",
  unit_sprayer: "Phun nhựa",
  unit_recycler: "Tái chế",

  // ── HUD: Thông Tin Công Trình ──
  cost_label: "Chi phí:",
  hp_label: "HP:",
  hotkey_label: "Phím tắt:",
  requires_label: "▸ Yêu cầu",
  unlocks_label: "▸ Mở khóa",
  build_btn: "🔨 XÂY",
  no_funds: "💰 Thiếu tiền",
  locked: "🔒 Khóa",
  max_tier: "Đạt cấp tối đa",

  // ── HUD: Nâng Cấp ──
  hq_tier: "🏰 BCH Cấp",
  upgrade_to: "Nâng lên C",
  upgrade_hq: "[ NÂNG CẤP BCH ]",
  refine_electric: "⚡ TINH CHẾ ĐIỆN",
  refine_ratio: "→",
  refine_100: "[ TINH CHẾ 100🟡 ]",
  refine_all: "[ TINH CHẾ HẾT ]",
  you_have: "Bạn có:",

  // ── HUD: Chế Độ Xây ──
  placing: "🔨 ĐẶT:",
  click_place_cancel: "— Nhấp đặt, ESC/Chuột phải để hủy",
  target: "🎯 MỤC TIÊU:",
  click_fire_cancel: "— Nhấp bắn, ESC/Chuột phải để hủy",

  // ── HUD: Ngoại Giao ──
  diplomacy_title: "🤝 NGOẠI GIAO",
  no_alliance: "Không liên minh",
  allied_with: "Đồng minh:",
  betray: "[PHẢN BỘI]",
  ally: "[LIÊN MINH]",
  distress: "[ 🆘 CẦU CỨU ]",
  alliance_formed: "🤝 Liên minh thành lập!",
  alliance_broken: "💔 Liên minh tan vỡ:",
  requests_help: "cần giúp đỡ!",

  // ── HUD: Siêu Vũ Khí ──
  sw_molten: "💣 NÓNG CHẢY",
  sw_emp: "⚡ EMP",
  sw_freeze: "❄ ĐÓNG BĂNG",
  sw_fired_molten: "bắn Bom Nhựa Nóng Chảy!",
  sw_fired_emp: "phóng Xung Điện Từ!",
  sw_fired_freeze: "dùng Đóng Băng Tài Nguyên!",

  // ── HUD: Sự Kiện ──
  event_acid_rain: "☢ MƯA AXIT — Tháp canh bị hư hại!",
  event_earthquake: "🌍 ĐỘNG ĐẤT — Hầm ngầm lộ ra!",
  event_garbage_ship: "🚢 TÀU RÁC — Tài nguyên ở trung tâm!",
  event_toxic_storm: "🌪 BÃO ĐỘC — Khu vực bị phong tỏa!",

  // ── HUD: Vua Đồi ──
  koth_title: "⛰ VUA ĐỒI",
  koth_contested: "⚔ Đang tranh chấp",
  koth_controlled_by: "🏳 Kiểm soát bởi:",

  // ── HUD: Chat ──
  chat_prompt: "Nhấn Enter để chat",
  chat_input_prompt: "Tin nhắn:",

  // ── HUD: Ngày/Đêm ──
  dawn: "🌅 Bình minh",
  day: "☀ Ban ngày",
  dusk: "🌆 Hoàng hôn",
  night: "🌙 Ban đêm",

  // ── HUD: Hướng Dẫn ──
  guide_step1: "① Xây Bộ Xử Lý [Q]",
  guide_step1_desc: "Thu tài nguyên! Đặt gần bãi rác.",
  guide_step2: "② Huấn luyện Thu gom [Shift+1]",
  guide_step2_desc: "Gửi đến bãi rác để thu Nhựa 🟡.",
  guide_step3: "③ Xây Trại Lính [W]",
  guide_step3_desc: "Huấn luyện quân để bảo vệ căn cứ.",
  guide_step4: "④ Huấn luyện Lính [Shift+2]",
  guide_step4_desc: "Đơn vị chiến đấu đầu tiên!",
  guide_step5: "⑤ Nâng BCH lên Cấp 2",
  guide_step5_desc: "Nhấp BCH → Nâng cấp. Mở khóa tinh chế Điện ⚡!",
  guide_step6: "⑥ Tinh Chế Điện ⚡",
  guide_step6_desc: "Nhấp BCH → Tinh chế: Đổi Nhựa 🟡 thành Điện ⚡.",
  guide_done: "✓ Tự do khám phá!",
  guide_done_desc: "Xây thêm, tinh chế Điện, và chinh phục!",

  // ── Kết Thúc ──
  victory: "🏆 CHIẾN THẮNG!",
  defeated: "💀 THẤT BẠI",
  victory_msg: "Bạn là người sống sót cuối cùng.",
  defeated_msg: "Bộ Chỉ Huy của bạn đã bị phá hủy.",
  back_to_menu: "[ VỀ MENU ]",

  // ── Boot ──
  initializing: "ĐANG KHỞI TẠO POLYMER WARS...",

  // ── Khác ──
  player: "Người chơi",
  unknown: "Không rõ",
  reconnected: "đã kết nối lại!",
  language_btn: "🌐 EN",

  // ── Ô Nhiễm ──
  pollution_critical: "☢ NGUY HIỂM",
  pollution_high: "☢ CAO",
  pollution_medium: "☢ TRUNG BÌNH",

  // ── Chú Thích / Chỉ Số ──
  plastic: "Nhựa",
  electric: "Điện",
  from_barracks: "Trại Lính",
  from_vehicle_factory: "Nhà Máy",
  from_hq: "BCH",
  stat_hp: "HP",
  stat_dps: "DPS",
  stat_speed: "Tốc Độ",
};
