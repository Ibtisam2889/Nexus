import React, { useRef, useEffect } from 'react';

type Props = {
  onSave: (dataUrl: string) => void;
  onClear?: () => void;
};

export const SignaturePad: React.FC<Props> = ({ onSave, onClear }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';

    const start = (e: PointerEvent) => {
      drawing.current = true;
      ctx.beginPath();
      const rect = canvas.getBoundingClientRect();
      ctx.moveTo((e.clientX - rect.left), (e.clientY - rect.top));
    };

    const move = (e: PointerEvent) => {
      if (!drawing.current) return;
      const rect = canvas.getBoundingClientRect();
      ctx.lineTo((e.clientX - rect.left), (e.clientY - rect.top));
      ctx.stroke();
    };

    const end = () => {
      drawing.current = false;
    };

    canvas.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);

    return () => {
      canvas.removeEventListener('pointerdown', start);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
    };
  }, []);

  const handleClear = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (onClear) onClear();
  };

  const handleSave = () => {
    const canvas = canvasRef.current!;
    // export as PNG; use client-size toDataURL by creating temp canvas
    const tmp = document.createElement('canvas');
    const rect = canvas.getBoundingClientRect();
    tmp.width = rect.width;
    tmp.height = rect.height;
    const tctx = tmp.getContext('2d')!;
    tctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
    const dataUrl = tmp.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div className="space-y-3">
      <div className="border rounded-md overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-48 bg-white touch-none"></canvas>
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-1 bg-gray-100 rounded-md" onClick={handleClear}>Clear</button>
        <button className="px-3 py-1 bg-primary-600 text-white rounded-md" onClick={handleSave}>Save Signature</button>
      </div>
    </div>
  );
};

export default SignaturePad;
