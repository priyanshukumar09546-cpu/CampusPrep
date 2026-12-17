import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Minimize2,
  Image as ImageIcon,
  FilePlus,
  FileText,
  FileSpreadsheet,
  Hash,
  Droplet,
  Lock,
  Unlock,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import {
  compressPdfBytes,
  convertPdfToImages,
  convertImagesToPdf,
  extractPdfTextWithOcr,
  convertPdfToWordDocx,
  protectPdfWithPassword,
  unlockPdfWithPassword,
  triggerFileDownload,
  formatFileSize,
} from '../../utils/pdfEditorEngine';

const UTILITY_TABS = [
  { id: 'compress', label: 'Compress PDF', icon: Minimize2 },
  { id: 'pdf-to-img', label: 'PDF → JPG/PNG', icon: ImageIcon },
  { id: 'img-to-pdf', label: 'JPG/PNG → PDF', icon: FilePlus },
  { id: 'pdf-to-text', label: 'PDF → Text / OCR', icon: FileText },
  { id: 'pdf-to-word', label: 'PDF → Word (.docx)', icon: FileSpreadsheet },
  { id: 'page-numbers', label: 'Page Numbers', icon: Hash },
  { id: 'watermark', label: 'Watermark', icon: Droplet },
  { id: 'protect', label: 'Protect PDF', icon: Lock },
  { id: 'unlock', label: 'Unlock PDF', icon: Unlock },
];

