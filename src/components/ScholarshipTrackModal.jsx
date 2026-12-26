// src/components/ScholarshipTrackModal.jsx
import React, { useState } from 'react';
import {
  X, CheckCircle2, Bookmark, Send, Eye, Award, XCircle,
  FileCheck2, ShieldAlert, Info
} from 'lucide-react';
import { scholarshipFetch } from '../utils/scholarshipApi';
import { useTheme } from '../context/ThemeContext';

const STATUS_OPTIONS = [
  { id: 'Interested', label: 'Interested', desc: 'Shortlisted and evaluating scheme guidelines', icon: Bookmark, color: '#2563EB' },
  { id: 'Preparing Documents', label: 'Preparing Documents', desc: 'Gathering Income / Caste / Bonafide / Bank docs', icon: FileCheck2, color: '#D97706' },
  { id: 'Applied', label: 'Applied', desc: 'Submitted application on the official portal', icon: Send, color: '#059669' },
  { id: 'Under Review', label: 'Under Review', desc: 'Pending institute/department verification', icon: Eye, color: '#7C3AED' },
  { id: 'Selected', label: 'Selected', desc: 'Sanctioned / merit list selected for disbursement', icon: Award, color: '#15803D' },
  { id: 'Rejected', label: 'Rejected', desc: 'Application closed or not selected this cycle', icon: XCircle, color: '#DC2626' }
];

export default function ScholarshipTrackModal({ scholarship, currentTracking, onClose, onTrackUpdated }) {
  const { isDark } = useTheme();
  const [selectedStatus, setSelectedStatus] = useState(
    currentTracking?.status && currentTracking.status !== 'Saved' ? currentTracking.status : 'Interested'
  );
  const [notes, setNotes] = useState(currentTracking?.notes || '');
  const [applicationReference, setApplicationReference] = useState(currentTracking?.applicationReference || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!scholarship) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      const data = await scholarshipFetch(`/api/scholarships/${scholarship.id}/track`, {
        method: 'POST',
        body: JSON.stringify({ status: selectedStatus, notes, applicationReference })
      });
      if (data.success) {
        if (onTrackUpdated) onTrackUpdated(data.application);
        onClose();
      } else {
        setErrorMsg(data.message || 'Failed to save application status.');
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const bg = isDark ? '#111114' : '#FFFFFF';
  const surface = isDark ? '#18181B' : '#F8FAFC';
  const border = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textSecondary = isDark ? '#A1A1AA' : '#475569';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: bg,
          border: `1.5px solid ${border}`,
          borderRadius: '22px',
          maxWidth: '520px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 54px rgba(0,0,0,0.3)',
          padding: '1.5rem'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#D97706', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              APPLICATION STATUS TRACKER
            </div>
            <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.1rem', fontWeight: 800, color: textPrimary, lineHeight: 1.3 }}>
              {scholarship.title}
            </h3>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: textSecondary }}>
              {scholarship.providerName} • {scholarship.amount}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: surface,
              border: `1px solid ${border}`,
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: textSecondary,
              flexShrink: 0
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Self-reported disclosure */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '10px',
            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#EFF6FF',
            border: `1px solid ${isDark ? 'rgba(59, 130, 246, 0.3)' : '#BFDBFE'}`,
            color: isDark ? '#93C5FD' : '#1E40AF',
            fontSize: '0.76rem',
            marginBottom: '1rem',
            lineHeight: 1.45
          }}
        >
          <Info size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>Self-Reported Status:</strong> Tracker milestones below help you organize your workflow. Official selection is only confirmed on the external provider portal.
          </span>
        </div>

        {errorMsg && (
          <div style={{ padding: '0.65rem', borderRadius: '10px', backgroundColor: '#FEF2F2', color: '#B91C1C', fontSize: '0.82rem', marginBottom: '0.85rem', fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.55rem' }}>
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = selectedStatus === opt.id;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setSelectedStatus(opt.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                    padding: '0.7rem 0.8rem',
                    borderRadius: '12px',
                    border: isSelected ? `2px solid ${opt.color}` : `1.5px solid ${border}`,
                    backgroundColor: isSelected ? (isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC') : bg,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      backgroundColor: `${opt.color}18`,
                      color: opt.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon size={15} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: textPrimary }}>{opt.label}</div>
                    <div style={{ fontSize: '0.7rem', color: textSecondary, lineHeight: 1.3 }}>{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textPrimary, marginBottom: '0.35rem' }}>
              Portal Application / Registration ID (Optional)
            </label>
            <input
              type="text"
              value={applicationReference}
              onChange={(e) => setApplicationReference(e.target.value)}
              placeholder="e.g. NSP2026-UP-982341"
              style={{
                width: '100%',
                padding: '0.6rem 0.8rem',
                borderRadius: '10px',
                border: `1.5px solid ${border}`,
                backgroundColor: surface,
                color: textPrimary,
                fontSize: '0.84rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textPrimary, marginBottom: '0.35rem' }}>
              Personal Notes & Document Checklist Reminders
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bonafide certificate signed by Dean; Aadhaar bank seeding verified."
              style={{
                width: '100%',
                padding: '0.6rem 0.8rem',
                borderRadius: '10px',
                border: `1.5px solid ${border}`,
                backgroundColor: surface,
                color: textPrimary,
                fontSize: '0.84rem',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.25rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.6rem 1.15rem',
                borderRadius: '10px',
                border: `1.5px solid ${border}`,
                backgroundColor: surface,
                color: textSecondary,
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '0.6rem 1.4rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isDark ? '#F59E0B' : '#111111',
                color: isDark ? '#111111' : '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: saving ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <CheckCircle2 size={15} />
              <span>{saving ? 'Saving...' : 'Save Status'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
