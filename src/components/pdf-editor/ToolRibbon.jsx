import React from 'react';
import {
  MousePointer2,
  Type,
  Edit3,
  Highlighter,
  Underline,
  Strikethrough,
  PenTool,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Image as ImageIcon,
  FileSignature,
  CheckSquare,
  Calendar,
  MessageSquarePlus,
  Eraser,
  FormInput,
} from 'lucide-react';

const TOOL_GROUPS = [
  {
    id: 'select',
    label: 'Select',
    icon: MousePointer2,
    hint: 'Select, move & resize objects (V)',
  },
  {
    id: 'edit-text',
    label: 'Edit Text',
    icon: Edit3,
    hint: 'Click existing PDF text to edit inline',
  },
  {
    id: 'text',
    label: 'Add Text',
    icon: Type,
    hint: 'Click anywhere to add text (T)',
  },
  {
    id: 'highlight',
    label: 'Highlight',
    icon: Highlighter,
    hint: 'Drag to highlight text or area',
  },
  {
    id: 'underline',
    label: 'Underline',
    icon: Underline,
    hint: 'Drag to underline text',
  },
  {
    id: 'strikethrough',
    label: 'Strike',
    icon: Strikethrough,
    hint: 'Drag to strikethrough text',
  },
  {
    id: 'draw',
    label: 'Draw',
    icon: PenTool,
    hint: 'Freehand pen drawing',
  },
  {
    id: 'rect',
    label: 'Box',
    icon: Square,
    hint: 'Draw rectangle shape',
  },
  {
    id: 'circle',
    label: 'Circle',
    icon: Circle,
    hint: 'Draw ellipse / circle',
  },
  {
    id: 'line',
    label: 'Line',
    icon: Minus,
    hint: 'Draw straight line',
  },
  {
    id: 'arrow',
    label: 'Arrow',
    icon: ArrowUpRight,
    hint: 'Draw directional arrow',
  },
  {
    id: 'image',
    label: 'Image',
    icon: ImageIcon,
    hint: 'Insert PNG/JPG/WebP image',
  },
  {
    id: 'signature',
    label: 'Sign',
    icon: FileSignature,
    hint: 'Draw, type or upload signature',
  },
  {
    id: 'stamp-check',
    label: 'Check',
    icon: CheckSquare,
    hint: 'Stamp checkmark ✓ for forms',
  },
  {
    id: 'date',
    label: 'Date',
    icon: Calendar,
    hint: 'Insert editable date stamp',
  },
  {
    id: 'comment',
    label: 'Comment',
    icon: MessageSquarePlus,
    hint: 'Pin a sticky note / comment',
  },
  {
    id: 'whiteout',
    label: 'Whiteout',
    icon: Eraser,
    hint: 'Cover / redact content cleanly',
  },
  {
    id: 'forms',
    label: 'Fill Form',
    icon: FormInput,
    hint: 'Focus interactive PDF form fields',
  },
];

export default function ToolRibbon({
  activeTool,
  onSelectTool,
  onTriggerImageUpload,
  onOpenSignatureModal,
  hasFormFields,
}) {
  return (
    <div
      className="pv-pdf-tool-ribbon"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '4px',
        padding: '6px 12px',
        backgroundColor: '#FCFAF6',
        borderBottom: '1px solid #E8E2D5',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch',
        zIndex: 35,
      }}
    >
      {TOOL_GROUPS.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            type="button"
            title={tool.hint}
            onClick={() => {
              if (tool.id === 'image') {
                onTriggerImageUpload();
              } else if (tool.id === 'signature') {
                onOpenSignatureModal();
              } else {
                onSelectTool(tool.id);
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '9px',
              border: isActive ? '1.5px solid #861820' : '1px solid transparent',
              backgroundColor: isActive ? '#861820' : 'transparent',
              color: isActive ? '#FFFFFF' : '#3A3530',
              fontSize: '0.75rem',
              fontWeight: isActive ? 800 : 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'all 0.14s ease',
              boxShadow: isActive ? '0 2px 8px rgba(134, 24, 32, 0.2)' : 'none',
              position: 'relative',
            }}
          >
            <Icon size={14} strokeWidth={isActive ? 2.4 : 2} />
            <span>{tool.label}</span>
            {tool.id === 'forms' && hasFormFields && (
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: isActive ? '#FFB800' : '#16A34A',
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
