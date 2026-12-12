import React, { useState, useRef, useEffect } from 'react';
import { X, PenTool, Type, Upload, Trash2, Check, Sparkles } from 'lucide-react';

const SIGNATURE_FONTS = [
  { id: 'kalam', label: 'Script Flow', css: "'Kalam', cursive" },
  { id: 'patrick', label: 'Neat Pen', css: "'Patrick Hand', cursive" },
  { id: 'serif', label: 'Executive Serif', css: "Georgia, 'Times New Roman', serif" },
];

const INK_COLORS = [
  { label: 'Classic Black', hex: '#111827' },
  { label: 'Royal Blue', hex: '#1D4ED8' },
  { label: 'Professor Burgundy', hex: '#861820' },
];

export default function SignatureModal({
  isOpen,
  onClose,
  onApplySignature,
  savedSignatures = [],
  onDeleteSavedSignature,
}) {
  const [mode, setMode] = useState('draw'); // 'draw' | 'type' | 'upload'
  const [inkColor, setInkColor] = useState('#111827');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [typedText, setTypedText] = useState('');
  const [typedFont, setTypedFont] = useState(SIGNATURE_FONTS[0]);
  const [uploadedDataUrl, setUploadedDataUrl] = useState('');
  const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
  const [hasDrawn, setHasDrawn] = useState(false);

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const uploadInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setHasDrawn(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getPointerPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    isDrawingRef.current = true;
    setHasDrawn(true);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  // Crop transparent canvas tightly to signature ink bounding box
  const trimCanvasDataUrl = (sourceCanvas) => {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const ctx = sourceCanvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = 0, maxY = 0;
    let found = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const alpha = imgData[(y * w + x) * 4 + 3];
        if (alpha > 10) {
          found = true;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return null;

    const pad = 12;
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(w - cx, maxX - minX + pad * 2);
    const ch = Math.min(h - cy, maxY - minY + pad * 2);
    const trimmed = document.createElement('canvas');
    trimmed.width = cw;
    trimmed.height = ch;
    trimmed.getContext('2d').drawImage(sourceCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
    return { dataUrl: trimmed.toDataURL('image/png'), aspectRatio: cw / ch };
  };

  const handleUploadImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 700;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        if (removeWhiteBg) {
          const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = id.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 218 && d[i + 1] > 218 && d[i + 2] > 218) {
              d[i + 3] = 0;
            }
          }
          ctx.putImageData(id, 0, 0);
        }
        setUploadedDataUrl(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = () => {
    if (mode === 'draw') {
      if (!hasDrawn || !canvasRef.current) return;
      const res = trimCanvasDataUrl(canvasRef.current);
      if (res) {
        onApplySignature(res);
        onClose();
      }
      return;
    }

    if (mode === 'type') {
      if (!typedText.trim()) return;
      const c = document.createElement('canvas');
      c.width = 760;
      c.height = 200;
      const ctx = c.getContext('2d');
      ctx.font = `italic 700 84px ${typedFont.css}`;
      ctx.fillStyle = inkColor;
      ctx.textBaseline = 'middle';
      ctx.fillText(typedText.trim(), 24, 100);
      const res = trimCanvasDataUrl(c);
      if (res) {
        onApplySignature(res);
        onClose();
      }
      return;
    }

    if (mode === 'upload' && uploadedDataUrl) {
      const img = new Image();
      img.onload = () => {
        onApplySignature({
          dataUrl: uploadedDataUrl,
          aspectRatio: (img.width || 2) / (img.height || 1),
        });
        onClose();
      };
      img.src = uploadedDataUrl;
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 10005,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          border: '1.5px solid #E8E2D5',
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #E8E2D5',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1F2421' }}>
              Create & Insert Signature
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: '#64748B' }}>
              Draw, type, or upload a signature. Saved locally for quick reuse.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              border: '1px solid #E8E2D5',
              backgroundColor: '#FAF7F2',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Saved Signatures Bar */}
        {savedSignatures.length > 0 && (
          <div style={{ padding: '12px 20px 0' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase' }}>
              Saved Signatures (Click to Insert)
            </div>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              {savedSignatures.map((sig, i) => (
                <div
                  key={sig.id || i}
                  style={{
                    position: 'relative',
                    border: '1.5px solid #E8E2D5',
                    borderRadius: '10px',
                    padding: '6px 24px 6px 8px',
                    backgroundColor: '#FAF7F2',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                  onClick={() => {
                    onApplySignature(sig);
                    onClose();
                  }}
                >
                  <img src={sig.dataUrl} alt="Saved signature" style={{ height: '34px', width: 'auto', objectFit: 'contain' }} />
                  {onDeleteSavedSignature && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSavedSignature(sig.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        border: 'none',
                        background: 'transparent',
                        color: '#DC2626',
                        cursor: 'pointer',
                        padding: '2px',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mode Switcher */}
        <div style={{ padding: '14px 20px', display: 'flex', gap: '8px' }}>
          {[
            { id: 'draw', label: 'Draw Signature', icon: PenTool },
            { id: 'type', label: 'Type Signature', icon: Type },
            { id: 'upload', label: 'Upload Image', icon: Upload },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid #861820' : '1px solid #E8E2D5',
                  backgroundColor: active ? '#861820' : '#FAF7F2',
                  color: active ? '#FFFFFF' : '#44403C',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Ink Color Selector (for Draw & Type) */}
        {mode !== 'upload' && (
          <div style={{ padding: '0 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5A5248' }}>Ink Color:</span>
              {INK_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setInkColor(c.hex)}
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: c.hex,
                    border: inkColor === c.hex ? '2.5px solid #FFB800' : '2px solid #FFFFFF',
                    boxShadow: '0 0 0 1px #CBD5E1',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
            {mode === 'draw' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5A5248' }}>Pen Size:</span>
                <input
                  type="range"
                  min={2}
                  max={6}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                />
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div style={{ padding: '0 20px 18px' }}>
          {mode === 'draw' && (
            <div>
              <div
                style={{
                  border: '2px dashed #D5CEBF',
                  borderRadius: '14px',
                  backgroundColor: '#FFFCF7',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <canvas
                  ref={canvasRef}
                  width={540}
                  height={200}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{
                    width: '100%',
                    height: '185px',
                    touchAction: 'none',
                    cursor: 'crosshair',
                    display: 'block',
                  }}
                />
                {!hasDrawn && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                      color: '#A8A29E',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    Sign cleanly with mouse, trackpad, or finger here
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={clearCanvas}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#861820',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Clear Pad
                </button>
              </div>
            </div>
          )}

          {mode === 'type' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                placeholder="Type your full name or initials..."
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #D5CEBF',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  outline: 'none',
                }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {SIGNATURE_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTypedFont(f)}
                    style={{
                      padding: '12px 8px',
                      borderRadius: '10px',
                      border: typedFont.id === f.id ? '2px solid #861820' : '1px solid #E8E2D5',
                      backgroundColor: typedFont.id === f.id ? '#FDF2F2' : '#FAF7F2',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontFamily: f.css, fontSize: '1.35rem', color: inkColor, fontWeight: 700 }}>
                      {typedText.trim() || 'Signature'}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '4px', fontWeight: 700 }}>
                      {f.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'upload' && (
            <div>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleUploadImage(e.target.files?.[0])}
              />
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#44403C',
                  marginBottom: '10px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={removeWhiteBg}
                  onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                />
                <Sparkles size={14} color="#D6A13D" />
                Automatically remove white paper background
              </label>

              <div
                onClick={() => uploadInputRef.current?.click()}
                style={{
                  border: '2px dashed #D5CEBF',
                  borderRadius: '14px',
                  padding: '28px 16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: '#FAF7F2',
                }}
              >
                {uploadedDataUrl ? (
                  <img
                    src={uploadedDataUrl}
                    alt="Uploaded signature"
                    style={{ maxHeight: '130px', margin: '0 auto', objectFit: 'contain' }}
                  />
                ) : (
                  <div style={{ color: '#64748B', fontSize: '0.84rem', fontWeight: 600 }}>
                    <Upload size={26} color="#861820" style={{ margin: '0 auto 8px' }} />
                    Click to select a signature image (PNG or JPG)
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            padding: '12px 20px',
            borderTop: '1px solid #E8E2D5',
            backgroundColor: '#FAF7F2',
            borderBottomLeftRadius: '20px',
            borderBottomRightRadius: '20px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: '1px solid #D5CEBF',
              backgroundColor: '#FFFFFF',
              color: '#44403C',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={
              (mode === 'draw' && !hasDrawn) ||
              (mode === 'type' && !typedText.trim()) ||
              (mode === 'upload' && !uploadedDataUrl)
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#861820',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: 'pointer',
              opacity:
                (mode === 'draw' && !hasDrawn) ||
                (mode === 'type' && !typedText.trim()) ||
                (mode === 'upload' && !uploadedDataUrl)
                  ? 0.5
                  : 1,
            }}
          >
            <Check size={15} />
            Insert Signature
          </button>
        </div>
      </div>
    </div>
  );
}
