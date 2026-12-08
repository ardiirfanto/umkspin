"use client";

import React, {
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
  useState,
  useCallback,
} from "react";
import {
  WheelTheme,
  WheelSliceColor,
  getWheelFontById,
  WheelFontOption,
} from "@/lib/umk-themes";
import { WheelTextScale } from "@/lib/storage";
import { soundEngine } from "@/lib/sound";

export interface ActiveEntry {
  id: string;
  text: string;
  weight: number;
}

export interface SpinResult {
  entry: ActiveEntry;
  color: WheelSliceColor;
  chancePercent: number;
}

export interface SpinnerWheelHandle {
  spin: () => void;
}

interface SpinnerWheelProps {
  entries: ActiveEntry[];
  theme: WheelTheme;
  wheelFontId: WheelFontOption["id"];
  textScale: WheelTextScale;
  proportionalSlices: boolean;
  spinDurationSec: number;
  soundEnabled: boolean;
  idleSpin: boolean;
  isSpinning: boolean;
  stageMode: boolean;
  onSpinStart: () => void;
  onSpinEnd: (result: SpinResult) => void;
}

interface SliceGeometry {
  entry: ActiveEntry;
  index: number;
  start: number;
  end: number;
  span: number;
}

const TWO_PI = Math.PI * 2;

const TEXT_SCALE_MULTIPLIER: Record<WheelTextScale, number> = {
  normal: 1.0,
  large: 1.24,
  xlarge: 1.44,
};

export function getSliceColor(
  index: number,
  total: number,
  palette: WheelSliceColor[]
): WheelSliceColor {
  if (palette.length === 0) {
    return { bg: "#2657A3", text: "#FFFFFF" };
  }
  if (
    total > 2 &&
    index === total - 1 &&
    palette.length > 2 &&
    index % palette.length === 0
  ) {
    return palette[1];
  }
  return palette[index % palette.length];
}

function getCryptoRandomFloat(): number {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] / (0xffffffff + 1);
  }
  return Math.random();
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function computeSliceGeometries(
  entries: ActiveEntry[],
  proportional: boolean
): SliceGeometry[] {
  const count = entries.length;
  if (count === 0) return [];

  const totalWeight = entries.reduce((sum, e) => sum + Math.max(0, e.weight), 0);
  const useProportional = proportional && totalWeight > 0;

  let cursor = 0;
  return entries.map((entry, index) => {
    const span = useProportional
      ? (Math.max(0, entry.weight) / totalWeight) * TWO_PI
      : TWO_PI / count;
    const start = cursor;
    const end = cursor + span;
    cursor = end;
    return { entry, index, start, end, span };
  });
}

function truncateLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(trimmed + "…").width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed.trimEnd() + "…";
}

