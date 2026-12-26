// src/components/scholarship/StudentScholarshipDashboard.jsx
import React, { useState, useEffect } from 'react';
import {
  UserCheck, Sparkles, Bookmark, ClipboardList, Clock, History,
  FileCheck2, Bell, CheckCircle2, XCircle, HelpCircle, Plus,
  ShieldCheck, ArrowRight, Trash2, AlertCircle, LogIn, Check
} from 'lucide-react';
import ScholarshipCard from './ScholarshipCard';
import { scholarshipFetch, getAuthToken, getStoredStudentUser } from '../../utils/scholarshipApi';
import { useTheme } from '../../context/ThemeContext';

const EDUCATION_LEVELS = ['10th', '12th', 'Diploma', 'Undergraduate', 'Postgraduate', 'PhD'];
const COURSES = ['B.Tech', 'BCA', 'BBA', 'B.Sc', 'BA', 'B.Com', 'B.Pharm', 'MBBS', 'MBA', 'MCA', 'M.Tech', 'M.Sc', 'PhD', 'Other Courses'];
const BRANCHES = ['CSE', 'IT', 'ECE', 'Mechanical', 'Civil', 'Electrical', 'Biotechnology', 'Pure Sciences', 'Commerce & Management', 'Medical & Pharmacy', 'Other'];
const STATES = ['Uttar Pradesh', 'Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Telangana', 'West Bengal', 'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Bihar', 'Assam & North East', 'Kerala', 'Punjab', 'Haryana', 'Other State'];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'PwD'];
const TRACK_STATUSES = ['Interested', 'Preparing Documents', 'Applied', 'Under Review', 'Selected', 'Rejected'];

const DEFAULT_PROFILE = {
  name: '',
  dob: '',
  gender: '',
  state: '',
  educationLevel: '',
  collegeName: '',
  course: '',
  branch: '',
  academicYear: '',
  academicPercentage: '',
  cgpa: '',
  annualIncome: '',
  category: '',
  disabilityStatus: false,
  otherDetails: '',
  emailAlertsEnabled: true
};

