import React from 'react';
import {
  FileText,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Download,
  Save,
  Maximize2,
  Minimize2,
  PanelLeft,
  SlidersHorizontal,
  Layers,
  Wrench,
  FolderOpen,
  Check,
  Loader2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

export default function EditorTopBar({
  fileName,
  onFileNameChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomChange,
  onFitWidth,
  onFitPage,
  onSaveDraft,
  hasUnsavedChanges,
  lastSavedAt,
  isExporting,
  onDownload,
  onOpenFilePicker,
  onOpenPageManager,
  onOpenUtilities,
  showLeftSidebar,
  onToggleLeftSidebar,
  showRightSidebar,
  onToggleRightSidebar,
  isFullscreen,
  onToggleFullscreen,
  onExitEditor,
  pageCount,
}) {
  return (
    <header
      className="pv-pdf-topbar"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '8px 12px',
        backgroundColor: '#FFFFFF',
        borderBottom: '1.5px solid #E8E2D5',
        boxShadow: '0 2px 8px rgba(31, 36, 33, 0.04)',
        minHeight: '54px',
        flexWrap: 'nowrap',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        zIndex: 40,
      }}
    >
      {/* Left: Brand, Back/Open, Editable File Name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexShrink: 0 }}>
        <button
          type="button"
          onClick={onExitEditor}
          title="Back to PDF Editor Home"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: '10px',
            border: '1px solid #E8E2D5',
            backgroundColor: '#FAF7F2',
            color: '#5A5248',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <button
          type="button"
          onClick={onToggleLeftSidebar}
          title="Toggle Pages Sidebar"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            border: showLeftSidebar ? '1.5px solid #861820' : '1px solid #E8E2D5',
            backgroundColor: showLeftSidebar ? '#FDF2F2' : '#FFFFFF',
            color: showLeftSidebar ? '#861820' : '#44403C',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <PanelLeft size={16} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '10px',
            backgroundColor: '#FAF7F2',
            border: '1px solid #E8E2D5',
            maxWidth: '220px',
          }}
        >
          <FileText size={15} color="#861820" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={fileName}
            onChange={(e) => onFileNameChange(e.target.value)}
            aria-label="Document file name"
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#1F2421',
              width: '125px',
              minWidth: '75px',
            }}
          />
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              color: '#861820',
              backgroundColor: '#FDE8E8',
              padding: '2px 6px',
              borderRadius: '6px',
              flexShrink: 0,
            }}
          >
            {pageCount}p
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenFilePicker}
          title="Open another PDF"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: '10px',
            border: '1px solid #E8E2D5',
            backgroundColor: '#FFFFFF',
            color: '#44403C',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <FolderOpen size={14} color="#861820" />
          <span className="hidden md:inline">Open</span>
        </button>
      </div>

      {/* Center: Undo/Redo, Zoom Controls, Page Manager & Utilities */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {/* Undo / Redo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FAF7F2',
            border: '1px solid #E8E2D5',
            borderRadius: '10px',
            padding: '2px',
          }}
        >
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            style={{
              width: '30px',
              height: '30px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'transparent',
              color: canUndo ? '#1F2421' : '#C2B9AC',
              cursor: canUndo ? 'pointer' : 'not-allowed',
            }}
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            style={{
              width: '30px',
              height: '30px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'transparent',
              color: canRedo ? '#1F2421' : '#C2B9AC',
              cursor: canRedo ? 'pointer' : 'not-allowed',
            }}
          >
            <Redo2 size={15} />
          </button>
        </div>

        {/* Zoom Controls */}
        <div
          className="hidden lg:flex"
          style={{
            alignItems: 'center',
            gap: '2px',
            backgroundColor: '#FAF7F2',
            border: '1px solid #E8E2D5',
            borderRadius: '10px',
            padding: '2px 4px',
          }}
        >
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.4, +(zoom - 0.15).toFixed(2)))}
            title="Zoom Out"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#44403C',
            }}
          >
            <ZoomOut size={14} />
          </button>

          <select
            value={Math.round(zoom * 100)}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'fit-width') onFitWidth();
              else if (v === 'fit-page') onFitPage();
              else onZoomChange(Number(v) / 100);
            }}
            aria-label="Zoom percentage"
            style={{
              border: 'none',
              backgroundColor: 'transparent',
              fontSize: '0.78rem',
              fontWeight: 800,
              color: '#1F2421',
              cursor: 'pointer',
              outline: 'none',
              padding: '2px 4px',
            }}
          >
            <option value="fit-width">Fit Width</option>
            <option value="fit-page">Fit Page</option>
            {[50, 75, 90, 100, 115, 125, 150, 200, 250].map((pct) => (
              <option key={pct} value={pct}>
                {pct}%
              </option>
            ))}
            {![50, 75, 90, 100, 115, 125, 150, 200, 250].includes(Math.round(zoom * 100)) && (
              <option value={Math.round(zoom * 100)}>{Math.round(zoom * 100)}%</option>
            )}
          </select>

          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3, +(zoom + 0.15).toFixed(2)))}
            title="Zoom In"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#44403C',
            }}
          >
            <ZoomIn size={14} />
          </button>
        </div>

        {/* Page Management */}
        <button
          type="button"
          onClick={onOpenPageManager}
          title="Merge, Split, Reorder & Insert Pages"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: '10px',
            border: '1px solid #E8D3B0',
            backgroundColor: '#FEF9EE',
            color: '#8A5D00',
            fontSize: '0.78rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <Layers size={14} />
          <span className="hidden sm:inline">Pages</span>
        </button>

        {/* PDF Utilities */}
        <button
          type="button"
          onClick={onOpenUtilities}
          title="Compress, Convert to Word/JPG, Watermark, Page Numbers, Protect/Unlock"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: '10px',
            border: '1px solid #E8E2D5',
            backgroundColor: '#FFFFFF',
            color: '#1F2421',
            fontSize: '0.78rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <Wrench size={14} color="#861820" />
          <span className="hidden sm:inline">Utilities</span>
        </button>
      </div>

      {/* Right: Privacy Indicator, Save, Inspector Toggle, Fullscreen, Download */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        <span
          className="hidden xl:inline-flex"
          title="All editing runs locally in your browser. Files are never stored on servers."
          style={{
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.72rem',
            fontWeight: 700,
            color: '#15803D',
            backgroundColor: '#F0FDF4',
            border: '1px solid #BBF7D0',
            padding: '4px 8px',
            borderRadius: '999px',
          }}
        >
          <ShieldCheck size={13} /> Local Privacy
        </span>

        <button
          type="button"
          onClick={onSaveDraft}
          title="Apply & save current working state"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 11px',
            borderRadius: '10px',
            border: '1px solid #E8E2D5',
            backgroundColor: hasUnsavedChanges ? '#FFFBEB' : '#FFFFFF',
            color: hasUnsavedChanges ? '#B45309' : '#15803D',
            fontSize: '0.78rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {hasUnsavedChanges ? <Save size={14} /> : <Check size={14} />}
          <span className="hidden sm:inline">
            {hasUnsavedChanges ? 'Save' : lastSavedAt ? 'Saved' : 'Save'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleRightSidebar}
          title="Toggle Properties Inspector"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            border: showRightSidebar ? '1.5px solid #861820' : '1px solid #E8E2D5',
            backgroundColor: showRightSidebar ? '#FDF2F2' : '#FFFFFF',
            color: showRightSidebar ? '#861820' : '#44403C',
            cursor: 'pointer',
          }}
        >
          <SlidersHorizontal size={15} />
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="hidden md:inline-flex"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            border: '1px solid #E8E2D5',
            backgroundColor: '#FFFFFF',
            color: '#44403C',
            cursor: 'pointer',
          }}
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={isExporting}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '10px',
            border: 'none',
            background: 'linear-gradient(135deg, #861820 0%, #631016 100%)',
            color: '#FFFFFF',
            fontSize: '0.82rem',
            fontWeight: 800,
            cursor: isExporting ? 'wait' : 'pointer',
            boxShadow: '0 3px 10px rgba(134, 24, 32, 0.25)',
            whiteSpace: 'nowrap',
          }}
        >
          {isExporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          <span>{isExporting ? 'Exporting...' : 'Download PDF'}</span>
        </button>
      </div>
    </header>
  );
}
