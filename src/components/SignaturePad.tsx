import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Type } from 'lucide-react';
import type { Language } from '../types';

interface SignaturePadProps {
  lang: Language;
  signerName: string;
  onChange: (dataUrl: string) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ lang, signerName, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'draw' | 'type'>('draw');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    if (mode === 'type') {
      onChange(signerName.trim() ? `typed:${signerName.trim()}` : '');
    } else if (!hasStroke) {
      onChange('');
    }
  }, [mode, signerName, hasStroke, onChange]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
      onChange(canvasRef.current.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    onChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'Çizerek İmzala' : 'Draw Signature'}
          </button>
          <button
            type="button"
            onClick={() => setMode('type')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              mode === 'type' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'Yazarak İmzala' : 'Typed Signature'}
          </button>
        </div>

        {mode === 'draw' && (
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Eraser className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'Temizle' : 'Clear'}
          </button>
        )}
      </div>

      {mode === 'draw' ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
          <canvas
            ref={canvasRef}
            width={640}
            height={170}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="h-36 w-full touch-none cursor-crosshair"
          />
          {!hasStroke && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
              {lang === 'tr' ? 'İmzanızı buraya çizin' : 'Sign inside this box'}
            </div>
          )}
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6">
          <span
            className="text-3xl italic tracking-wide text-slate-900"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {signerName.trim() || (lang === 'tr' ? 'Adınız Soyadınız' : 'Your Full Name')}
          </span>
        </div>
      )}
    </div>
  );
};
