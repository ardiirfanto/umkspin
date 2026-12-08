"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import {
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Share2,
  Play,
  Palette,
  Sparkles,
  CheckCircle2,
  Edit3,
  ALargeSmall,
} from "lucide-react";
import {
  SpinnerWheel,
  SpinnerWheelHandle,
  ActiveEntry,
  SpinResult,
} from "./SpinnerWheel";
import { ControlPanel } from "./ControlPanel";
import { WinnerModal } from "./WinnerModal";
import { SettingsModal } from "./SettingsModal";
import {
  UMK_PRESETS,
  UMK_THEMES,
  WHEEL_FONTS,
  getThemeById,
  getWheelFontById,
} from "@/lib/umk-themes";
import {
  DEFAULT_SETTINGS,
  SpinnerSettings,
  WheelEntry,
  WinnerRecord,
  buildShareUrl,
  createEntry,
  entriesFromStrings,
  loadPersistedState,
  parseShareHash,
  savePersistedState,
} from "@/lib/storage";

const DEFAULT_PRESET = UMK_PRESETS[0];

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface InitialAppData {
  eventTitle: string;
  entries: WheelEntry[];
  winners: WinnerRecord[];
  themeId: string;
  settings: SpinnerSettings;
  loadedFromShare: boolean;
}

function getInitialData(isClient: boolean): InitialAppData {
  if (isClient) {
    const shared = parseShareHash();
    if (shared) {
      return {
        eventTitle: shared.eventTitle || DEFAULT_PRESET.eventTitle,
        entries: shared.entries,
        winners: [],
        themeId: shared.themeId || UMK_THEMES[0].id,
        settings: {
          ...DEFAULT_SETTINGS,
          proportionalSlices: Boolean(shared.proportionalSlices),
        },
        loadedFromShare: true,
      };
    }

    const saved = loadPersistedState();
    if (saved) {
      return {
        eventTitle:
          typeof saved.eventTitle === "string"
            ? saved.eventTitle
            : DEFAULT_PRESET.eventTitle,
        entries: Array.isArray(saved.entries)
          ? saved.entries
          : entriesFromStrings(DEFAULT_PRESET.entries),
        winners: Array.isArray(saved.winners) ? saved.winners : [],
        themeId:
          typeof saved.themeId === "string" ? saved.themeId : UMK_THEMES[0].id,
        settings: saved.settings
          ? { ...DEFAULT_SETTINGS, ...saved.settings }
          : DEFAULT_SETTINGS,
        loadedFromShare: false,
      };
    }
  }

  return {
    eventTitle: DEFAULT_PRESET.eventTitle,
    entries: entriesFromStrings(DEFAULT_PRESET.entries),
    winners: [],
    themeId: UMK_THEMES[0].id,
    settings: DEFAULT_SETTINGS,
    loadedFromShare: false,
  };
}

export function UmkSpinnerApp() {
  const isClient = useIsClient();
  return (
    <UmkSpinnerWorkspace key={isClient ? "client" : "ssr"} isClient={isClient} />
  );
}

