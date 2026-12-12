import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  Copy,
  Trash2,
  FilePlus2,
  GripVertical,
  Layers,
  MessageSquare,
} from 'lucide-react';

function PageThumbnailItem({
  page,
  index,
  isActive,
  sourceDocsMap,
  annotationCount,
  onSelectPage,
  onRotatePage,
  onDuplicatePage,
  onDeletePage,
  onInsertBlankAfter,
  canDelete,
  onDragStart,
  onDragOver,
  onDrop,
  isDragTarget,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [renderedKey, setRenderedKey] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  // Lazy visibility observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setIsVisible(true);
      },
      { rootMargin: '250px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const totalRotation = ((page.originalRotation || 0) + (page.extraRotation || 0)) % 360;
  const targetKey = `${page.sourceDocId}-${page.sourcePageIndex}-${totalRotation}-${page.isBlank ? 'b' : 'p'}`;

  useEffect(() => {
    if (!isVisible || renderedKey === targetKey) return;
    let cancelled = false;
    let renderTask = null;

    async function drawThumb() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      if (page.isBlank) {
        const w = 132;
        const ratio = (page.heightPt || 841.89) / (page.widthPt || 595.28);
        canvas.width = w;
        canvas.height = Math.round(w * (totalRotation % 180 === 90 ? 1 / ratio : ratio));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setRenderedKey(targetKey);
        return;
      }

      const docEntry = sourceDocsMap[page.sourceDocId];
      if (!docEntry?.pdfjsDoc) return;

      try {
        const pdfPage = await docEntry.pdfjsDoc.getPage(page.sourcePageIndex + 1);
        if (cancelled) return;
        const baseVp = pdfPage.getViewport({ scale: 1, rotation: totalRotation });
        const targetW = 140;
        const scale = targetW / baseVp.width;
        const vp = pdfPage.getViewport({ scale, rotation: totalRotation });

        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        renderTask = pdfPage.render({ canvasContext: ctx, viewport: vp });
        await renderTask.promise;
        if (!cancelled) setRenderedKey(targetKey);
      } catch {
        // Ignore cancelled renders
      }
    }

    drawThumb();
    return () => {
      cancelled = true;
      if (renderTask) {
        try { renderTask.cancel(); } catch {}
      }
    };
  }, [isVisible, page, sourceDocsMap, totalRotation, targetKey, renderedKey]);

  return (
    <div
      ref={containerRef}
      draggable
      onDragStart={(e) => onDragStart(e, index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={(e) => onDrop(e, index)}
      onClick={() => onSelectPage(index)}
      style={{
        padding: '8px',
        borderRadius: '12px',
        border: isDragTarget
          ? '2px dashed #D6A13D'
          : isActive
            ? '2px solid #861820'
            : '1.5px solid #E8E2D5',
        backgroundColor: isActive ? '#FDF2F2' : '#FFFFFF',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        position: 'relative',
      }}
    >
      {/* Top Bar of Thumbnail Card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <GripVertical size={13} color="#A8A29E" style={{ cursor: 'grab' }} />
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: isActive ? '#861820' : '#44403C',
            }}
          >
            Page {index + 1}
          </span>
        </div>
        {annotationCount > 0 && (
          <span
            title={`${annotationCount} edit(s) on this page`}
            style={{
              fontSize: '0.65rem',
              fontWeight: 800,
              color: '#8A5D00',
              backgroundColor: '#FEF3C7',
              padding: '1px 5px',
              borderRadius: '6px',
            }}
          >
            {annotationCount}
          </span>
        )}
      </div>

      {/* Preview Canvas */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          backgroundColor: '#F4EFE6',
          borderRadius: '8px',
          padding: '6px',
          border: '1px solid #E8E2D5',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            maxWidth: '100%',
            height: 'auto',
            borderRadius: '4px',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
            backgroundColor: '#FFFFFF',
          }}
        />
      </div>

      {/* Action Buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '6px',
          gap: '2px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="Rotate 90° clockwise"
          onClick={() => onRotatePage(index)}
          style={thumbBtnStyle}
        >
          <RotateCw size={12} />
        </button>
        <button
          type="button"
          title="Duplicate page"
          onClick={() => onDuplicatePage(index)}
          style={thumbBtnStyle}
        >
          <Copy size={12} />
        </button>
        <button
          type="button"
          title="Insert blank page after"
          onClick={() => onInsertBlankAfter(index)}
          style={thumbBtnStyle}
        >
          <FilePlus2 size={12} />
        </button>
        <button
          type="button"
          title={canDelete ? 'Delete page' : 'At least 1 page required'}
          disabled={!canDelete}
          onClick={() => canDelete && onDeletePage(index)}
          style={{
            ...thumbBtnStyle,
            color: canDelete ? '#DC2626' : '#CBD5E1',
            cursor: canDelete ? 'pointer' : 'not-allowed',
          }}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

const thumbBtnStyle = {
  flex: 1,
  height: '24px',
  borderRadius: '6px',
  border: '1px solid #E8E2D5',
  backgroundColor: '#FAF7F2',
  color: '#44403C',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

export default function ThumbnailSidebar({
  pages,
  currentPageIdx,
  sourceDocsMap,
  annotationsByPage,
  textPatchesByPage,
  onSelectPage,
  onRotatePage,
  onDuplicatePage,
  onDeletePage,
  onInsertBlankAfter,
  onReorderPages,
  onOpenPageManager,
}) {
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  return (
    <aside
      style={{
        width: '216px',
        minWidth: '216px',
        height: '100%',
        backgroundColor: '#FCFAF6',
        borderRight: '1.5px solid #E8E2D5',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '10px 12px',
          borderBottom: '1px solid #E8E2D5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
        }}
      >
        <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1F2421', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
          Pages ({pages.length})
        </span>
        <button
          type="button"
          onClick={onOpenPageManager}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.7rem',
            fontWeight: 800,
            color: '#861820',
            backgroundColor: '#FDF2F2',
            border: '1px solid #FBCFE8',
            borderRadius: '7px',
            padding: '3px 7px',
            cursor: 'pointer',
          }}
        >
          <Layers size={11} /> Manage
        </button>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {pages.map((page, idx) => {
          const annCnt =
            (annotationsByPage[page.id]?.length || 0) +
            (textPatchesByPage[page.id]?.filter((p) => p.edited || p.deleted).length || 0);
          return (
            <PageThumbnailItem
              key={page.id}
              page={page}
              index={idx}
              isActive={currentPageIdx === idx}
              sourceDocsMap={sourceDocsMap}
              annotationCount={annCnt}
              canDelete={pages.length > 1}
              onSelectPage={onSelectPage}
              onRotatePage={onRotatePage}
              onDuplicatePage={onDuplicatePage}
              onDeletePage={onDeletePage}
              onInsertBlankAfter={onInsertBlankAfter}
              isDragTarget={dragOverIdx === idx && dragIdx !== idx}
              onDragStart={(e, i) => {
                setDragIdx(i);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e, i) => {
                e.preventDefault();
                setDragOverIdx(i);
              }}
              onDrop={(e, targetI) => {
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== targetI) {
                  onReorderPages(dragIdx, targetI);
                }
                setDragIdx(null);
                setDragOverIdx(null);
              }}
            />
          );
        })}
      </div>
    </aside>
  );
}
