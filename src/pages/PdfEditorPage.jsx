import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  UploadCloud,
  FilePlus2,
  ShieldCheck,
  Sparkles,
  Layers,
  Minimize2,
  FileSpreadsheet,
  FileText,
  Lock,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  AlertCircle,
  Loader2,
  CheckCircle2,
  X,
  ArrowLeft,
} from 'lucide-react';
import {
  createBlankPdfBytes,
  loadPdfDocumentSource,
  exportEditedPdf,
  convertImagesToPdf,
  triggerFileDownload,
  formatFileSize,
  detectBufferType,
  MAX_PDF_FILE_BYTES,
} from '../utils/pdfEditorEngine';
import EditorTopBar from '../components/pdf-editor/EditorTopBar';
import ToolRibbon from '../components/pdf-editor/ToolRibbon';
import ThumbnailSidebar from '../components/pdf-editor/ThumbnailSidebar';
import PdfPageCanvas from '../components/pdf-editor/PdfPageCanvas';
import PropertiesSidebar from '../components/pdf-editor/PropertiesSidebar';
import SignatureModal from '../components/pdf-editor/SignatureModal';
import PageManagerModal from '../components/pdf-editor/PageManagerModal';
import PdfUtilitiesModal from '../components/pdf-editor/PdfUtilitiesModal';

const SAVED_SIGS_KEY = 'pv_pdf_editor_signatures_v1';

