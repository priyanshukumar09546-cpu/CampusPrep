// src/components/scholarship/ScholarshipCard.jsx
import React from 'react';
import {
  Bookmark, Clock, ArrowRight, ShieldCheck, AlertTriangle,
  MapPin, GraduationCap, Sparkles, CheckCircle2, HelpCircle, XCircle
} from 'lucide-react';
import ProviderLogo from '../ProviderLogo';
import { useTheme } from '../../context/ThemeContext';

const STATUS_BADGE_MAP = {
  open: { label: 'Open', bg: '#DCFCE7', text: '#166534', darkBg: 'rgba(22, 163, 74, 0.2)', darkText: '#86EFAC' },
  upcoming: { label: 'Upcoming', bg: '#DBEAFE', text: '#1E40AF', darkBg: 'rgba(37, 99, 235, 0.2)', darkText: '#93C5FD' },
  always_open: { label: 'Always Open', bg: '#F3E8FF', text: '#6B21A8', darkBg: 'rgba(147, 51, 234, 0.2)', darkText: '#D8B4FE' },
  closed: { label: 'Closed', bg: '#FEE2E2', text: '#991B1B', darkBg: 'rgba(220, 38, 38, 0.2)', darkText: '#FCA5A5' }
};

const MATCH_BADGE_MAP = {
  eligible: { label: 'Eligible', icon: CheckCircle2, bg: '#DCFCE7', text: '#15803D', darkBg: 'rgba(22,163,74,0.2)', darkText: '#86EFAC' },
  potentially_eligible: { label: 'Potentially Eligible', icon: HelpCircle, bg: '#FEF3C7', text: '#92400E', darkBg: 'rgba(217,119,6,0.2)', darkText: '#FCD34D' },
  missing_info: { label: 'Complete Profile', icon: HelpCircle, bg: '#F1F5F9', text: '#475569', darkBg: 'rgba(148,163,184,0.18)', darkText: '#CBD5E1' },
  not_eligible: { label: 'Not Eligible', icon: XCircle, bg: '#FEE2E2', text: '#B91C1C', darkBg: 'rgba(220,38,38,0.18)', darkText: '#FCA5A5' }
};

