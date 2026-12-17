import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  RotateCw,
  Copy,
  Trash2,
  FilePlus2,
  Layers,
  Scissors,
  Upload,
  ArrowUp,
  ArrowDown,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  mergeMultipleFiles,
  splitPdfDocument,
  triggerFileDownload,
  formatFileSize,
} from '../../utils/pdfEditorEngine';

export default function PageManagerModal({
  isOpen,
  initialTab = 'organize', // 'organize' | 'merge' | 'split'
  onClose,
  pages,
  currentBytes,
  currentFileName,
  onRotatePage,
  onDuplicatePage,
  onDeletePage,
  onInsertBlankAfter,
  onReorderPages,
  onInsertPdfAt,
  onLoadMergedIntoEditor,
  onExportCurrentBytes,
}) {
  const [tab, setTab] = useState(initialTab);
  const [dragIdx, setDragIdx] = useState(null);

  useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  // Merge state
  const [mergeQueue, setMergeQueue] = useState([]);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [mergeError, setMergeError] = useState('');

  // Split state
  const [splitMode, setSplitMode] = useState('range');
  const [splitRangeStr, setSplitRangeStr] = useState('1-2');
  const [pagesPerSplit, setPagesPerSplit] = useState(2);
  const [splitBusy, setSplitBusy] = useState(false);
  const [splitMessage, setSplitMessage] = useState('');
  const [splitError, setSplitError] = useState('');

  const insertPdfInputRef = useRef(null);
  const insertTargetIdxRef = useRef(pages.length - 1);
  const mergeInputRef = useRef(null);

  if (!isOpen) return null;

  const handleInsertPdfSelected = async (file) => {
    if (!file) return;
    const buf = new Uint8Array(await file.arrayBuffer());
    await onInsertPdfAt(buf, file.name, insertTargetIdxRef.current);
  };

  const handleAddMergeFiles = async (fileList) => {
    setMergeError('');
    const items = [];
    for (const f of Array.from(fileList || [])) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      items.push({ id: `mq-${Date.now()}-${Math.random()}`, name: f.name, size: f.size, bytes });
    }
    setMergeQueue((prev) => [...prev, ...items]);
  };

  const handleIncludeCurrentDoc = async () => {
    setMergeError('');
    setMergeBusy(true);
    try {
      const bytes = onExportCurrentBytes ? await onExportCurrentBytes() : currentBytes;
      if (!bytes) throw new Error('No active document loaded.');
      setMergeQueue((prev) => [
        { id: `mq-curr-${Date.now()}`, name: `${currentFileName || 'Current_Doc.pdf'} (Edited)`, size: bytes.byteLength, bytes },
        ...prev,
      ]);
    } catch (err) {
      setMergeError(err.message);
    } finally {
      setMergeBusy(false);
    }
  };

  const runMerge = async (openInEditor = false) => {
    setMergeError('');
    setMergeBusy(true);
    try {
      const { bytes } = await mergeMultipleFiles(mergeQueue);
      if (openInEditor) {
        await onLoadMergedIntoEditor(bytes, 'merged_document.pdf');
        onClose();
      } else {
        triggerFileDownload(bytes, 'professorvirus_merged.pdf', 'application/pdf');
      }
    } catch (err) {
      setMergeError(err.message || 'Merge failed.');
    } finally {
      setMergeBusy(false);
    }
  };

  const runSplit = async () => {
    setSplitError('');
    setSplitMessage('');
    setSplitBusy(true);
    try {
      const bytesToSplit = onExportCurrentBytes ? await onExportCurrentBytes() : currentBytes;
      if (!bytesToSplit) throw new Error('Load a PDF first to split its pages.');
      const res = await splitPdfDocument(bytesToSplit, {
        mode: splitMode,
        rangeStr: splitRangeStr,
        pagesPerSplit,
      });
      triggerFileDownload(
        res.bytes,
        res.fileName,
        res.isZip ? 'application/zip' : 'application/pdf'
      );
      setSplitMessage(`Successfully downloaded ${res.fileName}`);
    } catch (err) {
      setSplitError(err.message || 'Split failed.');
    } finally {
      setSplitBusy(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        zIndex: 10006,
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
          border: '1.5px solid #E4E4E7',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid #E4E4E7',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#111111" />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1F2421' }}>
              Page Management, Merge & Split
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              border: '1px solid #E4E4E7',
              backgroundColor: '#FFFFFF',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div style={{ display: 'flex', gap: '8px', padding: '12px 20px', borderBottom: '1px solid #E4E4E7' }}>
          {[
            { id: 'organize', label: `Organize Pages (${pages.length})`, icon: Layers },
            { id: 'merge', label: 'Merge Multiple PDFs', icon: FilePlus2 },
            { id: 'split', label: 'Split / Extract Range', icon: Scissors },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid #111111' : '1px solid #E4E4E7',
                  backgroundColor: active ? '#111111' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#44403C',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
          <input
            ref={insertPdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleInsertPdfSelected(f);
              e.target.value = '';
            }}
          />

          {tab === 'organize' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', color: '#5A5248', fontWeight: 600 }}>
                  Drag and drop cards to reorder pages, rotate, duplicate, delete, or insert pages from another PDF.
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => onInsertBlankAfter(pages.length - 1)}
                    style={secondaryBtn}
                  >
                    <FilePlus2 size={14} /> + Blank Page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      insertTargetIdxRef.current = pages.length - 1;
                      insertPdfInputRef.current?.click();
                    }}
                    style={primaryBtn}
                  >
                    <Upload size={14} /> Insert Another PDF
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
                  gap: '12px',
                }}
              >
                {pages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx !== null && dragIdx !== idx) onReorderPages(dragIdx, idx);
                      setDragIdx(null);
                    }}
                    style={{
                      border: '1.5px solid #E4E4E7',
                      borderRadius: '14px',
                      padding: '12px',
                      backgroundColor: '#FFFFFF',
                      cursor: 'grab',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800, color: '#111111' }}>
                        <span>Page {idx + 1}</span>
                        <span>{(pg.originalRotation + pg.extraRotation) % 360}°</span>
                      </div>
                      <div
                        style={{
                          marginTop: '6px',
                          height: '74px',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E4E4E7',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#64748B',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                        }}
                      >
                        <FileText size={20} color="#111111" />
                        <span>{pg.isBlank ? 'Blank Page' : `Source #${pg.sourcePageIndex + 1}`}</span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                      <button type="button" title="Rotate 90°" onClick={() => onRotatePage(idx)} style={gridActionBtn}>
                        <RotateCw size={12} />
                      </button>
                      <button type="button" title="Duplicate" onClick={() => onDuplicatePage(idx)} style={gridActionBtn}>
                        <Copy size={12} />
                      </button>
                      <button
                        type="button"
                        title="Insert blank after"
                        onClick={() => onInsertBlankAfter(idx)}
                        style={gridActionBtn}
                      >
                        <FilePlus2 size={12} />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        disabled={pages.length <= 1}
                        onClick={() => pages.length > 1 && onDeletePage(idx)}
                        style={{ ...gridActionBtn, color: pages.length > 1 ? '#DC2626' : '#CBD5E1' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'merge' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <input
                ref={mergeInputRef}
                type="file"
                multiple
                accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleAddMergeFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => mergeInputRef.current?.click()} style={primaryBtn}>
                  <Upload size={14} /> Add PDFs / Images
                </button>
                {pages.length > 0 && (
                  <button type="button" onClick={handleIncludeCurrentDoc} style={secondaryBtn}>
                    <FilePlus2 size={14} /> Include Current Edited Document
                  </button>
                )}
              </div>

              {mergeError && (
                <div style={errorBox}>
                  <AlertCircle size={15} /> {mergeError}
                </div>
              )}

              {mergeQueue.length === 0 ? (
                <div
                  onClick={() => mergeInputRef.current?.click()}
                  style={{
                    border: '2px dashed #D4D4D8',
                    borderRadius: '14px',
                    padding: '32px',
                    textAlign: 'center',
                    backgroundColor: '#FFFFFF',
                    cursor: 'pointer',
                    color: '#64748B',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                  }}
                >
                  Click to add multiple PDF files or JPG/PNG images to merge cleanly in order.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {mergeQueue.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #E4E4E7',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1F2421' }}>
                        {idx + 1}. {item.name}{' '}
                        <span style={{ color: '#64748B', fontWeight: 500 }}>({formatFileSize(item.size)})</span>
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...mergeQueue];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            setMergeQueue(next);
                          }}
                          style={gridActionBtn}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === mergeQueue.length - 1}
                          onClick={() => {
                            const next = [...mergeQueue];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            setMergeQueue(next);
                          }}
                          style={gridActionBtn}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMergeQueue((prev) => prev.filter((x) => x.id !== item.id))}
                          style={{ ...gridActionBtn, color: '#DC2626' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {mergeQueue.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={mergeBusy}
                    onClick={() => runMerge(true)}
                    style={secondaryBtn}
                  >
                    {mergeBusy ? <Loader2 size={14} className="animate-spin" /> : <Layers size={14} />}
                    Open Merged in Editor
                  </button>
                  <button
                    type="button"
                    disabled={mergeBusy}
                    onClick={() => runMerge(false)}
                    style={primaryBtn}
                  >
                    {mergeBusy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    Merge & Download PDF
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'split' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '520px' }}>
              <div style={{ fontSize: '0.82rem', color: '#44403C', fontWeight: 600 }}>
                Total pages in current document: <strong>{pages.length}</strong>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { id: 'range', label: 'Page Range' },
                  { id: 'fixed', label: 'Every N Pages' },
                  { id: 'all', label: 'Extract All Pages' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSplitMode(m.id)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: splitMode === m.id ? '1.5px solid #111111' : '1px solid #E4E4E7',
                      backgroundColor: splitMode === m.id ? '#F4F4F5' : '#FFFFFF',
                      color: splitMode === m.id ? '#111111' : '#44403C',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {splitMode === 'range' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#5A5248', marginBottom: '6px' }}>
                    Page Ranges (e.g. 1-3 or 1-2, 4-5)
                  </label>
                  <input
                    type="text"
                    value={splitRangeStr}
                    onChange={(e) => setSplitRangeStr(e.target.value)}
                    placeholder="1-3, 5"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1.5px solid #D4D4D8',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  />
                </div>
              )}

              {splitMode === 'fixed' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#5A5248', marginBottom: '6px' }}>
                    Pages per split file
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, pages.length)}
                    value={pagesPerSplit}
                    onChange={(e) => setPagesPerSplit(Math.max(1, Number(e.target.value) || 1))}
                    style={{
                      width: '140px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1.5px solid #D4D4D8',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  />
                </div>
              )}

              {splitError && (
                <div style={errorBox}>
                  <AlertCircle size={15} /> {splitError}
                </div>
              )}
              {splitMessage && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    color: '#15803D',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={16} /> {splitMessage}
                </div>
              )}

              <button type="button" disabled={splitBusy} onClick={runSplit} style={primaryBtn}>
                {splitBusy ? <Loader2 size={15} className="animate-spin" /> : <Scissors size={15} />}
                Split & Download {splitMode === 'range' && !splitRangeStr.includes(',') ? 'PDF' : 'ZIP / PDF'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const primaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 14px',
  borderRadius: '10px',
  border: 'none',
  backgroundColor: '#111111',
  color: '#FFFFFF',
  fontSize: '0.8rem',
  fontWeight: 800,
  cursor: 'pointer',
};

const secondaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 14px',
  borderRadius: '10px',
  border: '1.5px solid #D4D4D8',
  backgroundColor: '#FFFFFF',
  color: '#1F2421',
  fontSize: '0.8rem',
  fontWeight: 800,
  cursor: 'pointer',
};

const gridActionBtn = {
  height: '28px',
  borderRadius: '7px',
  border: '1px solid #E4E4E7',
  backgroundColor: '#FFFFFF',
  color: '#44403C',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const errorBox = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 12px',
  borderRadius: '10px',
  backgroundColor: '#FEF2F2',
  border: '1px solid #FECACA',
  color: '#B91C1C',
  fontSize: '0.8rem',
  fontWeight: 700,
};