export default function PdfUtilitiesModal({
  isOpen,
  initialTab = 'compress',
  onClose,
  currentFileName,
  onExportCurrentBytes,
  pageNumbersConfig,
  onChangePageNumbersConfig,
  watermarkConfig,
  onChangeWatermarkConfig,
  onOpenBytesInEditor,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setError('');
      setStatusMsg('');
      setProgress(0);
    }
  }, [isOpen, initialTab]);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  // Standalone optional file override if user didn't open a PDF in editor yet
  const [localPdfFile, setLocalPdfFile] = useState(null);

  // Compress state
  const [compressQuality, setCompressQuality] = useState('medium');
  const [compressResult, setCompressResult] = useState(null);

  // PDF to Images state
  const [imgFormat, setImgFormat] = useState('png');
  const [imgScale, setImgScale] = useState(2);
  const [imgPreviews, setImgPreviews] = useState([]);

  // Images to PDF state
  const [imgFiles, setImgFiles] = useState([]);
  const [imgPageSize, setImgPageSize] = useState('a4');

  // PDF to Text / OCR state
  const [extractedText, setExtractedText] = useState('');
  const [ocrEnabled, setOcrEnabled] = useState(true);
  const [ocrPagesUsed, setOcrPagesUsed] = useState(0);
  const [copiedText, setCopiedText] = useState(false);

  // Protect state
  const [protectPwd, setProtectPwd] = useState('');
  const [protectOwnerPwd, setProtectOwnerPwd] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);

  // Unlock state
  const [unlockFile, setUnlockFile] = useState(null);
  const [unlockPwd, setUnlockPwd] = useState('');
  const [unlockAuthorized, setUnlockAuthorized] = useState(false);

  const imgUploadRef = useRef(null);
  const localPdfInputRef = useRef(null);
  const unlockInputRef = useRef(null);

  if (!isOpen) return null;

  const getWorkingPdfBytes = async () => {
    if (localPdfFile) {
      return { bytes: new Uint8Array(await localPdfFile.arrayBuffer()), name: localPdfFile.name };
    }
    if (onExportCurrentBytes) {
      const b = await onExportCurrentBytes();
      if (b) return { bytes: b, name: currentFileName || 'document.pdf' };
    }
    throw new Error('Please upload a PDF file or open a document in the editor first.');
  };

  const resetMessages = () => {
    setError('');
    setStatusMsg('');
    setProgress(0);
  };

  const handleRunCompress = async () => {
    resetMessages();
    setCompressResult(null);
    setBusy(true);
    try {
      const { bytes, name } = await getWorkingPdfBytes();
      const res = await compressPdfBytes(bytes, compressQuality, (pct, msg) => {
        setProgress(pct);
        setStatusMsg(msg);
      });
      setCompressResult({ ...res, name });
      setStatusMsg(
        res.alreadyOptimal
          ? 'This PDF is already tightly optimized.'
          : `Reduced size by ${res.savingsPercent}% (${formatFileSize(res.originalSize)} → ${formatFileSize(res.compressedSize)}).`
      );
    } catch (err) {
      setError(err.message || 'Compression failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunPdfToImg = async () => {
    resetMessages();
    setImgPreviews([]);
    setBusy(true);
    try {
      const { bytes } = await getWorkingPdfBytes();
      const res = await convertPdfToImages(bytes, {
        format: imgFormat,
        scale: imgScale,
        onProgress: (pct, msg) => {
          setProgress(pct);
          setStatusMsg(msg);
        },
      });
      setImgPreviews(res.previews || []);
      triggerFileDownload(res.bytes, res.fileName, res.mime);
      setStatusMsg(`Converted ${res.previews.length} page(s) and started download.`);
    } catch (err) {
      setError(err.message || 'Image conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunImgToPdf = async (openInEditor = false) => {
    resetMessages();
    setBusy(true);
    try {
      const pdfBytes = await convertImagesToPdf(imgFiles, { pageSize: imgPageSize });
      if (openInEditor && onOpenBytesInEditor) {
        await onOpenBytesInEditor(pdfBytes, 'images_converted.pdf');
        onClose();
      } else {
        triggerFileDownload(pdfBytes, 'professorvirus_images_to_pdf.pdf', 'application/pdf');
        setStatusMsg(`Converted ${imgFiles.length} image(s) into PDF.`);
      }
    } catch (err) {
      setError(err.message || 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunExtractText = async () => {
    resetMessages();
    setExtractedText('');
    setBusy(true);
    try {
      const { bytes } = await getWorkingPdfBytes();
      const res = await extractPdfTextWithOcr(bytes, {
        runOcrWhenEmpty: ocrEnabled,
        onProgress: (pct, msg) => {
          setProgress(pct);
          setStatusMsg(msg);
        },
      });
      setExtractedText(res.fullText);
      setOcrPagesUsed(res.ocrUsedCount || 0);
      setStatusMsg(
        res.ocrUsedCount > 0
          ? `Extracted text successfully (OCR applied to ${res.ocrUsedCount} scanned page(s)).`
          : 'Extracted embedded PDF text successfully.'
      );
    } catch (err) {
      setError(err.message || 'Text extraction failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunPdfToWord = async () => {
    resetMessages();
    setBusy(true);
    try {
      const { bytes, name } = await getWorkingPdfBytes();
      const baseTitle = name.replace(/\.pdf$/i, '');
      const res = await convertPdfToWordDocx(bytes, {
        title: baseTitle,
        useOcr: ocrEnabled,
        onProgress: (pct, msg) => {
          setProgress(pct);
          setStatusMsg(msg);
        },
      });
      triggerFileDownload(
        res.bytes,
        `${baseTitle}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      setStatusMsg(
        res.ocrUsedCount > 0
          ? `Converted to Word (.docx) using OCR on ${res.ocrUsedCount} scanned page(s).`
          : 'Converted to formatted Word (.docx) document!'
      );
    } catch (err) {
      setError(err.message || 'Word conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunProtect = async () => {
    resetMessages();
    setBusy(true);
    try {
      const { bytes, name } = await getWorkingPdfBytes();
      const protectedBytes = await protectPdfWithPassword(bytes, {
        userPassword: protectPwd,
        ownerPassword: protectOwnerPwd || protectPwd,
        allowPrinting: allowPrint,
        allowCopying: allowCopy,
        allowModifying: allowModify,
      });
      const outName = name.replace(/\.pdf$/i, '') + '_protected.pdf';
      triggerFileDownload(protectedBytes, outName, 'application/pdf');
      setStatusMsg('PDF encrypted with AES-256 password protection and downloaded.');
    } catch (err) {
      setError(err.message || 'Encryption failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunUnlock = async () => {
    resetMessages();
    setBusy(true);
    try {
      let bytes;
      let name = 'unlocked.pdf';
      if (unlockFile) {
        bytes = new Uint8Array(await unlockFile.arrayBuffer());
        name = unlockFile.name.replace(/\.pdf$/i, '') + '_unlocked.pdf';
      } else {
        const cur = await getWorkingPdfBytes();
        bytes = cur.bytes;
        name = cur.name.replace(/\.pdf$/i, '') + '_unlocked.pdf';
      }
      const unlocked = await unlockPdfWithPassword(bytes, unlockPwd, unlockAuthorized);
      triggerFileDownload(unlocked, name, 'application/pdf');
      setStatusMsg('PDF unlocked cleanly using your authorized password.');
    } catch (err) {
      setError(err.message || 'Failed to unlock PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        zIndex: 10007,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '14px',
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
          maxWidth: '920px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Top Header */}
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
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1F2421' }}>
              ProfessorVirus Free PDF Utilities
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.73rem', color: '#64748B' }}>
              All conversions, compression & encryption run 100% locally in your browser.
            </p>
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

        {/* Main Split Layout */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, flexWrap: 'wrap' }}>
          {/* Sidebar Utility Selector */}
          <nav
            style={{
              width: '215px',
              minWidth: '215px',
              backgroundColor: '#FFFFFF',
              borderRight: '1px solid #E4E4E7',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              overflowY: 'auto',
            }}
            className="w-full md:w-[215px]"
          >
            {UTILITY_TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    resetMessages();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 11px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid #111111' : '1px solid transparent',
                    backgroundColor: active ? '#111111' : 'transparent',
                    color: active ? '#FFFFFF' : '#3A3530',
                    fontSize: '0.79rem',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Icon size={15} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Utility Content Panel */}
          <div style={{ flex: 1, minWidth: '280px', padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Source PDF indicator for PDF-input tools */}
            {!['img-to-pdf', 'unlock', 'page-numbers', 'watermark'].includes(activeTab) && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1F2421' }}>
                  Source:{' '}
                  <span style={{ color: '#111111' }}>
                    {localPdfFile ? localPdfFile.name : currentFileName || 'No PDF open yet'}
                  </span>
                </div>
                <input
                  ref={localPdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files?.[0]) setLocalPdfFile(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
                <div style={{ display: 'flex', gap: '6px' }}>
                  {localPdfFile && (
                    <button
                      type="button"
                      onClick={() => setLocalPdfFile(null)}
                      style={{ ...miniBtn, color: '#DC2626' }}
                    >
                      Use Editor PDF
                    </button>
                  )}
                  <button type="button" onClick={() => localPdfInputRef.current?.click()} style={miniBtn}>
                    <Upload size={12} /> Choose Different PDF
                  </button>
                </div>
              </div>
            )}

            {/* Progress / Status / Error Feedback */}
            {busy && (
              <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: '#FAFAFA', border: '1px solid #FDE68A' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#8A5D00', marginBottom: '6px' }}>
                  <Loader2 size={15} className="animate-spin" /> {statusMsg || 'Processing...'} ({progress}%)
                </div>
                <div style={{ height: '6px', backgroundColor: '#FDE68A', borderRadius: '99px', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(8, progress)}%`, height: '100%', backgroundColor: '#111111', transition: 'width 0.2s' }} />
                </div>
              </div>
            )}

            {error && (
              <div style={errorBox}>
                <AlertCircle size={15} /> {error}
              </div>
            )}

            {!busy && statusMsg && (
              <div style={successBox}>
                <CheckCircle2 size={15} /> {statusMsg}
              </div>
            )}

            {/* 1. COMPRESS PDF */}
            {activeTab === 'compress' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Compress PDF with Quality Control</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '10px' }}>
                  {[
                    { id: 'low', title: 'Lossless Clean', desc: '100% vector quality, strips bloat' },
                    { id: 'medium', title: 'Recommended', desc: 'Balanced size & sharp text/images' },
                    { id: 'high', title: 'Maximum Shrink', desc: 'Smallest file size for portals/email' },
                  ].map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCompressQuality(q.id)}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: compressQuality === q.id ? '2px solid #111111' : '1px solid #E4E4E7',
                        backgroundColor: compressQuality === q.id ? '#F4F4F5' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1F2421' }}>{q.title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>{q.desc}</div>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" disabled={busy} onClick={handleRunCompress} style={primaryBtn}>
                    <Minimize2 size={15} /> Compress PDF
                  </button>
                  {compressResult && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerFileDownload(
                          compressResult.bytes,
                          compressResult.name.replace(/\.pdf$/i, '') + '_compressed.pdf',
                          'application/pdf'
                        )
                      }
                      style={secondaryBtn}
                    >
                      <Download size={15} /> Download Compressed ({formatFileSize(compressResult.compressedSize)})
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 2. PDF TO JPG / PNG */}
            {activeTab === 'pdf-to-img' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Convert PDF Pages to JPG or PNG</h4>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <label style={fieldLabel}>Format</label>
                    <select value={imgFormat} onChange={(e) => setImgFormat(e.target.value)} style={fieldInput}>
                      <option value="png">PNG (Sharp Text)</option>
                      <option value="jpg">JPG (Smaller Size)</option>
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabel}>Resolution Scale</label>
                    <select value={imgScale} onChange={(e) => setImgScale(Number(e.target.value))} style={fieldInput}>
                      <option value={1}>1x (72 DPI - Fast)</option>
                      <option value={2}>2x (144 DPI - Crisp)</option>
                      <option value={3}>3x (216 DPI - Ultra)</option>
                    </select>
                  </div>
                </div>
                <button type="button" disabled={busy} onClick={handleRunPdfToImg} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  <Download size={15} /> Convert & Download Images
                </button>
                {imgPreviews.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '8px' }}>
                    {imgPreviews.map((p) => (
                      <div key={p.pageNum} style={{ border: '1px solid #E4E4E7', borderRadius: '10px', padding: '6px', textAlign: 'center' }}>
                        <img src={p.dataUrl} alt={p.fileName} style={{ width: '100%', borderRadius: '6px', marginBottom: '4px' }} />
                        <button
                          type="button"
                          onClick={() => triggerFileDownload(p.bytes, p.fileName, imgFormat === 'jpg' ? 'image/jpeg' : 'image/png')}
                          style={miniBtn}
                        >
                          Page {p.pageNum}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. JPG / PNG TO PDF */}
            {activeTab === 'img-to-pdf' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Convert JPG / PNG / WebP Images to PDF</h4>
                <input
                  ref={imgUploadRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    setImgFiles((prev) => [...prev, ...Array.from(e.target.files || [])]);
                    e.target.value = '';
                  }}
                />
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => imgUploadRef.current?.click()} style={primaryBtn}>
                    <Upload size={14} /> Select Images
                  </button>
                  <select value={imgPageSize} onChange={(e) => setImgPageSize(e.target.value)} style={fieldInput}>
                    <option value="a4">A4 Standard Page</option>
                    <option value="letter">US Letter Page</option>
                    <option value="fit">Exact Image Size</option>
                  </select>
                </div>

                {imgFiles.length > 0 && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {imgFiles.map((f, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 10px', backgroundColor: '#FFFFFF', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700 }}>
                          <span>{i + 1}. {f.name}</span>
                          <button type="button" onClick={() => setImgFiles((prev) => prev.filter((_, idx) => idx !== i))} style={{ border: 'none', background: 'none', color: '#DC2626', cursor: 'pointer' }}>Remove</button>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button type="button" disabled={busy} onClick={() => handleRunImgToPdf(true)} style={secondaryBtn}>
                        Open in PDF Editor
                      </button>
                      <button type="button" disabled={busy} onClick={() => handleRunImgToPdf(false)} style={primaryBtn}>
                        <Download size={14} /> Convert & Download PDF
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 4. PDF TO TEXT + OCR */}
            {activeTab === 'pdf-to-text' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Extract Text from PDF (with OCR Fallback)</h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', fontWeight: 700, color: '#44403C' }}>
                  <input type="checkbox" checked={ocrEnabled} onChange={(e) => setOcrEnabled(e.target.checked)} />
                  Run Tesseract OCR automatically on scanned / image-only pages
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" disabled={busy} onClick={handleRunExtractText} style={primaryBtn}>
                    <FileText size={14} /> Extract Text Now
                  </button>
                  {extractedText && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(extractedText);
                          setCopiedText(true);
                          setTimeout(() => setCopiedText(false), 2000);
                        }}
                        style={secondaryBtn}
                      >
                        {copiedText ? <Check size={14} /> : <Copy size={14} />}
                        {copiedText ? 'Copied!' : 'Copy Text'}
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerFileDownload(new TextEncoder().encode(extractedText), 'extracted_text.txt', 'text/plain;charset=utf-8')}
                        style={secondaryBtn}
                      >
                        <Download size={14} /> Download .TXT
                      </button>
                    </>
                  )}
                </div>
                {extractedText && (
                  <textarea
                    rows={10}
                    readOnly
                    value={extractedText}
                    style={{ ...fieldInput, width: '100%', fontFamily: 'monospace', fontSize: '0.78rem', lineHeight: 1.5 }}
                  />
                )}
              </div>
            )}

            {/* 5. PDF TO WORD */}
            {activeTab === 'pdf-to-word' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Convert PDF to Editable Word (.docx)</h4>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#5A5248', lineHeight: 1.55 }}>
                  Preserves headings, font weights, bullet lists, and page breaks into a standard Microsoft Word <code>.docx</code> file. Runs OCR automatically when a page is scanned.
                </p>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', fontWeight: 700 }}>
                  <input type="checkbox" checked={ocrEnabled} onChange={(e) => setOcrEnabled(e.target.checked)} />
                  Enable OCR fallback for scanned pages
                </label>
                <button type="button" disabled={busy} onClick={handleRunPdfToWord} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  <Download size={15} /> Convert & Download .DOCX
                </button>
              </div>
            )}

            {/* 6. PAGE NUMBERS */}
            {activeTab === 'page-numbers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Add Page Numbers to Document</h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 800, color: '#111111' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(pageNumbersConfig.enabled)}
                    onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, enabled: e.target.checked })}
                  />
                  Enable Live Page Numbering on Export & Preview
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={fieldLabel}>Position</label>
                    <select
                      value={pageNumbersConfig.position}
                      onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, position: e.target.value })}
                      style={{ ...fieldInput, width: '100%' }}
                    >
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-right">Top Right</option>
                      <option value="top-left">Top Left</option>
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabel}>Format</label>
                    <select
                      value={pageNumbersConfig.format}
                      onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, format: e.target.value })}
                      style={{ ...fieldInput, width: '100%' }}
                    >
                      <option value="Page {n} of {total}">Page 1 of N</option>
                      <option value="Page {n}">Page 1</option>
                      <option value="{n} / {total}">1 / N</option>
                      <option value="{n}">1</option>
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabel}>Start At</label>
                    <input
                      type="number"
                      min={1}
                      value={pageNumbersConfig.startNumber}
                      onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, startNumber: Number(e.target.value) || 1 })}
                      style={{ ...fieldInput, width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>Font Size & Color</label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="number"
                        min={8}
                        max={24}
                        value={pageNumbersConfig.fontSize}
                        onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, fontSize: Number(e.target.value) || 10 })}
                        style={{ ...fieldInput, flex: 1 }}
                      />
                      <input
                        type="color"
                        value={pageNumbersConfig.color}
                        onChange={(e) => onChangePageNumbersConfig({ ...pageNumbersConfig, color: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <button type="button" onClick={onClose} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  Apply to Document Preview
                </button>
              </div>
            )}

            {/* 7. WATERMARK */}
            {activeTab === 'watermark' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={panelHeading}>Customizable Watermark Overlay</h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 800, color: '#111111' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(watermarkConfig.enabled)}
                    onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, enabled: e.target.checked })}
                  />
                  Enable Watermark on Every Page
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={fieldLabel}>Watermark Text</label>
                    <input
                      type="text"
                      value={watermarkConfig.text}
                      onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, text: e.target.value })}
                      placeholder="CONFIDENTIAL / ProfessorVirus"
                      style={{ ...fieldInput, width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>Font Size ({watermarkConfig.fontSize}pt)</label>
                    <input
                      type="range"
                      min={18}
                      max={96}
                      value={watermarkConfig.fontSize}
                      onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, fontSize: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>Opacity ({Math.round(watermarkConfig.opacity * 100)}%)</label>
                    <input
                      type="range"
                      min={0.05}
                      max={0.8}
                      step={0.05}
                      value={watermarkConfig.opacity}
                      onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, opacity: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={fieldLabel}>Angle ({watermarkConfig.angle}°) & Color</label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="range"
                        min={-90}
                        max={90}
                        value={watermarkConfig.angle}
                        onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, angle: Number(e.target.value) })}
                      />
                      <input
                        type="color"
                        value={watermarkConfig.color}
                        onChange={(e) => onChangeWatermarkConfig({ ...watermarkConfig, color: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <button type="button" onClick={onClose} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  Apply Watermark Preview
                </button>
              </div>
            )}

            {/* 8. PROTECT PDF */}
            {activeTab === 'protect' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '460px' }}>
                <h4 style={panelHeading}>Password-Protect PDF (AES-256 Encryption)</h4>
                <div>
                  <label style={fieldLabel}>Document Open Password (Required)</label>
                  <input
                    type="password"
                    value={protectPwd}
                    onChange={(e) => setProtectPwd(e.target.value)}
                    placeholder="Enter strong password..."
                    style={{ ...fieldInput, width: '100%' }}
                  />
                </div>
                <div>
                  <label style={fieldLabel}>Owner / Permissions Password (Optional)</label>
                  <input
                    type="password"
                    value={protectOwnerPwd}
                    onChange={(e) => setProtectOwnerPwd(e.target.value)}
                    placeholder="Leave blank to match open password"
                    style={{ ...fieldInput, width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: '#44403C' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.target.checked)} />
                    Allow High-Resolution Printing
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.target.checked)} />
                    Allow Text & Image Copying
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input type="checkbox" checked={allowModify} onChange={(e) => setAllowModify(e.target.checked)} />
                    Allow Annotations & Form Filling
                  </label>
                </div>
                <button type="button" disabled={busy} onClick={handleRunProtect} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  <Lock size={14} /> Encrypt & Download PDF
                </button>
              </div>
            )}

            {/* 9. UNLOCK PDF */}
            {activeTab === 'unlock' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '480px' }}>
                <h4 style={panelHeading}>Unlock Authorized Password-Protected PDF</h4>
                <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: '#FAFAFA', border: '1px solid #FDE68A', fontSize: '0.76rem', color: '#854D0E', display: 'flex', gap: '8px' }}>
                  <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    For security and legal compliance, unlocking strictly requires the valid document password and owner authorization. Password cracking or bypass is not supported.
                  </span>
                </div>

                <input
                  ref={unlockInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files?.[0]) setUnlockFile(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button type="button" onClick={() => unlockInputRef.current?.click()} style={secondaryBtn}>
                    <Upload size={14} /> {unlockFile ? unlockFile.name : 'Select Protected PDF'}
                  </button>
                </div>

                <div>
                  <label style={fieldLabel}>Current Document Password</label>
                  <input
                    type="password"
                    value={unlockPwd}
                    onChange={(e) => setUnlockPwd(e.target.value)}
                    placeholder="Enter valid document password..."
                    style={{ ...fieldInput, width: '100%' }}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.78rem', fontWeight: 700, color: '#1F2421', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={unlockAuthorized}
                    onChange={(e) => setUnlockAuthorized(e.target.checked)}
                    style={{ marginTop: '3px' }}
                  />
                  I confirm that I am the owner or have explicit authorization to remove password protection from this PDF.
                </label>

                <button type="button" disabled={busy} onClick={handleRunUnlock} style={{ ...primaryBtn, alignSelf: 'flex-start' }}>
                  <Unlock size={14} /> Unlock & Download PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const panelHeading = {
  margin: 0,
  fontSize: '0.96rem',
  fontWeight: 800,
  color: '#1F2421',
};

const fieldLabel = {
  display: 'block',
  fontSize: '0.72rem',
  fontWeight: 800,
  color: '#5A5248',
  textTransform: 'uppercase',
  marginBottom: '4px',
};

const fieldInput = {
  padding: '8px 10px',
  borderRadius: '9px',
  border: '1.5px solid #D4D4D8',
  backgroundColor: '#FFFCF7',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: '#1F2421',
  outline: 'none',
  boxSizing: 'border-box',
};

const primaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '9px 16px',
  borderRadius: '10px',
  border: 'none',
  backgroundColor: '#111111',
  color: '#FFFFFF',
  fontSize: '0.82rem',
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

const miniBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '4px 9px',
  borderRadius: '7px',
  border: '1px solid #D4D4D8',
  backgroundColor: '#FFFFFF',
  color: '#1F2421',
  fontSize: '0.72rem',
  fontWeight: 700,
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

const successBox = {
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
};