export default function ScholarshipCard({
  scholarship,
  isBookmarked = false,
  trackingRecord = null,
  matchInfo = null,
  onToggleBookmark,
  onOpenDetails,
  onTrack,
  compact = false
}) {
  const { isDark } = useTheme();
  const s = scholarship;
  if (!s) return null;

  const statusMeta = STATUS_BADGE_MAP[s.applicationStatus] || STATUS_BADGE_MAP.open;
  const effectiveMatch = matchInfo || s.userMatch || null;
  const matchMeta = effectiveMatch ? MATCH_BADGE_MAP[effectiveMatch.matchStatus] : null;
  const MatchIcon = matchMeta?.icon;

  const cardBg = isDark ? '#111114' : '#FFFFFF';
  const surfaceBg = isDark ? '#18181C' : '#F8FAFC';
  const borderCol = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textSecondary = isDark ? '#A1A1AA' : '#475569';
  const accentText = isDark ? '#FBBF24' : '#92400E';
  const accentBg = isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB';

  return (
    <div
      onClick={() => onOpenDetails?.(s)}
      style={{
        backgroundColor: cardBg,
        border: `1.5px solid ${borderCol}`,
        borderRadius: '18px',
        padding: compact ? '1rem' : '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '0.85rem',
        cursor: 'pointer',
        transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.28)' : '0 4px 16px rgba(15, 23, 42, 0.04)',
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = isDark ? '#F59E0B' : '#111111';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.borderColor = borderCol;
      }}
    >
      <div>
        {/* Top Row: Status Badges + Save */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                padding: '0.2rem 0.55rem',
                borderRadius: '9999px',
                backgroundColor: isDark ? statusMeta.darkBg : statusMeta.bg,
                color: isDark ? statusMeta.darkText : statusMeta.text,
                textTransform: 'uppercase',
                letterSpacing: '0.03em'
              }}
            >
              {statusMeta.label}
            </span>

            {s.isClosingSoon && s.daysLeft !== null && (
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.55rem',
                  borderRadius: '9999px',
                  backgroundColor: isDark ? 'rgba(239,68,68,0.22)' : '#FEF2F2',
                  color: isDark ? '#FCA5A5' : '#DC2626'
                }}
              >
                {s.daysLeft === 0 ? 'Closes Today' : `${s.daysLeft}d left`}
              </span>
            )}

            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '0.2rem 0.55rem',
                borderRadius: '9999px',
                backgroundColor: surfaceBg,
                color: textSecondary,
                border: `1px solid ${borderCol}`
              }}
            >
              {s.type}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark?.(s.id);
            }}
            title={isBookmarked ? 'Remove from Saved' : 'Save Scholarship'}
            style={{
              background: isBookmarked ? accentBg : surfaceBg,
              border: `1px solid ${isBookmarked ? '#F59E0B' : borderCol}`,
              borderRadius: '9px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: isBookmarked ? '#D97706' : textSecondary,
              flexShrink: 0
            }}
          >
            <Bookmark size={15} fill={isBookmarked ? '#D97706' : 'none'} />
          </button>
        </div>

        {/* Provider + Title */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.7rem' }}>
          <ProviderLogo
            src={s.providerLogo}
            providerName={s.providerName}
            type={s.type}
            size={42}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3
              style={{
                margin: 0,
                fontSize: compact ? '0.94rem' : '1.02rem',
                fontWeight: 800,
                color: textPrimary,
                lineHeight: 1.3,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}
            >
              {s.title}
            </h3>
            <div style={{ fontSize: '0.78rem', color: textSecondary, fontWeight: 600, marginTop: '0.2rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {s.providerName}
            </div>
          </div>
        </div>

        {/* Award Amount & Verification Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.45rem',
            padding: '0.6rem 0.75rem',
            borderRadius: '11px',
            backgroundColor: accentBg,
            border: `1px solid ${isDark ? 'rgba(245,158,11,0.28)' : '#FDE68A'}`,
            marginBottom: '0.7rem'
          }}
        >
          <div>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: accentText, textTransform: 'uppercase' }}>
              Award Benefit
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 900, color: textPrimary }}>
              {s.amount}
            </div>
          </div>

          {s.applicationLinkVerified ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.68rem', fontWeight: 800, color: isDark ? '#4ADE80' : '#15803D' }}>
              <ShieldCheck size={13} /> Verified Portal
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.68rem', fontWeight: 700, color: isDark ? '#FBBF24' : '#B45309' }}>
              <AlertTriangle size={13} /> Link Unverified
            </span>
          )}
        </div>

        {/* Key Metadata: Courses, State, Eligibility Match */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.76rem', color: textSecondary }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <GraduationCap size={13} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {(s.educationLevels || []).slice(0, 2).join(', ')} • {(s.courses || s.eligibleCourses || []).slice(0, 3).join(', ')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <MapPin size={13} style={{ flexShrink: 0 }} />
            <span>{s.location} • {(s.categories || ['All']).slice(0, 2).join(', ')}</span>
          </div>
        </div>

        {/* Eligibility Indicator Pill & Tracker Pill */}
        {(matchMeta || trackingRecord) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.65rem' }}>
            {matchMeta && MatchIcon && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '0.22rem 0.55rem',
                  borderRadius: '8px',
                  backgroundColor: isDark ? matchMeta.darkBg : matchMeta.bg,
                  color: isDark ? matchMeta.darkText : matchMeta.text
                }}
              >
                <MatchIcon size={12} />
                {matchMeta.label} ({effectiveMatch.matchScore}%)
              </span>
            )}
            {trackingRecord && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '0.22rem 0.55rem',
                  borderRadius: '8px',
                  backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : '#EFF6FF',
                  color: isDark ? '#93C5FD' : '#1D4ED8'
                }}
              >
                <Sparkles size={11} />
                {trackingRecord.status}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Footer: Deadline + Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          paddingTop: '0.65rem',
          borderTop: `1px solid ${borderCol}`,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: textSecondary, fontWeight: 600 }}>
          <Clock size={13} />
          <span>{s.deadline}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {onTrack && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTrack(s);
              }}
              style={{
                padding: '0.42rem 0.7rem',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                backgroundColor: surfaceBg,
                color: textPrimary,
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {trackingRecord ? 'Update' : 'Track'}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails?.(s);
            }}
            style={{
              padding: '0.44rem 0.85rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: isDark ? '#F59E0B' : '#111111',
              color: isDark ? '#111111' : '#FFFFFF',
              fontSize: '0.76rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            <span>View Details</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