function UmkSpinnerWorkspace({ isClient }: { isClient: boolean }) {
  const wheelRef = useRef<SpinnerWheelHandle>(null);

  const [initial] = useState<InitialAppData>(() => getInitialData(isClient));
  const [eventTitle, setEventTitle] = useState(initial.eventTitle);
  const [entries, setEntries] = useState<WheelEntry[]>(initial.entries);
  const [winners, setWinners] = useState<WinnerRecord[]>(initial.winners);
  const [themeId, setThemeId] = useState<string>(initial.themeId);
  const [settings, setSettings] = useState<SpinnerSettings>(initial.settings);

  const [isSpinning, setIsSpinning] = useState(false);
  const [currentWinner, setCurrentWinner] = useState<SpinResult | null>(null);
  const [winnerAutoRemoved, setWinnerAutoRemoved] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stageMode, setStageMode] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [toast, setToast] = useState<string | null>(
    initial.loadedFromShare ? "Roda dimuat dari tautan berbagi!" : null
  );
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    if (!initial.loadedFromShare) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [initial.loadedFromShare]);

  useEffect(() => {
    const onHashChange = () => {
      const shared = parseShareHash();
      if (!shared) return;
      setEventTitle(shared.eventTitle || DEFAULT_PRESET.eventTitle);
      setEntries(shared.entries);
      if (shared.themeId) setThemeId(shared.themeId);
      if (typeof shared.proportionalSlices === "boolean") {
        setSettings((s) => ({
          ...s,
          proportionalSlices: Boolean(shared.proportionalSlices),
        }));
      }
      showToast("Roda dimuat dari tautan berbagi!");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [showToast]);

  useEffect(() => {
    if (!isClient) return;
    savePersistedState({
      eventTitle,
      entries,
      winners,
      themeId,
      settings,
    });
  }, [isClient, eventTitle, entries, winners, themeId, settings]);

  const activeEntries = useMemo<ActiveEntry[]>(() => {
    const list: ActiveEntry[] = [];
    for (const item of entries) {
      const trimmed = item.text.trim();
      if (trimmed.length > 0 && item.enabled) {
        list.push({
          id: item.id,
          text: trimmed,
          weight: Math.max(0, item.weight),
        });
      }
    }
    return list;
  }, [entries]);

  const theme = useMemo(() => getThemeById(themeId), [themeId]);
  const activeFont = useMemo(
    () => getWheelFontById(settings.wheelFont),
    [settings.wheelFont]
  );

  const handleSpinClick = useCallback(() => {
    if (isSpinning) return;
    if (activeEntries.length === 0) {
      showToast("Tambahkan minimal 1 peserta untuk memutar roda.");
      return;
    }
    wheelRef.current?.spin();
  }, [isSpinning, activeEntries.length, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || currentWinner) return;
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA";

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSpinClick();
      } else if (e.code === "Space" && !isInput) {
        e.preventDefault();
        handleSpinClick();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpinClick, settingsOpen, currentWinner]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && stageMode) {
        setStageMode(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [stageMode]);

  // Lock page scroll completely while in Fullscreen / Stage Mode
  useEffect(() => {
    if (!stageMode) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [stageMode]);

  const toggleStageMode = async () => {
    if (!stageMode) {
      setStageMode(true);
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback to CSS stage mode
      }
    } else {
      setStageMode(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit errors
      }
    }
  };

  const handleSpinEnd = useCallback(
    (result: SpinResult) => {
      setIsSpinning(false);

      const now = new Date();
      const timeStr = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      setWinners((prev) => [
        {
          id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
          name: result.entry.text,
          color: result.color.bg,
          timestamp: timeStr,
          chancePercent: result.chancePercent,
        },
        ...prev,
      ]);

      if (settings.autoRemoveWinner) {
        setEntries((prev) =>
          prev.map((item) =>
            item.id === result.entry.id ? { ...item, enabled: false } : item
          )
        );
        setWinnerAutoRemoved(true);
      } else {
        setWinnerAutoRemoved(false);
      }

      setCurrentWinner(result);
    },
    [settings.autoRemoveWinner]
  );

  const handleRemoveCurrentWinner = () => {
    if (!currentWinner) return;
    setEntries((prev) =>
      prev.map((item) =>
        item.id === currentWinner.entry.id ? { ...item, enabled: false } : item
      )
    );
    showToast(`"${currentWinner.entry.text}" dihapus dari roda.`);
    setCurrentWinner(null);
  };

  const handleChangeTextLines = (lines: string[]) => {
    setEntries((prev) =>
      lines.map((line, i) => {
        const existing = prev[i];
        if (existing) {
          return { ...existing, text: line };
        }
        return createEntry(line, 1, true);
      })
    );
  };

  const handleAddEntry = (text: string) => {
    setEntries((prev) => [
      ...prev.filter((x) => x.text.trim().length > 0),
      createEntry(text, 1, true),
    ]);
  };

  const handleRemoveEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleEntry = (id: string) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  };

  const handleChangeWeight = (id: string, weight: number) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, weight: Math.max(0, weight) } : item
      )
    );
  };

  const handleResetWeights = () => {
    setEntries((prev) => prev.map((item) => ({ ...item, weight: 1 })));
    showToast("Semua probabilitas dikembalikan sama rata.");
  };

  const handleToggleProportional = () => {
    setSettings((s) => {
      const next = !s.proportionalSlices;
      showToast(
        next
          ? "Ukuran segmen roda mengikuti probabilitas."
          : "Ukuran segmen roda diset sama rata."
      );
      return { ...s, proportionalSlices: next };
    });
  };

  const handleShuffle = () => {
    setEntries((prev) => {
      const cleaned = prev.filter((x) => x.text.trim().length > 0);
      const arr = [...cleaned];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    });
    showToast("Urutan peserta berhasil diacak!");
  };

  const handleSort = () => {
    setEntries((prev) =>
      prev
        .filter((x) => x.text.trim().length > 0)
        .sort((a, b) =>
          a.text.localeCompare(b.text, "id", { sensitivity: "base" })
        )
    );
    showToast("Daftar peserta diurutkan A–Z.");
  };

  const handleDeduplicate = () => {
    const seen = new Set<string>();
    const unique: WheelEntry[] = [];
    let nonEmptyTotal = 0;

    for (const item of entries) {
      const trimmed = item.text.trim();
      if (!trimmed) continue;
      nonEmptyTotal += 1;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push({ ...item, text: trimmed });
      }
    }

    const removed = nonEmptyTotal - unique.length;
    setEntries(unique);
    showToast(
      removed > 0
        ? `${removed} nama duplikat berhasil dihapus.`
        : "Tidak ditemukan nama duplikat."
    );
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = UMK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEventTitle(preset.eventTitle);
    setEntries(entriesFromStrings(preset.entries));
    showToast(`Preset "${preset.label}" diterapkan.`);
  };

  const handleImportEntries = (lines: string[], filename: string) => {
    setEntries(entriesFromStrings(lines));
    showToast(`Berhasil mengimpor ${lines.length} peserta dari ${filename}`);
  };

  const handleRestoreWinners = () => {
    const hasDisabled = entries.some((e) => !e.enabled);
    if (!hasDisabled) {
      showToast("Semua peserta sudah aktif di roda.");
      return;
    }
    setEntries((prev) => prev.map((item) => ({ ...item, enabled: true })));
    showToast("Semua peserta yang terhapus dikembalikan ke roda.");
  };

  const handleShare = async () => {
    const url = buildShareUrl(
      eventTitle,
      entries,
      themeId,
      settings.proportionalSlices
    );
    try {
      await navigator.clipboard.writeText(url);
      showToast("Tautan roda & probabilitas UMK Spin disalin!");
    } catch {
      window.location.hash = new URL(url).hash;
      showToast("Tautan dibuat di address bar browser.");
    }
  };

  const cycleTheme = () => {
    const currentIdx = UMK_THEMES.findIndex((t) => t.id === themeId);
    const next = UMK_THEMES[(currentIdx + 1) % UMK_THEMES.length];
    setThemeId(next.id);
    showToast(`Tema roda: ${next.name}`);
  };

  const cycleFont = () => {
    const currentIdx = WHEEL_FONTS.findIndex((f) => f.id === settings.wheelFont);
    const next = WHEEL_FONTS[(currentIdx + 1) % WHEEL_FONTS.length];
    setSettings((s) => ({ ...s, wheelFont: next.id }));
    showToast(`Font roda: ${next.name}`);
  };

  return (
    <div
      className={`flex flex-col transition-colors duration-500 ${
        stageMode
          ? "fixed inset-0 z-20 h-dvh w-screen overflow-hidden umk-stage-pattern text-white"
          : "min-h-screen umk-bg-pattern text-[#0D2246]"
      }`}
    >
      {/* Top UMK Gold Heritage Accent Strip */}
      <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#153366] via-[#F9BE2C] to-[#2657A3]" />

      {/* Header */}
      <header
        className={`z-30 shrink-0 backdrop-blur-md transition-colors duration-300 ${
          stageMode
            ? "bg-[#091833]/75 border-b border-white/10"
            : "sticky top-0 bg-white/90 border-b border-[#2657A3]/12 shadow-2xs"
        }`}
      >
        <div
          className={`mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between gap-3 ${
            stageMode ? "h-14 sm:h-15" : "h-16 sm:h-18"
          }`}
        >
          {/* Official UMK Brand Lockup */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1 ${
                stageMode ? "bg-white/95 shadow-md" : ""
              }`}
            >
              <Image
                src="/umk/lambang-umk-landscape-tagline.png"
                alt="Universitas Muria Kudus — Dignity, Quality, Integrity"
                width={190}
                height={52}
                priority
                className="h-9 sm:h-11 w-auto object-contain hidden sm:block"
              />
              <Image
                src="/umk/lambang-umk.png"
                alt="Lambang Universitas Muria Kudus"
                width={36}
                height={44}
                priority
                className="h-9 w-auto object-contain sm:hidden"
              />
            </div>

            <div className="hidden sm:block h-7 w-px bg-[#2657A3]/20" />

            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide uppercase ${
                  stageMode
                    ? "bg-[#F9BE2C] text-[#0D2246]"
                    : "bg-[#153366] text-[#F9BE2C]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                UMK Spin
              </span>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <HeaderButton
              stageMode={stageMode}
              onClick={cycleFont}
              title={`Ganti font teks roda (Saat ini: ${activeFont.name})`}
            >
              <ALargeSmall className="h-4 w-4" />
              <span className="hidden xl:inline">{activeFont.name}</span>
            </HeaderButton>

            <HeaderButton
              stageMode={stageMode}
              onClick={cycleTheme}
              title={`Ganti tema warna (Saat ini: ${theme.name})`}
            >
              <Palette className="h-4 w-4" />
              <span className="hidden md:inline">{theme.name}</span>
            </HeaderButton>

            <HeaderButton
              stageMode={stageMode}
              onClick={() =>
                setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
              }
              title={settings.soundEnabled ? "Matikan suara" : "Aktifkan suara"}
              active={settings.soundEnabled}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-rose-500" />
              )}
              <span className="hidden lg:inline">
                {settings.soundEnabled ? "Suara" : "Bisu"}
              </span>
            </HeaderButton>

            <HeaderButton
              stageMode={stageMode}
              onClick={handleShare}
              title="Salin tautan roda tanpa database"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden md:inline">Bagikan</span>
            </HeaderButton>

            <HeaderButton
              stageMode={stageMode}
              onClick={toggleStageMode}
              title={
                stageMode
                  ? "Keluar Mode Panggung"
                  : "Mode Panggung / Layar Penuh untuk Proyektor"
              }
              highlight={stageMode}
            >
              {stageMode ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {stageMode ? "Keluar Panggung" : "Mode Panggung"}
              </span>
            </HeaderButton>

            <HeaderButton
              stageMode={stageMode}
              onClick={() => setSettingsOpen(true)}
              title="Pengaturan roda"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </HeaderButton>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main
        className={`flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 ${
          stageMode
            ? "min-h-0 overflow-hidden py-2 sm:py-3 flex flex-col items-center justify-between"
            : "py-6 lg:py-8"
        }`}
      >
        <div
          className={
            stageMode
              ? "flex-1 min-h-0 w-full max-w-4xl flex flex-col items-center justify-between overflow-hidden"
              : "grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          }
        >
          {/* Left / Center Stage: Event Title + Spinner Wheel + Primary Spin Button */}
          <section
            className={
              stageMode
                ? "flex-1 min-h-0 w-full flex flex-col items-center justify-between gap-1 overflow-hidden"
                : "lg:col-span-7 xl:col-span-8 flex flex-col items-center"
            }
          >
            {/* Editable Event Title Banner */}
            <div className={`w-full max-w-xl text-center shrink-0 ${stageMode ? "mb-0" : "mb-2"}`}>
              {editingTitle ? (
                <input
                  type="text"
                  autoFocus
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  onBlur={() => setEditingTitle(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === "Escape") {
                      setEditingTitle(false);
                    }
                  }}
                  className={`w-full rounded-xl px-4 py-2 text-center text-lg sm:text-2xl font-extrabold focus:outline-none ring-2 ring-[#F9BE2C] ${
                    stageMode
                      ? "bg-white/10 text-white"
                      : "bg-white text-[#0D2246] shadow-sm"
                  }`}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  title="Klik untuk mengubah judul acara"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl px-3 py-1 transition-colors hover:bg-[#2657A3]/8 cursor-pointer max-w-full"
                >
                  <h1
                    className={`text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight truncate ${
                      stageMode ? "text-white" : "text-[#0D2246]"
                    }`}
                  >
                    {eventTitle || "Roda Undian Universitas Muria Kudus"}
                  </h1>
                  <Edit3
                    className={`h-4 w-4 shrink-0 opacity-0 group-hover:opacity-70 transition-opacity ${
                      stageMode ? "text-[#F9BE2C]" : "text-[#2657A3]"
                    }`}
                  />
                </button>
              )}
              <p
                className={`text-xs font-semibold tracking-wider uppercase mt-0.5 ${
                  stageMode ? "text-[#F9BE2C]/90" : "text-[#2657A3]/75"
                }`}
              >
                Universitas Muria Kudus • Dignity • Quality • Integrity
              </p>
            </div>

            {/* Interactive Canvas Wheel */}
            <SpinnerWheel
              ref={wheelRef}
              entries={activeEntries}
              theme={theme}
              wheelFontId={settings.wheelFont}
              textScale={settings.textScale}
              proportionalSlices={settings.proportionalSlices}
              spinDurationSec={settings.spinDurationSec}
              soundEnabled={settings.soundEnabled}
              idleSpin={settings.idleSpin}
              isSpinning={isSpinning}
              stageMode={stageMode}
              onSpinStart={() => setIsSpinning(true)}
              onSpinEnd={handleSpinEnd}
            />

            {/* Primary Spin CTA & Status */}
            <div
              className={`shrink-0 flex flex-col items-center ${
                stageMode ? "mt-1 pb-1 gap-1.5" : "mt-4 gap-2.5"
              }`}
            >
              <button
                type="button"
                onClick={handleSpinClick}
                disabled={isSpinning || activeEntries.length === 0}
                className={`group relative inline-flex items-center justify-center gap-3 rounded-2xl font-extrabold tracking-wide shadow-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] ${
                  stageMode
                    ? "px-8 py-2.5 sm:py-3 text-base bg-[#F9BE2C] text-[#0D2246] hover:bg-[#FFD057] shadow-[#F9BE2C]/25"
                    : "px-9 py-3.5 text-base sm:text-lg bg-gradient-to-r from-[#153366] via-[#2657A3] to-[#153366] text-white hover:brightness-110 shadow-[#2657A3]/30 ring-2 ring-[#F9BE2C]/70"
                }`}
              >
                <Play
                  className={`h-5 w-5 fill-current transition-transform ${
                    isSpinning ? "animate-spin" : "group-hover:translate-x-0.5"
                  } ${stageMode ? "text-[#0D2246]" : "text-[#F9BE2C]"}`}
                />
                <span>{isSpinning ? "MEMUTAR RODA..." : "PUTAR RODA"}</span>
              </button>

              <div
                className={`flex items-center gap-3 text-xs font-medium ${
                  stageMode ? "text-blue-200/80" : "text-slate-500"
                }`}
              >
                <span>
                  <strong
                    className={stageMode ? "text-[#F9BE2C]" : "text-[#153366]"}
                  >
                    {activeEntries.length}
                  </strong>{" "}
                  peserta aktif
                </span>
                <span>•</span>
                <span>
                  Tekan{" "}
                  <kbd
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                      stageMode
                        ? "bg-white/15 text-white"
                        : "bg-white border border-slate-200 text-[#153366]"
                    }`}
                  >
                    Spasi
                  </kbd>{" "}
                  atau{" "}
                  <kbd
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                      stageMode
                        ? "bg-white/15 text-white"
                        : "bg-white border border-slate-200 text-[#153366]"
                    }`}
                  >
                    Ctrl+Enter
                  </kbd>
                </span>
              </div>
            </div>
          </section>

          {/* Right Panel: Entries, Probabilities & Results (Hidden in Stage Mode) */}
          {!stageMode && (
            <div className="lg:col-span-5 xl:col-span-4 w-full">
              <ControlPanel
                entries={entries}
                winners={winners}
                theme={theme}
                proportionalSlices={settings.proportionalSlices}
                isSpinning={isSpinning}
                onChangeTextLines={handleChangeTextLines}
                onAddEntry={handleAddEntry}
                onRemoveEntry={handleRemoveEntry}
                onToggleEntry={handleToggleEntry}
                onChangeWeight={handleChangeWeight}
                onResetWeights={handleResetWeights}
                onToggleProportional={handleToggleProportional}
                onClearEntries={() => setEntries([])}
                onImportEntries={handleImportEntries}
                onShuffle={handleShuffle}
                onSort={handleSort}
                onDeduplicate={handleDeduplicate}
                onApplyPreset={handleApplyPreset}
                onClearWinners={() => {
                  setWinners([]);
                  showToast("Riwayat pemenang telah dikosongkan.");
                }}
                onRestoreWinners={handleRestoreWinners}
                onNotify={showToast}
              />
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      {!stageMode && (
        <footer className="mt-auto border-t border-[#2657A3]/12 bg-white/80 backdrop-blur-xs">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Image
                src="/umk/lambang-umk.png"
                alt="UMK"
                width={18}
                height={22}
                className="object-contain"
              />
              <span className="font-bold text-[#153366]">
                UMK Spin — Universitas Muria Kudus
              </span>
              <span className="hidden sm:inline text-slate-300">|</span>
              <span className="hidden sm:inline italic text-[#2657A3]">
                Kampusnya Para Juara
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              100% Tanpa Database • Data tersimpan otomatis di browser Anda
            </div>
          </div>
        </footer>
      )}

      {/* Winner Celebration Modal */}
      <WinnerModal
        winner={currentWinner}
        eventTitle={eventTitle}
        wheelFontCssVar={activeFont.cssVar}
        confettiEnabled={settings.confettiEnabled}
        autoRemoved={winnerAutoRemoved}
        onClose={() => setCurrentWinner(null)}
        onRemoveWinner={handleRemoveCurrentWinner}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        eventTitle={eventTitle}
        themeId={themeId}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onChangeEventTitle={setEventTitle}
        onChangeTheme={setThemeId}
        onChangeSettings={setSettings}
      />

      {/* Floating UMK Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full bg-[#0D2246] border border-[#F9BE2C]/80 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-[#F9BE2C] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

function HeaderButton({
  children,
  onClick,
  title,
  stageMode,
  highlight,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  stageMode: boolean;
  highlight?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-2 text-xs font-bold transition-all cursor-pointer border ${
        highlight
          ? "bg-[#F9BE2C] text-[#0D2246] border-[#F9BE2C] hover:bg-[#FFD057]"
          : stageMode
          ? "bg-white/10 text-white border-white/15 hover:bg-white/20"
          : active
          ? "bg-[#EDF3FC] text-[#2657A3] border-[#2657A3]/25 hover:bg-[#E1ECFA]"
          : "bg-white text-[#153366] border-slate-200 hover:border-[#2657A3]/40 hover:bg-[#F4F7FC]"
      }`}
    >
      {children}
    </button>
  );
}