export default function PdfEditorPage({ onNavigate }) {
  // Loaded document state
  const [hasDocument, setHasDocument] = useState(false);
  const [fileName, setFileName] = useState('Untitled_Document.pdf');
  const [sourceDocsMap, setSourceDocsMap] = useState({});
  const [pages, setPages] = useState([]);
  const [annotationsByPage, setAnnotationsByPage] = useState({});
  const [textPatchesByPage, setTextPatchesByPage] = useState({});
  const [formValues, setFormValues] = useState({});
  const [hasFormFields, setHasFormFields] = useState(false);

  const [pageNumbersConfig, setPageNumbersConfig] = useState({
    enabled: false,
    position: 'bottom-center',
    format: 'Page {n} of {total}',
    startNumber: 1,
    fontSize: 10,
    color: '#475569',
  });
  const [watermarkConfig, setWatermarkConfig] = useState({
    enabled: false,
    text: 'CONFIDENTIAL',
    fontSize: 44,
    opacity: 0.2,
    angle: 45,
    color: '#861820',
  });

  // Undo/Redo history stacks
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);

  // Editor UI states
  const [activeTool, setActiveTool] = useState('select');
  const [toolDefaults, setToolDefaults] = useState({
    color: '#111827',
    fontSize: 14,
    strokeWidth: 2.5,
  });
  const [selectedAnnId, setSelectedAnnId] = useState(null);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1.1);
  const [showLeftSidebar, setShowLeftSidebar] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showRightSidebar, setShowRightSidebar] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1200 : false
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Loading / Status / Error
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'error'|'success', msg }

  // Password prompt modal state when loading encrypted PDF
  const [passwordModal, setPasswordModal] = useState(null); // { bytes, fileName, error }
  const [promptPwd, setPromptPwd] = useState('');

  // Feature Modals
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [pageManagerState, setPageManagerState] = useState({ open: false, tab: 'organize' });
  const [utilitiesState, setUtilitiesState] = useState({ open: false, tab: 'compress' });

  // Saved signatures in browser storage
  const [savedSignatures, setSavedSignatures] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_SIGS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const workspaceRef = useRef(null);
  const canvasScrollRef = useRef(null);

  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 4500);
  }, []);

  // Push deep snapshot into Undo history before mutating state
  const pushUndoSnapshot = useCallback(() => {
    setHistoryPast((prev) => [
      ...prev.slice(-39),
      {
        pages: JSON.parse(JSON.stringify(pages)),
        annotationsByPage: JSON.parse(JSON.stringify(annotationsByPage)),
        textPatchesByPage: JSON.parse(JSON.stringify(textPatchesByPage)),
        formValues: { ...formValues },
        pageNumbersConfig: { ...pageNumbersConfig },
        watermarkConfig: { ...watermarkConfig },
      },
    ]);
    setHistoryFuture([]);
    setHasUnsavedChanges(true);
  }, [pages, annotationsByPage, textPatchesByPage, formValues, pageNumbersConfig, watermarkConfig]);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const prevSnapshot = historyPast[historyPast.length - 1];
    const currentSnapshot = {
      pages: JSON.parse(JSON.stringify(pages)),
      annotationsByPage: JSON.parse(JSON.stringify(annotationsByPage)),
      textPatchesByPage: JSON.parse(JSON.stringify(textPatchesByPage)),
      formValues: { ...formValues },
      pageNumbersConfig: { ...pageNumbersConfig },
      watermarkConfig: { ...watermarkConfig },
    };
    setHistoryFuture((f) => [currentSnapshot, ...f]);
    setHistoryPast((p) => p.slice(0, -1));
    setPages(prevSnapshot.pages);
    setAnnotationsByPage(prevSnapshot.annotationsByPage);
    setTextPatchesByPage(prevSnapshot.textPatchesByPage);
    setFormValues(prevSnapshot.formValues);
    setPageNumbersConfig(prevSnapshot.pageNumbersConfig);
    setWatermarkConfig(prevSnapshot.watermarkConfig);
    setSelectedAnnId(null);
  }, [historyPast, pages, annotationsByPage, textPatchesByPage, formValues, pageNumbersConfig, watermarkConfig]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const nextSnapshot = historyFuture[0];
    const currentSnapshot = {
      pages: JSON.parse(JSON.stringify(pages)),
      annotationsByPage: JSON.parse(JSON.stringify(annotationsByPage)),
      textPatchesByPage: JSON.parse(JSON.stringify(textPatchesByPage)),
      formValues: { ...formValues },
      pageNumbersConfig: { ...pageNumbersConfig },
      watermarkConfig: { ...watermarkConfig },
    };
    setHistoryPast((p) => [...p, currentSnapshot]);
    setHistoryFuture((f) => f.slice(1));
    setPages(nextSnapshot.pages);
    setAnnotationsByPage(nextSnapshot.annotationsByPage);
    setTextPatchesByPage(nextSnapshot.textPatchesByPage);
    setFormValues(nextSnapshot.formValues);
    setPageNumbersConfig(nextSnapshot.pageNumbersConfig);
    setWatermarkConfig(nextSnapshot.watermarkConfig);
    setSelectedAnnId(null);
  }, [historyFuture, pages, annotationsByPage, textPatchesByPage, formValues, pageNumbersConfig, watermarkConfig]);

  // Open raw PDF bytes into the Editor Workspace
  const openBytesInEditor = useCallback(async (rawBytes, docName = 'document.pdf', password = '') => {
    setIsLoadingDoc(true);
    try {
      const loaded = await loadPdfDocumentSource(rawBytes, docName, password);
      const initialForms = {};
      loaded.formFields.forEach((f) => {
        initialForms[f.name] = f.value;
      });

      setSourceDocsMap({
        primary: {
          bytes: loaded.bytes,
          pdfjsDoc: loaded.pdfjsDoc,
          pdfLibDoc: loaded.pdfLibDoc,
        },
      });
      setPages(loaded.pages);
      setAnnotationsByPage({});
      setTextPatchesByPage({});
      setFormValues(initialForms);
      setHasFormFields(loaded.formFields.length > 0);
      setFileName(docName);
      setHistoryPast([]);
      setHistoryFuture([]);
      setSelectedAnnId(null);
      setCurrentPageIdx(0);
      setHasUnsavedChanges(false);
      setPasswordModal(null);
      setPromptPwd('');
      setHasDocument(true);

      // Compute responsive initial fit-width zoom
      if (typeof window !== 'undefined' && loaded.pages[0]) {
        const availW = window.innerWidth < 1024 ? window.innerWidth - 36 : Math.min(780, window.innerWidth - 520);
        const autoZoom = Math.max(0.55, Math.min(1.25, +(availW / (loaded.pages[0].widthPt || 595)).toFixed(2)));
        setZoom(autoZoom);
      }
      showToast('success', `Loaded "${docName}" (${loaded.pages.length} page${loaded.pages.length > 1 ? 's' : ''})`);
    } catch (err) {
      if (err.code === 'NEED_PASSWORD' || err.code === 'INCORRECT_PASSWORD') {
        setPasswordModal({
          bytes: rawBytes,
          fileName: docName,
          error: err.code === 'INCORRECT_PASSWORD' ? err.message : '',
        });
      } else {
        showToast('error', err.message || 'Unable to open PDF document.');
      }
    } finally {
      setIsLoadingDoc(false);
    }
  }, [showToast]);

  // Handle dropped / picked files (PDF or images)
  const handleFilesUploaded = useCallback(async (fileList) => {
    const arr = Array.from(fileList || []);
    if (arr.length === 0) return;

    const first = arr[0];
    if (first.size > MAX_PDF_FILE_BYTES) {
      showToast('error', `File "${first.name}" exceeds the ${formatFileSize(MAX_PDF_FILE_BYTES)} limit.`);
      return;
    }

    const firstBytes = new Uint8Array(await first.arrayBuffer());
    const type = detectBufferType(firstBytes);

    if (type === 'pdf') {
      await openBytesInEditor(firstBytes, first.name);
      return;
    }

    if (['png', 'jpeg', 'webp'].includes(type)) {
      setIsLoadingDoc(true);
      try {
        const imageFiles = arr.filter((f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(f.name));
        const pdfBytes = await convertImagesToPdf(imageFiles, { pageSize: 'a4' });
        await openBytesInEditor(pdfBytes, `${first.name.replace(/\.[^.]+$/, '')}.pdf`);
      } catch (err) {
        showToast('error', err.message || 'Failed to convert images to PDF.');
        setIsLoadingDoc(false);
      }
      return;
    }

    showToast('error', 'Unsupported file type. Please upload a PDF, JPG, PNG, or WEBP file.');
  }, [openBytesInEditor, showToast]);

  const handleStartBlankPdf = async () => {
    setIsLoadingDoc(true);
    try {
      const blankBytes = await createBlankPdfBytes();
      await openBytesInEditor(blankBytes, 'ProfessorVirus_Document.pdf');
    } catch (err) {
      showToast('error', err.message || 'Failed to create blank PDF.');
      setIsLoadingDoc(false);
    }
  };

  // Export clean vector PDF bytes (reused by Save, Download, Utilities, Page Manager)
  const buildCurrentExportBytes = useCallback(async () => {
    const res = await exportEditedPdf({
      sourceDocsMap,
      pages,
      annotationsByPage,
      textPatchesByPage,
      formValues,
      pageNumbersConfig,
      watermarkConfig,
    });
    return res.bytes;
  }, [sourceDocsMap, pages, annotationsByPage, textPatchesByPage, formValues, pageNumbersConfig, watermarkConfig]);

  const handleSaveDraft = async () => {
    try {
      const bytes = await buildCurrentExportBytes();
      // Verify output can be reopened cleanly
      await loadPdfDocumentSource(bytes, fileName);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date());
      showToast('success', 'Edits validated and saved to active session.');
    } catch (err) {
      showToast('error', err.message || 'Failed to validate current document.');
    }
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const bytes = await buildCurrentExportBytes();
      // Verification reopen check as required
      const verified = await loadPdfDocumentSource(bytes, fileName);
      const outName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
      triggerFileDownload(bytes, outName, 'application/pdf');
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date());
      showToast('success', `Exported & verified "${outName}" (${verified.pages.length} pages, ${formatFileSize(bytes.byteLength)}).`);
    } catch (err) {
      showToast('error', err.message || 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  // Annotation CRUD
  const handleAddAnnotation = useCallback((pageId, ann) => {
    pushUndoSnapshot();
    setAnnotationsByPage((prev) => ({
      ...prev,
      [pageId]: [...(prev[pageId] || []), ann],
    }));
  }, [pushUndoSnapshot]);

  const handleUpdateAnnotation = useCallback((annId, patch) => {
    pushUndoSnapshot();
    setAnnotationsByPage((prev) => {
      const next = {};
      for (const [pid, list] of Object.entries(prev)) {
        next[pid] = list.map((a) => (a.id === annId ? { ...a, ...patch } : a));
      }
      return next;
    });
  }, [pushUndoSnapshot]);

  const handleDeleteAnnotation = useCallback((annId, silent = false) => {
    if (!silent) pushUndoSnapshot();
    setAnnotationsByPage((prev) => {
      const next = {};
      for (const [pid, list] of Object.entries(prev)) {
        next[pid] = list.filter((a) => a.id !== annId);
      }
      return next;
    });
    if (selectedAnnId === annId) setSelectedAnnId(null);
  }, [pushUndoSnapshot, selectedAnnId]);

  const handleDuplicateAnnotation = useCallback((ann) => {
    const newId = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let targetPid = pages[currentPageIdx]?.id;
    for (const [pid, list] of Object.entries(annotationsByPage)) {
      if (list.some((a) => a.id === ann.id)) {
        targetPid = pid;
        break;
      }
    }
    if (!targetPid) return;
    handleAddAnnotation(targetPid, {
      ...ann,
      id: newId,
      xPct: Math.min(90, (ann.xPct || 0) + 3),
      yPct: Math.min(90, (ann.yPct || 0) + 3),
    });
    setSelectedAnnId(newId);
  }, [annotationsByPage, currentPageIdx, handleAddAnnotation, pages]);

  const handleReorderAnnotationLayer = useCallback((annId, direction) => {
    pushUndoSnapshot();
    setAnnotationsByPage((prev) => {
      const next = {};
      for (const [pid, list] of Object.entries(prev)) {
        const idx = list.findIndex((a) => a.id === annId);
        if (idx === -1) {
          next[pid] = list;
          continue;
        }
        const copy = [...list];
        if (direction === 'up' && idx < copy.length - 1) {
          [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
        } else if (direction === 'down' && idx > 0) {
          [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
        }
        next[pid] = copy;
      }
      return next;
    });
  }, [pushUndoSnapshot]);

  const handleSaveTextPatch = useCallback((pageId, patch) => {
    pushUndoSnapshot();
    setTextPatchesByPage((prev) => {
      const list = prev[pageId] || [];
      const existsIdx = list.findIndex((p) => p.runId === patch.runId);
      const updated = existsIdx >= 0
        ? list.map((p, i) => (i === existsIdx ? patch : p))
        : [...list, patch];
      return { ...prev, [pageId]: updated };
    });
  }, [pushUndoSnapshot]);

  // Page Operations
  const handleRotatePage = (idx) => {
    pushUndoSnapshot();
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, extraRotation: (p.extraRotation + 90) % 360 } : p))
    );
  };

  const handleDuplicatePage = (idx) => {
    pushUndoSnapshot();
    const orig = pages[idx];
    if (!orig) return;
    const newId = `pg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const clone = { ...orig, id: newId };
    const origAnns = (annotationsByPage[orig.id] || []).map((a) => ({
      ...a,
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    setPages((prev) => [...prev.slice(0, idx + 1), clone, ...prev.slice(idx + 1)]);
    if (origAnns.length > 0) {
      setAnnotationsByPage((prev) => ({ ...prev, [newId]: origAnns }));
    }
  };

  const handleDeletePage = (idx) => {
    if (pages.length <= 1) return;
    pushUndoSnapshot();
    const targetId = pages[idx].id;
    setPages((prev) => prev.filter((_, i) => i !== idx));
    setAnnotationsByPage((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    if (currentPageIdx >= pages.length - 1) {
      setCurrentPageIdx(Math.max(0, pages.length - 2));
    }
  };

  const handleInsertBlankAfter = (idx) => {
    pushUndoSnapshot();
    const refPage = pages[idx] || pages[0];
    const newPage = {
      id: `pg-blank-${Date.now()}`,
      sourceDocId: 'blank',
      sourcePageIndex: 0,
      originalRotation: 0,
      extraRotation: 0,
      widthPt: refPage?.widthPt || 595.28,
      heightPt: refPage?.heightPt || 841.89,
      isBlank: true,
    };
    setPages((prev) => [...prev.slice(0, idx + 1), newPage, ...prev.slice(idx + 1)]);
  };

  const handleReorderPages = (fromIdx, toIdx) => {
    pushUndoSnapshot();
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setCurrentPageIdx(toIdx);
  };

  const handleInsertPdfAt = async (rawBytes, docName, afterIdx) => {
    try {
      const loaded = await loadPdfDocumentSource(rawBytes, docName);
      pushUndoSnapshot();
      const docKey = `ext-${Date.now()}`;
      setSourceDocsMap((prev) => ({
        ...prev,
        [docKey]: { bytes: loaded.bytes, pdfjsDoc: loaded.pdfjsDoc, pdfLibDoc: loaded.pdfLibDoc },
      }));
      const inserted = loaded.pages.map((p) => ({ ...p, sourceDocId: docKey }));
      setPages((prev) => [...prev.slice(0, afterIdx + 1), ...inserted, ...prev.slice(afterIdx + 1)]);
      showToast('success', `Inserted ${inserted.length} page(s) from "${docName}".`);
    } catch (err) {
      showToast('error', err.message || 'Failed to insert external PDF.');
    }
  };

  // Image & Signature placement onto active page
  const handleInsertImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const targetPage = pages[currentPageIdx] || pages[0];
        if (!targetPage) return;
        const aspect = (img.width || 200) / (img.height || 100);
        const wPct = 30;
        const pageAspect = (targetPage.widthPt || 595) / (targetPage.heightPt || 842);
        const hPct = Math.min(70, (wPct * pageAspect) / aspect);
        const id = `ann-${Date.now()}`;
        handleAddAnnotation(targetPage.id, {
          id,
          type: 'image',
          dataUrl: reader.result,
          xPct: 20,
          yPct: 20,
          wPct,
          hPct,
          opacity: 1,
        });
        setActiveTool('select');
        setSelectedAnnId(id);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleApplySignature = ({ dataUrl, aspectRatio }) => {
    const targetPage = pages[currentPageIdx] || pages[0];
    if (!targetPage) return;
    const wPct = 24;
    const pageAspect = (targetPage.widthPt || 595) / (targetPage.heightPt || 842);
    const hPct = Math.max(4, Math.min(35, (wPct * pageAspect) / (aspectRatio || 2.5)));
    const id = `ann-sig-${Date.now()}`;
    handleAddAnnotation(targetPage.id, {
      id,
      type: 'signature',
      dataUrl,
      xPct: 35,
      yPct: 68,
      wPct,
      hPct,
      opacity: 1,
    });
    setActiveTool('select');
    setSelectedAnnId(id);

    // Save signature locally if new
    if (!savedSignatures.some((s) => s.dataUrl === dataUrl)) {
      const updated = [{ id: `sig-${Date.now()}`, dataUrl, aspectRatio }, ...savedSignatures].slice(0, 6);
      setSavedSignatures(updated);
      try { localStorage.setItem(SAVED_SIGS_KEY, JSON.stringify(updated)); } catch {}
    }
  };

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete, Escape)
  useEffect(() => {
    if (!hasDocument) return;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isEditingInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isEditingInput) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isEditingInput) {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnnId && !isEditingInput) {
        e.preventDefault();
        handleDeleteAnnotation(selectedAnnId);
      } else if (e.key === 'Escape') {
        setSelectedAnnId(null);
        setActiveTool('select');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasDocument, selectedAnnId, handleUndo, handleRedo, handleDeleteAnnotation]);

  // Scroll to page helper
  const scrollToPage = (idx) => {
    const clamped = Math.max(0, Math.min(pages.length - 1, idx));
    setCurrentPageIdx(clamped);
    const el = document.getElementById(`pv-pdf-page-${clamped}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFitWidth = () => {
    const containerW = canvasScrollRef.current?.clientWidth || window.innerWidth;
    const pg = pages[currentPageIdx] || pages[0];
    if (!pg) return;
    const totalRot = ((pg.originalRotation || 0) + (pg.extraRotation || 0)) % 360;
    const baseW = totalRot % 180 === 90 ? pg.heightPt : pg.widthPt;
    setZoom(Math.max(0.4, Math.min(2.5, +((containerW - 48) / (baseW || 595)).toFixed(2))));
  };

  const handleFitPage = () => {
    const containerH = canvasScrollRef.current?.clientHeight || window.innerHeight - 220;
    const pg = pages[currentPageIdx] || pages[0];
    if (!pg) return;
    const totalRot = ((pg.originalRotation || 0) + (pg.extraRotation || 0)) % 360;
    const baseH = totalRot % 180 === 90 ? pg.widthPt : pg.heightPt;
    setZoom(Math.max(0.4, Math.min(2.5, +((containerH - 48) / (baseH || 842)).toFixed(2))));
  };

  // Selected annotation lookup
  const selectedAnnotation = useMemo(() => {
    if (!selectedAnnId) return null;
    for (const list of Object.values(annotationsByPage)) {
      const found = list.find((a) => a.id === selectedAnnId);
      if (found) return found;
    }
    return null;
  }, [annotationsByPage, selectedAnnId]);

  const allComments = useMemo(() => {
    const items = [];
    pages.forEach((p, idx) => {
      (annotationsByPage[p.id] || []).forEach((ann) => {
        if (ann.type === 'comment') items.push({ pageIndex: idx, ann });
      });
    });
    return items;
  }, [pages, annotationsByPage]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await workspaceRef.current?.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  return (
    <div
      className="pv-pdf-editor-root"
      style={{
        minHeight: 'calc(100vh - 76px)',
        backgroundColor: '#FAF7F2',
        color: '#1F2421',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Hidden File Pickers */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFilesUploaded(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleInsertImageFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '86px',
            right: '18px',
            zIndex: 10020,
            maxWidth: '380px',
            padding: '10px 14px',
            borderRadius: '12px',
            backgroundColor: toast.type === 'error' ? '#FEF2F2' : '#F0FDF4',
            border: `1.5px solid ${toast.type === 'error' ? '#FECACA' : '#BBF7D0'}`,
            color: toast.type === 'error' ? '#B91C1C' : '#15803D',
            boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span style={{ flex: 1 }}>{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'inherit', padding: 0 }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Password Modal for Protected PDFs */}
      {passwordModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.58)',
            backdropFilter: 'blur(4px)',
            zIndex: 10030,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              border: '1.5px solid #E8E2D5',
              padding: '22px',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Lock size={18} color="#861820" />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Password Required</h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#5A5248', margin: '0 0 12px' }}>
              <strong>{passwordModal.fileName}</strong> is encrypted. Enter its password to open it locally.
            </p>
            {passwordModal.error && (
              <div style={{ fontSize: '0.78rem', color: '#DC2626', fontWeight: 700, marginBottom: '8px' }}>
                {passwordModal.error}
              </div>
            )}
            <input
              type="password"
              autoFocus
              value={promptPwd}
              onChange={(e) => setPromptPwd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') openBytesInEditor(passwordModal.bytes, passwordModal.fileName, promptPwd);
              }}
              placeholder="Document password..."
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1.5px solid #D5CEBF',
                marginBottom: '12px',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  setPasswordModal(null);
                  setPromptPwd('');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: '1px solid #D5CEBF',
                  backgroundColor: '#FAF7F2',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => openBytesInEditor(passwordModal.bytes, passwordModal.fileName, promptPwd)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#861820',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Open PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1: LANDING DROPZONE & QUICK TOOLS HUB (When no PDF is open)          */}
      {/* ========================================================================= */}
      {!hasDocument ? (
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            padding: '24px 16px 90px',
          }}
        >
          {/* Top Breadcrumb / Back to Tools */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('more')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '10px',
                border: '1px solid #E8E2D5',
                backgroundColor: '#FFFFFF',
                color: '#44403C',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={14} /> All Student Tools
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                color: '#15803D',
                fontSize: '0.75rem',
                fontWeight: 800,
              }}
            >
              <ShieldCheck size={14} /> 100% Free • Private Browser Processing • Zero Uploads Stored
            </div>
          </div>

          {/* Hero Upload Card */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              handleFilesUploaded(e.dataTransfer.files);
            }}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: isDragOver ? '2.5px dashed #861820' : '2px dashed #D6A13D',
              padding: 'clamp(28px, 5vw, 52px) 20px',
              textAlign: 'center',
              boxShadow: '0 14px 40px rgba(31, 36, 33, 0.06)',
              backgroundImage: 'radial-gradient(#EFEAE0 1px, transparent 1px)',
              backgroundSize: '20px 20px',
              transition: 'all 0.2s ease',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '999px',
                backgroundColor: '#FEF9EE',
                border: '1px solid #F5E6CC',
                color: '#8A5D00',
                fontSize: '0.75rem',
                fontWeight: 800,
                marginBottom: '12px',
              }}
            >
              <Sparkles size={13} /> ProfessorVirus PDF Studio
            </div>

            <h1
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: 'clamp(1.7rem, 3.8vw, 2.75rem)',
                fontWeight: 900,
                color: '#1F2421',
                margin: '0 auto 10px',
                maxWidth: '720px',
                lineHeight: 1.15,
              }}
            >
              Free Online <span style={{ color: '#861820' }}>PDF Editor</span> & Document Suite
            </h1>

            <p
              style={{
                fontSize: '0.94rem',
                color: '#5A5248',
                maxWidth: '620px',
                margin: '0 auto 24px',
                lineHeight: 1.55,
              }}
            >
              Edit existing text, add text, highlight, draw, sign, fill forms, merge, split, compress, and convert PDFs right inside your browser without losing original layout.
            </p>

            {isLoadingDoc ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', padding: '14px 24px', borderRadius: '14px', backgroundColor: '#FDF2F2', color: '#861820', fontWeight: 800 }}>
                <Loader2 size={20} className="animate-spin" /> Opening PDF Workspace...
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 26px',
                    borderRadius: '14px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #861820 0%, #631016 100%)',
                    color: '#FFFFFF',
                    fontSize: '0.95rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 8px 20px rgba(134, 24, 32, 0.25)',
                  }}
                >
                  <UploadCloud size={19} /> Upload PDF to Edit
                </button>

                <button
                  type="button"
                  onClick={handleStartBlankPdf}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 20px',
                    borderRadius: '14px',
                    border: '1.5px solid #D5CEBF',
                    backgroundColor: '#FFFFFF',
                    color: '#1F2421',
                    fontSize: '0.9rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <FilePlus2 size={18} color="#861820" /> Start Blank PDF
                </button>
              </div>
            )}

            <div style={{ marginTop: '14px', fontSize: '0.75rem', color: '#7A7268', fontWeight: 600 }}>
              Drag & drop any PDF, JPG, PNG, or WebP up to 100 MB • Preserves vector pages & original text layout
            </div>
          </div>

          {/* Quick-Launch Utilities Grid */}
          <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.15rem', fontWeight: 800, margin: '28px 0 12px', color: '#1F2421' }}>
            All-in-One Free PDF Tools
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
            {[
              {
                title: 'Merge & Split PDFs',
                desc: 'Combine multiple files, split by page range, drag-reorder pages.',
                icon: Layers,
                action: () => setPageManagerState({ open: true, tab: 'merge' }),
              },
              {
                title: 'Compress PDF',
                desc: 'Shrink PDF size with Low, Medium, or High quality control.',
                icon: Minimize2,
                action: () => setUtilitiesState({ open: true, tab: 'compress' }),
              },
              {
                title: 'PDF to Word (.docx)',
                desc: 'Convert PDFs into formatted Word documents with OCR fallback.',
                icon: FileSpreadsheet,
                action: () => setUtilitiesState({ open: true, tab: 'pdf-to-word' }),
              },
              {
                title: 'PDF ↔ JPG / PNG',
                desc: 'Export PDF pages as sharp images or combine photos into PDF.',
                icon: ImageIcon,
                action: () => setUtilitiesState({ open: true, tab: 'img-to-pdf' }),
              },
              {
                title: 'PDF to Text / OCR',
                desc: 'Extract selectable text or run Tesseract OCR on scanned pages.',
                icon: FileText,
                action: () => setUtilitiesState({ open: true, tab: 'pdf-to-text' }),
              },
              {
                title: 'Protect & Unlock PDF',
                desc: 'Encrypt with AES-256 passwords or unlock authorized files.',
                icon: Lock,
                action: () => setUtilitiesState({ open: true, tab: 'protect' }),
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.action}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E8E2D5',
                    padding: '16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
                  }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: '#FDF2F2',
                      color: '#861820',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1F2421' }}>{card.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', lineHeight: 1.45 }}>{card.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* VIEW 2: FULL-SCREEN INTERACTIVE PDF EDITOR WORKSPACE                      */
        /* ========================================================================= */
        <div
          ref={workspaceRef}
          className="pv-pdf-editor-workspace"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: isFullscreen ? '100vh' : 'calc(100dvh - 76px)',
            minHeight: '540px',
            backgroundColor: '#F4EFE6',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* 1. TOP TOOLBAR */}
          <EditorTopBar
            fileName={fileName}
            onFileNameChange={(v) => {
              setFileName(v);
              setHasUnsavedChanges(true);
            }}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            zoom={zoom}
            onZoomChange={setZoom}
            onFitWidth={handleFitWidth}
            onFitPage={handleFitPage}
            onSaveDraft={handleSaveDraft}
            hasUnsavedChanges={hasUnsavedChanges}
            lastSavedAt={lastSavedAt}
            isExporting={isExporting}
            onDownload={handleDownloadPdf}
            onOpenFilePicker={() => fileInputRef.current?.click()}
            onOpenPageManager={() => setPageManagerState({ open: true, tab: 'organize' })}
            onOpenUtilities={() => setUtilitiesState({ open: true, tab: 'compress' })}
            showLeftSidebar={showLeftSidebar}
            onToggleLeftSidebar={() => setShowLeftSidebar((v) => !v)}
            showRightSidebar={showRightSidebar}
            onToggleRightSidebar={() => setShowRightSidebar((v) => !v)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onExitEditor={() => setHasDocument(false)}
            pageCount={pages.length}
          />

          {/* 2. TOOL RIBBON */}
          <ToolRibbon
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            onTriggerImageUpload={() => imageInputRef.current?.click()}
            onOpenSignatureModal={() => setIsSignatureModalOpen(true)}
            hasFormFields={hasFormFields}
          />

          {/* 3. WORKSPACE BODY: LEFT SIDEBAR + MAIN CANVAS + RIGHT INSPECTOR */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
            {/* Left Sidebar (Desktop inline / Mobile overlay drawer) */}
            {showLeftSidebar && (
              <div className="pv-pdf-left-drawer" style={{ height: '100%', zIndex: 30 }}>
                <ThumbnailSidebar
                  pages={pages}
                  currentPageIdx={currentPageIdx}
                  sourceDocsMap={sourceDocsMap}
                  annotationsByPage={annotationsByPage}
                  textPatchesByPage={textPatchesByPage}
                  onSelectPage={(idx) => scrollToPage(idx)}
                  onRotatePage={handleRotatePage}
                  onDuplicatePage={handleDuplicatePage}
                  onDeletePage={handleDeletePage}
                  onInsertBlankAfter={handleInsertBlankAfter}
                  onReorderPages={handleReorderPages}
                  onOpenPageManager={() => setPageManagerState({ open: true, tab: 'organize' })}
                />
              </div>
            )}

            {/* Main PDF Pages Viewport */}
            <div
              ref={canvasScrollRef}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.length) handleFilesUploaded(e.dataTransfer.files);
              }}
              style={{
                flex: 1,
                overflow: 'auto',
                padding: '28px 16px 40px',
                backgroundColor: '#EDE6D8',
                position: 'relative',
              }}
            >
              {pages.map((pg, idx) => (
                <PdfPageCanvas
                  key={pg.id}
                  page={pg}
                  pageIndex={idx}
                  zoom={zoom}
                  sourceDocsMap={sourceDocsMap}
                  activeTool={activeTool}
                  toolDefaults={toolDefaults}
                  annotations={annotationsByPage[pg.id] || []}
                  textPatches={textPatchesByPage[pg.id] || []}
                  selectedAnnId={selectedAnnId}
                  onSelectAnn={setSelectedAnnId}
                  onAddAnnotation={handleAddAnnotation}
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  onSaveTextPatch={handleSaveTextPatch}
                  formValues={formValues}
                  onFormValueChange={(fieldName, val) => {
                    pushUndoSnapshot();
                    setFormValues((prev) => ({ ...prev, [fieldName]: val }));
                  }}
                  onPageVisible={(visIdx) => setCurrentPageIdx(visIdx)}
                  watermarkConfig={watermarkConfig}
                  pageNumbersConfig={pageNumbersConfig}
                  totalPages={pages.length}
                />
              ))}
            </div>

            {/* Right Inspector Sidebar */}
            {showRightSidebar && (
              <div className="pv-pdf-right-drawer" style={{ height: '100%', zIndex: 30 }}>
                <PropertiesSidebar
                  selectedAnnotation={selectedAnnotation}
                  selectedPage={pages[currentPageIdx]}
                  selectedPageIndex={currentPageIdx}
                  activeTool={activeTool}
                  toolDefaults={toolDefaults}
                  onUpdateToolDefaults={(patch) => setToolDefaults((prev) => ({ ...prev, ...patch }))}
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  onDuplicateAnnotation={handleDuplicateAnnotation}
                  onReorderAnnotationLayer={handleReorderAnnotationLayer}
                  allComments={allComments}
                  onJumpToComment={(pIdx, annId) => {
                    scrollToPage(pIdx);
                    setSelectedAnnId(annId);
                  }}
                  onApplyWatermarkPreset={() => setUtilitiesState({ open: true, tab: 'watermark' })}
                />
              </div>
            )}
          </div>

          {/* 4. BOTTOM CONTROLS BAR */}
          <footer
            className="pv-pdf-bottombar"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 14px',
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid #E8E2D5',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#44403C',
              gap: '10px',
              zIndex: 35,
            }}
          >
            {/* Page Navigation */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                disabled={currentPageIdx <= 0}
                onClick={() => scrollToPage(currentPageIdx - 1)}
                style={bottomBtn}
                title="Previous Page"
              >
                <ChevronLeft size={14} />
              </button>
              <span>
                Page{' '}
                <input
                  type="number"
                  min={1}
                  max={pages.length}
                  value={currentPageIdx + 1}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!isNaN(n) && n >= 1 && n <= pages.length) scrollToPage(n - 1);
                  }}
                  aria-label="Current page number"
                  style={{
                    width: '40px',
                    textAlign: 'center',
                    border: '1px solid #D5CEBF',
                    borderRadius: '6px',
                    padding: '2px',
                    fontWeight: 800,
                    fontSize: '0.76rem',
                  }}
                />{' '}
                of {pages.length}
              </span>
              <button
                type="button"
                disabled={currentPageIdx >= pages.length - 1}
                onClick={() => scrollToPage(currentPageIdx + 1)}
                style={bottomBtn}
                title="Next Page"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Center Hint */}
            <span className="hidden md:inline" style={{ color: '#7A7268', fontSize: '0.72rem' }}>
              Tip: Double-click added text to edit • Use Edit Text to modify original PDF text • Del removes selected object
            </span>

            {/* Zoom & Fit Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button type="button" onClick={handleFitWidth} style={fitBtn} title="Fit Page Width">
                <Maximize size={12} /> <span className="hidden sm:inline">Fit Width</span>
              </button>
              <button type="button" onClick={handleFitPage} style={fitBtn} title="Fit Full Page">
                <Minimize size={12} /> <span className="hidden sm:inline">Fit Page</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))}
                style={bottomBtn}
                title="Zoom Out"
              >
                <ZoomOut size={13} />
              </button>
              <span style={{ minWidth: '40px', textAlign: 'center', fontWeight: 800 }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))}
                style={bottomBtn}
                title="Zoom In"
              >
                <ZoomIn size={13} />
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* MODALS */}
      <SignatureModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        onApplySignature={handleApplySignature}
        savedSignatures={savedSignatures}
        onDeleteSavedSignature={(id) => {
          const next = savedSignatures.filter((s) => s.id !== id);
          setSavedSignatures(next);
          try { localStorage.setItem(SAVED_SIGS_KEY, JSON.stringify(next)); } catch {}
        }}
      />

      <PageManagerModal
        isOpen={pageManagerState.open}
        initialTab={pageManagerState.tab}
        onClose={() => setPageManagerState((s) => ({ ...s, open: false }))}
        pages={pages}
        currentBytes={sourceDocsMap?.primary?.bytes}
        currentFileName={fileName}
        onRotatePage={handleRotatePage}
        onDuplicatePage={handleDuplicatePage}
        onDeletePage={handleDeletePage}
        onInsertBlankAfter={handleInsertBlankAfter}
        onReorderPages={handleReorderPages}
        onInsertPdfAt={handleInsertPdfAt}
        onLoadMergedIntoEditor={(bytes, name) => openBytesInEditor(bytes, name)}
        onExportCurrentBytes={hasDocument ? buildCurrentExportBytes : null}
      />

      <PdfUtilitiesModal
        isOpen={utilitiesState.open}
        initialTab={utilitiesState.tab}
        onClose={() => setUtilitiesState((s) => ({ ...s, open: false }))}
        currentFileName={hasDocument ? fileName : ''}
        onExportCurrentBytes={hasDocument ? buildCurrentExportBytes : null}
        pageNumbersConfig={pageNumbersConfig}
        onChangePageNumbersConfig={(cfg) => {
          pushUndoSnapshot();
          setPageNumbersConfig(cfg);
        }}
        watermarkConfig={watermarkConfig}
        onChangeWatermarkConfig={(cfg) => {
          pushUndoSnapshot();
          setWatermarkConfig(cfg);
        }}
        onOpenBytesInEditor={(bytes, name) => openBytesInEditor(bytes, name)}
      />

      {/* Responsive Drawer & Mobile Bottom Nav Clearance Rules */}
      <style>{`
        .pv-pdf-text-input::placeholder {
          color: #94A3B8 !important;
          opacity: 0.9 !important;
          font-style: italic;
        }
        @media (max-width: 1023px) {
          .pv-pdf-editor-root {
            margin-top: -76px !important;
          }
          .pv-pdf-editor-workspace {
            height: calc(100dvh - 118px - env(safe-area-inset-bottom, 0px)) !important;
            min-height: 420px !important;
          }
          .pv-pdf-editor-workspace button,
          .pv-pdf-editor-workspace input,
          .pv-pdf-editor-workspace select {
            min-height: 0 !important;
          }
          .pv-pdf-left-drawer {
            position: absolute !important;
            left: 0;
            top: 0;
            bottom: 0;
            box-shadow: 8px 0 24px rgba(0, 0, 0, 0.16);
          }
          .pv-pdf-right-drawer {
            position: absolute !important;
            right: 0;
            top: 0;
            bottom: 0;
            box-shadow: -8px 0 24px rgba(0, 0, 0, 0.16);
          }
        }
      `}</style>
    </div>
  );
}

const bottomBtn = {
  width: '26px',
  height: '26px',
  borderRadius: '7px',
  border: '1px solid #E8E2D5',
  backgroundColor: '#FAF7F2',
  color: '#1F2421',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const fitBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '4px 8px',
  borderRadius: '7px',
  border: '1px solid #E8E2D5',
  backgroundColor: '#FAF7F2',
  color: '#44403C',
  fontSize: '0.72rem',
  fontWeight: 700,
  cursor: 'pointer',
};