function resolveCanvasFontFamily(cssVar: string): string {
  if (typeof window === "undefined") {
    return `"Plus Jakarta Sans", system-ui, sans-serif`;
  }
  const resolved = getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar)
    .trim();
  if (resolved) {
    return `${resolved}, "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  return `"Plus Jakarta Sans", system-ui, sans-serif`;
}

export const SpinnerWheel = forwardRef<SpinnerWheelHandle, SpinnerWheelProps>(
  function SpinnerWheel(
    {
      entries,
      theme,
      wheelFontId,
      textScale,
      proportionalSlices,
      spinDurationSec,
      soundEnabled,
      idleSpin,
      isSpinning,
      stageMode,
      onSpinStart,
      onSpinEnd,
    },
    ref
  ) {
    const slotRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const logoImgRef = useRef<HTMLImageElement | null>(null);
    const [logoLoaded, setLogoLoaded] = useState(false);
    const [fontsReady, setFontsReady] = useState(false);
    const [wheelPx, setWheelPx] = useState<number>(480);
    const [currentPointerLabel, setCurrentPointerLabel] = useState<string>("");

    // Mutable animation state inside refs for smooth 60–120fps rendering
    const rotationRef = useRef<number>(0);
    const spinningRef = useRef<boolean>(false);
    const spinStartTimeRef = useRef<number>(0);
    const spinStartRotationRef = useRef<number>(0);
    const spinTargetRotationRef = useRef<number>(0);
    const spinDurationMsRef = useRef<number>(spinDurationSec * 1000);
    const plannedWinnerRef = useRef<SpinResult | null>(null);
    const lastSliceIdxRef = useRef<number>(-1);
    const flapperAngleRef = useRef<number>(0);
    const flapperVelRef = useRef<number>(0);
    const lastFrameTimeRef = useRef<number>(0);
    const hasSpunOnceRef = useRef<boolean>(false);
    const sizeRef = useRef<number>(520);

    // Keep latest props available in RAF loop
    const entriesRef = useRef(entries);
    entriesRef.current = entries;
    const themeRef = useRef(theme);
    themeRef.current = theme;
    const wheelFontIdRef = useRef(wheelFontId);
    wheelFontIdRef.current = wheelFontId;
    const textScaleRef = useRef(textScale);
    textScaleRef.current = textScale;
    const proportionalRef = useRef(proportionalSlices);
    proportionalRef.current = proportionalSlices;
    const soundEnabledRef = useRef(soundEnabled);
    soundEnabledRef.current = soundEnabled;
    const idleSpinRef = useRef(idleSpin);
    idleSpinRef.current = idleSpin;
    const stageModeRef = useRef(stageMode);
    stageModeRef.current = stageMode;
    const onSpinEndRef = useRef(onSpinEnd);
    onSpinEndRef.current = onSpinEnd;

    // Load UMK center logo
    useEffect(() => {
      const img = new Image();
      img.src = "/umk/lambang-umk.png";
      img.onload = () => {
        logoImgRef.current = img;
        setLogoLoaded(true);
      };
    }, []);

    // Wait for Google Fonts so canvas immediately renders with chosen display font
    useEffect(() => {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(() => setFontsReady(true));
      }
    }, []);

    // Measure responsive available slot size so wheel NEVER overflows fullscreen viewport
    useEffect(() => {
      const el = slotRef.current;
      if (!el) return;

      const updateSize = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) return;
        const available = stageMode
          ? Math.min(rect.width, rect.height)
          : Math.min(rect.width, Math.min(window.innerHeight * 0.62, 540));
        const nextSize = Math.max(220, Math.floor(available));
        sizeRef.current = nextSize;
        setWheelPx(nextSize);
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      window.addEventListener("resize", updateSize);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", updateSize);
      };
    }, [stageMode]);

    const findSliceAtPointer = useCallback(
      (rot: number, slices: SliceGeometry[]): SliceGeometry | null => {
        if (slices.length === 0) return null;
        const localAngle = ((-rot % TWO_PI) + TWO_PI) % TWO_PI;
        for (let i = 0; i < slices.length; i++) {
          const s = slices[i];
          if (s.span > 0 && localAngle >= s.start && localAngle < s.end) {
            return s;
          }
        }
        return slices.find((s) => s.span > 0) ?? slices[0];
      },
      []
    );

    const triggerSpin = useCallback(() => {
      const currentEntries = entriesRef.current;
      if (spinningRef.current || currentEntries.length === 0) return;

      const slices = computeSliceGeometries(
        currentEntries,
        proportionalRef.current
      );
      const totalWeight = currentEntries.reduce(
        (sum, e) => sum + Math.max(0, e.weight),
        0
      );

      // Cryptographically fair weighted random selection
      let winnerIdx = 0;
      if (totalWeight > 0) {
        const target = getCryptoRandomFloat() * totalWeight;
        let cumulative = 0;
        let picked = -1;
        for (let i = 0; i < currentEntries.length; i++) {
          const w = Math.max(0, currentEntries[i].weight);
          cumulative += w;
          if (w > 0 && target < cumulative) {
            picked = i;
            break;
          }
        }
        if (picked === -1) {
          // Floating-point edge fallback: pick last positive-weight item
          for (let i = currentEntries.length - 1; i >= 0; i--) {
            if (currentEntries[i].weight > 0) {
              picked = i;
              break;
            }
          }
        }
        winnerIdx = Math.max(0, picked);
      } else {
        winnerIdx = Math.floor(getCryptoRandomFloat() * currentEntries.length);
      }

      const winnerSlice = slices[winnerIdx];
      const safeMargin = 0.16 + getCryptoRandomFloat() * 0.68;
      const targetLocalAngle =
        winnerSlice.start + safeMargin * winnerSlice.span;

      // Target rotation so pointer at angle 0 lands at targetLocalAngle
      const currentRot = rotationRef.current;
      const currentMod = ((currentRot % TWO_PI) + TWO_PI) % TWO_PI;
      const desiredMod = ((-targetLocalAngle % TWO_PI) + TWO_PI) % TWO_PI;
      let deltaMod = desiredMod - currentMod;
      if (deltaMod <= 0) deltaMod += TWO_PI;

      const baseFullSpins = Math.max(
        4,
        Math.round(spinDurationSec * 1.45) +
          Math.floor(getCryptoRandomFloat() * 2)
      );
      const totalDelta = baseFullSpins * TWO_PI + deltaMod;

      const winnerColor = getSliceColor(
        winnerIdx,
        currentEntries.length,
        themeRef.current.slices
      );

      const chancePercent =
        totalWeight > 0
          ? (Math.max(0, currentEntries[winnerIdx].weight) / totalWeight) * 100
          : 100 / currentEntries.length;

      plannedWinnerRef.current = {
        entry: currentEntries[winnerIdx],
        color: winnerColor,
        chancePercent,
      };
      spinStartRotationRef.current = currentRot;
      spinTargetRotationRef.current = currentRot + totalDelta;
      spinDurationMsRef.current = Math.max(1500, spinDurationSec * 1000);
      spinStartTimeRef.current = performance.now();
      spinningRef.current = true;
      hasSpunOnceRef.current = true;

      onSpinStart();
    }, [onSpinStart, spinDurationSec]);

    useImperativeHandle(
      ref,
      () => ({
        spin: triggerSpin,
      }),
      [triggerSpin]
    );

    // Main canvas draw & animation loop
    useEffect(() => {
      let rafId = 0;

      const draw = (now: number) => {
        const canvas = canvasRef.current;
        if (!canvas) {
          rafId = requestAnimationFrame(draw);
          return;
        }

        const dt = lastFrameTimeRef.current
          ? Math.min(0.05, (now - lastFrameTimeRef.current) / 1000)
          : 0.016;
        lastFrameTimeRef.current = now;

        const currentEntries = entriesRef.current;
        const count = currentEntries.length;
        const currentTheme = themeRef.current;
        const slices = computeSliceGeometries(
          currentEntries,
          proportionalRef.current
        );

        // 1. Update rotation physics
        let angularVelocity = 0;
        if (spinningRef.current) {
          const elapsed = now - spinStartTimeRef.current;
          const progress = Math.min(1, elapsed / spinDurationMsRef.current);
          const eased = easeOutQuint(progress);
          const prevRot = rotationRef.current;
          const nextRot =
            spinStartRotationRef.current +
            (spinTargetRotationRef.current - spinStartRotationRef.current) *
              eased;
          rotationRef.current = nextRot;
          angularVelocity = dt > 0 ? (nextRot - prevRot) / dt : 0;

          const activeSlice = findSliceAtPointer(nextRot, slices);
          if (activeSlice && activeSlice.index !== lastSliceIdxRef.current) {
            if (lastSliceIdxRef.current !== -1) {
              const speedNorm = Math.min(1, angularVelocity / 18);
              flapperAngleRef.current = -(0.28 + speedNorm * 0.28);
              flapperVelRef.current = 0;
              if (soundEnabledRef.current) {
                soundEngine.playTick(speedNorm);
              }
            }
            lastSliceIdxRef.current = activeSlice.index;
            setCurrentPointerLabel(activeSlice.entry.text);
          }

          if (progress >= 1) {
            spinningRef.current = false;
            rotationRef.current = spinTargetRotationRef.current;
            const result = plannedWinnerRef.current;
            if (result) {
              setCurrentPointerLabel(result.entry.text);
              if (soundEnabledRef.current) {
                soundEngine.playWinFanfare();
              }
              onSpinEndRef.current(result);
            }
          }
        } else if (idleSpinRef.current && !hasSpunOnceRef.current && count > 0) {
          rotationRef.current += 0.14 * dt;
        }

        // 2. Spring physics for flapper recovery
        const springK = 190;
        const damping = 16;
        const acc =
          -springK * flapperAngleRef.current - damping * flapperVelRef.current;
        flapperVelRef.current += acc * dt;
        flapperAngleRef.current += flapperVelRef.current * dt;
        if (
          Math.abs(flapperAngleRef.current) < 0.002 &&
          Math.abs(flapperVelRef.current) < 0.002
        ) {
          flapperAngleRef.current = 0;
          flapperVelRef.current = 0;
        }

        // 3. Configure High-DPI canvas
        const cssSize = sizeRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const pixelSize = Math.round(cssSize * dpr);
        if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
          canvas.width = pixelSize;
          canvas.height = pixelSize;
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          rafId = requestAnimationFrame(draw);
          return;
        }

        const fontOption = getWheelFontById(wheelFontIdRef.current);
        const canvasFontFamily = resolveCanvasFontFamily(fontOption.cssVar);
        const scaleMult = TEXT_SCALE_MULTIPLIER[textScaleRef.current] ?? 1.24;

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, cssSize, cssSize);

        const cx = cssSize / 2;
        const cy = cssSize / 2;
        const outerRadius = cssSize * 0.458;
        const rimThickness = Math.max(12, cssSize * 0.03);
        const wheelRadius = outerRadius - rimThickness;
        const hubRadius = Math.max(32, wheelRadius * 0.185);

        // 4. Ambient drop shadow under wheel
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy + 4, outerRadius, 0, TWO_PI);
        ctx.shadowColor = stageModeRef.current
          ? "rgba(0, 0, 0, 0.55)"
          : "rgba(13, 34, 70, 0.24)";
        ctx.shadowBlur = stageModeRef.current ? 38 : 26;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = currentTheme.rimOuter;
        ctx.fill();
        ctx.restore();

        // 5. Outer UMK Navy + Gold Bezel Rim
        const rimGrad = ctx.createLinearGradient(
          cx - outerRadius,
          cy - outerRadius,
          cx + outerRadius,
          cy + outerRadius
        );
        rimGrad.addColorStop(0, currentTheme.rimOuter);
        rimGrad.addColorStop(0.5, "#2657A3");
        rimGrad.addColorStop(1, currentTheme.rimOuter);

        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius, 0, TWO_PI);
        ctx.fillStyle = rimGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius - 1.5, 0, TWO_PI);
        ctx.strokeStyle = currentTheme.rimInner;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius + 2.5, 0, TWO_PI);
        ctx.strokeStyle = currentTheme.rimInner;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Decorative marquee lights along the bezel
        const bulbCount = 24;
        const bulbRadius = Math.max(2.5, rimThickness * 0.2);
        const bulbOrbit = wheelRadius + rimThickness * 0.54;
        const blinkPhase = Math.floor(
          now / (spinningRef.current ? 120 : 520)
        );
        for (let b = 0; b < bulbCount; b++) {
          const angle = (b / bulbCount) * TWO_PI;
          const bx = cx + Math.cos(angle) * bulbOrbit;
          const by = cy + Math.sin(angle) * bulbOrbit;
          const isLit = (b + blinkPhase) % 2 === 0;

          ctx.beginPath();
          ctx.arc(bx, by, bulbRadius, 0, TWO_PI);
          ctx.fillStyle = isLit ? "#F9BE2C" : "rgba(255, 255, 255, 0.35)";
          if (isLit) {
            ctx.shadowColor = "#F9BE2C";
            ctx.shadowBlur = 7;
          } else {
            ctx.shadowBlur = 0;
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // 6. Draw Wheel Slices
        if (count === 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, wheelRadius, 0, TWO_PI);
          ctx.fillStyle = "#E6EEF9";
          ctx.fill();

          ctx.fillStyle = "#153366";
          ctx.font = `${fontOption.weight} ${Math.max(16, cssSize * 0.036)}px ${canvasFontFamily}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("Tambahkan peserta di panel kanan", cx, cy + hubRadius + 40);
        } else {
          const rot = rotationRef.current;

          for (let i = 0; i < slices.length; i++) {
            const slice = slices[i];
            if (slice.span <= 0.0001) continue;

            const startAngle = rot + slice.start;
            const endAngle = rot + slice.end;
            const sliceColor = getSliceColor(i, count, currentTheme.slices);

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, wheelRadius, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = sliceColor.bg;
            ctx.fill();

            ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
            ctx.lineWidth = count > 40 ? 0.9 : 1.8;
            ctx.stroke();

            // Draw large, expressive slice text
            if (slice.span >= 0.045) {
              const midAngle = startAngle + slice.span / 2;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(midAngle);

              const textOuterPadding =
                wheelRadius - Math.max(14, wheelRadius * 0.065);
              const maxTextWidth = Math.max(
                48,
                textOuterPadding - (hubRadius + 14)
              );

              // Generous bold sizing scaled by slice arc and user textScale
              const chordAtMid = wheelRadius * 0.62 * slice.span;
              const maxByArc = Math.min(44, chordAtMid * 0.58 * scaleMult);
              const maxByRadius = wheelRadius * 0.132 * scaleMult;
              let fontSize = Math.max(
                11,
                Math.min(42 * scaleMult, maxByRadius, maxByArc)
              );

              // Auto-fit font size down smoothly for longer labels before truncating
              const minReadableFont = Math.max(10.5, fontSize * 0.58);
              ctx.font = `${fontOption.weight} ${fontSize}px ${canvasFontFamily}`;
              while (
                ctx.measureText(slice.entry.text).width > maxTextWidth &&
                fontSize > minReadableFont
              ) {
                fontSize -= 1;
                ctx.font = `${fontOption.weight} ${fontSize}px ${canvasFontFamily}`;
              }

              const label = truncateLabel(ctx, slice.entry.text, maxTextWidth);

              ctx.textAlign = "right";
              ctx.textBaseline = "middle";
              ctx.lineJoin = "round";

              // Crisp outline + soft shadow for stage-grade legibility
              const isLightText =
                sliceColor.text.toUpperCase() === "#FFFFFF" ||
                sliceColor.text.toUpperCase() === "#F9BE2C";

              ctx.lineWidth = Math.max(2.2, fontSize * 0.11);
              ctx.strokeStyle = isLightText
                ? "rgba(10, 26, 56, 0.42)"
                : "rgba(255, 255, 255, 0.55)";
              ctx.strokeText(label, textOuterPadding, 0);

              if (isLightText) {
                ctx.shadowColor = "rgba(8, 22, 48, 0.38)";
                ctx.shadowBlur = 4;
                ctx.shadowOffsetY = 1.5;
              }
              ctx.fillStyle = sliceColor.text;
              ctx.fillText(label, textOuterPadding, 0);
              ctx.restore();
            }
          }

          // Subtle glossy overlay
          const gloss = ctx.createRadialGradient(
            cx - wheelRadius * 0.25,
            cy - wheelRadius * 0.25,
            hubRadius,
            cx,
            cy,
            wheelRadius
          );
          gloss.addColorStop(0, "rgba(255, 255, 255, 0.14)");
          gloss.addColorStop(0.55, "rgba(255, 255, 255, 0)");
          gloss.addColorStop(1, "rgba(13, 34, 70, 0.14)");
          ctx.beginPath();
          ctx.arc(cx, cy, wheelRadius, 0, TWO_PI);
          ctx.fillStyle = gloss;
          ctx.fill();

          // Rim boundary pegs aligned with slice boundaries
          const pegRadius = count > 36 ? 2.4 : 3.6;
          const visibleSlices = slices.filter((s) => s.span > 0.0001);
          const pegList =
            visibleSlices.length <= 60
              ? visibleSlices.map((s) => rot + s.start)
              : Array.from({ length: 60 }, (_, idx) => rot + (idx / 60) * TWO_PI);

          for (let p = 0; p < pegList.length; p++) {
            const pAngle = pegList[p];
            const px = cx + Math.cos(pAngle) * (wheelRadius - 4);
            const py = cy + Math.sin(pAngle) * (wheelRadius - 4);

            ctx.beginPath();
            ctx.arc(px, py, pegRadius, 0, TWO_PI);
            ctx.fillStyle = currentTheme.pegColor;
            ctx.strokeStyle = "rgba(13, 34, 70, 0.55)";
            ctx.lineWidth = 1;
            ctx.fill();
            ctx.stroke();
          }
        }

        // 7. Center UMK Medallion Hub
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, hubRadius + 5, 0, TWO_PI);
        ctx.shadowColor = "rgba(13, 34, 70, 0.35)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = "#F9BE2C";
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, cy, hubRadius, 0, TWO_PI);
        const hubGrad = ctx.createRadialGradient(
          cx - hubRadius * 0.25,
          cy - hubRadius * 0.25,
          2,
          cx,
          cy,
          hubRadius
        );
        hubGrad.addColorStop(0, "#FFFFFF");
        hubGrad.addColorStop(1, "#EEF3FB");
        ctx.fillStyle = hubGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, hubRadius, 0, TWO_PI);
        ctx.strokeStyle = "#2657A3";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const logoImg = logoImgRef.current;
        if (logoImg) {
          const maxLogoH = hubRadius * 1.4;
          const aspect = logoImg.width / logoImg.height;
          const drawH = maxLogoH;
          const drawW = drawH * aspect;
          ctx.drawImage(logoImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        } else {
          ctx.fillStyle = "#2657A3";
          ctx.font = `800 ${Math.round(hubRadius * 0.42)}px ${canvasFontFamily}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("UMK", cx, cy);
        }

        // 8. Animated Spring Flapper / Pointer at 3 o'clock
        const pointerAnchorX = cx + outerRadius + 8;
        const pointerAnchorY = cy;
        const pointerLen = Math.max(30, cssSize * 0.088);
        const pointerHalfH = Math.max(11, cssSize * 0.028);

        ctx.save();
        ctx.translate(pointerAnchorX, pointerAnchorY);
        ctx.rotate(flapperAngleRef.current);

        ctx.shadowColor = "rgba(13, 34, 70, 0.4)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;

        ctx.beginPath();
        ctx.moveTo(-pointerLen, 0);
        ctx.lineTo(4, -pointerHalfH);
        ctx.quadraticCurveTo(14, 0, 4, pointerHalfH);
        ctx.closePath();

        ctx.fillStyle = currentTheme.pointerFill;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = currentTheme.pointerStroke;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, pointerHalfH * 0.34), 0, TWO_PI);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#0D2246";
        ctx.lineWidth = 1.8;
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        ctx.restore();

        rafId = requestAnimationFrame(draw);
      };

      rafId = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(rafId);
    }, [findSliceAtPointer, logoLoaded, fontsReady]);

    return (
      <div
        className={`relative flex flex-col items-center justify-center w-full select-none ${
          stageMode ? "flex-1 min-h-0 overflow-hidden" : ""
        }`}
      >
        {/* Live Ticker Pill showing current slice under pointer during spin */}
        <div
          className={`flex items-center justify-center transition-all duration-300 z-10 ${
            stageMode
              ? "absolute top-1 left-1/2 -translate-x-1/2"
              : "mb-2 h-9"
          } ${
            isSpinning && currentPointerLabel
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-1 pointer-events-none"
          }`}
          aria-live="polite"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0D2246]/92 border border-[#F9BE2C]/80 px-4 py-1.5 text-sm sm:text-base font-bold text-[#F9BE2C] shadow-lg backdrop-blur-sm max-w-[340px]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F9BE2C] animate-ping" />
            <span className="truncate">{currentPointerLabel}</span>
          </div>
        </div>

        {/* Measured Slot Container */}
        <div
          ref={slotRef}
          className={`w-full flex items-center justify-center ${
            stageMode ? "flex-1 min-h-0 h-full overflow-hidden" : ""
          }`}
        >
          <div
            onClick={triggerSpin}
            role="button"
            tabIndex={0}
            aria-label="Putar Roda Undian Universitas Muria Kudus"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerSpin();
              }
            }}
            style={{ width: wheelPx, height: wheelPx }}
            className={`relative group flex items-center justify-center shrink-0 transition-transform duration-300 ${
              entries.length > 0 && !isSpinning
                ? "cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                : "cursor-default"
            }`}
          >
            <canvas ref={canvasRef} className="w-full h-full block" />

            {!isSpinning && entries.length > 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="mt-[25%] rounded-full bg-[#0D2246]/90 px-3.5 py-1 text-[11px] font-bold tracking-wider uppercase text-[#F9BE2C] border border-[#F9BE2C]/60 shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Klik untuk Putar
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);
