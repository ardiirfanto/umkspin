"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  Shuffle,
  ArrowDownAZ,
  Sparkles,
  Upload,
  Trash2,
  Trophy,
  Users,
  Download,
  Copy,
  RotateCcw,
  Plus,
  AlignLeft,
  Check,
  FilterX,
  ChevronDown,
  Percent,
  Minus,
  Scale,
  PieChart,
} from "lucide-react";
import { UMK_PRESETS, WheelTheme } from "@/lib/umk-themes";
import { WheelEntry, WinnerRecord } from "@/lib/storage";
import { getSliceColor } from "./SpinnerWheel";

interface ControlPanelProps {
  entries: WheelEntry[];
  winners: WinnerRecord[];
  theme: WheelTheme;
  proportionalSlices: boolean;
  isSpinning: boolean;
  onChangeTextLines: (lines: string[]) => void;
  onAddEntry: (text: string) => void;
  onRemoveEntry: (id: string) => void;
  onToggleEntry: (id: string) => void;
  onChangeWeight: (id: string, weight: number) => void;
  onResetWeights: () => void;
  onToggleProportional: () => void;
  onClearEntries: () => void;
  onImportEntries: (lines: string[], filename: string) => void;
  onShuffle: () => void;
  onSort: () => void;
  onDeduplicate: () => void;
  onApplyPreset: (presetId: string) => void;
  onClearWinners: () => void;
  onRestoreWinners: () => void;
  onNotify: (msg: string) => void;
}

function formatChance(percent: number): string {
  if (percent <= 0) return "0%";
  if (percent >= 99.95) return "100%";
  if (percent < 1) return `${percent.toFixed(1)}%`;
  return Number.isInteger(Number(percent.toFixed(1)))
    ? `${Math.round(percent)}%`
    : `${percent.toFixed(1)}%`;
}

