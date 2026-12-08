"use client";

import React, { useEffect } from "react";
import {
  X,
  Volume2,
  Sparkles,
  Trash2,
  RotateCw,
  Palette,
  Clock,
  Type,
  ALargeSmall,
  PieChart,
} from "lucide-react";
import { SpinnerSettings, WheelTextScale } from "@/lib/storage";
import { UMK_THEMES, WHEEL_FONTS } from "@/lib/umk-themes";

interface SettingsModalProps {
  open: boolean;
  eventTitle: string;
  themeId: string;
  settings: SpinnerSettings;
  onClose: () => void;
  onChangeEventTitle: (title: string) => void;
  onChangeTheme: (id: string) => void;
  onChangeSettings: (next: SpinnerSettings) => void;
}

const DURATION_OPTIONS = [3, 6, 9, 12];

const TEXT_SCALE_OPTIONS: { id: WheelTextScale; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "large", label: "Besar" },
  { id: "xlarge", label: "Ekstra Besar" },
];

export function SettingsModal({
  open,
  eventTitle,
  themeId,
  settings,
  onClose,
  onChangeEventTitle,
  onChangeTheme,
  onChangeSettings,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggle = (
    key:
      | "soundEnabled"
      | "confettiEnabled"
      | "autoRemoveWinner"
      | "idleSpin"
      | "proportionalSlices"
  ) => {
    onChangeSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142B]/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="animate-modal-pop w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-[#2657A3]/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#153366] px-6 py-4 text-white">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-bold">
              Pengaturan Roda UMK Spin
            </h2>
            <p className="text-xs text-blue-200">
              Sesuaikan font, ukuran teks, warna, durasi, dan probabilitas
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-blue-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup pengaturan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto umk-scroll p-6 space-y-6">
          {/* Event Title */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-[#0D2246] mb-2">
              <Type className="h-4 w-4 text-[#2657A3]" />
              Judul Acara / Undian
            </label>
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => onChangeEventTitle(e.target.value)}
              placeholder="Contoh: Doorprize Dies Natalis UMK"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-[#0D2246] focus:border-[#2657A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2657A3]/20"
            />
          </div>

          {/* Wheel Font Family & Text Size */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-bold text-[#0D2246]">
              <ALargeSmall className="h-4 w-4 text-[#2657A3]" />
              Gaya Font & Ukuran Teks di Roda
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              {WHEEL_FONTS.map((font) => {
                const active = settings.wheelFont === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, wheelFont: font.id })
                    }
                    className={`text-left rounded-xl p-3 border-2 transition-all cursor-pointer ${
                      active
                        ? "border-[#2657A3] bg-[#EDF3FC]/75 shadow-sm"
                        : "border-slate-200 bg-white hover:border-[#2657A3]/40"
                    }`}
                  >
                    <div
                      className="text-lg font-bold text-[#0D2246] leading-tight"
                      style={{ fontFamily: `var(${font.cssVar}), sans-serif` }}
                    >
                      {font.name}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-1">
                      {font.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TEXT_SCALE_OPTIONS.map((opt) => {
                const active = settings.textScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, textScale: opt.id })
                    }
                    className={`rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-[#2657A3] text-white border-[#2657A3] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2657A3]/40"
                    }`}
                  >
                    Teks {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spin Duration */}
          <div>
            <label className="flex items-center justify-between text-sm font-bold text-[#0D2246] mb-2">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#2657A3]" />
                Durasi Putaran
              </span>
              <span className="font-mono text-xs font-semibold text-[#2657A3] bg-[#EDF3FC] px-2.5 py-0.5 rounded-full">
                {settings.spinDurationSec} detik
              </span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {DURATION_OPTIONS.map((sec) => {
                const active = settings.spinDurationSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, spinDurationSec: sec })
                    }
                    className={`rounded-xl py-2.5 text-sm font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-[#2657A3] text-white border-[#2657A3] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2657A3]/40"
                    }`}
                  >
                    {sec} dtk
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wheel Color Themes */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-[#0D2246] mb-2.5">
              <Palette className="h-4 w-4 text-[#2657A3]" />
              Tema Warna Roda
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {UMK_THEMES.map((theme) => {
                const active = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChangeTheme(theme.id)}
                    className={`text-left rounded-xl p-3 border-2 transition-all cursor-pointer ${
                      active
                        ? "border-[#2657A3] bg-[#EDF3FC]/70 shadow-sm"
                        : "border-slate-200 bg-white hover:border-[#2657A3]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0D2246]">
                        {theme.name}
                      </span>
                      {active && (
                        <span className="rounded-full bg-[#F9BE2C] px-2 py-0.5 text-[10px] font-extrabold text-[#0D2246]">
                          Aktif
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                      {theme.description}
                    </p>
                    <div className="mt-2.5 flex items-center gap-1">
                      {theme.slices.slice(0, 6).map((s, idx) => (
                        <span
                          key={idx}
                          className="h-4 flex-1 rounded-sm border border-black/10"
                          style={{ backgroundColor: s.bg }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Behavior Toggles */}
          <div className="space-y-2.5">
            <ToggleRow
              icon={<PieChart className="h-4 w-4 text-[#2657A3]" />}
              title="Ukuran Segmen Proporsional"
              description="Lebar segmen di roda mengikuti bobot probabilitas (matikan agar tetap sama rata)"
              checked={settings.proportionalSlices}
              onChange={() => toggle("proportionalSlices")}
            />
            <ToggleRow
              icon={<Volume2 className="h-4 w-4 text-[#2657A3]" />}
              title="Efek Suara & Selebrasi"
              description="Bunyi klik realistis saat berputar dan fanfare pemenang"
              checked={settings.soundEnabled}
              onChange={() => toggle("soundEnabled")}
            />
            <ToggleRow
              icon={<Sparkles className="h-4 w-4 text-[#D99B0E]" />}
              title="Animasi Konfeti UMK"
              description="Tampilkan semburan konfeti Biru & Emas saat pemenang muncul"
              checked={settings.confettiEnabled}
              onChange={() => toggle("confettiEnabled")}
            />
            <ToggleRow
              icon={<Trash2 className="h-4 w-4 text-rose-600" />}
              title="Otomatis Hapus Pemenang"
              description="Langsung keluarkan pemenang dari roda agar tidak terpilih ulang"
              checked={settings.autoRemoveWinner}
              onChange={() => toggle("autoRemoveWinner")}
            />
            <ToggleRow
              icon={<RotateCw className="h-4 w-4 text-[#2657A3]" />}
              title="Putar Lambat Saat Diam"
              description="Roda berputar halus secara otomatis sebelum undian dimulai"
              checked={settings.idleSpin}
              onChange={() => toggle("idleSpin")}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#2657A3] px-5 py-2 text-sm font-bold text-white hover:bg-[#1B4485] transition-colors cursor-pointer"
          >
            Simpan & Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="w-full flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-white p-1.5 shadow-xs border border-slate-100">
          {icon}
        </div>
        <div>
          <div className="text-sm font-bold text-[#0D2246]">{title}</div>
          <div className="text-xs text-slate-500">{description}</div>
        </div>
      </div>
      <div
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[#2657A3]" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </div>
    </button>
  );
}
