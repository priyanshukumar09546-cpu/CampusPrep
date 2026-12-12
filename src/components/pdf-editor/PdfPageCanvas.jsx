import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, X, Check } from 'lucide-react';
import { extractPageTextRuns, extractPageFormWidgets } from '../../utils/pdfEditorEngine';

function getFontCss(family = 'Helvetica') {
  if (family === 'TimesRoman') return "Georgia, 'Times New Roman', serif";
  if (family === 'Courier') return "'Courier New', monospace";
  return "'Plus Jakarta Sans', Helvetica, Arial, sans-serif";
}

export default function PdfPageCanvas({
  page,
  pageIndex,
  zoom,
  sourceDocsMap,
  activeTool,
  toolDefaults,
  annotations,
  textPatches,
  selectedAnnId,
  onSelectAnn,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onSaveTextPatch,
  formValues,
  onFormValueChange,
  onPageVisible,
  watermarkConfig,
  pageNumbersConfig,
  totalPages,
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);

  const [isVisible, setIsVisible] = useState(pageIndex < 2);
  const [renderedSize, setRenderedSize] = useState({
    width: Math.round((page.widthPt || 595.28) * zoom),
    height: Math.round((page.heightPt || 841.89) * zoom),
  });
  const [extractedTextRuns, setExtractedTextRuns] = useState([]);
  const [formWidgets, setFormWidgets] = useState([]);
  const [editingTextRunId, setEditingTextRunId] = useState(null);
  const [editingAnnId, setEditingAnnId] = useState(null);
  const [openCommentId, setOpenCommentId] = useState(null);
  const lastFocusedAnnIdRef = useRef(null);

  // Interactive gesture draft state (draw, box, line, highlight)
  const [draftGesture, setDraftGesture] = useState(null);
  // Drag / Resize live state
  const [dragState, setDragState] = useState(null);

  const totalRotation = ((page.originalRotation || 0) + (page.extraRotation || 0)) % 360;

  // Compute display dimensions dynamically when zoom/rotation changes
  const unzoomedW = totalRotation % 180 === 90 ? (page.heightPt || 841.89) : (page.widthPt || 595.28);
  const unzoomedH = totalRotation % 180 === 90 ? (page.widthPt || 595.28) : (page.heightPt || 841.89);
  const pageWidthPx = Math.max(120, Math.round(unzoomedW * zoom));
  const pageHeightPx = Math.max(120, Math.round(unzoomedH * zoom));

  // Lazy visibility observer for large documents
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setIsVisible(true);
          if (entry.intersectionRatio > 0.35 && onPageVisible) {
            onPageVisible(pageIndex);
          }
        }
      },
      { threshold: [0.05, 0.4], rootMargin: '300px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [pageIndex, onPageVisible]);

  // Render high-DPI PDF.js page + extract text runs / form widgets
  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    let renderTask = null;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (page.isBlank) {
        canvas.width = Math.round(pageWidthPx * dpr);
        canvas.height = Math.round(pageHeightPx * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);
        setRenderedSize({ width: pageWidthPx, height: pageHeightPx });
        setExtractedTextRuns([]);
        setFormWidgets([]);
        return;
      }

      const docEntry = sourceDocsMap[page.sourceDocId];
      if (!docEntry?.pdfjsDoc) return;

      try {
        const pdfPage = await docEntry.pdfjsDoc.getPage(page.sourcePageIndex + 1);
        if (cancelled) return;

        const vp = pdfPage.getViewport({ scale: zoom, rotation: totalRotation });
        canvas.width = Math.max(1, Math.floor(vp.width * dpr));
        canvas.height = Math.max(1, Math.floor(vp.height * dpr));
        setRenderedSize({ width: Math.floor(vp.width), height: Math.floor(vp.height) });

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, vp.width, vp.height);

        renderTask = pdfPage.render({ canvasContext: ctx, viewport: vp });
        await renderTask.promise;
        if (cancelled) return;

        const [runs, widgets] = await Promise.all([
          extractPageTextRuns(pdfPage, totalRotation),
          extractPageFormWidgets(pdfPage, totalRotation),
        ]);
        if (!cancelled) {
          setExtractedTextRuns(runs);
          setFormWidgets(widgets);
        }
      } catch {
        // Ignore cancelled renders
      }
    }

    renderPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        try { renderTask.cancel(); } catch {}
      }
    };
  }, [isVisible, page, zoom, totalRotation, sourceDocsMap, pageWidthPx, pageHeightPx]);

  // Clean up any abandoned empty text annotation once neither edited nor selected
  useEffect(() => {
    if (!annotations || annotations.length === 0) return;
    for (const a of annotations) {
      if (
        a.type === 'text' &&
        editingAnnId !== a.id &&
        selectedAnnId !== a.id &&
        !String(a.text || '').trim()
      ) {
        onDeleteAnnotation?.(a.id, true);
      }
    }
  }, [annotations, editingAnnId, selectedAnnId, onDeleteAnnotation]);

  // Convert client pointer event to percentage coordinates (0..100) relative to overlay box
  const clientToPct = (e) => {
    const rect = overlayRef.current.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  };

  // Overlay Canvas Mouse/Touch Down (for selection clear & drag-gesture tools)
  const handleOverlayPointerDown = (e) => {
    if (e.target !== overlayRef.current && !e.target.dataset?.svgLayer) {
      return;
    }

    setOpenCommentId(null);

    // Click-placed tools run on Click (not PointerDown) so browser mousedown focus rules never immediately blur new textareas
    if (['text', 'date', 'stamp-check', 'comment'].includes(activeTool)) {
      return;
    }

    onSelectAnn(null);

    if (activeTool === 'select' || activeTool === 'forms' || activeTool === 'edit-text') {
      return;
    }

    const { xPct, yPct } = clientToPct(e);

    // Gesture tools: draw, highlight, underline, strikethrough, whiteout, rect, circle, line, arrow
    overlayRef.current?.setPointerCapture(e.pointerId);
    if (activeTool === 'draw') {
      setDraftGesture({
        type: 'draw',
        points: [{ xPct, yPct }],
        strokeColor: toolDefaults.color || '#861820',
        strokeWidth: toolDefaults.strokeWidth || 2.5,
      });
    } else {
      setDraftGesture({
        type: activeTool,
        startX: xPct,
        startY: yPct,
        curX: xPct,
        curY: yPct,
      });
    }
  };

  // Click-placed tools (Add Text, Date, Stamp, Comment) — runs cleanly on Click for desktop, Android & iOS soft keyboards
  const handleOverlayClick = (e) => {
    if (e.target !== overlayRef.current && !e.target.dataset?.svgLayer) {
      return;
    }
    if (!['text', 'date', 'stamp-check', 'comment'].includes(activeTool)) {
      return;
    }

    const { xPct, yPct } = clientToPct(e);

    if (activeTool === 'text') {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onAddAnnotation(page.id, {
        id,
        type: 'text',
        xPct: Math.min(80, xPct),
        yPct: Math.min(92, yPct),
        wPct: 26,
        hPct: 6,
        text: '',
        fontSize: toolDefaults.fontSize || 14,
        fontFamily: 'Helvetica',
        color: toolDefaults.color || '#111827',
        bgColor: 'transparent',
        bold: false,
        italic: false,
        align: 'left',
        opacity: 1,
      });
      onSelectAnn(id);
      setEditingAnnId(id);
      return;
    }

    if (activeTool === 'date') {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const todayStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      onAddAnnotation(page.id, {
        id,
        type: 'date',
        xPct: Math.min(82, xPct),
        yPct: Math.min(94, yPct),
        wPct: 18,
        hPct: 4.5,
        text: todayStr,
        fontSize: toolDefaults.fontSize || 13,
        fontFamily: 'Helvetica',
        color: toolDefaults.color || '#111827',
        bgColor: 'transparent',
        bold: true,
        italic: false,
        align: 'left',
        opacity: 1,
      });
      onSelectAnn(id);
      return;
    }

    if (activeTool === 'stamp-check') {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onAddAnnotation(page.id, {
        id,
        type: 'stamp',
        stampKind: 'check',
        xPct: Math.max(0, xPct - 1.8),
        yPct: Math.max(0, yPct - 1.8),
        wPct: 3.6,
        hPct: 3.6,
        color: '#16A34A',
        opacity: 1,
      });
      onSelectAnn(id);
      return;
    }

    if (activeTool === 'comment') {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onAddAnnotation(page.id, {
        id,
        type: 'comment',
        xPct: Math.min(94, xPct),
        yPct: Math.min(94, yPct),
        wPct: 4,
        hPct: 4,
        author: 'Reviewer',
        text: 'Add your comment note here...',
        color: '#FACC15',
        createdAtLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      onSelectAnn(id);
      setOpenCommentId(id);
    }
  };

  const handleOverlayPointerMove = (e) => {
    // Handle dragging / resizing an existing annotation
    if (dragState) {
      const { xPct, yPct } = clientToPct(e);
      const dx = xPct - dragState.startPointerX;
      const dy = yPct - dragState.startPointerY;

      if (dragState.mode === 'move') {
        const nextX = Math.max(0, Math.min(100 - dragState.origW, dragState.origX + dx));
        const nextY = Math.max(0, Math.min(100 - dragState.origH, dragState.origY + dy));
        setDragState((prev) => ({
          ...prev,
          curX: nextX,
          curY: nextY,
          dx: nextX - prev.origX,
          dy: nextY - prev.origY,
        }));
      } else if (dragState.mode === 'resize') {
        const nextW = Math.max(2.5, Math.min(100 - dragState.origX, dragState.origW + dx));
        const nextH = Math.max(2, Math.min(100 - dragState.origY, dragState.origH + dy));
        setDragState((prev) => ({ ...prev, curW: nextW, curH: nextH }));
      }
      return;
    }

    if (!draftGesture) return;
    const { xPct, yPct } = clientToPct(e);
    if (draftGesture.type === 'draw') {
      setDraftGesture((prev) => ({
        ...prev,
        points: [...prev.points, { xPct, yPct }],
      }));
    } else {
      setDraftGesture((prev) => ({ ...prev, curX: xPct, curY: yPct }));
    }
  };

  const handleOverlayPointerUp = () => {
    if (dragState) {
      if (dragState.mode === 'move') {
        const ann = annotations.find((a) => a.id === dragState.annId);
        if (ann && (ann.type === 'line' || ann.type === 'arrow')) {
          onUpdateAnnotation(dragState.annId, {
            xPct: dragState.curX,
            yPct: dragState.curY,
            x1Pct: (ann.x1Pct ?? ann.xPct) + (dragState.dx || 0),
            y1Pct: (ann.y1Pct ?? ann.yPct) + (dragState.dy || 0),
            x2Pct: (ann.x2Pct ?? ann.xPct + ann.wPct) + (dragState.dx || 0),
            y2Pct: (ann.y2Pct ?? ann.yPct + ann.hPct) + (dragState.dy || 0),
          });
        } else {
          onUpdateAnnotation(dragState.annId, {
            xPct: dragState.curX,
            yPct: dragState.curY,
          });
        }
      } else if (dragState.mode === 'resize') {
        onUpdateAnnotation(dragState.annId, {
          wPct: dragState.curW,
          hPct: dragState.curH,
        });
      }
      setDragState(null);
      return;
    }

    if (!draftGesture) return;
    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (draftGesture.type === 'draw') {
      if (draftGesture.points.length >= 2) {
        const xs = draftGesture.points.map((p) => p.xPct);
        const ys = draftGesture.points.map((p) => p.yPct);
        onAddAnnotation(page.id, {
          id,
          type: 'draw',
          points: draftGesture.points,
          xPct: Math.min(...xs),
          yPct: Math.min(...ys),
          wPct: Math.max(2, Math.max(...xs) - Math.min(...xs)),
          hPct: Math.max(2, Math.max(...ys) - Math.min(...ys)),
          strokeColor: draftGesture.strokeColor,
          strokeWidth: draftGesture.strokeWidth,
          opacity: 1,
        });
        onSelectAnn(id);
      }
      setDraftGesture(null);
      return;
    }

    const x = Math.min(draftGesture.startX, draftGesture.curX);
    const y = Math.min(draftGesture.startY, draftGesture.curY);
    const w = Math.abs(draftGesture.curX - draftGesture.startX);
    const h = Math.abs(draftGesture.curY - draftGesture.startY);

    if (w < 1 && h < 1) {
      setDraftGesture(null);
      return;
    }

    if (draftGesture.type === 'line' || draftGesture.type === 'arrow') {
      onAddAnnotation(page.id, {
        id,
        type: draftGesture.type,
        xPct: x,
        yPct: y,
        wPct: Math.max(2, w),
        hPct: Math.max(2, h),
        x1Pct: draftGesture.startX,
        y1Pct: draftGesture.startY,
        x2Pct: draftGesture.curX,
        y2Pct: draftGesture.curY,
        strokeColor: toolDefaults.color || '#861820',
        strokeWidth: toolDefaults.strokeWidth || 2.5,
        opacity: 1,
      });
    } else if (draftGesture.type === 'highlight') {
      onAddAnnotation(page.id, {
        id,
        type: 'highlight',
        xPct: x,
        yPct: y,
        wPct: Math.max(3, w),
        hPct: Math.max(2, h),
        color: toolDefaults.color === '#111827' ? '#FDE047' : toolDefaults.color || '#FDE047',
        opacity: 0.36,
      });
    } else if (draftGesture.type === 'underline' || draftGesture.type === 'strikethrough') {
      onAddAnnotation(page.id, {
        id,
        type: draftGesture.type,
        xPct: x,
        yPct: y,
        wPct: Math.max(3, w),
        hPct: Math.max(2, h),
        color: toolDefaults.color === '#111827' ? '#DC2626' : toolDefaults.color || '#DC2626',
        strokeWidth: 2,
        opacity: 1,
      });
    } else if (draftGesture.type === 'whiteout') {
      onAddAnnotation(page.id, {
        id,
        type: 'whiteout',
        xPct: x,
        yPct: y,
        wPct: Math.max(2, w),
        hPct: Math.max(2, h),
        fillColor: '#FFFFFF',
        opacity: 1,
      });
    } else if (draftGesture.type === 'rect' || draftGesture.type === 'circle') {
      onAddAnnotation(page.id, {
        id,
        type: draftGesture.type,
        xPct: x,
        yPct: y,
        wPct: Math.max(3, w),
        hPct: Math.max(3, h),
        strokeColor: toolDefaults.color || '#861820',
        strokeWidth: toolDefaults.strokeWidth || 2.5,
        fillColor: 'transparent',
        fillOpacity: 0.2,
        opacity: 1,
      });
    }
    onSelectAnn(id);
    setDraftGesture(null);
  };

  const startMove = (e, ann) => {
    if (activeTool !== 'select' && activeTool !== 'comment') return;
    e.stopPropagation();
    onSelectAnn(ann.id);
    overlayRef.current?.setPointerCapture(e.pointerId);
    const { xPct, yPct } = clientToPct(e);
    setDragState({
      mode: 'move',
      annId: ann.id,
      startPointerX: xPct,
      startPointerY: yPct,
      origX: ann.xPct,
      origY: ann.yPct,
      origW: ann.wPct || 10,
      origH: ann.hPct || 5,
      curX: ann.xPct,
      curY: ann.yPct,
      dx: 0,
      dy: 0,
    });
  };

  const startResize = (e, ann) => {
    e.stopPropagation();
    overlayRef.current?.setPointerCapture(e.pointerId);
    const { xPct, yPct } = clientToPct(e);
    setDragState({
      mode: 'resize',
      annId: ann.id,
      startPointerX: xPct,
      startPointerY: yPct,
      origX: ann.xPct,
      origY: ann.yPct,
      origW: ann.wPct || 15,
      origH: ann.hPct || 5,
      curW: ann.wPct || 15,
      curH: ann.hPct || 5,
    });
  };

  const patchMap = new Map((textPatches || []).map((p) => [p.runId, p]));

  // Live preview of watermark & page numbers if enabled
  const pgNumLabel = pageNumbersConfig?.enabled
    ? (pageNumbersConfig.format || 'Page {n} of {total}')
        .replace(/\{n\}/g, String((Number(pageNumbersConfig.startNumber) || 1) + pageIndex))
        .replace(/\{total\}/g, String(totalPages))
    : '';

  return (
    <div
      ref={wrapperRef}
      id={`pv-pdf-page-${pageIndex}`}
      style={{
        position: 'relative',
        width: `${renderedSize.width}px`,
        height: `${renderedSize.height}px`,
        margin: '0 auto 22px',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 8px 28px rgba(31, 36, 33, 0.14)',
        borderRadius: '4px',
        border: '1px solid #DFD7C8',
        overflow: 'visible',
        flexShrink: 0,
      }}
    >
      {/* Page Index Badge above Page */}
      <div
        style={{
          position: 'absolute',
          top: '-20px',
          left: '0',
          fontSize: '0.68rem',
          fontWeight: 800,
          color: '#7A7268',
        }}
      >
        Page {pageIndex + 1}
        {page.extraRotation ? ` (${(page.originalRotation + page.extraRotation) % 360}°)` : ''}
      </div>

      {/* Rendered PDF.js Base Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          width: `${renderedSize.width}px`,
          height: `${renderedSize.height}px`,
          display: 'block',
          borderRadius: '4px',
        }}
      />

      {/* Interactive Overlay Surface */}
      <div
        ref={overlayRef}
        onClick={handleOverlayClick}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        style={{
          position: 'absolute',
          inset: 0,
          touchAction: activeTool === 'select' || activeTool === 'forms' || activeTool === 'edit-text' ? 'auto' : 'none',
          cursor:
            activeTool === 'text' || activeTool === 'date'
              ? 'text'
              : activeTool === 'select'
                ? 'default'
                : 'crosshair',
        }}
      >
        {/* 1. Vector SVG Layer (Drawings, Shapes, Highlights, Whiteouts, Stamps) */}
        <svg
          data-svg-layer="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        >
          {annotations.map((ann) => {
            const isDragging = dragState?.annId === ann.id;
            const ax = isDragging && dragState.mode === 'move' ? dragState.curX : ann.xPct;
            const ay = isDragging && dragState.mode === 'move' ? dragState.curY : ann.yPct;
            const aw = isDragging && dragState.mode === 'resize' ? dragState.curW : ann.wPct || 10;
            const ah = isDragging && dragState.mode === 'resize' ? dragState.curH : ann.hPct || 5;

            if (ann.type === 'whiteout') {
              return (
                <rect
                  key={ann.id}
                  x={ax}
                  y={ay}
                  width={aw}
                  height={ah}
                  fill={ann.fillColor || '#FFFFFF'}
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            if (ann.type === 'highlight') {
              return (
                <rect
                  key={ann.id}
                  x={ax}
                  y={ay}
                  width={aw}
                  height={ah}
                  fill={ann.color || '#FDE047'}
                  opacity={ann.opacity ?? 0.36}
                />
              );
            }
            if (ann.type === 'underline') {
              return (
                <line
                  key={ann.id}
                  x1={ax}
                  y1={ay + ah}
                  x2={ax + aw}
                  y2={ay + ah}
                  stroke={ann.color || '#DC2626'}
                  strokeWidth={0.45}
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            if (ann.type === 'strikethrough') {
              return (
                <line
                  key={ann.id}
                  x1={ax}
                  y1={ay + ah / 2}
                  x2={ax + aw}
                  y2={ay + ah / 2}
                  stroke={ann.color || '#DC2626'}
                  strokeWidth={0.45}
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            if (ann.type === 'rect') {
              return (
                <rect
                  key={ann.id}
                  x={ax}
                  y={ay}
                  width={aw}
                  height={ah}
                  stroke={ann.strokeColor || '#861820'}
                  strokeWidth={(ann.strokeWidth || 2.5) * 0.16}
                  fill={ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : 'none'}
                  fillOpacity={ann.fillOpacity ?? 0.2}
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            if (ann.type === 'circle') {
              return (
                <ellipse
                  key={ann.id}
                  cx={ax + aw / 2}
                  cy={ay + ah / 2}
                  rx={aw / 2}
                  ry={ah / 2}
                  stroke={ann.strokeColor || '#861820'}
                  strokeWidth={(ann.strokeWidth || 2.5) * 0.16}
                  fill={ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : 'none'}
                  fillOpacity={ann.fillOpacity ?? 0.2}
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            if ((ann.type === 'line' || ann.type === 'arrow') && ann.x1Pct !== undefined) {
              const dx = isDragging && dragState.mode === 'move' ? dragState.dx || 0 : 0;
              const dy = isDragging && dragState.mode === 'move' ? dragState.dy || 0 : 0;
              const x1 = ann.x1Pct + dx;
              const y1 = ann.y1Pct + dy;
              const x2 = ann.x2Pct + dx;
              const y2 = ann.y2Pct + dy;
              const angle = Math.atan2(y2 - y1, x2 - x1);
              const headLen = 2.2;
              return (
                <g key={ann.id} opacity={ann.opacity ?? 1}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={ann.strokeColor || '#861820'}
                    strokeWidth={(ann.strokeWidth || 2.5) * 0.18}
                    strokeLinecap="round"
                  />
                  {ann.type === 'arrow' && (
                    <>
                      <line
                        x1={x2}
                        y1={y2}
                        x2={x2 + headLen * Math.cos(angle + Math.PI * 0.82)}
                        y2={y2 + headLen * Math.sin(angle + Math.PI * 0.82)}
                        stroke={ann.strokeColor || '#861820'}
                        strokeWidth={(ann.strokeWidth || 2.5) * 0.18}
                        strokeLinecap="round"
                      />
                      <line
                        x1={x2}
                        y1={y2}
                        x2={x2 + headLen * Math.cos(angle - Math.PI * 0.82)}
                        y2={y2 + headLen * Math.sin(angle - Math.PI * 0.82)}
                        stroke={ann.strokeColor || '#861820'}
                        strokeWidth={(ann.strokeWidth || 2.5) * 0.18}
                        strokeLinecap="round"
                      />
                    </>
                  )}
                </g>
              );
            }
            if (ann.type === 'draw' && Array.isArray(ann.points) && ann.points.length >= 2) {
              const dx = isDragging && dragState.mode === 'move' ? dragState.curX - ann.xPct : 0;
              const dy = isDragging && dragState.mode === 'move' ? dragState.curY - ann.yPct : 0;
              const pts = ann.points.map((p) => `${p.xPct + dx},${p.yPct + dy}`).join(' ');
              return (
                <polyline
                  key={ann.id}
                  points={pts}
                  fill="none"
                  stroke={ann.strokeColor || '#861820'}
                  strokeWidth={(ann.strokeWidth || 2.5) * 0.18}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={ann.opacity ?? 1}
                />
              );
            }
            return null;
          })}

          {/* Active Draft Gesture Preview */}
          {draftGesture && draftGesture.type === 'draw' && (
            <polyline
              points={draftGesture.points.map((p) => `${p.xPct},${p.yPct}`).join(' ')}
              fill="none"
              stroke={draftGesture.strokeColor}
              strokeWidth={(draftGesture.strokeWidth || 2.5) * 0.18}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {draftGesture && draftGesture.type !== 'draw' && (
            <rect
              x={Math.min(draftGesture.startX, draftGesture.curX)}
              y={Math.min(draftGesture.startY, draftGesture.curY)}
              width={Math.abs(draftGesture.curX - draftGesture.startX)}
              height={Math.abs(draftGesture.curY - draftGesture.startY)}
              fill={draftGesture.type === 'highlight' ? '#FDE047' : 'rgba(134, 24, 32, 0.12)'}
              fillOpacity={draftGesture.type === 'highlight' ? 0.38 : 0.25}
              stroke="#861820"
              strokeWidth={0.25}
              strokeDasharray="1 0.8"
            />
          )}
        </svg>

        {/* 2. Editable Existing PDF Text Runs (Active in Edit Text Mode or when Patched) */}
        {extractedTextRuns.map((run) => {
          const patch = patchMap.get(run.id);
          const isPatched = Boolean(patch && (patch.edited || patch.deleted));
          const isEditingThis = editingTextRunId === run.id;

          if (activeTool !== 'edit-text' && !isPatched && !isEditingThis) return null;

          const displayValue = patch ? patch.newText : run.text;

          return (
            <div
              key={run.id}
              onClick={(e) => {
                if (activeTool === 'edit-text') {
                  e.stopPropagation();
                  setEditingTextRunId(run.id);
                }
              }}
              title={activeTool === 'edit-text' ? 'Click to edit existing PDF text' : undefined}
              style={{
                position: 'absolute',
                left: `${run.xPct}%`,
                top: `${run.yPct}%`,
                minWidth: `${run.wPct}%`,
                height: `${run.hPct}%`,
                backgroundColor: isPatched || isEditingThis ? '#FFFFFF' : 'rgba(214, 161, 61, 0.12)',
                border:
                  isEditingThis
                    ? '1.5px solid #861820'
                    : activeTool === 'edit-text'
                      ? '1px dashed rgba(134, 24, 32, 0.5)'
                      : 'none',
                borderRadius: '2px',
                cursor: activeTool === 'edit-text' ? 'text' : 'default',
                zIndex: isEditingThis ? 25 : 8,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {isEditingThis ? (
                <input
                  type="text"
                  autoFocus
                  defaultValue={displayValue}
                  onBlur={(e) => {
                    const val = e.target.value;
                    onSaveTextPatch(page.id, {
                      runId: run.id,
                      xPct: run.xPct,
                      yPct: run.yPct,
                      wPct: Math.max(run.wPct, (val.length / Math.max(1, run.text.length)) * run.wPct),
                      hPct: run.hPct,
                      fontSizePt: run.fontSizePt,
                      fontFamily: run.fontFamily,
                      isBold: run.isBold,
                      isItalic: run.isItalic,
                      originalText: run.text,
                      newText: val,
                      edited: val !== run.text,
                      deleted: val === '',
                      bgColor: '#FFFFFF',
                      color: '#111827',
                    });
                    setEditingTextRunId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') setEditingTextRunId(null);
                  }}
                  style={{
                    width: '100%',
                    minWidth: '80px',
                    border: 'none',
                    outline: 'none',
                    backgroundColor: '#FFFFFF',
                    fontFamily: getFontCss(run.fontFamily),
                    fontSize: `${run.fontSizePt * zoom}px`,
                    fontWeight: run.isBold ? 700 : 400,
                    fontStyle: run.isItalic ? 'italic' : 'normal',
                    color: '#111827',
                    padding: '0 2px',
                  }}
                />
              ) : isPatched && !patch.deleted ? (
                <span
                  style={{
                    fontFamily: getFontCss(patch.fontFamily || run.fontFamily),
                    fontSize: `${(patch.fontSizePt || run.fontSizePt) * zoom}px`,
                    fontWeight: (patch.isBold ?? run.isBold) ? 700 : 400,
                    fontStyle: (patch.isItalic ?? run.isItalic) ? 'italic' : 'normal',
                    color: patch.color || '#111827',
                    whiteSpace: 'nowrap',
                    lineHeight: 1.1,
                  }}
                >
                  {patch.newText}
                </span>
              ) : null}
            </div>
          );
        })}

        {/* 3. Interactive AcroForm Fields */}
        {formWidgets.map((w) => {
          const val = formValues[w.fieldName] ?? '';
          if (w.checkBox || w.radioButton) {
            const isChecked = w.checkBox ? Boolean(val) : val === w.exportValue;
            return (
              <button
                key={w.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFormValueChange(w.fieldName, w.checkBox ? !isChecked : w.exportValue);
                }}
                style={{
                  position: 'absolute',
                  left: `${w.xPct}%`,
                  top: `${w.yPct}%`,
                  width: `${w.wPct}%`,
                  height: `${w.hPct}%`,
                  border: activeTool === 'forms' ? '1.5px solid #2563EB' : '1px solid rgba(37, 99, 235, 0.35)',
                  backgroundColor: isChecked ? 'rgba(37, 99, 235, 0.14)' : 'rgba(239, 246, 255, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 14,
                  color: '#1D4ED8',
                  padding: 0,
                }}
              >
                {isChecked && <Check size={Math.max(11, (w.hPct / 100) * renderedSize.height * 0.75)} strokeWidth={3} />}
              </button>
            );
          }

          if (w.fieldType === 'Ch' && w.options.length > 0) {
            return (
              <select
                key={w.id}
                value={String(val)}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onFormValueChange(w.fieldName, e.target.value)}
                style={{
                  position: 'absolute',
                  left: `${w.xPct}%`,
                  top: `${w.yPct}%`,
                  width: `${w.wPct}%`,
                  height: `${w.hPct}%`,
                  border: '1px solid rgba(37, 99, 235, 0.5)',
                  backgroundColor: 'rgba(239, 246, 255, 0.65)',
                  fontSize: `${Math.max(10, Math.min(15, (w.hPct / 100) * renderedSize.height * 0.65))}px`,
                  zIndex: 14,
                }}
              >
                <option value="">Select...</option>
                {w.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            );
          }

          return (
            <input
              key={w.id}
              type="text"
              value={String(val)}
              placeholder={activeTool === 'forms' ? w.fieldName : ''}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onFormValueChange(w.fieldName, e.target.value)}
              style={{
                position: 'absolute',
                left: `${w.xPct}%`,
                top: `${w.yPct}%`,
                width: `${w.wPct}%`,
                height: `${w.hPct}%`,
                border: activeTool === 'forms' ? '1.5px solid #2563EB' : '1px solid rgba(37, 99, 235, 0.35)',
                backgroundColor: 'rgba(239, 246, 255, 0.55)',
                fontSize: `${Math.max(10, Math.min(15, (w.hPct / 100) * renderedSize.height * 0.65))}px`,
                padding: '0 4px',
                color: '#111827',
                outline: 'none',
                zIndex: 14,
                boxSizing: 'border-box',
              }}
            />
          );
        })}

        {/* 4. Interactive HTML/Selection Overlay for Added Elements */}
        {annotations.map((ann) => {
          const isSelected = selectedAnnId === ann.id;
          const isDragging = dragState?.annId === ann.id;
          const ax = isDragging && dragState.mode === 'move' ? dragState.curX : ann.xPct;
          const ay = isDragging && dragState.mode === 'move' ? dragState.curY : ann.yPct;
          const aw = isDragging && dragState.mode === 'resize' ? dragState.curW : ann.wPct || 15;
          const ah = isDragging && dragState.mode === 'resize' ? dragState.curH : ann.hPct || 5;

          const isComment = ann.type === 'comment';
          const isText = ann.type === 'text' || ann.type === 'date';
          const isMedia = ann.type === 'image' || ann.type === 'signature';
          const isStamp = ann.type === 'stamp';

          return (
            <div
              key={ann.id}
              onPointerDown={(e) => startMove(e, ann)}
              onDoubleClick={(e) => {
                if (isText) {
                  e.stopPropagation();
                  setEditingAnnId(ann.id);
                }
              }}
              style={{
                position: 'absolute',
                left: `${ax}%`,
                top: `${ay}%`,
                width: isComment ? '24px' : `${aw}%`,
                height: isComment ? '24px' : `${ah}%`,
                border: isSelected ? '1.5px solid #861820' : '1px solid transparent',
                boxShadow: isSelected ? '0 0 0 1px rgba(255, 184, 0, 0.7)' : 'none',
                borderRadius: '3px',
                cursor: activeTool === 'select' ? 'move' : 'pointer',
                zIndex: isSelected ? 22 : 16,
                pointerEvents: activeTool === 'select' || isComment || isSelected ? 'auto' : 'none',
              }}
            >
              {/* Text / Date Element */}
              {isText &&
                (editingAnnId === ann.id ? (
                  <textarea
                    ref={(el) => {
                      if (el && lastFocusedAnnIdRef.current !== ann.id) {
                        lastFocusedAnnIdRef.current = ann.id;
                        el.focus({ preventScroll: true });
                      } else if (!el && lastFocusedAnnIdRef.current === ann.id) {
                        lastFocusedAnnIdRef.current = null;
                      }
                    }}
                    className="pv-pdf-text-input"
                    autoFocus
                    value={ann.text || ''}
                    placeholder={ann.type === 'text' ? 'Type text here' : ''}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') e.currentTarget.blur();
                    }}
                    onBlur={(e) => {
                      const movedToInspector = Boolean(
                        e.relatedTarget &&
                          e.relatedTarget.closest &&
                          e.relatedTarget.closest('[data-pdf-inspector="true"]')
                      );
                      if (ann.type === 'text' && !String(e.target.value || '').trim() && !movedToInspector) {
                        onDeleteAnnotation?.(ann.id, true);
                      }
                      setEditingAnnId((curr) => (curr === ann.id ? null : curr));
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      outline: 'none',
                      resize: 'none',
                      backgroundColor:
                        ann.bgColor && ann.bgColor !== 'transparent' ? ann.bgColor : 'rgba(255, 255, 255, 0.9)',
                      fontFamily: getFontCss(ann.fontFamily),
                      fontSize: `${(ann.fontSize || 14) * zoom}px`,
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
                      textAlign: ann.align || 'left',
                      color: ann.color || '#111827',
                      padding: '2px 4px',
                      lineHeight: 1.25,
                      boxSizing: 'border-box',
                    }}
                  />
                ) : (
                  <div
                    onClick={(e) => {
                      if (isSelected && activeTool === 'select' && e.detail >= 1) {
                        // Allow single-tap re-edit when already selected (especially helpful on mobile)
                        if (window.innerWidth < 1024) {
                          e.stopPropagation();
                          setEditingAnnId(ann.id);
                        }
                      }
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      backgroundColor:
                        ann.bgColor && ann.bgColor !== 'transparent' ? ann.bgColor : 'transparent',
                      fontFamily: getFontCss(ann.fontFamily),
                      fontSize: `${(ann.fontSize || 14) * zoom}px`,
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
                      textAlign: ann.align || 'left',
                      color: ann.text ? (ann.color || '#111827') : '#94A3B8',
                      opacity: ann.opacity ?? 1,
                      padding: '2px 4px',
                      lineHeight: 1.25,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      overflow: 'hidden',
                    }}
                  >
                    {ann.text || (ann.type === 'text' ? 'Type text here' : '')}
                  </div>
                ))}

              {/* Image / Signature */}
              {isMedia && ann.dataUrl && (
                <img
                  src={ann.dataUrl}
                  alt={ann.type}
                  draggable={false}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    opacity: ann.opacity ?? 1,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Stamp (Check / Cross / Dot) */}
              {isStamp && (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: ann.color || '#16A34A',
                    fontSize: `${Math.max(14, (ah / 100) * renderedSize.height * 0.85)}px`,
                    fontWeight: 900,
                    lineHeight: 1,
                  }}
                >
                  {ann.stampKind === 'cross' ? '✕' : ann.stampKind === 'dot' ? '●' : '✓'}
                </div>
              )}

              {/* Sticky Note Pin + Popover */}
              {isComment && (
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAnn(ann.id);
                      setOpenCommentId(openCommentId === ann.id ? null : ann.id);
                    }}
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '7px',
                      backgroundColor: ann.color || '#FACC15',
                      border: '1.5px solid #854D0E',
                      color: '#422006',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                    }}
                  >
                    <MessageSquare size={13} strokeWidth={2.5} />
                  </button>

                  {openCommentId === ann.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        top: '28px',
                        left: '0',
                        width: '210px',
                        backgroundColor: '#FEF9C3',
                        border: '1.5px solid #EAB308',
                        borderRadius: '10px',
                        padding: '8px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                        zIndex: 40,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#854D0E' }}>
                          {ann.author || 'Sticky Note'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenCommentId(null)}
                          style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, color: '#854D0E' }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={ann.text || ''}
                        onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value })}
                        style={{
                          width: '100%',
                          border: '1px solid #FDE047',
                          borderRadius: '6px',
                          backgroundColor: '#FFFBEB',
                          fontSize: '0.75rem',
                          color: '#422006',
                          padding: '5px',
                          outline: 'none',
                          resize: 'vertical',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Bottom-Right Resize Handle */}
              {isSelected && !isComment && (
                <div
                  onPointerDown={(e) => startResize(e, ann)}
                  title="Drag to resize"
                  style={{
                    position: 'absolute',
                    right: '-5px',
                    bottom: '-5px',
                    width: '11px',
                    height: '11px',
                    borderRadius: '3px',
                    backgroundColor: '#861820',
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                    cursor: 'nwse-resize',
                    zIndex: 30,
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Live Watermark Overlay Preview */}
        {watermarkConfig?.enabled && watermarkConfig?.text?.trim() && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                fontSize: `${(Number(watermarkConfig.fontSize) || 44) * zoom}px`,
                fontWeight: 800,
                color: watermarkConfig.color || '#861820',
                opacity: Number(watermarkConfig.opacity) || 0.2,
                transform: `rotate(${-(Number(watermarkConfig.angle) ?? 45)}deg)`,
                whiteSpace: 'nowrap',
                userSelect: 'none',
              }}
            >
              {watermarkConfig.text}
            </span>
          </div>
        )}

        {/* Live Page Number Overlay Preview */}
        {pageNumbersConfig?.enabled && pgNumLabel && (
          <div
            style={{
              position: 'absolute',
              left: pageNumbersConfig.position?.includes('left') ? '28px' : pageNumbersConfig.position?.includes('right') ? 'auto' : '50%',
              right: pageNumbersConfig.position?.includes('right') ? '28px' : 'auto',
              top: pageNumbersConfig.position?.includes('top') ? `${14 * zoom}px` : 'auto',
              bottom: pageNumbersConfig.position?.includes('top') ? 'auto' : `${14 * zoom}px`,
              transform:
                !pageNumbersConfig.position?.includes('left') && !pageNumbersConfig.position?.includes('right')
                  ? 'translateX(-50%)'
                  : 'none',
              fontSize: `${(Number(pageNumbersConfig.fontSize) || 10) * zoom}px`,
              color: pageNumbersConfig.color || '#475569',
              fontWeight: 600,
              pointerEvents: 'none',
            }}
          >
            {pgNumLabel}
          </div>
        )}
      </div>
    </div>
  );
}