export default function StudentScholarshipDashboard({
  initialSection = 'match', // 'match' | 'dashboard' | 'checklist'
  bookmarkedIds = [],
  trackedApplications = [],
  onToggleBookmark,
  onOpenDetails,
  onTrack,
  onOpenAuth,
  onProfileUpdated
}) {
  const { isDark } = useTheme();
  const isLoggedIn = Boolean(getAuthToken());
  const storedUser = getStoredStudentUser();

  const [subTab, setSubTab] = useState(initialSection);
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    name: storedUser?.name || '',
    branch: storedUser?.branch || '',
    academicYear: storedUser?.year || ''
  }));
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');

  const [matchResult, setMatchResult] = useState({ summary: { eligible: 0, potentially_eligible: 0, missing_info: 0, not_eligible: 0 }, matches: [] });
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [matchFilterTab, setMatchFilterTab] = useState('all'); // 'all' | 'eligible' | 'potentially_eligible' | 'missing_info' | 'not_eligible'

  const [dashboardData, setDashboardData] = useState({
    savedScholarships: [],
    appliedScholarships: [],
    upcomingDeadlines: [],
    recentlyViewed: [],
    notifications: []
  });
  const [dashboardSubView, setDashboardSubView] = useState('saved'); // 'saved' | 'applied' | 'deadlines' | 'recent' | 'notifications'
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  const [checklist, setChecklist] = useState([
    { key: 'aadhaar_card', name: 'Aadhaar Card', category: 'Identity', description: 'Valid Aadhaar linked with active mobile number and NPCI bank seeding.', ready: false },
    { key: 'income_certificate', name: 'Income Certificate', category: 'Financial', description: 'Latest family annual income certificate issued by competent revenue authority.', ready: false },
    { key: 'caste_certificate', name: 'Caste Certificate', category: 'Category', description: 'Valid SC/ST/OBC/EWS category certificate (if applicable).', ready: false },
    { key: 'domicile_certificate', name: 'Domicile Certificate', category: 'Residency', description: 'State residence / domicile certificate required for state schemes.', ready: false },
    { key: 'previous_marksheet', name: 'Previous Year Marksheet', category: 'Academic', description: 'Attested marksheet of last qualifying examination.', ready: false },
    { key: 'current_admission_proof', name: 'Current Admission Proof', category: 'Enrollment', description: 'College Bonafide certificate, ID card, or seat allotment letter.', ready: false },
    { key: 'fee_receipt', name: 'Fee Receipt', category: 'Financial', description: 'Official tuition & fee receipt from current academic session.', ready: false },
    { key: 'bank_passbook', name: 'Bank Passbook', category: 'Banking', description: 'Front page showing student name, account number, IFSC & Aadhaar seeding.', ready: false },
    { key: 'passport_photo', name: 'Passport-size Photograph', category: 'Identity', description: 'Recent colour photograph on light background.', ready: false }
  ]);
  const [customDocName, setCustomDocName] = useState('');
  const [loadingChecklist, setLoadingChecklist] = useState(false);

  useEffect(() => {
    setSubTab(initialSection);
  }, [initialSection]);

  const loadAuthenticatedWorkspace = async () => {
    if (!isLoggedIn) {
      // Load recently viewed + saved scholarships via guest endpoints
      setLoadingDashboard(true);
      try {
        const [allRes, rvRes] = await Promise.all([
          scholarshipFetch('/api/scholarships?limit=50&applicationStatus=all'),
          scholarshipFetch('/api/scholarships/user/recently-viewed')
        ]);
        const allList = allRes.scholarships || [];
        const savedList = allList.filter((s) => bookmarkedIds.includes(s.id));
        const appItems = trackedApplications
          .map((a) => ({ ...a, statusSource: a.statusSource || 'self_reported', scholarship: allList.find((s) => s.id === a.scholarshipId) }))
          .filter((x) => x.scholarship);
        const upcoming = [...savedList, ...appItems.map((x) => x.scholarship)]
          .filter((s, idx, arr) => s && s.applicationStatus === 'open' && arr.findIndex((k) => k.id === s.id) === idx)
          .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

        setDashboardData({
          savedScholarships: savedList,
          appliedScholarships: appItems,
          upcomingDeadlines: upcoming,
          recentlyViewed: rvRes.scholarships || [],
          notifications: []
        });
      } finally {
        setLoadingDashboard(false);
      }
      return;
    }

    setLoadingDashboard(true);
    setLoadingChecklist(true);
    try {
      const dashRes = await scholarshipFetch('/api/scholarships/user/dashboard');
      if (dashRes.success) {
        if (dashRes.profile) setProfile((prev) => ({ ...prev, ...dashRes.profile }));
        setDashboardData({
          savedScholarships: dashRes.savedScholarships || [],
          appliedScholarships: dashRes.appliedScholarships || [],
          upcomingDeadlines: dashRes.upcomingDeadlines || [],
          recentlyViewed: dashRes.recentlyViewed || [],
          notifications: dashRes.notifications || []
        });
        if (dashRes.checklist?.documents) {
          setChecklist(dashRes.checklist.documents);
        }
        if (dashRes.matches && dashRes.matches.length > 0) {
          const ms = dashRes.matches;
          setMatchResult({
            summary: {
              eligible: ms.filter((r) => r.match.matchStatus === 'eligible').length,
              potentially_eligible: ms.filter((r) => r.match.matchStatus === 'potentially_eligible').length,
              missing_info: ms.filter((r) => r.match.matchStatus === 'missing_info').length,
              not_eligible: ms.filter((r) => r.match.matchStatus === 'not_eligible').length
            },
            matches: ms
          });
        }
      }
    } finally {
      setLoadingDashboard(false);
      setLoadingChecklist(false);
    }
  };

  useEffect(() => {
    loadAuthenticatedWorkspace();
  }, [isLoggedIn, bookmarkedIds.length, trackedApplications.length]);

  const handleSaveAndMatch = async (e) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setLoadingMatch(true);
    setProfileFeedback('');

    try {
      if (isLoggedIn) {
        const saveRes = await scholarshipFetch('/api/scholarships/user/profile', {
          method: 'PUT',
          body: JSON.stringify(profile)
        });
        if (saveRes.success) {
          setProfileFeedback('Profile saved to your account & eligibility analysis updated.');
          onProfileUpdated?.();
        }
        const matchRes = await scholarshipFetch('/api/scholarships/user/match');
        if (matchRes.success) {
          setMatchResult({ summary: matchRes.summary, matches: matchRes.matches });
        }
      } else {
        const prevRes = await scholarshipFetch('/api/scholarships/match-preview', {
          method: 'POST',
          body: JSON.stringify(profile)
        });
        if (prevRes.success) {
          setMatchResult({ summary: prevRes.summary, matches: prevRes.matches });
          setProfileFeedback('Instant eligibility preview ready! Log in to save your profile and enable deadline alerts.');
        }
      }
    } finally {
      setSavingProfile(false);
      setLoadingMatch(false);
    }
  };

  const handleToggleChecklistDoc = async (key) => {
    if (!isLoggedIn) {
      onOpenAuth?.('login');
      return;
    }
    const updated = checklist.map((d) =>
      d.key === key ? { ...d, ready: !d.ready, updatedAt: !d.ready ? new Date().toISOString() : null } : d
    );
    setChecklist(updated);
    await scholarshipFetch('/api/scholarships/user/checklist', {
      method: 'PUT',
      body: JSON.stringify({ documents: updated })
    });
  };

  const handleAddCustomDocument = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      onOpenAuth?.('login');
      return;
    }
    const name = customDocName.trim();
    if (!name) return;
    const newItem = {
      key: `custom-${Date.now()}`,
      name,
      category: 'Custom Document',
      description: 'Added by student for scholarship readiness',
      ready: false,
      custom: true
    };
    const updated = [...checklist, newItem];
    setChecklist(updated);
    setCustomDocName('');
    await scholarshipFetch('/api/scholarships/user/checklist', {
      method: 'PUT',
      body: JSON.stringify({ documents: updated })
    });
  };

  const handleDeleteCustomDoc = async (key) => {
    const updated = checklist.filter((d) => d.key !== key);
    setChecklist(updated);
    await scholarshipFetch('/api/scholarships/user/checklist', {
      method: 'PUT',
      body: JSON.stringify({ documents: updated })
    });
  };

  const handleMarkNotificationRead = async (notificationId) => {
    await scholarshipFetch('/api/scholarships/user/notifications/read', {
      method: 'PATCH',
      body: JSON.stringify({ notificationId })
    });
    setDashboardData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        notificationId === 'all' || n.id === notificationId ? { ...n, read: true } : n
      )
    }));
  };

  const cardBg = isDark ? '#111114' : '#FFFFFF';
  const surfaceBg = isDark ? '#18181C' : '#F8FAFC';
  const borderCol = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textSecondary = isDark ? '#A1A1AA' : '#475569';
  const inputStyle = {
    width: '100%',
    padding: '0.58rem 0.75rem',
    borderRadius: '10px',
    border: `1.5px solid ${borderCol}`,
    backgroundColor: surfaceBg,
    color: textPrimary,
    fontSize: '0.84rem',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const filteredMatches = (matchResult.matches || []).filter((m) =>
    matchFilterTab === 'all' ? true : m.match.matchStatus === matchFilterTab
  );

  const readyDocsCount = checklist.filter((d) => d.ready).length;
  const checklistPct = checklist.length ? Math.round((readyDocsCount / checklist.length) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Sub-navigation bar inside student workspace */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.85rem 1rem',
          borderRadius: '16px',
          backgroundColor: cardBg,
          border: `1.5px solid ${borderCol}`
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {[
            { id: 'match', label: 'My Profile & Match Scholarships', icon: Sparkles },
            { id: 'dashboard', label: 'My Dashboard', icon: ClipboardList },
            { id: 'checklist', label: 'Document Checklist', icon: FileCheck2 }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '10px',
                  border: active ? 'none' : `1px solid ${borderCol}`,
                  backgroundColor: active ? (isDark ? '#F59E0B' : '#111111') : surfaceBg,
                  color: active ? (isDark ? '#111111' : '#FFFFFF') : textPrimary,
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {!isLoggedIn && (
          <button
            type="button"
            onClick={() => onOpenAuth?.('login')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.95rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <LogIn size={14} />
            <span>Sign In to Sync Profile & Alerts</span>
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: STUDENT PROFILE + MATCH MY SCHOLARSHIPS ENGINE                 */}
      {/* ===================================================================== */}
      {subTab === 'match' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 400px) 1fr', gap: '1.5rem' }} className="pv-match-grid">
          {/* Student Profile Form */}
          <form
            onSubmit={handleSaveAndMatch}
            style={{
              backgroundColor: cardBg,
              border: `1.5px solid ${borderCol}`,
              borderRadius: '20px',
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              alignSelf: 'start'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <UserCheck size={20} color="#F59E0B" />
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Student Scholarship Profile</h3>
                <p style={{ margin: 0, fontSize: '0.75rem', color: textSecondary }}>Honest rule-based eligibility evaluation — no guesses on missing fields.</p>
              </div>
            </div>

            {profileFeedback && (
              <div style={{ padding: '0.65rem 0.8rem', borderRadius: '10px', backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5', color: isDark ? '#6EE7B7' : '#065F46', fontSize: '0.78rem', fontWeight: 700 }}>
                {profileFeedback}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Full Name</label>
                <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Your full name" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Date of Birth</label>
                <input type="date" value={profile.dob} onChange={(e) => setProfile({ ...profile, dob: e.target.value })} style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Gender</label>
                <select value={profile.gender} onChange={(e) => setProfile({ ...profile, gender: e.target.value })} style={inputStyle}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Domicile State</label>
                <select value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} style={inputStyle}>
                  <option value="">Select State</option>
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Education Level</label>
                <select value={profile.educationLevel} onChange={(e) => setProfile({ ...profile, educationLevel: e.target.value })} style={inputStyle}>
                  <option value="">Select Level</option>
                  {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Course</label>
                <select value={profile.course} onChange={(e) => setProfile({ ...profile, course: e.target.value })} style={inputStyle}>
                  <option value="">Select Course</option>
                  {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Branch / Stream</label>
                <select value={profile.branch} onChange={(e) => setProfile({ ...profile, branch: e.target.value })} style={inputStyle}>
                  <option value="">Select Branch</option>
                  {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Current Year</label>
                <select value={profile.academicYear} onChange={(e) => setProfile({ ...profile, academicYear: e.target.value })} style={inputStyle}>
                  <option value="">Select Year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>College / University</label>
              <input type="text" value={profile.collegeName} onChange={(e) => setProfile({ ...profile, collegeName: e.target.value })} placeholder="e.g. AKTU / IIT / State University" style={inputStyle} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Last Exam %</label>
                <input type="number" step="0.1" min="0" max="100" value={profile.academicPercentage ?? ''} onChange={(e) => setProfile({ ...profile, academicPercentage: e.target.value })} placeholder="e.g. 82" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>CGPA (if applicable)</label>
                <input type="number" step="0.01" min="0" max="10" value={profile.cgpa ?? ''} onChange={(e) => setProfile({ ...profile, cgpa: e.target.value })} placeholder="e.g. 8.4" style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Family Annual Income (₹)</label>
                <input type="number" min="0" step="10000" value={profile.annualIncome ?? ''} onChange={(e) => setProfile({ ...profile, annualIncome: e.target.value })} placeholder="e.g. 300000" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Category</label>
                <select value={profile.category} onChange={(e) => setProfile({ ...profile, category: e.target.value })} style={inputStyle}>
                  <option value="">Select Category</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600, color: textPrimary, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(profile.disabilityStatus)}
                onChange={(e) => setProfile({ ...profile, disabilityStatus: e.target.checked })}
              />
              <span>Student with Benchmark Disability (PwD &gt;= 40%)</span>
            </label>

            <div>
              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: textSecondary, display: 'block', marginBottom: '0.25rem' }}>Other Eligibility Details (Single Girl Child, Sports, Orphan, etc.)</label>
              <input type="text" value={profile.otherDetails} onChange={(e) => setProfile({ ...profile, otherDetails: e.target.value })} placeholder="Optional special eligibility notes" style={inputStyle} />
            </div>

            <button
              type="submit"
              disabled={savingProfile || loadingMatch}
              style={{
                padding: '0.78rem 1rem',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: isDark ? '#F59E0B' : '#111111',
                color: isDark ? '#111111' : '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem'
              }}
            >
              <Sparkles size={16} />
              <span>{loadingMatch ? 'Analyzing Rules...' : isLoggedIn ? 'Save Profile & Match My Scholarships' : 'Match My Scholarships'}</span>
            </button>
          </form>

          {/* Match Results Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Summary Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
              {[
                { key: 'eligible', label: 'Eligible', count: matchResult.summary.eligible, color: '#16A34A' },
                { key: 'potentially_eligible', label: 'Potentially Eligible', count: matchResult.summary.potentially_eligible, color: '#D97706' },
                { key: 'missing_info', label: 'Missing Info', count: matchResult.summary.missing_info, color: '#64748B' },
                { key: 'not_eligible', label: 'Not Eligible', count: matchResult.summary.not_eligible, color: '#DC2626' }
              ].map((stat) => (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => setMatchFilterTab(matchFilterTab === stat.key ? 'all' : stat.key)}
                  style={{
                    backgroundColor: cardBg,
                    border: `2px solid ${matchFilterTab === stat.key ? stat.color : borderCol}`,
                    borderRadius: '14px',
                    padding: '0.85rem 1rem',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: textSecondary }}>{stat.label}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: stat.color, marginTop: '0.15rem' }}>{stat.count}</div>
                </button>
              ))}
            </div>

            {matchResult.matches.length === 0 ? (
              <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '2.5rem', textAlign: 'center' }}>
                <Sparkles size={34} color="#F59E0B" style={{ marginBottom: '0.6rem' }} />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: textPrimary }}>Ready to Match Your Profile</h3>
                <p style={{ color: textSecondary, fontSize: '0.86rem', maxWidth: '420px', margin: '0.5rem auto 1rem' }}>
                  Fill in your academic level, course, family income, state, and category on the left, then click <strong>Match My Scholarships</strong> to see exact eligibility percentages and missing criteria.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {filteredMatches.map(({ scholarship: sch, match }) => (
                  <div
                    key={sch.id}
                    style={{
                      backgroundColor: cardBg,
                      border: `1.5px solid ${borderCol}`,
                      borderRadius: '16px',
                      padding: '1.15rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '0.2rem 0.6rem',
                              borderRadius: '9999px',
                              backgroundColor:
                                match.matchStatus === 'eligible' ? '#DCFCE7' :
                                match.matchStatus === 'potentially_eligible' ? '#FEF3C7' :
                                match.matchStatus === 'not_eligible' ? '#FEE2E2' : '#F1F5F9',
                              color:
                                match.matchStatus === 'eligible' ? '#166534' :
                                match.matchStatus === 'potentially_eligible' ? '#92400E' :
                                match.matchStatus === 'not_eligible' ? '#991B1B' : '#475569'
                            }}
                          >
                            {match.matchStatus === 'eligible' && 'Eligible'}
                            {match.matchStatus === 'potentially_eligible' && 'Potentially Eligible'}
                            {match.matchStatus === 'missing_info' && 'Missing Eligibility Info'}
                            {match.matchStatus === 'not_eligible' && 'Not Eligible'}
                            {' • '}
                            {match.matchScore}% Match
                          </span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#D97706' }}>{sch.amount}</span>
                          <span style={{ fontSize: '0.74rem', color: textSecondary }}>• Deadline: {sch.deadline}</span>
                        </div>
                        <h4 style={{ margin: '0.35rem 0 0.15rem', fontSize: '1rem', fontWeight: 800, color: textPrimary }}>
                          {sch.title}
                        </h4>
                        <div style={{ fontSize: '0.78rem', color: textSecondary }}>{sch.providerName}</div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark?.(sch.id)}
                          style={{
                            padding: '0.45rem 0.75rem',
                            borderRadius: '9px',
                            border: `1px solid ${borderCol}`,
                            backgroundColor: surfaceBg,
                            color: textPrimary,
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {bookmarkedIds.includes(sch.id) ? 'Saved' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDetails?.(sch)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '9px',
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

                    <p style={{ margin: 0, fontSize: '0.8rem', color: textSecondary }}>{match.explanation}</p>

                    {/* Transparent rule breakdown */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {match.passedRules.map((r, i) => (
                        <span key={`p-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', padding: '0.22rem 0.55rem', borderRadius: '7px', backgroundColor: isDark ? 'rgba(22,163,74,0.16)' : '#F0FDF4', color: isDark ? '#86EFAC' : '#15803D', fontWeight: 600 }}>
                          <CheckCircle2 size={12} /> {r.reason}
                        </span>
                      ))}
                      {match.missingFields.map((r, i) => (
                        <span key={`m-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', padding: '0.22rem 0.55rem', borderRadius: '7px', backgroundColor: isDark ? 'rgba(245,158,11,0.16)' : '#FFFBEB', color: isDark ? '#FCD34D' : '#92400E', fontWeight: 600 }}>
                          <HelpCircle size={12} /> Missing {r.label}: {r.reason}
                        </span>
                      ))}
                      {match.failedRules.map((r, i) => (
                        <span key={`f-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', padding: '0.22rem 0.55rem', borderRadius: '7px', backgroundColor: isDark ? 'rgba(220,38,38,0.16)' : '#FEF2F2', color: isDark ? '#FCA5A5' : '#B91C1C', fontWeight: 600 }}>
                          <XCircle size={12} /> {r.reason}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: STUDENT SCHOLARSHIP DASHBOARD                                  */}
      {/* ===================================================================== */}
      {subTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Summary Stats Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
            {[
              { id: 'saved', label: 'Saved Scholarships', count: dashboardData.savedScholarships.length, icon: Bookmark, color: '#D97706' },
              { id: 'applied', label: 'Tracked Applications', count: dashboardData.appliedScholarships.length, icon: ClipboardList, color: '#2563EB' },
              { id: 'deadlines', label: 'Upcoming Deadlines', count: dashboardData.upcomingDeadlines.length, icon: Clock, color: '#DC2626' },
              { id: 'recent', label: 'Recently Viewed', count: dashboardData.recentlyViewed.length, icon: History, color: '#7C3AED' },
              { id: 'notifications', label: 'Alerts & Reminders', count: dashboardData.notifications.filter((n) => !n.read).length, icon: Bell, color: '#059669' }
            ].map((item) => {
              const Icon = item.icon;
              const active = dashboardSubView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDashboardSubView(item.id)}
                  style={{
                    backgroundColor: cardBg,
                    border: `2px solid ${active ? item.color : borderCol}`,
                    borderRadius: '16px',
                    padding: '1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: textSecondary }}>{item.label}</div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 900, color: textPrimary, marginTop: '0.15rem' }}>{item.count}</div>
                  </div>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: `${item.color}18`, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} />
                  </div>
                </button>
              );
            })}
          </div>

          {loadingDashboard ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: textSecondary }}>Loading your Scholarship Dashboard...</div>
          ) : (
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.35rem' }}>
              {/* Saved Scholarships */}
              {dashboardSubView === 'saved' && (
                <div>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Saved Scholarships ({dashboardData.savedScholarships.length})</h3>
                  {dashboardData.savedScholarships.length === 0 ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>No scholarships saved yet. Click the bookmark button on any scholarship card to save it for deadline alerts.</p>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                      {dashboardData.savedScholarships.map((s) => (
                        <ScholarshipCard
                          key={s.id}
                          scholarship={s}
                          isBookmarked
                          trackingRecord={trackedApplications.find((a) => a.scholarshipId === s.id)}
                          onToggleBookmark={onToggleBookmark}
                          onOpenDetails={onOpenDetails}
                          onTrack={onTrack}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Applied & Application Status Tracker */}
              {dashboardSubView === 'applied' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Applied & Tracked Scholarships</h3>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: textSecondary }}>
                        Clearly distinguishes self-reported statuses from statuses verified by external scholarship providers.
                      </p>
                    </div>
                  </div>
                  {dashboardData.appliedScholarships.length === 0 ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>You haven't tracked any applications yet. Open any scholarship and click "Track Status" to organize your workflow.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {dashboardData.appliedScholarships.map((app) => (
                        <div key={app.scholarshipId} style={{ padding: '1rem', borderRadius: '14px', border: `1px solid ${borderCol}`, backgroundColor: surfaceBg, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.18rem 0.55rem', borderRadius: '9999px', backgroundColor: '#DBEAFE', color: '#1E40AF' }}>
                                {app.status}
                              </span>
                              <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.16rem 0.5rem', borderRadius: '6px', backgroundColor: app.statusSource === 'provider_verified' ? '#DCFCE7' : '#FEF3C7', color: app.statusSource === 'provider_verified' ? '#166534' : '#92400E' }}>
                                {app.statusSource === 'provider_verified' ? 'Provider Verified' : 'Self-Reported by Student'}
                              </span>
                              {app.applicationReference && (
                                <span style={{ fontSize: '0.72rem', color: textSecondary }}>Ref: {app.applicationReference}</span>
                              )}
                            </div>
                            <div style={{ fontWeight: 800, fontSize: '0.96rem', color: textPrimary, marginTop: '0.3rem' }}>{app.scholarship?.title}</div>
                            <div style={{ fontSize: '0.78rem', color: textSecondary }}>{app.scholarship?.providerName} • Deadline: {app.scholarship?.deadline}</div>
                            {app.notes && <div style={{ fontSize: '0.76rem', color: textSecondary, marginTop: '0.25rem' }}>Note: {app.notes}</div>}
                          </div>

                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              type="button"
                              onClick={() => onTrack?.(app.scholarship)}
                              style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: `1px solid ${borderCol}`, backgroundColor: cardBg, color: textPrimary, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Update Status ({TRACK_STATUSES.includes(app.status) ? app.status : 'Edit'})
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDetails?.(app.scholarship)}
                              style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: isDark ? '#F59E0B' : '#111111', color: isDark ? '#111111' : '#FFFFFF', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Upcoming Deadlines */}
              {dashboardSubView === 'deadlines' && (
                <div>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Upcoming Deadlines (Saved & Tracked)</h3>
                  {dashboardData.upcomingDeadlines.length === 0 ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>No upcoming deadlines for saved or tracked scholarships yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {dashboardData.upcomingDeadlines.map((s) => (
                        <div key={s.id} onClick={() => onOpenDetails?.(s)} style={{ padding: '0.9rem 1rem', borderRadius: '12px', border: `1px solid ${borderCol}`, backgroundColor: surfaceBg, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                          <div>
                            <div style={{ fontWeight: 800, color: textPrimary, fontSize: '0.92rem' }}>{s.title}</div>
                            <div style={{ fontSize: '0.76rem', color: textSecondary }}>{s.providerName} • {s.amount}</div>
                          </div>
                          <span style={{ fontSize: '0.78rem', fontWeight: 800, padding: '0.3rem 0.7rem', borderRadius: '8px', backgroundColor: (s.daysLeft ?? 99) <= 7 ? '#FEE2E2' : '#FEF3C7', color: (s.daysLeft ?? 99) <= 7 ? '#B91C1C' : '#92400E' }}>
                            {s.deadline} ({s.daysLeft}d left)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Recently Viewed */}
              {dashboardSubView === 'recent' && (
                <div>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Recently Viewed Scholarships</h3>
                  {dashboardData.recentlyViewed.length === 0 ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>Scholarships you view will appear here automatically.</p>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                      {dashboardData.recentlyViewed.map((s) => (
                        <ScholarshipCard
                          key={s.id}
                          scholarship={s}
                          isBookmarked={bookmarkedIds.includes(s.id)}
                          trackingRecord={trackedApplications.find((a) => a.scholarshipId === s.id)}
                          onToggleBookmark={onToggleBookmark}
                          onOpenDetails={onOpenDetails}
                          onTrack={onTrack}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Notifications Center */}
              {dashboardSubView === 'notifications' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>Scholarship Alerts & Reminders</h3>
                    {dashboardData.notifications.some((n) => !n.read) && (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationRead('all')}
                        style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {!isLoggedIn ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>Sign in to receive deadline reminders, saved scholarship closing alerts, and newly matched scheme notifications.</p>
                  ) : dashboardData.notifications.length === 0 ? (
                    <p style={{ color: textSecondary, fontSize: '0.86rem' }}>All caught up! Save scholarships or complete your profile to get automatic alerts.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {dashboardData.notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleMarkNotificationRead(n.id)}
                          style={{
                            padding: '0.85rem 1rem',
                            borderRadius: '12px',
                            border: `1px solid ${n.read ? borderCol : '#F59E0B'}`,
                            backgroundColor: n.read ? surfaceBg : (isDark ? 'rgba(245,158,11,0.1)' : '#FFFBEB'),
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.86rem', color: textPrimary }}>{n.title}</span>
                            {!n.read && <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#D97706' }}>NEW</span>}
                          </div>
                          <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: textSecondary }}>{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: REUSABLE DOCUMENT CHECKLIST                                    */}
      {/* ===================================================================== */}
      {subTab === 'checklist' && (
        <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: textPrimary }}>Reusable Scholarship Document Checklist</h3>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: textSecondary }}>
                Keep these standard documents verified and ready so you can apply cleanly on official portals. We never collect or store sensitive document scans on our servers.
              </p>
            </div>
            <div style={{ minWidth: '180px' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: textPrimary, marginBottom: '0.3rem' }}>
                Readiness: {readyDocsCount} / {checklist.length} ({checklistPct}%)
              </div>
              <div style={{ width: '100%', height: '8px', borderRadius: '999px', backgroundColor: surfaceBg, overflow: 'hidden', border: `1px solid ${borderCol}` }}>
                <div style={{ width: `${checklistPct}%`, height: '100%', backgroundColor: '#16A34A', transition: 'width 0.25s ease' }} />
              </div>
            </div>
          </div>

          {!isLoggedIn && (
            <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', backgroundColor: isDark ? 'rgba(37,99,235,0.14)' : '#EFF6FF', border: `1px solid ${isDark ? 'rgba(37,99,235,0.35)' : '#BFDBFE'}`, color: isDark ? '#93C5FD' : '#1E40AF', fontSize: '0.82rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span>Sign in to save your document readiness checklist across sessions and sync scholarship-specific requirements.</span>
              <button type="button" onClick={() => onOpenAuth?.('login')} style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563EB', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                Sign In
              </button>
            </div>
          )}

          {loadingChecklist ? (
            <p style={{ color: textSecondary }}>Loading checklist...</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {checklist.map((doc) => (
                <div
                  key={doc.key}
                  onClick={() => handleToggleChecklistDoc(doc.key)}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '14px',
                    border: `1.5px solid ${doc.ready ? '#16A34A' : borderCol}`,
                    backgroundColor: doc.ready ? (isDark ? 'rgba(22,163,74,0.14)' : '#F0FDF4') : surfaceBg,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.65rem'
                  }}
                >
                  <div
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '6px',
                      border: `2px solid ${doc.ready ? '#16A34A' : '#94A3B8'}`,
                      backgroundColor: doc.ready ? '#16A34A' : 'transparent',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}
                  >
                    {doc.ready && <Check size={14} strokeWidth={3} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.88rem', color: textPrimary }}>{doc.name}</span>
                      {doc.custom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCustomDoc(doc.key);
                          }}
                          style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', padding: 0 }}
                          title="Remove custom document"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#D97706', marginTop: '0.1rem' }}>{doc.category}</div>
                    {doc.description && (
                      <div style={{ fontSize: '0.74rem', color: textSecondary, marginTop: '0.2rem', lineHeight: 1.4 }}>{doc.description}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add scholarship-specific custom document */}
          <form onSubmit={handleAddCustomDocument} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={customDocName}
              onChange={(e) => setCustomDocName(e.target.value)}
              placeholder="Add scholarship-specific document (e.g. UDID Disability Card / JEE Rank Card / Minority Affidavit)"
              style={{ ...inputStyle, flex: 1, minWidth: '240px' }}
            />
            <button
              type="submit"
              style={{
                padding: '0.6rem 1.15rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isDark ? '#F59E0B' : '#111111',
                color: isDark ? '#111111' : '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Plus size={15} />
              <span>Add Document</span>
            </button>
          </form>

          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.75rem', color: textSecondary }}>
            <ShieldCheck size={15} color="#16A34A" />
            <span>Privacy First: ProfessorVirus tracks readiness metadata only — upload sensitive Aadhaar/Income files strictly on official government or foundation portals.</span>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .pv-match-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
