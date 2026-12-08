"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { Trophy, Trash2, X, Sparkles, Check } from "lucide-react";
import { SpinResult } from "./SpinnerWheel";

interface WinnerModalProps {
  winner: SpinResult | null;
  eventTitle: string;
  wheelFontCssVar: string;
  confettiEnabled: boolean;
  autoRemoved: boolean;
  onClose: () => void;
  onRemoveWinner: () => void;
}

export function WinnerModal({
  winner,
  eventTitle,
  wheelFontCssVar,
  confettiEnabled,
  autoRemoved,
  onClose,
  onRemoveWinner,
}: WinnerModalProps) {
  useEffect(() => {
    if (!winner) return;

    if (confettiEnabled) {
      const umkColors = ["#2657A3", "#F9BE2C", "#153366", "#FFE082", "#FFFFFF"];

      // Center burst
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.58 },
        colors: umkColors,
        zIndex: 100,
      });

      // Left & right stage cannons
      const timer = window.setTimeout(() => {
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 58,
          origin: { x: 0.05, y: 0.65 },
          colors: umkColors,
          zIndex: 100,
        });
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 58,
          origin: { x: 0.95, y: 0.65 },
          colors: umkColors,
          zIndex: 100,
        });
      }, 220);

      return () => window.clearTimeout(timer);
    }
  }, [winner, confettiEnabled]);

  useEffect(() => {
    if (!winner) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [winner, onClose]);

  if (!winner) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142B]/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-modal-title"
    >
      <div
        className="animate-modal-pop relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl border-2 border-[#F9BE2C]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Royal UMK Header Banner */}
        <div className="relative bg-gradient-to-br from-[#0D2246] via-[#1B3F7B] to-[#2657A3] px-6 pt-6 pb-8 text-center text-white">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1.5 text-white/75 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup dialog pemenang"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-lg ring-4 ring-[#F9BE2C]/80">
            <Image
              src="/umk/lambang-umk.png"
              alt="Lambang Universitas Muria Kudus"
              width={44}
              height={44}
              className="object-contain"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F9BE2C]/20 border border-[#F9BE2C]/60 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#F9BE2C]">
            <Trophy className="h-3.5 w-3.5" />
            <span>Pemenang Terpilih</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>

          {eventTitle && (
            <p className="mt-2 text-xs font-medium text-blue-100/85 truncate">
              {eventTitle}
            </p>
          )}
        </div>

        {/* Gold accent divider */}
        <div className="h-1.5 w-full umk-gold-shimmer" />

        {/* Winner Name Display */}
        <div className="px-6 py-7 text-center">
          <div
            className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: `${winner.color.bg}18`,
              color: "#153366",
            }}
          >
            <span
              className="h-3 w-3 rounded-full ring-2 ring-white shadow-sm"
              style={{ backgroundColor: winner.color.bg }}
            />
            <span>Universitas Muria Kudus</span>
          </div>

          <h2
            id="winner-modal-title"
            className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0D2246] break-words leading-tight"
            style={{ fontFamily: `var(${wheelFontCssVar}), sans-serif` }}
          >
            {winner.entry.text}
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            {autoRemoved
              ? "Pemenang telah otomatis dihapus dari daftar roda."
              : "Selamat! Pilih apakah pemenang tetap berada di roda atau dihapus."}
          </p>

          {/* Actions */}
          <div className="mt-7 flex flex-col-reverse sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-[#153366] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {autoRemoved ? "Selesai" : "Tutup (Tetap di Roda)"}
            </button>

            {!autoRemoved && (
              <button
                onClick={onRemoveWinner}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#2657A3] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#2657A3]/25 hover:bg-[#1B4485] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Trash2 className="h-4 w-4 text-[#F9BE2C]" />
                Hapus dari Roda
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
