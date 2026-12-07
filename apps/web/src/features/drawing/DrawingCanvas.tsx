'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Paintbrush, RotateCcw, Trash2 } from 'lucide-react';
import type { DrawPoint, DrawStroke } from '@zurta/shared';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

const PALETTE = [
  '#28243E', // Ink
  '#FF6B6B', // Coral
  '#FFD166', // Sunny
  '#06D6A0', // Mint
  '#5B8CFF', // Blue
  '#A78BFA', // Lavender
  '#F97316', // Orange
  '#EC4899', // Pink
  '#8B5E3C', // Brown
  '#FFFFFF', // White
];

const BRUSH_SIZES = [4, 8, 14, 24];

interface DrawingCanvasProps {
  strokes: DrawStroke[];
  canDraw: boolean;
  readOnlyPreview?: boolean;
  onStrokeComplete?: (stroke: DrawStroke) => void;
  onUndo?: () => void;
  onClear?: () => void;
}

function renderStrokes(ctx: CanvasRenderingContext2D, width: number, height: number, strokes: DrawStroke[]) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const scale = width / 800;

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.isEraser ? '#FFFFFF' : stroke.color;
    ctx.fillStyle = stroke.isEraser ? '#FFFFFF' : stroke.color;
    ctx.lineWidth = Math.max(1.5, stroke.width * scale);

    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function DrawingCanvas({
  strokes,
  canDraw,
  readOnlyPreview = false,
  onStrokeComplete,
  onUndo,
  onClear,
}: DrawingCanvasProps) {
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointsRef = useRef<DrawPoint[]>([]);
  const isDrawingRef = useRef(false);

  const [color, setColor] = useState<string>('#28243E');
  const [brushSize, setBrushSize] = useState<number>(8);
  const [isEraser, setIsEraser] = useState<boolean>(false);

  // Redraw whenever strokes or canvas dimensions update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderStrokes(ctx, canvas.width, canvas.height, strokes);
  }, [strokes]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): DrawPoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) };
  };

  const drawLiveSegment = (points: DrawPoint[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewStroke: DrawStroke = {
      id: 'preview',
      color,
      width: isEraser ? brushSize * 1.8 : brushSize,
      points,
      isEraser,
    };
    renderStrokes(ctx, canvas.width, canvas.height, [...strokes, previewStroke]);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || readOnlyPreview) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = getNormalizedPoint(e);
    isDrawingRef.current = true;
    activePointsRef.current = [point];
    drawLiveSegment(activePointsRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canDraw || readOnlyPreview) return;
    const point = getNormalizedPoint(e);
    const pts = activePointsRef.current;
    const last = pts[pts.length - 1];
    if (last) {
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      if (dx * dx + dy * dy < 0.000015) return;
    }
    if (pts.length >= 1500) return;
    pts.push(point);
    drawLiveSegment(pts);
  };

  const finalizeStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const points = activePointsRef.current;
    activePointsRef.current = [];
    if (points.length === 0) return;

    const stroke: DrawStroke = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      color,
      width: isEraser ? Math.min(48, Math.round(brushSize * 1.8)) : brushSize,
      points,
      isEraser,
    };
    onStrokeComplete?.(stroke);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className={`relative w-full overflow-hidden bg-white border border-[#EAE3D9] ${
          readOnlyPreview ? 'rounded-[14px]' : 'rounded-[20px]'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finalizeStroke}
          onPointerCancel={finalizeStroke}
          className={`block w-full aspect-[800/520] bg-white touch-none ${
            canDraw && !readOnlyPreview ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />
      </div>

      {canDraw && !readOnlyPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-white px-3 py-2.5 border border-[#EAE3D9]">
          {/* Color swatches */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PALETTE.map((swatch) => {
              const selected = !isEraser && color === swatch;
              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Color ${swatch}`}
                  onClick={() => {
                    setColor(swatch);
                    setIsEraser(false);
                  }}
                  className={`w-7 h-7 rounded-full transition cursor-pointer border ${
                    swatch === '#FFFFFF' ? 'border-[#EAE3D9]' : 'border-transparent'
                  } ${selected ? 'ring-2 ring-offset-2 ring-[#28243E] scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: swatch }}
                />
              );
            })}
          </div>

          {/* Brush sizes & actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-full bg-[#FFF8EE] px-2 py-1 border border-[#EAE3D9]">
              {BRUSH_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-label={`Brush size ${size}`}
                  onClick={() => setBrushSize(size)}
                  className={`flex items-center justify-center w-7 h-7 rounded-full transition cursor-pointer ${
                    brushSize === size ? 'bg-[#28243E] text-white' : 'hover:bg-[#EAE3D9]/50'
                  }`}
                >
                  <span
                    className="rounded-full bg-current"
                    style={{
                      width: Math.max(4, Math.min(16, size * 0.7)),
                      height: Math.max(4, Math.min(16, size * 0.7)),
                    }}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsEraser(false)}
              title={t.brush}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                !isEraser
                  ? 'bg-[#A78BFA] text-white'
                  : 'bg-[#FFF8EE] text-[#28243E] border border-[#EAE3D9]'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.brush}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEraser(true)}
              title={t.eraser}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                isEraser
                  ? 'bg-[#28243E] text-white'
                  : 'bg-[#FFF8EE] text-[#28243E] border border-[#EAE3D9]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.eraser}</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              title={t.undo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FFF8EE] text-[#28243E] border border-[#EAE3D9] hover:bg-[#EAE3D9]/40 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.undo}</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              title={t.clear}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FF6B6B]/10 text-[#FF6B6B] hover:bg-[#FF6B6B]/20 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.clear}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
