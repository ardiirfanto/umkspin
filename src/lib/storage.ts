import { WheelFontOption } from "./umk-themes";

export interface WheelEntry {
  id: string;
  text: string;
  weight: number;
  enabled: boolean;
}

export interface WinnerRecord {
  id: string;
  name: string;
  color: string;
  timestamp: string;
  chancePercent?: number;
}

export type WheelTextScale = "normal" | "large" | "xlarge";

export interface SpinnerSettings {
  spinDurationSec: number;
  soundEnabled: boolean;
  confettiEnabled: boolean;
  autoRemoveWinner: boolean;
  idleSpin: boolean;
  wheelFont: WheelFontOption["id"];
  textScale: WheelTextScale;
  proportionalSlices: boolean;
}

export interface PersistedState {
  eventTitle: string;
  entries: WheelEntry[];
  winners: WinnerRecord[];
  themeId: string;
  settings: SpinnerSettings;
}

const STORAGE_KEY = "umk-spin-state-v1";

let idCounter = 0;
export function createEntry(
  text: string,
  weight = 1,
  enabled = true
): WheelEntry {
  idCounter += 1;
  return {
    id: `entry-${idCounter}`,
    text,
    weight: Number.isFinite(weight) && weight >= 0 ? weight : 1,
    enabled,
  };
}

export function entriesFromStrings(list: string[]): WheelEntry[] {
  return list.map((text) => createEntry(text, 1, true));
}

export const DEFAULT_SETTINGS: SpinnerSettings = {
  spinDurationSec: 6,
  soundEnabled: true,
  confettiEnabled: true,
  autoRemoveWinner: false,
  idleSpin: true,
  wheelFont: "fredoka",
  textScale: "large",
  proportionalSlices: false,
};

interface LegacyOrCurrentPersisted {
  eventTitle?: unknown;
  entries?: unknown;
  disabledIndices?: unknown;
  winners?: unknown;
  themeId?: unknown;
  settings?: Partial<SpinnerSettings>;
}

export function loadPersistedState(): Partial<PersistedState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LegacyOrCurrentPersisted;
    const result: Partial<PersistedState> = {};

    if (typeof parsed.eventTitle === "string") {
      result.eventTitle = parsed.eventTitle;
    }

    if (Array.isArray(parsed.entries)) {
      // Support seamless migration from legacy string[] + disabledIndices
      if (parsed.entries.length > 0 && typeof parsed.entries[0] === "string") {
        const disabled = new Set<number>(
          Array.isArray(parsed.disabledIndices)
            ? (parsed.disabledIndices as number[])
            : []
        );
        result.entries = (parsed.entries as string[]).map((text, idx) =>
          createEntry(text, 1, !disabled.has(idx))
        );
      } else {
        result.entries = (parsed.entries as Partial<WheelEntry>[]).map((item) =>
          createEntry(
            typeof item?.text === "string" ? item.text : "",
            typeof item?.weight === "number" && Number.isFinite(item.weight)
              ? Math.max(0, item.weight)
              : 1,
            typeof item?.enabled === "boolean" ? item.enabled : true
          )
        );
      }
    }

    if (Array.isArray(parsed.winners)) {
      result.winners = parsed.winners as WinnerRecord[];
    }
    if (typeof parsed.themeId === "string") {
      result.themeId = parsed.themeId;
    }
    if (parsed.settings && typeof parsed.settings === "object") {
      result.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    }

    return result;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

interface SharePayload {
  t: string;
  e: string[];
  w?: number[];
  th?: string;
  p?: boolean;
}

/**
 * Encodes wheel title, entries, weights, and theme into a compact URL hash (#u=...)
 * so organizers can share wheels without any database.
 */
export function buildShareUrl(
  eventTitle: string,
  entries: WheelEntry[],
  themeId: string,
  proportionalSlices: boolean
): string {
  if (typeof window === "undefined") return "";
  const active = entries.filter((x) => x.text.trim().length > 0);
  const hasCustomWeights = active.some((x) => x.weight !== 1);
  const payload: SharePayload = {
    t: eventTitle,
    e: active.map((x) => x.text.trim()),
    ...(hasCustomWeights ? { w: active.map((x) => x.weight) } : {}),
    th: themeId,
    ...(proportionalSlices ? { p: true } : {}),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const encoded = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const url = new URL(window.location.href);
  url.hash = `u=${encoded}`;
  return url.toString();
}

export interface ParsedShareData {
  eventTitle: string;
  entries: WheelEntry[];
  themeId?: string;
  proportionalSlices?: boolean;
}

export function parseShareHash(): ParsedShareData | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  if (!hash.startsWith("#u=")) return null;
  try {
    let base64 = hash.slice(3).replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) base64 += "=";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SharePayload;
    if (Array.isArray(parsed.e) && typeof parsed.t === "string") {
      const weights = Array.isArray(parsed.w) ? parsed.w : [];
      const entries = parsed.e.map((text, i) =>
        createEntry(
          String(text),
          typeof weights[i] === "number" ? Math.max(0, weights[i]) : 1,
          true
        )
      );
      return {
        eventTitle: parsed.t,
        entries,
        themeId: parsed.th,
        proportionalSlices: parsed.p,
      };
    }
    return null;
  } catch {
    return null;
  }
}