export function ControlPanel({
  entries,
  winners,
  theme,
  proportionalSlices,
  isSpinning,
  onChangeTextLines,
  onAddEntry,
  onRemoveEntry,
  onToggleEntry,
  onChangeWeight,
  onResetWeights,
  onToggleProportional,
  onClearEntries,
  onImportEntries,
  onShuffle,
  onSort,
  onDeduplicate,
  onApplyPreset,
  onClearWinners,
  onRestoreWinners,
  onNotify,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<"entries" | "results">("entries");
  const [editMode, setEditMode] = useState<"text" | "probability">("text");
  const [newItemText, setNewItemText] = useState("");
  const [presetOpen, setPresetOpen] = useState(false);
  const [copiedResults, setCopiedResults] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rawText = useMemo(
    () => entries.map((e) => e.text).join("\n"),
    [entries]
  );

  const activeEntries = useMemo(
    () => entries.filter((e) => e.text.trim().length > 0 && e.enabled),
    [entries]
  );

  const activeCount = activeEntries.length;

  const totalActiveWeight = useMemo(
    () => activeEntries.reduce((sum, e) => sum + Math.max(0, e.weight), 0),
    [activeEntries]
  );

  const hasCustomWeights = useMemo(
    () => activeEntries.some((e) => e.weight !== 1),
    [activeEntries]
  );

  const handleTextareaChange = (val: string) => {
    const lines = val.split(/\r?\n/);
    onChangeTextLines(lines);
  };

  const handleAddSingleItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newItemText.trim();
    if (!cleaned) return;
    onAddEntry(cleaned);
    setNewItemText("");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      const parsed = content
        .split(/\r?\n/)
        .map((line) => line.split(",")[0].replace(/^"|"$/g, "").trim())
        .filter((line) => line.length > 0);

      if (parsed.length === 0) {
        onNotify("File kosong atau tidak ditemukan daftar nama.");
        return;
      }
      onImportEntries(parsed, file.name);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopyWinners = async () => {
    if (winners.length === 0) return;
    const text = winners
      .map((w, i) => `${i + 1}. ${w.name} (${w.timestamp})`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedResults(true);
      onNotify("Daftar pemenang disalin ke clipboard");
      window.setTimeout(() => setCopiedResults(false), 1800);
    } catch {
      onNotify("Gagal menyalin ke clipboard");
    }
  };

  const handleExportCsv = () => {
    if (winners.length === 0) return;
    const rows = [
      ["No", "Pemenang", "Waktu"],
      ...winners.map((w, i) => [
        String(i + 1),
        `"${w.name.replace(/"/g, '""')}"`,
        w.timestamp,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pemenang-umk-spin.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Berhasil mengunduh CSV pemenang");
  };

  const nonEmptyEntries = entries.filter((x) => x.text.trim().length > 0);

  return (
    <aside className="flex flex-col rounded-2xl bg-white shadow-lg shadow-[#0D2246]/8 border border-[#2657A3]/15 overflow-hidden h-[580px] lg:h-[650px]">
      {/* Tab Switcher */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/80 p-1.5 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("entries")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer ${
            activeTab === "entries"
              ? "bg-[#2657A3] text-white shadow-sm"
              : "text-slate-600 hover:bg-white hover:text-[#153366]"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Peserta</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-mono font-bold ${
              activeTab === "entries"
                ? "bg-[#F9BE2C] text-[#0D2246]"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {activeCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("results")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer ${
            activeTab === "results"
              ? "bg-[#2657A3] text-white shadow-sm"
              : "text-slate-600 hover:bg-white hover:text-[#153366]"
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span>Pemenang</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-mono font-bold ${
              activeTab === "results"
                ? "bg-[#F9BE2C] text-[#0D2246]"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {winners.length}
          </span>
        </button>
      </div>

      {activeTab === "entries" ? (
        <div className="flex flex-1 flex-col min-h-0">
          {/* Quick Action Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-white px-3.5 py-2.5">
            <ToolButton
              onClick={onShuffle}
              disabled={isSpinning || activeCount < 2}
              title="Acak urutan peserta"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Acak</span>
            </ToolButton>

            <ToolButton
              onClick={onSort}
              disabled={isSpinning || activeCount < 2}
              title="Urutkan A sampai Z"
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
              <span>A–Z</span>
            </ToolButton>

            <ToolButton
              onClick={onDeduplicate}
              disabled={isSpinning || entries.length < 2}
              title="Hapus nama duplikat"
            >
              <FilterX className="h-3.5 w-3.5" />
              <span>Unik</span>
            </ToolButton>

            <ToolButton
              onClick={() => fileInputRef.current?.click()}
              disabled={isSpinning}
              title="Impor file .txt atau .csv"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Impor</span>
            </ToolButton>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv"
              className="hidden"
              onChange={handleImportFile}
            />

            {/* Preset Dropdown */}
            <div className="relative ml-auto">
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => setPresetOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FEF5D6] border border-[#F9BE2C]/70 px-2.5 py-1.5 text-xs font-bold text-[#0D2246] hover:bg-[#F9BE2C]/40 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D99B0E]" />
                <span>Preset UMK</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {presetOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setPresetOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 z-20 w-56 rounded-xl bg-white shadow-xl border border-slate-200 py-1.5">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Contoh Siap Pakai
                    </div>
                    {UMK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onApplyPreset(preset.id);
                          setPresetOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-[#0D2246] hover:bg-[#EDF3FC] hover:text-[#2657A3] transition-colors cursor-pointer flex items-center justify-between"
                      >
                        <span>{preset.label}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {preset.entries.length}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Mode Toggle Bar (Teks vs Probabilitas) */}
          <div className="flex items-center justify-between px-3.5 py-2 bg-[#F8FAFE] border-b border-slate-100 text-xs gap-2">
            <div className="inline-flex rounded-lg bg-slate-200/75 p-0.5">
              <button
                type="button"
                onClick={() => setEditMode("text")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-all cursor-pointer ${
                  editMode === "text"
                    ? "bg-white text-[#2657A3] shadow-xs"
                    : "text-slate-600 hover:text-[#0D2246]"
                }`}
              >
                <AlignLeft className="h-3 w-3" />
                Teks
              </button>
              <button
                type="button"
                onClick={() => setEditMode("probability")}
                className={`relative inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-all cursor-pointer ${
                  editMode === "probability"
                    ? "bg-white text-[#2657A3] shadow-xs"
                    : "text-slate-600 hover:text-[#0D2246]"
                }`}
              >
                <Percent className="h-3 w-3" />
                Probabilitas
                {hasCustomWeights && (
                  <span
                    className="ml-0.5 h-2 w-2 rounded-full bg-[#F9BE2C] ring-1 ring-[#0D2246]/20"
                    title="Probabilitas kustom aktif"
                  />
                )}
              </button>
            </div>

            {nonEmptyEntries.length > 0 && (
              <button
                type="button"
                disabled={isSpinning}
                onClick={onClearEntries}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Kosongkan
              </button>
            )}
          </div>

          {/* Editor Area */}
          {editMode === "text" ? (
            <div className="relative flex-1 min-h-0 flex flex-col">
              <textarea
                value={rawText}
                disabled={isSpinning}
                onChange={(e) => handleTextareaChange(e.target.value)}
                spellCheck={false}
                placeholder={`Ketik atau tempel daftar nama (1 baris per peserta)...\n\nContoh:\nAhmad Fauzan\nSiti Nurhaliza\nDimas Pratama`}
                className="flex-1 w-full resize-none p-4 text-sm font-medium leading-relaxed text-[#0D2246] placeholder:text-slate-400 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400 umk-scroll"
              />
              <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-2 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setEditMode("probability")}
                  className="inline-flex items-center gap-1 font-bold text-[#2657A3] hover:underline cursor-pointer"
                >
                  <Percent className="h-3 w-3 text-[#D99B0E]" />
                  {hasCustomWeights
                    ? "Probabilitas kustom aktif • Edit"
                    : "Atur peluang / probabilitas →"}
                </button>
                <span className="font-mono font-semibold text-[#2657A3] shrink-0">
                  {activeCount} aktif
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col min-h-0">
              {/* Probability Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 bg-[#EDF3FC]/55">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={onToggleProportional}
                  title="Atur apakah lebar segmen di roda mengikuti probabilitas atau tetap sama rata"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-all cursor-pointer ${
                    proportionalSlices
                      ? "bg-[#2657A3] text-white border-[#2657A3]"
                      : "bg-white text-[#153366] border-[#2657A3]/25 hover:border-[#2657A3]"
                  }`}
                >
                  <PieChart className="h-3.5 w-3.5" />
                  <span>
                    Segmen: {proportionalSlices ? "Proporsional" : "Sama Rata"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSpinning || !hasCustomWeights}
                  onClick={onResetWeights}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-[#153366] hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Scale className="h-3.5 w-3.5 text-[#D99B0E]" />
                  <span>Samakan Semua</span>
                </button>
              </div>

              {/* Add Item Input */}
              <form
                onSubmit={handleAddSingleItem}
                className="flex items-center gap-2 p-2.5 border-b border-slate-100"
              >
                <input
                  type="text"
                  value={newItemText}
                  disabled={isSpinning}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="Tambah pilihan baru..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-[#0D2246] focus:border-[#2657A3] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSpinning || !newItemText.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2657A3] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1B4485] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </button>
              </form>

              {/* Weighted Entries List */}
              <div className="flex-1 overflow-y-auto umk-scroll p-2.5 space-y-1.5">
                {nonEmptyEntries.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
                    <Users className="h-8 w-8 mb-2 opacity-40" />
                    <p className="text-sm font-medium">Belum ada peserta</p>
                    <p className="text-xs mt-0.5">
                      Tambahkan nama di atas atau pilih Preset UMK.
                    </p>
                  </div>
                ) : (
                  nonEmptyEntries.map((entry, idx) => {
                    const color = getSliceColor(
                      idx,
                      nonEmptyEntries.length,
                      theme.slices
                    );
                    const chancePercent =
                      !entry.enabled
                        ? 0
                        : totalActiveWeight > 0
                        ? (Math.max(0, entry.weight) / totalActiveWeight) * 100
                        : activeCount > 0
                        ? 100 / activeCount
                        : 0;

                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-col gap-1.5 rounded-xl border px-2.5 py-2 transition-colors ${
                          !entry.enabled
                            ? "border-slate-100 bg-slate-50 opacity-55"
                            : "border-slate-200/85 bg-white hover:border-[#2657A3]/35"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={entry.enabled}
                            disabled={isSpinning}
                            onChange={() => onToggleEntry(entry.id)}
                            className="h-4 w-4 rounded accent-[#2657A3] cursor-pointer shrink-0"
                          />
                          <span
                            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10"
                            style={{ backgroundColor: color.bg }}
                          />
                          <span
                            className={`flex-1 truncate text-sm font-bold ${
                              !entry.enabled
                                ? "line-through text-slate-400"
                                : "text-[#0D2246]"
                            }`}
                            title={entry.text}
                          >
                            {entry.text}
                          </span>
                          <button
                            type="button"
                            disabled={isSpinning}
                            onClick={() => onRemoveEntry(entry.id)}
                            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                            aria-label={`Hapus ${entry.text}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Weight Stepper & Live % Chance Bar */}
                        <div className="flex items-center justify-between gap-2 pl-6">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                            <button
                              type="button"
                              disabled={isSpinning || !entry.enabled || entry.weight <= 0}
                              onClick={() =>
                                onChangeWeight(
                                  entry.id,
                                  Math.max(0, Number((entry.weight - 1).toFixed(2)))
                                )
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 cursor-pointer"
                              aria-label="Kurangi bobot"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={9999}
                              step="any"
                              disabled={isSpinning || !entry.enabled}
                              value={entry.weight}
                              onChange={(e) => {
                                const parsed = parseFloat(e.target.value);
                                onChangeWeight(
                                  entry.id,
                                  Number.isFinite(parsed) && parsed >= 0
                                    ? parsed
                                    : 0
                                );
                              }}
                              aria-label={`Bobot probabilitas untuk ${entry.text}`}
                              className="w-12 bg-white py-0.5 text-center font-mono text-xs font-bold text-[#0D2246] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              disabled={isSpinning || !entry.enabled}
                              onClick={() =>
                                onChangeWeight(
                                  entry.id,
                                  Number((entry.weight + 1).toFixed(2))
                                )
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 cursor-pointer"
                              aria-label="Tambah bobot"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          {/* Visual mini probability bar + exact percentage */}
                          <div className="flex flex-1 items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, chancePercent)}%`,
                                  backgroundColor:
                                    chancePercent > 0 ? "#2657A3" : "#CBD5E1",
                                }}
                              />
                            </div>
                            <span
                              className={`min-w-[46px] text-right font-mono text-xs font-extrabold rounded-md px-1.5 py-0.5 ${
                                !entry.enabled || chancePercent === 0
                                  ? "bg-slate-100 text-slate-400"
                                  : entry.weight > 1
                                  ? "bg-[#FEF5D6] text-[#9A6B00]"
                                  : "bg-[#EDF3FC] text-[#2657A3]"
                              }`}
                            >
                              {formatChance(chancePercent)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer tip */}
              <div className="border-t border-slate-100 bg-slate-50/75 px-3.5 py-2 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Isi bobot (misal 50, 30, 20 atau 0 = 0%)</span>
                <span className="font-mono font-bold text-[#153366]">
                  Total: {Number(totalActiveWeight.toFixed(2))}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Results / Winner History Tab */
        <div className="flex flex-1 flex-col min-h-0">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-white px-3.5 py-2.5">
            <ToolButton
              onClick={handleCopyWinners}
              disabled={winners.length === 0}
              title="Salin daftar pemenang"
            >
              {copiedResults ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedResults ? "Tersalin" : "Salin"}</span>
            </ToolButton>

            <ToolButton
              onClick={handleExportCsv}
              disabled={winners.length === 0}
              title="Unduh hasil sebagai CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </ToolButton>

            <ToolButton
              onClick={onRestoreWinners}
              disabled={winners.length === 0 || isSpinning}
              title="Kembalikan pemenang yang terhapus ke roda"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Pulihkan</span>
            </ToolButton>

            <button
              type="button"
              onClick={onClearWinners}
              disabled={winners.length === 0}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto umk-scroll p-3 space-y-2">
            {winners.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 text-slate-400">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF3FC] text-[#2657A3]">
                  <Trophy className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-[#153366]">
                  Belum Ada Pemenang
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Putar roda untuk mulai mengundi. Riwayat pemenang akan
                  tercatat otomatis di sini secara lokal.
                </p>
              </div>
            ) : (
              winners.map((w, idx) => (
                <div
                  key={w.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFE] px-3.5 py-2.5 shadow-2xs"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#153366] font-mono text-xs font-bold text-[#F9BE2C]">
                    #{winners.length - idx}
                  </div>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow-xs"
                    style={{ backgroundColor: w.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#0D2246]">
                      {w.name}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {w.timestamp}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

function ToolButton({
  children,
  onClick,
  disabled,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#153366] hover:border-[#2657A3]/40 hover:bg-[#EDF3FC] disabled:opacity-40 transition-colors cursor-pointer"
    >
      {children}
    </button>
  );
}
