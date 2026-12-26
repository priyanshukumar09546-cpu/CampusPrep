// src/pages/ScholarshipDetailPage.jsx
import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowUpRight, Bookmark, CheckCircle2, ShieldCheck, Share2,
  AlertTriangle, Clock, Globe, Award, Layers, ListChecks, ExternalLink,
  Check, Copy, Sparkles, HelpCircle, Flag, Calendar, ChevronDown,
  ChevronUp, FilePlus2, XCircle, X
} from 'lucide-react';
import ScholarshipTrackModal from '../components/ScholarshipTrackModal';
import ProviderLogo from '../components/ProviderLogo';
import { scholarshipFetch, getAuthToken, formatLastVerifiedDate } from '../utils/scholarshipApi';
import { useTheme } from '../context/ThemeContext';

export default function ScholarshipDetailPage({ slug, onNavigate, onOpenAuth }) {
  const { isDark } = useTheme();
  const isLoggedIn = Boolean(getAuthToken());

  const [scholarship, setScholarship] = useState(null);
  const [userMatch, setUserMatch] = useState(null);
  const [relatedScholarships, setRelatedScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingRecord, setTrackingRecord] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedDocs, setCopiedDocs] = useState(false);
  const [syncedDocsMsg, setSyncedDocsMsg] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Report Incorrect Information Modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Broken or Dead Application Link');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState('');

  useEffect(() => {
    if (!slug) return;
    const loadDetail = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await scholarshipFetch(`/api/scholarships/${slug}`);
        if (data.success && data.scholarship) {
          setScholarship(data.scholarship);
          setUserMatch(data.userMatch || null);
          setRelatedScholarships(data.relatedScholarships || []);
        } else {
          setErrorMsg(data.message || 'Scholarship not found or unpublished.');
        }
      } catch {
        setErrorMsg('Network error while retrieving scholarship details.');
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [slug]);

  useEffect(() => {
    if (!scholarship) return;
    const fetchUserState = async () => {
      const [bmRes, appRes] = await Promise.all([
        scholarshipFetch('/api/scholarships/user/bookmarks'),
        scholarshipFetch('/api/scholarships/user/applications')
      ]);
      if (bmRes.success && Array.isArray(bmRes.bookmarkedIds)) {
        setIsBookmarked(bmRes.bookmarkedIds.includes(scholarship.id));
      }
      if (appRes.success && Array.isArray(appRes.applications)) {
        const rec = appRes.applications.find((a) => a.scholarshipId === scholarship.id);
        if (rec) setTrackingRecord(rec);
      }
    };
    fetchUserState();
  }, [scholarship]);

  const handleToggleBookmark = async () => {
    if (!scholarship) return;
    const res = await scholarshipFetch(`/api/scholarships/${scholarship.id}/bookmark`, { method: 'POST' });
    if (res.success) setIsBookmarked(res.isBookmarked);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyDocs = () => {
    const docs = scholarship?.documentsRequired || scholarship?.required_documents || [];
    if (!docs.length || !navigator.clipboard) return;
    navigator.clipboard.writeText(
      `Documents Required for ${scholarship.title}:\n\n${docs.map((d, i) => `${i + 1}. ${d}`).join('\n')}`
    );
    setCopiedDocs(true);
    setTimeout(() => setCopiedDocs(false), 2000);
  };

  const handleSyncDocsToChecklist = async () => {
    if (!isLoggedIn) {
      onOpenAuth?.('login');
      return;
    }
    const docs = scholarship?.documentsRequired || scholarship?.required_documents || [];
    const res = await scholarshipFetch('/api/scholarships/user/checklist/add-scheme-docs', {
      method: 'POST',
      body: JSON.stringify({ documents: docs, scholarshipTitle: scholarship.title })
    });
    if (res.success) {
      setSyncedDocsMsg(
        res.addedCount > 0
          ? `Added ${res.addedCount} document(s) to your personal checklist.`
          : 'All required documents are already covered in your checklist.'
      );
      setTimeout(() => setSyncedDocsMsg(''), 4000);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!scholarship) return;
    setSubmittingReport(true);
    try {
      const res = await scholarshipFetch(`/api/scholarships/${scholarship.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: reportDetails })
      });
      if (res.success) {
        setReportFeedback('Report submitted. Thank you for helping keep scholarship links accurate.');
        setReportDetails('');
        setTimeout(() => {
          setReportModalOpen(false);
          setReportFeedback('');
        }, 1600);
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  const pageBg = isDark ? '#070709' : '#F8FAFC';
  const cardBg = isDark ? '#111114' : '#FFFFFF';
  const surfaceBg = isDark ? '#18181C' : '#F1F5F9';
  const borderCol = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textSecondary = isDark ? '#A1A1AA' : '#475569';

  if (loading) {
    return (
      <div style={{ minHeight: '70vh', backgroundColor: pageBg, padding: '3rem 1.25rem', textAlign: 'center', color: textSecondary }}>
        Loading verified scholarship details...
      </div>
    );
  }

  if (errorMsg || !scholarship) {
    return (
      <div style={{ minHeight: '70vh', backgroundColor: pageBg, padding: '3rem 1.25rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '500px', margin: '0 auto', backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '2rem' }}>
          <AlertTriangle size={38} color="#DC2626" style={{ marginBottom: '0.75rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: textPrimary }}>{errorMsg || 'Scholarship Not Found'}</h2>
          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('scholarships') : (window.location.href = '/scholarships'))}
            style={{ marginTop: '1rem', padding: '0.65rem 1.25rem', borderRadius: '10px', border: 'none', backgroundColor: isDark ? '#F59E0B' : '#111111', color: isDark ? '#111111' : '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
          >
            Back to Scholarships
          </button>
        </div>
      </div>
    );
  }

  const s = scholarship;
  const docsList = s.documentsRequired || s.required_documents || [];
  const hasVerifiedApplyLink = Boolean(s.applicationLinkVerified && s.applicationUrl);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: pageBg, color: textPrimary, padding: '1.75rem 1.25rem 4rem' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Breadcrumb Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('scholarships') : (window.location.href = '/scholarships'))}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 0.9rem',
              borderRadius: '10px',
              border: `1.5px solid ${borderCol}`,
              backgroundColor: cardBg,
              color: textPrimary,
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to All Scholarships</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handleToggleBookmark}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.48rem 0.85rem',
                borderRadius: '10px',
                border: `1.5px solid ${isBookmarked ? '#F59E0B' : borderCol}`,
                backgroundColor: isBookmarked ? (isDark ? 'rgba(245,158,11,0.16)' : '#FFFBEB') : cardBg,
                color: isBookmarked ? '#D97706' : textPrimary,
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Bookmark size={14} fill={isBookmarked ? '#D97706' : 'none'} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.48rem 0.85rem',
                borderRadius: '10px',
                border: `1.5px solid ${borderCol}`,
                backgroundColor: cardBg,
                color: textPrimary,
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {copied ? <Check size={14} color="#16A34A" /> : <Share2 size={14} />}
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.48rem 0.85rem',
                borderRadius: '10px',
                border: `1.5px solid ${borderCol}`,
                backgroundColor: cardBg,
                color: textSecondary,
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Flag size={13} />
              <span>Report Issue</span>
            </button>
          </div>
        </div>

        {/* MASTER 2-COLUMN LAYOUT */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '1.5rem', alignItems: 'start' }} className="pv-sch-detail-grid">
          {/* LEFT MAIN CONTENT */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', minWidth: 0 }}>
            {/* OVERVIEW HERO CARD */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '22px', padding: '1.75rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.9rem' }}>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '0.24rem 0.65rem',
                    borderRadius: '9999px',
                    backgroundColor: s.applicationStatus === 'closed' ? '#FEE2E2' : s.applicationStatus === 'always_open' ? '#F3E8FF' : '#DCFCE7',
                    color: s.applicationStatus === 'closed' ? '#991B1B' : s.applicationStatus === 'always_open' ? '#6B21A8' : '#166534',
                    textTransform: 'uppercase'
                  }}
                >
                  {s.applicationStatus === 'always_open' ? 'Always Open' : s.applicationStatus}
                </span>
                {s.isClosingSoon && s.daysLeft !== null && (
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.24rem 0.65rem', borderRadius: '9999px', backgroundColor: '#FEF2F2', color: '#DC2626' }}>
                    Closing in {s.daysLeft} days
                  </span>
                )}
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.24rem 0.65rem', borderRadius: '9999px', backgroundColor: surfaceBg, color: textSecondary }}>
                  {s.type} • {s.category}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
                <ProviderLogo src={s.providerLogo} providerName={s.providerName} type={s.type} size={56} />
                <div>
                  <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', fontWeight: 900, lineHeight: 1.2, color: textPrimary }}>
                    {s.title}
                  </h1>
                  <div style={{ marginTop: '0.3rem', fontSize: '0.92rem', fontWeight: 700, color: textSecondary }}>
                    Offered by {s.providerName}
                  </div>
                </div>
              </div>

              {/* Overview Key Attributes Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', padding: '1rem', borderRadius: '14px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                <div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Benefits & Amount</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#D97706', marginTop: '0.15rem' }}>{s.amount}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Application Deadline</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: textPrimary, marginTop: '0.15rem' }}>{s.deadline}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Eligible Level & State</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: textPrimary, marginTop: '0.15rem' }}>
                    {(s.educationLevels || []).join(', ')} • {s.location}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Last Verified</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: textPrimary, marginTop: '0.15rem' }}>
                    {formatLastVerifiedDate(s.last_verified_at || s.lastVerifiedAt)}
                  </div>
                </div>
              </div>
            </div>

            {/* PERSONAL ELIGIBILITY VERDICT (WHEN SIGNED IN & PROFILED) */}
            {userMatch && (
              <div style={{ backgroundColor: cardBg, border: `1.5px solid ${userMatch.matchStatus === 'eligible' ? '#16A34A' : userMatch.matchStatus === 'not_eligible' ? '#DC2626' : '#F59E0B'}`, borderRadius: '20px', padding: '1.35rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 900, fontSize: '1rem', color: textPrimary }}>
                    <Sparkles size={18} color="#F59E0B" />
                    <span>Your Profile Match: {userMatch.matchScore}%</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: userMatch.matchStatus === 'eligible' ? '#16A34A' : userMatch.matchStatus === 'not_eligible' ? '#DC2626' : '#D97706' }}>
                    {userMatch.matchStatus.replace('_', ' ')}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: textSecondary }}>{userMatch.explanation}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {userMatch.passedRules.map((r, i) => (
                    <span key={`p-${i}`} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#DCFCE7', color: '#166534' }}>✓ {r.reason}</span>
                  ))}
                  {userMatch.missingFields.map((r, i) => (
                    <span key={`m-${i}`} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#FEF3C7', color: '#92400E' }}>? Missing {r.label}</span>
                  ))}
                  {userMatch.failedRules.map((r, i) => (
                    <span key={`f-${i}`} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#FEE2E2', color: '#991B1B' }}>✗ {r.reason}</span>
                  ))}
                </div>
              </div>
            )}

            {/* ABOUT & BENEFITS */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
              <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem', fontWeight: 800, color: textPrimary }}>About the Scholarship</h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: textSecondary, lineHeight: 1.65 }}>{s.description}</p>

              <div style={{ marginTop: '1.15rem', padding: '1rem', borderRadius: '12px', backgroundColor: isDark ? 'rgba(245,158,11,0.1)' : '#FFFBEB', border: `1px solid ${isDark ? 'rgba(245,158,11,0.28)' : '#FDE68A'}` }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#D97706', textTransform: 'uppercase' }}>Scholarship Benefits & Award</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: textPrimary, marginTop: '0.2rem' }}>{s.amount}</div>
              </div>
            </div>

            {/* ELIGIBILITY MATRIX */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 800, color: textPrimary }}>Eligibility Criteria</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
                <div style={{ padding: '0.9rem', borderRadius: '12px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Academic Requirements</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary, marginTop: '0.25rem', lineHeight: 1.45 }}>{s.academicCriteria}</div>
                </div>
                <div style={{ padding: '0.9rem', borderRadius: '12px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Family Income Limit</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary, marginTop: '0.25rem', lineHeight: 1.45 }}>{s.incomeCriteria}</div>
                </div>
                <div style={{ padding: '0.9rem', borderRadius: '12px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Category & Gender</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary, marginTop: '0.25rem' }}>
                    Categories: {(s.categories || []).join(', ')} • Gender: {s.genderEligibility || 'All'}
                  </div>
                </div>
                <div style={{ padding: '0.9rem', borderRadius: '12px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase' }}>Courses & Branches</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary, marginTop: '0.25rem' }}>
                    {(s.courses || s.eligibleCourses || []).join(', ')} ({(s.branches || ['All Branches']).join(', ')})
                  </div>
                </div>
              </div>
            </div>

            {/* REQUIRED DOCUMENTS CHECKLIST */}
            {docsList.length > 0 && (
              <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ListChecks size={20} color="#F59E0B" />
                    <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: textPrimary }}>Required Documents</h2>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleSyncDocsToChecklist}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.78rem', borderRadius: '8px', border: 'none', backgroundColor: '#16A34A', color: '#FFFFFF', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                    >
                      <FilePlus2 size={13} /> Add to My Checklist
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyDocs}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.78rem', borderRadius: '8px', border: `1px solid ${borderCol}`, backgroundColor: surfaceBg, color: textPrimary, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {copiedDocs ? <Check size={13} color="#16A34A" /> : <Copy size={13} />} {copiedDocs ? 'Copied' : 'Copy List'}
                    </button>
                  </div>
                </div>

                {syncedDocsMsg && (
                  <div style={{ padding: '0.55rem 0.8rem', borderRadius: '9px', backgroundColor: '#ECFDF5', color: '#065F46', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.85rem' }}>
                    {syncedDocsMsg}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.6rem' }}>
                  {docsList.map((doc, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.7rem 0.85rem', borderRadius: '10px', backgroundColor: surfaceBg, border: `1px solid ${borderCol}` }}>
                      <CheckCircle2 size={16} color="#16A34A" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: textPrimary }}>{doc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* APPLICATION & SELECTION PROCEDURES */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 800, color: textPrimary }}>Application Procedure</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {(s.applicationProcess || []).map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FEF3C7', color: '#D97706', fontWeight: 900, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {idx + 1}
                    </div>
                    <div style={{ fontSize: '0.88rem', color: textSecondary, lineHeight: 1.55, paddingTop: '0.15rem' }}>{step}</div>
                  </div>
                ))}
              </div>

              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem', fontWeight: 800, color: textPrimary }}>Selection & Disbursement Procedure</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: textSecondary, lineHeight: 1.6 }}>{s.selectionProcess}</p>
            </div>

            {/* IMPORTANT DATES & FAQ */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
              <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.15rem', fontWeight: 800, color: textPrimary }}>Important Dates & FAQs</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: surfaceBg }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: textSecondary }}>APPLICATION DEADLINE</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 900, color: textPrimary, marginTop: '0.2rem' }}>{s.deadline}</div>
                </div>
                <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: surfaceBg }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: textSecondary }}>PORTAL CYCLE</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: textPrimary, marginTop: '0.2rem' }}>{s.importantDates?.applicationStart || 'Annual Official Cycle'}</div>
                </div>
                <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: surfaceBg }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: textSecondary }}>LAST VERIFIED DATE</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: textPrimary, marginTop: '0.2rem' }}>{formatLastVerifiedDate(s.last_verified_at || s.lastVerifiedAt)}</div>
                </div>
              </div>

              {(s.faqs || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {s.faqs.map((f, idx) => (
                    <div key={idx} style={{ border: `1px solid ${borderCol}`, borderRadius: '12px', overflow: 'hidden' }}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(openFaqIdx === idx ? -1 : idx)}
                        style={{ width: '100%', padding: '0.8rem 1rem', border: 'none', backgroundColor: surfaceBg, color: textPrimary, fontWeight: 800, fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <span>{f.q}</span>
                        {openFaqIdx === idx ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      {openFaqIdx === idx && (
                        <div style={{ padding: '0.8rem 1rem', fontSize: '0.84rem', color: textSecondary, lineHeight: 1.55 }}>{f.a}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: APPLY NOW / UNVERIFIED LINK GUARD + TRACKER + PROVIDER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: '84px' }}>
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '22px', padding: '1.4rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#D97706', textTransform: 'uppercase' }}>
                Official Application Destination
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: textPrimary, margin: '0.25rem 0 0.9rem' }}>
                {s.amount}
              </div>

              <div style={{ padding: '0.7rem 0.85rem', borderRadius: '10px', backgroundColor: surfaceBg, display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: textSecondary, marginBottom: '1rem' }}>
                <Clock size={15} color="#F59E0B" />
                <span>Deadline: <strong style={{ color: textPrimary }}>{s.deadline}</strong></span>
              </div>

              {/* CRITICAL LINK REQUIREMENT */}
              {hasVerifiedApplyLink ? (
                <a
                  href={s.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    width: '100%',
                    padding: '0.9rem',
                    borderRadius: '12px',
                    backgroundColor: isDark ? '#F59E0B' : '#111111',
                    color: isDark ? '#111111' : '#FFFFFF',
                    fontWeight: 900,
                    fontSize: '0.94rem',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                    marginBottom: '0.75rem'
                  }}
                >
                  <span>APPLY NOW</span>
                  <ArrowUpRight size={17} />
                </a>
              ) : (
                <div
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                    border: `1.5px solid ${isDark ? 'rgba(245,158,11,0.4)' : '#FCD34D'}`,
                    marginBottom: '0.75rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 900, fontSize: '0.86rem', color: isDark ? '#FCD34D' : '#92400E', marginBottom: '0.35rem' }}>
                    <AlertTriangle size={16} />
                    <span>Official Application Link Not Verified</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.76rem', color: textSecondary, lineHeight: 1.45 }}>
                    {s.verificationNotes || 'We could not confirm a direct working application page for this cycle. We do not display unverified or fabricated Apply links.'}
                  </p>
                  {s.officialWebsite && (
                    <a
                      href={s.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        marginTop: '0.7rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.5rem 0.85rem',
                        borderRadius: '9px',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderCol}`,
                        color: textPrimary,
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        textDecoration: 'none'
                      }}
                    >
                      <span>Visit Official Provider Website</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setTrackingModalOpen(true)}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '11px',
                  border: `1.5px solid ${borderCol}`,
                  backgroundColor: surfaceBg,
                  color: textPrimary,
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                {trackingRecord ? `Application Status: ${trackingRecord.status}` : 'Track My Application'}
              </button>

              {trackingRecord && (
                <div style={{ marginTop: '0.65rem', padding: '0.65rem', borderRadius: '10px', backgroundColor: isDark ? 'rgba(59,130,246,0.14)' : '#EFF6FF', fontSize: '0.74rem', color: isDark ? '#93C5FD' : '#1E40AF' }}>
                  <strong>{trackingRecord.status}</strong> ({trackingRecord.statusSource === 'provider_verified' ? 'Verified by Provider' : 'Self-Reported'})
                  {trackingRecord.notes && <div style={{ marginTop: '0.2rem' }}>{trackingRecord.notes}</div>}
                </div>
              )}
            </div>

            {/* Official Provider Card */}
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.35rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: textSecondary, textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                Official Provider Information
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: textPrimary }}>{s.providerName}</div>
              <div style={{ fontSize: '0.78rem', color: textSecondary, margin: '0.2rem 0 0.75rem' }}>
                Source: {s.sourceType}
              </div>
              {s.officialWebsite && (
                <a
                  href={s.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 800, color: '#D97706', textDecoration: 'none' }}
                >
                  <Globe size={14} />
                  <span>{s.officialWebsite}</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>

            {/* Related Scholarships */}
            {relatedScholarships.length > 0 && (
              <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.35rem' }}>
                <div style={{ fontSize: '0.94rem', fontWeight: 800, color: textPrimary, marginBottom: '0.75rem' }}>Related Scholarships</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {relatedScholarships.map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => (onNavigate ? onNavigate(`scholarships:${rel.slug || rel.id}`) : (window.location.href = `/scholarships/${rel.slug || rel.id}`))}
                      style={{ padding: '0.75rem', borderRadius: '12px', border: `1px solid ${borderCol}`, backgroundColor: surfaceBg, cursor: 'pointer' }}
                    >
                      <div style={{ fontSize: '0.83rem', fontWeight: 800, color: textPrimary }}>{rel.title}</div>
                      <div style={{ fontSize: '0.72rem', color: textSecondary }}>{rel.providerName}</div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#D97706', marginTop: '0.25rem' }}>{rel.amount}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TRACKING MODAL */}
      {trackingModalOpen && (
        <ScholarshipTrackModal
          scholarship={s}
          currentTracking={trackingRecord}
          onClose={() => setTrackingModalOpen(false)}
          onTrackUpdated={(rec) => setTrackingRecord(rec)}
        />
      )}

      {/* REPORT INCORRECT INFORMATION MODAL */}
      {reportModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.68)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setReportModalOpen(false)}>
          <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', maxWidth: '460px', width: '100%', padding: '1.5rem' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Report Incorrect Information</h3>
              <button type="button" onClick={() => setReportModalOpen(false)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer' }}><X size={18} /></button>
            </div>
            {reportFeedback && (
              <div style={{ padding: '0.65rem', borderRadius: '9px', backgroundColor: '#DCFCE7', color: '#166534', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>{reportFeedback}</div>
            )}
            <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Issue Type</label>
                <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} style={{ width: '100%', padding: '0.58rem', borderRadius: '10px', border: `1.5px solid ${borderCol}`, backgroundColor: surfaceBg, color: textPrimary }}>
                  <option value="Broken or Dead Application Link">Broken or Dead Application Link</option>
                  <option value="Expired Deadline">Expired Deadline</option>
                  <option value="Incorrect Eligibility Criteria / Income Limit">Incorrect Eligibility Criteria / Income Limit</option>
                  <option value="Incorrect Scholarship Amount">Incorrect Scholarship Amount</option>
                  <option value="Suspicious / Non-Official Portal">Suspicious / Non-Official Portal</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Details</label>
                <textarea rows={3} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} placeholder="Describe what needs to be updated or share the official circular URL..." style={{ width: '100%', padding: '0.6rem', borderRadius: '10px', border: `1.5px solid ${borderCol}`, backgroundColor: surfaceBg, color: textPrimary, boxSizing: 'border-box' }} />
              </div>
              <button type="submit" disabled={submittingReport} style={{ padding: '0.7rem', borderRadius: '10px', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>
                {submittingReport ? 'Submitting Report...' : 'Submit Report to Verification Desk'}
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .pv-sch-detail-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
