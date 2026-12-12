import React, { useState } from 'react';
import {
  Trash2,
  Copy,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  MessageSquare,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  FileText,
  Sparkles,
} from 'lucide-react';

const PRESET_COLORS = [
  '#111827',
  '#861820',
  '#DC2626',
  '#2563EB',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#FDE047',
  '#FFFFFF',
];

export default function PropertiesSidebar({
  selectedAnnotation,
  selectedPage,
  selectedPageIndex,
  activeTool,
  toolDefaults,
  onUpdateToolDefaults,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onDuplicateAnnotation,
  onReorderAnnotationLayer,
  allComments,
  onJumpToComment,
  onApplyWatermarkPreset,
}) {
  const [tab, setTab] = useState('properties'); // 'properties' | 'comments'

  const isTextLike = selectedAnnotation && (selectedAnnotation.type === 'text' || selectedAnnotation.type === 'date');
  const isShapeOrDraw =
    selectedAnnotation && ['rect', 'circle', 'line', 'arrow', 'draw'].includes(selectedAnnotation.type);
  const isMarkup =
    selectedAnnotation && ['highlight', 'underline', 'strikethrough'].includes(selectedAnnotation.type);
  const isMedia = selectedAnnotation && ['image', 'signature', 'whiteout', 'stamp'].includes(selectedAnnotation.type);
  const isComment = selectedAnnotation && selectedAnnotation.type === 'comment';

  return (
    <aside
      data-pdf-inspector="true"
      style={{
        width: '264px',
        minWidth: '264px',
        height: '100%',
        backgroundColor: '#FCFAF6',
        borderLeft: '1.5px solid #E8E2D5',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Inspector Tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid #E8E2D5',
          backgroundColor: '#FFFFFF',
          padding: '6px 8px',
          gap: '6px',
        }}
      >
        <button
          type="button"
          onClick={() => setTab('properties')}
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            padding: '6px 8px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: tab === 'properties' ? '#861820' : '#FAF7F2',
            color: tab === 'properties' ? '#FFFFFF' : '#44403C',
            fontSize: '0.74rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <SlidersHorizontal size={13} />
          Inspector
        </button>
        <button
          type="button"
          onClick={() => setTab('comments')}
          style={{
            flex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            padding: '6px 8px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: tab === 'comments' ? '#861820' : '#FAF7F2',
            color: tab === 'comments' ? '#FFFFFF' : '#44403C',
            fontSize: '0.74rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <MessageSquare size={13} />
          Notes ({allComments.length})
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {tab === 'comments' ? (
          allComments.length === 0 ? (
            <div
              style={{
                padding: '24px 12px',
                textAlign: 'center',
                color: '#64748B',
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px dashed #D5CEBF',
              }}
            >
              <MessageSquare size={26} color="#D6A13D" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1F2421' }}>No Sticky Notes Yet</div>
              <p style={{ fontSize: '0.73rem', margin: '4px 0 0' }}>
                Select the <strong>Comment</strong> tool and click anywhere on a page to pin a note.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {allComments.map((c) => (
                <div
                  key={c.ann.id}
                  onClick={() => onJumpToComment(c.pageIndex, c.ann.id)}
                  style={{
                    backgroundColor: '#FEF9C3',
                    border: '1.5px solid #FDE047',
                    borderRadius: '12px',
                    padding: '10px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#854D0E' }}>
                      Page {c.pageIndex + 1} • {c.ann.author || 'Note'}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#A16207' }}>{c.ann.createdAtLabel || ''}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#422006', fontWeight: 600, wordBreak: 'break-word' }}>
                    {c.ann.text || 'Empty comment'}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : selectedAnnotation ? (
          <>
            {/* Selected Element Header + Quick Actions */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E2D5',
                borderRadius: '12px',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#861820', textTransform: 'uppercase' }}>
                  Selected: {selectedAnnotation.type}
                </span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    title="Bring Forward"
                    onClick={() => onReorderAnnotationLayer(selectedAnnotation.id, 'up')}
                    style={iconMiniBtn}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    title="Send Backward"
                    onClick={() => onReorderAnnotationLayer(selectedAnnotation.id, 'down')}
                    style={iconMiniBtn}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    title="Duplicate"
                    onClick={() => onDuplicateAnnotation(selectedAnnotation)}
                    style={iconMiniBtn}
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    title="Delete (Del)"
                    onClick={() => onDeleteAnnotation(selectedAnnotation.id)}
                    style={{ ...iconMiniBtn, color: '#DC2626', borderColor: '#FECACA', backgroundColor: '#FEF2F2' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Text Properties */}
            {isTextLike && (
              <div style={cardStyle}>
                <label style={labelStyle}>Text Content</label>
                <textarea
                  rows={3}
                  value={selectedAnnotation.text || ''}
                  placeholder="Type text here"
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { text: e.target.value })}
                  style={inputStyle}
                />

                <label style={labelStyle}>Font Family</label>
                <select
                  value={selectedAnnotation.fontFamily || 'Helvetica'}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { fontFamily: e.target.value })}
                  style={inputStyle}
                >
                  <option value="Helvetica">Sans-Serif (Helvetica)</option>
                  <option value="TimesRoman">Serif (Times Roman)</option>
                  <option value="Courier">Monospace (Courier)</option>
                </select>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={labelStyle}>Size (pt)</label>
                    <input
                      type="number"
                      min={6}
                      max={96}
                      value={selectedAnnotation.fontSize || 14}
                      onChange={(e) =>
                        onUpdateAnnotation(selectedAnnotation.id, { fontSize: Math.max(6, Number(e.target.value) || 14) })
                      }
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Opacity</label>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedAnnotation.opacity ?? 1}
                      onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { opacity: Number(e.target.value) })}
                      style={{ width: '100%', marginTop: '8px' }}
                    />
                  </div>
                </div>

                <label style={labelStyle}>Style & Alignment</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { bold: !selectedAnnotation.bold })}
                    style={toggleBtnStyle(selectedAnnotation.bold)}
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { italic: !selectedAnnotation.italic })}
                    style={toggleBtnStyle(selectedAnnotation.italic)}
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { align: 'left' })}
                    style={toggleBtnStyle((selectedAnnotation.align || 'left') === 'left')}
                  >
                    <AlignLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { align: 'center' })}
                    style={toggleBtnStyle(selectedAnnotation.align === 'center')}
                  >
                    <AlignCenter size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { align: 'right' })}
                    style={toggleBtnStyle(selectedAnnotation.align === 'right')}
                  >
                    <AlignRight size={14} />
                  </button>
                </div>

                <label style={labelStyle}>Text Color</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                  {PRESET_COLORS.slice(0, 7).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateAnnotation(selectedAnnotation.id, { color: hex })}
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: selectedAnnotation.color === hex ? '2.5px solid #FFB800' : '2px solid #FFF',
                        boxShadow: '0 0 0 1px #CBD5E1',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                  <input
                    type="color"
                    value={selectedAnnotation.color || '#111827'}
                    onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { color: e.target.value })}
                    style={{ width: '26px', height: '24px', border: 'none', padding: 0, cursor: 'pointer' }}
                  />
                </div>

                <label style={labelStyle}>Background Fill</label>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { bgColor: 'transparent' })}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '7px',
                      border:
                        !selectedAnnotation.bgColor || selectedAnnotation.bgColor === 'transparent'
                          ? '1.5px solid #861820'
                          : '1px solid #D5CEBF',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    None
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { bgColor: '#FFFFFF' })}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '7px',
                      border: selectedAnnotation.bgColor === '#FFFFFF' ? '1.5px solid #861820' : '1px solid #D5CEBF',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    White
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnnotation.id, { bgColor: '#FEF9C3' })}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '7px',
                      border: selectedAnnotation.bgColor === '#FEF9C3' ? '1.5px solid #861820' : '1px solid #D5CEBF',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: '#FEF9C3',
                      cursor: 'pointer',
                    }}
                  >
                    Yellow
                  </button>
                </div>
              </div>
            )}

            {/* Shape / Draw Properties */}
            {isShapeOrDraw && (
              <div style={cardStyle}>
                <label style={labelStyle}>Stroke Color</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                  {PRESET_COLORS.slice(0, 7).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateAnnotation(selectedAnnotation.id, { strokeColor: hex })}
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: selectedAnnotation.strokeColor === hex ? '2.5px solid #FFB800' : '2px solid #FFF',
                        boxShadow: '0 0 0 1px #CBD5E1',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                  <input
                    type="color"
                    value={selectedAnnotation.strokeColor || '#861820'}
                    onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { strokeColor: e.target.value })}
                  />
                </div>

                <label style={labelStyle}>Stroke Width ({selectedAnnotation.strokeWidth ?? 2.5}px)</label>
                <input
                  type="range"
                  min={1}
                  max={14}
                  step={0.5}
                  value={selectedAnnotation.strokeWidth ?? 2.5}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { strokeWidth: Number(e.target.value) })}
                />

                {(selectedAnnotation.type === 'rect' || selectedAnnotation.type === 'circle') && (
                  <>
                    <label style={labelStyle}>Fill Color</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onUpdateAnnotation(selectedAnnotation.id, { fillColor: 'transparent' })}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border:
                            !selectedAnnotation.fillColor || selectedAnnotation.fillColor === 'transparent'
                              ? '1.5px solid #861820'
                              : '1px solid #D5CEBF',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        No Fill
                      </button>
                      <input
                        type="color"
                        value={
                          selectedAnnotation.fillColor && selectedAnnotation.fillColor !== 'transparent'
                            ? selectedAnnotation.fillColor
                            : '#FDE047'
                        }
                        onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { fillColor: e.target.value })}
                      />
                    </div>
                  </>
                )}

                <label style={labelStyle}>Opacity ({Math.round((selectedAnnotation.opacity ?? 1) * 100)}%)</label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedAnnotation.opacity ?? 1}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { opacity: Number(e.target.value) })}
                />
              </div>
            )}

            {/* Markup Properties */}
            {isMarkup && (
              <div style={cardStyle}>
                <label style={labelStyle}>Markup Color</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {['#FDE047', '#86EFAC', '#93C5FD', '#FCA5A5', '#F9A8D4', '#DC2626'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateAnnotation(selectedAnnotation.id, { color: hex })}
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: selectedAnnotation.color === hex ? '2.5px solid #861820' : '2px solid #FFF',
                        boxShadow: '0 0 0 1px #CBD5E1',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
                <label style={labelStyle}>Opacity ({Math.round((selectedAnnotation.opacity ?? 0.36) * 100)}%)</label>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={selectedAnnotation.opacity ?? 0.36}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { opacity: Number(e.target.value) })}
                />
              </div>
            )}

            {/* Image / Signature / Whiteout / Stamp Properties */}
            {isMedia && (
              <div style={cardStyle}>
                <label style={labelStyle}>Opacity ({Math.round((selectedAnnotation.opacity ?? 1) * 100)}%)</label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedAnnotation.opacity ?? 1}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { opacity: Number(e.target.value) })}
                />
                {selectedAnnotation.type === 'stamp' && (
                  <>
                    <label style={labelStyle}>Stamp Symbol</label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {[
                        { id: 'check', label: '✓ Check' },
                        { id: 'cross', label: '✕ Cross' },
                        { id: 'dot', label: '• Dot' },
                      ].map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => onUpdateAnnotation(selectedAnnotation.id, { stampKind: k.id })}
                          style={{
                            flex: 1,
                            padding: '6px',
                            borderRadius: '8px',
                            border: selectedAnnotation.stampKind === k.id ? '1.5px solid #861820' : '1px solid #D5CEBF',
                            backgroundColor: selectedAnnotation.stampKind === k.id ? '#FDF2F2' : '#FFFFFF',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {k.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Sticky Note Comment Editor */}
            {isComment && (
              <div style={cardStyle}>
                <label style={labelStyle}>Author</label>
                <input
                  type="text"
                  value={selectedAnnotation.author || ''}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { author: e.target.value })}
                  style={inputStyle}
                />
                <label style={labelStyle}>Comment Note</label>
                <textarea
                  rows={4}
                  value={selectedAnnotation.text || ''}
                  onChange={(e) => onUpdateAnnotation(selectedAnnotation.id, { text: e.target.value })}
                  style={inputStyle}
                />
              </div>
            )}
          </>
        ) : (
          /* Default Tool Options & Page Summary when nothing is selected */
          <>
            <div style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <Sparkles size={14} color="#861820" />
                <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1F2421' }}>
                  Active Tool: {activeTool}
                </span>
              </div>
              <p style={{ fontSize: '0.72rem', color: '#64748B', margin: '0 0 8px', lineHeight: 1.45 }}>
                Configure default styling for newly added text, drawings, highlights, and shapes:
              </p>

              <label style={labelStyle}>Default Color</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                {PRESET_COLORS.slice(0, 8).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateToolDefaults({ color: hex })}
                    style={{
                      width: '21px',
                      height: '21px',
                      borderRadius: '50%',
                      backgroundColor: hex,
                      border: toolDefaults.color === hex ? '2.5px solid #FFB800' : '2px solid #FFF',
                      boxShadow: '0 0 0 1px #CBD5E1',
                      cursor: 'pointer',
                    }}
                  />
                ))}
                <input
                  type="color"
                  value={toolDefaults.color}
                  onChange={(e) => onUpdateToolDefaults({ color: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                <div>
                  <label style={labelStyle}>Text Size</label>
                  <input
                    type="number"
                    min={8}
                    max={72}
                    value={toolDefaults.fontSize}
                    onChange={(e) => onUpdateToolDefaults({ fontSize: Math.max(8, Number(e.target.value) || 14) })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Stroke px</label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={toolDefaults.strokeWidth}
                    onChange={(e) => onUpdateToolDefaults({ strokeWidth: Math.max(1, Number(e.target.value) || 2) })}
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>

            {selectedPage && (
              <div style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <FileText size={14} color="#861820" />
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1F2421' }}>
                    Current Page #{selectedPageIndex + 1}
                  </span>
                </div>
                <div style={{ fontSize: '0.73rem', color: '#5A5248', lineHeight: 1.6 }}>
                  <div>
                    Dimensions:{' '}
                    <strong>
                      {Math.round(selectedPage.widthPt)} × {Math.round(selectedPage.heightPt)} pt
                    </strong>
                  </div>
                  <div>
                    Rotation: <strong>{(selectedPage.originalRotation + selectedPage.extraRotation) % 360}°</strong>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onApplyWatermarkPreset}
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid #E8D3B0',
                backgroundColor: '#FEF9EE',
                color: '#8A5D00',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              Configure Watermark & Page Numbers →
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

const cardStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E8E2D5',
  borderRadius: '12px',
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '7px',
};

const labelStyle = {
  fontSize: '0.7rem',
  fontWeight: 800,
  color: '#5A5248',
  textTransform: 'uppercase',
  letterSpacing: '0.02em',
  marginTop: '2px',
};

const inputStyle = {
  width: '100%',
  padding: '7px 9px',
  borderRadius: '8px',
  border: '1.5px solid #E8E2D5',
  backgroundColor: '#FFFCF7',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#1F2421',
  outline: 'none',
  boxSizing: 'border-box',
};

const iconMiniBtn = {
  width: '26px',
  height: '26px',
  borderRadius: '7px',
  border: '1px solid #E8E2D5',
  backgroundColor: '#FAF7F2',
  color: '#44403C',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const toggleBtnStyle = (active) => ({
  flex: 1,
  height: '30px',
  borderRadius: '8px',
  border: active ? '1.5px solid #861820' : '1px solid #E8E2D5',
  backgroundColor: active ? '#861820' : '#FAF7F2',
  color: active ? '#FFFFFF' : '#44403C',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
});
