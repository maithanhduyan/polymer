// ═══════════════════════════════════════════════════════════════
// Polymer Wars — i18n Manager (English / Vietnamese)
// ═══════════════════════════════════════════════════════════════
//
// Usage:
//   import { i18n, t } from "../i18n/index.js";
//   text.setText(t("game_title"));       // shorthand
//   i18n.toggle();                       // switch EN ↔ VI
//   i18n.on("change", () => refresh());  // react to language change
// ═══════════════════════════════════════════════════════════════

import type { Language, TranslationSet } from "./types.js";
import { en } from "./en.js";
import { vi } from "./vi.js";

export type { Language, TranslationSet };

type ChangeCallback = (lang: Language) => void;

const STORAGE_KEY = "polymer_language";

const packs: Record<Language, TranslationSet> = { en, vi };

class I18nManager {
  private _lang: Language;
  private _listeners: ChangeCallback[] = [];

  constructor() {
    // Restore from localStorage, default to English
    const saved = this.loadSaved();
    this._lang = saved;
  }

  /** Current language code */
  get lang(): Language {
    return this._lang;
  }

  /** Current full translation set */
  get translations(): TranslationSet {
    return packs[this._lang];
  }

  /** Get a translated string by key */
  t(key: keyof TranslationSet): string {
    return packs[this._lang][key];
  }

  /** Set language explicitly */
  setLanguage(lang: Language): void {
    if (lang === this._lang) return;
    this._lang = lang;
    this.save(lang);
    this.emit(lang);
  }

  /** Toggle between EN and VI */
  toggle(): void {
    this.setLanguage(this._lang === "en" ? "vi" : "en");
  }

  /** Subscribe to language change events */
  on(_event: "change", cb: ChangeCallback): void {
    this._listeners.push(cb);
  }

  /** Unsubscribe from language change events */
  off(_event: "change", cb: ChangeCallback): void {
    this._listeners = this._listeners.filter((l) => l !== cb);
  }

  private emit(lang: Language): void {
    for (const cb of this._listeners) {
      cb(lang);
    }
  }

  private loadSaved(): Language {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === "vi" || v === "en") return v;
    } catch { /* ignore */ }
    return "en";
  }

  private save(lang: Language): void {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch { /* ignore */ }
  }
}

/** Singleton i18n manager */
export const i18n = new I18nManager();

/** Shorthand: get translated string by key */
export function t(key: keyof TranslationSet): string {
  return i18n.t(key);
}
