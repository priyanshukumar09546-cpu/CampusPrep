// src/pages/ScholarshipsPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  GraduationCap, Search, SlidersHorizontal, Sparkles, Bookmark,
  Clock, ShieldCheck, Layers, Award, Landmark, Briefcase,
  Globe, MapPin, Users, HeartHandshake, Accessibility, Microscope,
  Trophy, FileCheck2, ClipboardList, RefreshCw, X, ChevronLeft,
  ChevronRight, ArrowRight, Bell, CheckCircle2, Flame, Calendar
} from 'lucide-react';
import ScholarshipCard from '../components/scholarship/ScholarshipCard';
import StudentScholarshipDashboard from '../components/scholarship/StudentScholarshipDashboard';
import ScholarshipSubmitModal from '../components/ScholarshipSubmitModal';
import ScholarshipTrackModal from '../components/ScholarshipTrackModal';
import ScholarshipResourceModal from '../components/ScholarshipResourceModal';
import { scholarshipResourcesData } from '../data/scholarshipResourcesData';
import { scholarshipFetch, getAuthToken } from '../utils/scholarshipApi';
import { useTheme } from '../context/ThemeContext';

const CATEGORY_ICON_MAP = {
  all: GraduationCap,
  'government-scholarships': Landmark,
  'private-scholarships': Briefcase,
  'merit-based': Award,
  'need-based': HeartHandshake,
  'international-scholarships': Globe,
  'state-scholarships': MapPin,
  'minority-scholarships': Users,
  'sc-st-obc-scholarships': ShieldCheck,
  'women-scholarships': HeartHandshake,
  'pwd-scholarships': Accessibility,
  'research-scholarships': Microscope,
  'sports-scholarships': Trophy,
  'other-scholarships': Sparkles
};

const DISCOVERY_TABS = [
  { id: 'live', label: 'Live Scholarships', icon: Flame },
  { id: 'closingSoon', label: 'Closing Soon', icon: Clock },
  { id: 'alwaysOpen', label: 'Always Open', icon: CheckCircle2 },
  { id: 'upcoming', label: 'Upcoming', icon: Calendar },
  { id: 'recentlyAdded', label: 'Recently Added', icon: Sparkles },
  { id: 'recommended', label: 'Recommended', icon: Award },
  { id: 'government', label: 'Government', icon: Landmark },
  { id: 'private', label: 'Private', icon: Briefcase },
  { id: 'stateWise', label: 'State-wise', icon: MapPin }
];

export default function ScholarshipsPage({ onNavigate, onOpenAuth }) {
  const { isDark } = useTheme();
  const isLoggedIn = Boolean(getAuthToken());

  // Workspace view mode: 'discover' | 'match' | 'dashboard' | 'checklist'
  const [workspaceMode, setWorkspaceMode] = useState('discover');

  // Directory Listing & Facets
  const [scholarships, setScholarships] = useState([]);
  const [sections, setSections] = useState({
    live: [],
    upcoming: [],
    alwaysOpen: [],
    recentlyAdded: [],
    closingSoon: [],
    recommended: [],
    government: [],
    private: [],
    stateWise: [],
    courseWise: {}
  });
  const [popularCategories, setPopularCategories] = useState([]);
  const [metadata, setMetadata] = useState({
    educationLevels: ['10th', '12th', 'Diploma', 'Undergraduate', 'Postgraduate', 'PhD'],
    courses: ['B.Tech', 'BCA', 'BBA', 'B.Sc', 'BA', 'B.Com', 'B.Pharm', 'MBBS', 'MBA', 'MCA', 'M.Tech', 'PhD', 'Other Courses'],
    branches: ['All Branches', 'CSE', 'IT', 'ECE', 'Mechanical', 'Civil', 'Electrical', 'Biotechnology', 'Pure Sciences'],
    states: ['All India', 'Uttar Pradesh', 'Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Assam & North East', 'International'],
    categories: ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'PwD']
  });
  const [stats, setStats] = useState({ total: 0, active: 0, open: 0, alwaysOpen: 0, closingSoon: 0, verifiedLinks: 0 });
  const [categoryCounts, setCategoryCounts] = useState({ all: 0 });
  const [statusCounts, setStatusCounts] = useState({ active: 0, open: 0, upcoming: 0, always_open: 0, closed: 0, closingSoon: 0 });
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Search & Autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const searchBoxRef = useRef(null);

  // Active Homepage Discovery Shelf Tab & Course-wise quick tab
  const [activeShelfTab, setActiveShelfTab] = useState('live');
  const [activeCourseShelf, setActiveCourseShelf] = useState('B.Tech');

  // All 14+ Simultaneous Filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [educationLevel, setEducationLevel] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [branch, setBranch] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [gender, setGender] = useState('all');
  const [categoryEligibility, setCategoryEligibility] = useState('all');
  const [incomeMax, setIncomeMax] = useState('');
  const [minPercentage, setMinPercentage] = useState('');
  const [meritBased, setMeritBased] = useState(false);
  const [needBased, setNeedBased] = useState(false);
  const [selectedType, setSelectedType] = useState('all');
  const [amountMin, setAmountMin] = useState('');
  const [applicationStatus, setApplicationStatus] = useState('active');
  const [deadlineFilter, setDeadlineFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);

  // Mobile Filter Drawer
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Student Engagement
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [trackedApplications, setTrackedApplications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // Modals
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [trackingModalItem, setTrackingModalItem] = useState(null);
  const [activeResource, setActiveResource] = useState(null);

  const directoryRef = useRef(null);

  // Debounce main search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Autocomplete API query
  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      const res = await scholarshipFetch(`/api/scholarships/autocomplete?q=${encodeURIComponent(searchQuery)}`);
      if (active && res.success) {
        setSuggestions(res.suggestions || []);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [searchQuery]);

  // Close autocomplete on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowAutocomplete(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Load initial discovery sections, stats, engagement
  const loadSectionsAndEngagement = async () => {
    try {
      const [secRes, statsRes, bmRes, appRes] = await Promise.all([
        scholarshipFetch('/api/scholarships/sections'),
        scholarshipFetch('/api/scholarships/stats'),
        scholarshipFetch('/api/scholarships/user/bookmarks'),
        scholarshipFetch('/api/scholarships/user/applications')
      ]);

      if (secRes.success) {
        setSections(secRes.sections || {});
        setPopularCategories(secRes.popularCategories || []);
        if (secRes.filterMetadata) setMetadata(secRes.filterMetadata);
      }
      if (statsRes.success && statsRes.stats) {
        setStats(statsRes.stats);
      }
      if (bmRes.success && Array.isArray(bmRes.bookmarkedIds)) {
        setBookmarkedIds(bmRes.bookmarkedIds);
      }
      if (appRes.success && Array.isArray(appRes.applications)) {
        setTrackedApplications(appRes.applications);
      }
      if (isLoggedIn) {
        const notifRes = await scholarshipFetch('/api/scholarships/user/notifications');
        if (notifRes.success) setUnreadNotifications(notifRes.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error loading scholarship overview:', err);
    }
  };

  useEffect(() => {
    loadSectionsAndEngagement();
  }, [isLoggedIn]);

  // Fetch filtered scholarships directory
  const fetchFilteredScholarships = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (educationLevel !== 'all') params.append('educationLevel', educationLevel);
      if (selectedCourse !== 'all') params.append('course', selectedCourse);
      if (branch !== 'all') params.append('branch', branch);
      if (stateFilter !== 'all') params.append('state', stateFilter);
      if (gender !== 'all') params.append('gender', gender);
      if (categoryEligibility !== 'all') params.append('categoryEligibility', categoryEligibility);
      if (incomeMax) params.append('incomeMax', incomeMax);
      if (minPercentage) params.append('minPercentage', minPercentage);
      if (meritBased) params.append('meritBased', 'true');
      if (needBased) params.append('needBased', 'true');
      if (selectedType !== 'all') params.append('type', selectedType);
      if (amountMin) params.append('amountMin', amountMin);
      if (applicationStatus) params.append('applicationStatus', applicationStatus);
      if (deadlineFilter !== 'all') params.append('deadlineFilter', deadlineFilter);
      if (sortBy) params.append('sort', sortBy);
      params.append('page', String(page));
      params.append('limit', '12');

      const data = await scholarshipFetch(`/api/scholarships?${params.toString()}`);
      if (data.success) {
        setScholarships(data.scholarships || []);
        setTotalCount(data.total || 0);
        setTotalPages(data.totalPages || 1);
        if (data.categoryCounts) setCategoryCounts(data.categoryCounts);
        if (data.statusCounts) setStatusCounts(data.statusCounts);
      } else {
        setFetchError(data.message || 'Unable to fetch scholarships from server.');
      }
    } catch {
      setFetchError('Connection error while loading scholarships.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilteredScholarships();
  }, [
    debouncedSearch, selectedCategory, educationLevel, selectedCourse, branch,
    stateFilter, gender, categoryEligibility, incomeMax, minPercentage,
    meritBased, needBased, selectedType, amountMin, applicationStatus,
    deadlineFilter, sortBy, page
  ]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedCategory('all');
    setEducationLevel('all');
    setSelectedCourse('all');
    setBranch('all');
    setStateFilter('all');
    setGender('all');
    setCategoryEligibility('all');
    setIncomeMax('');
    setMinPercentage('');
    setMeritBased(false);
    setNeedBased(false);
    setSelectedType('all');
    setAmountMin('');
    setApplicationStatus('active');
    setDeadlineFilter('all');
    setSortBy('latest');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    debouncedSearch ||
    selectedCategory !== 'all' ||
    educationLevel !== 'all' ||
    selectedCourse !== 'all' ||
    branch !== 'all' ||
    stateFilter !== 'all' ||
    gender !== 'all' ||
    categoryEligibility !== 'all' ||
    incomeMax ||
    minPercentage ||
    meritBased ||
    needBased ||
    selectedType !== 'all' ||
    amountMin ||
    applicationStatus !== 'active' ||
    deadlineFilter !== 'all'
  );

  const handleToggleBookmark = async (scholarshipId) => {
    const res = await scholarshipFetch(`/api/scholarships/${scholarshipId}/bookmark`, { method: 'POST' });
    if (res.success) {
      setBookmarkedIds((prev) =>
        res.isBookmarked ? [...new Set([...prev, scholarshipId])] : prev.filter((id) => id !== scholarshipId)
      );
    }
  };

  const handleOpenDetails = (sch) => {
    const target = sch.slug || sch.id;
    if (onNavigate) onNavigate(`scholarships:${target}`);
    else window.location.href = `/scholarships/${target}`;
  };

  const handleSuggestionSelect = (sug) => {
    setShowAutocomplete(false);
    if (sug.type === 'scholarship' && sug.slug) {
      handleOpenDetails({ slug: sug.slug, id: sug.id });
      return;
    }
    if (sug.filterKey === 'course') setSelectedCourse(sug.filterValue);
    else if (sug.filterKey === 'state') setStateFilter(sug.filterValue);
    else if (sug.filterKey === 'categoryEligibility') setCategoryEligibility(sug.filterValue);
    setWorkspaceMode('discover');
    setTimeout(() => directoryRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  // Theme colors
  const pageBg = isDark ? '#070709' : '#F8FAFC';
  const cardBg = isDark ? '#111114' : '#FFFFFF';
  const surfaceBg = isDark ? '#18181C' : '#F1F5F9';
  const borderCol = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textSecondary = isDark ? '#A1A1AA' : '#475569';

  const selectStyle = {
    width: '100%',
    padding: '0.52rem 0.7rem',
    borderRadius: '10px',
    border: `1.5px solid ${borderCol}`,
    backgroundColor: isDark ? '#18181C' : '#FFFFFF',
    color: textPrimary,
    fontSize: '0.8rem',
    fontWeight: 600,
    outline: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer'
  };

  const renderFilterSidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.65rem', borderBottom: `1px solid ${borderCol}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 900, fontSize: '0.95rem', color: textPrimary }}>
          <SlidersHorizontal size={16} color="#F59E0B" />
          <span>Filter Scholarships</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
          >
            Clear All Filters
          </button>
        )}
      </div>

      {/* Application Status */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.35rem' }}>
          Application Status
        </label>
        <select value={applicationStatus} onChange={(e) => { setApplicationStatus(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="active">Active (Open & Always Open) ({statusCounts.active || 0})</option>
          <option value="open">Open Only ({statusCounts.open || 0})</option>
          <option value="always_open">Always Open ({statusCounts.always_open || 0})</option>
          <option value="upcoming">Upcoming ({statusCounts.upcoming || 0})</option>
          <option value="closed">Closed / Expired ({statusCounts.closed || 0})</option>
          <option value="all">All Records ({statusCounts.all || 0})</option>
        </select>
      </div>

      {/* Education Level */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.35rem' }}>
          Education Level
        </label>
        <select value={educationLevel} onChange={(e) => { setEducationLevel(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="all">All Education Levels</option>
          {(metadata.educationLevels || []).map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
        </select>
      </div>

      {/* Course */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.35rem' }}>
          Course / Degree
        </label>
        <select value={selectedCourse} onChange={(e) => { setSelectedCourse(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="all">All Courses</option>
          {(metadata.courses || []).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Branch */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.35rem' }}>
          Branch / Stream
        </label>
        <select value={branch} onChange={(e) => { setBranch(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="all">All Branches</option>
          {(metadata.branches || []).filter((b) => b !== 'All Branches').map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* State & Location */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.35rem' }}>
          State & Location
        </label>
        <select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="all">All States & India</option>
          {(metadata.states || []).map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {/* Gender & Category Eligibility */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Gender</label>
          <select value={gender} onChange={(e) => { setGender(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="all">All</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Category</label>
          <select value={categoryEligibility} onChange={(e) => { setCategoryEligibility(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="all">All</option>
            {(metadata.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Family Income & Percentage */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Your Family Income</label>
          <select value={incomeMax} onChange={(e) => { setIncomeMax(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="">Any Income</option>
            <option value="100000">&lt;= ₹1 Lakh</option>
            <option value="250000">&lt;= ₹2.5 Lakh</option>
            <option value="450000">&lt;= ₹4.5 Lakh</option>
            <option value="600000">&lt;= ₹6 Lakh</option>
            <option value="800000">&lt;= ₹8 Lakh</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Your Score %</label>
          <select value={minPercentage} onChange={(e) => { setMinPercentage(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="">Any %</option>
            <option value="55">55%+</option>
            <option value="60">60%+</option>
            <option value="75">75%+</option>
            <option value="85">85%+</option>
          </select>
        </div>
      </div>

      {/* Provider Type & Amount & Deadline */}
      <div>
        <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Provider Type</label>
        <select value={selectedType} onChange={(e) => { setSelectedType(e.target.value); setPage(1); }} style={selectStyle}>
          <option value="all">Government & Private</option>
          <option value="Government">Government</option>
          <option value="Private">Private / CSR</option>
          <option value="International">International</option>
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Min Award</label>
          <select value={amountMin} onChange={(e) => { setAmountMin(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="">Any Amount</option>
            <option value="20000">₹20,000+</option>
            <option value="50000">₹50,000+</option>
            <option value="100000">₹1,00,000+</option>
            <option value="200000">₹2,00,000+</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '0.73rem', fontWeight: 800, color: textSecondary, display: 'block', marginBottom: '0.3rem' }}>Deadline Window</label>
          <select value={deadlineFilter} onChange={(e) => { setDeadlineFilter(e.target.value); setPage(1); }} style={selectStyle}>
            <option value="all">Any Deadline</option>
            <option value="7d">Closing in 7 Days</option>
            <option value="21d">Closing in 21 Days</option>
            <option value="30d">Closing in 30 Days</option>
          </select>
        </div>
      </div>

      {/* Merit-based & Need-based switches */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingTop: '0.35rem', borderTop: `1px solid ${borderCol}` }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: textPrimary, cursor: 'pointer' }}>
          <input type="checkbox" checked={meritBased} onChange={(e) => { setMeritBased(e.target.checked); setPage(1); }} />
          <span>Merit-Based Scholarships Only</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: textPrimary, cursor: 'pointer' }}>
          <input type="checkbox" checked={needBased} onChange={(e) => { setNeedBased(e.target.checked); setPage(1); }} />
          <span>Need-Based / Income Support Only</span>
        </label>
      </div>
    </div>
  );

  const activeShelfList = sections[activeShelfTab] || [];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: pageBg, color: textPrimary, paddingBottom: '4rem' }}>
      {/* =================================================================== */}
      {/* 1. HERO SECTION + AUTOCOMPLETE SEARCH + WORKSPACE TABS              */}
      {/* =================================================================== */}
      <section
        style={{
          background: isDark
            ? 'radial-gradient(circle at 20% 20%, rgba(245,158,11,0.16), transparent 45%), linear-gradient(180deg, #0D0D12 0%, #070709 100%)'
            : 'radial-gradient(circle at 80% 10%, rgba(245,158,11,0.15), transparent 45%), linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
          borderBottom: `1.5px solid ${borderCol}`,
          padding: '2.25rem 1.25rem 2rem'
        }}
      >
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          {/* Top Navigation Tabs + Alerts */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {[
                { id: 'discover', label: 'Discover Scholarships', icon: GraduationCap },
                { id: 'match', label: 'Match My Scholarships', icon: Sparkles },
                { id: 'dashboard', label: `My Dashboard (${bookmarkedIds.length + trackedApplications.length})`, icon: ClipboardList },
                { id: 'checklist', label: 'Document Checklist', icon: FileCheck2 }
              ].map((t) => {
                const Icon = t.icon;
                const active = workspaceMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkspaceMode(t.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.55rem 1rem',
                      borderRadius: '11px',
                      border: active ? 'none' : `1.5px solid ${borderCol}`,
                      backgroundColor: active ? (isDark ? '#F59E0B' : '#111111') : cardBg,
                      color: active ? (isDark ? '#111111' : '#FFFFFF') : textPrimary,
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    <Icon size={15} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('dashboard')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '10px',
                    border: `1.5px solid ${borderCol}`,
                    backgroundColor: cardBg,
                    color: textPrimary,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Bell size={15} color="#F59E0B" />
                  <span>{unreadNotifications} Alerts</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                style={{
                  padding: '0.52rem 0.95rem',
                  borderRadius: '10px',
                  border: `1.5px solid ${borderCol}`,
                  backgroundColor: cardBg,
                  color: textPrimary,
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                + Suggest Scholarship
              </button>
            </div>
          </div>

          {workspaceMode === 'discover' && (
            <div style={{ textAlign: 'center', maxWidth: '880px', margin: '0 auto' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.32rem 0.85rem',
                  borderRadius: '9999px',
                  backgroundColor: isDark ? 'rgba(245,158,11,0.16)' : '#FEF3C7',
                  color: isDark ? '#FCD34D' : '#92400E',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  marginBottom: '0.9rem'
                }}
              >
                <ShieldCheck size={14} />
                <span>ProfessorVirus Scholarship Discovery & Student Assistance Platform</span>
              </div>

              <h1
                style={{
                  margin: '0 0 0.7rem',
                  fontSize: 'clamp(1.85rem, 4vw, 2.85rem)',
                  fontWeight: 900,
                  lineHeight: 1.15,
                  letterSpacing: '-0.03em',
                  color: textPrimary
                }}
              >
                Find the Right Scholarship. Fund Your Future.
              </h1>

              <p style={{ margin: '0 auto 1.4rem', maxWidth: '680px', fontSize: '0.98rem', color: textSecondary, lineHeight: 1.55 }}>
                Discover verified National, State, and CSR foundation scholarships. Check real eligibility rules against your profile, track documents, and apply directly on official portals.
              </p>

              {/* LARGE SEARCH BAR WITH AUTOCOMPLETE */}
              <div ref={searchBoxRef} style={{ position: 'relative', maxWidth: '760px', margin: '0 auto 1.25rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    backgroundColor: cardBg,
                    border: `2px solid ${showAutocomplete ? '#F59E0B' : borderCol}`,
                    borderRadius: '16px',
                    padding: '0.45rem 0.55rem 0.45rem 1rem',
                    boxShadow: isDark ? '0 10px 28px rgba(0,0,0,0.4)' : '0 12px 28px rgba(15,23,42,0.08)'
                  }}
                >
                  <Search size={20} color="#F59E0B" style={{ flexShrink: 0 }} />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setShowAutocomplete(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowAutocomplete(true);
                    }}
                    placeholder="Search by scholarship name, provider, course (B.Tech, MBA), state, or category (SC, Merit)..."
                    style={{
                      flex: 1,
                      border: 'none',
                      outline: 'none',
                      backgroundColor: 'transparent',
                      color: textPrimary,
                      fontSize: '0.94rem',
                      fontWeight: 500,
                      minWidth: 0
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', padding: '0.25rem' }}
                    >
                      <X size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowAutocomplete(false);
                      directoryRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{
                      padding: '0.68rem 1.25rem',
                      borderRadius: '11px',
                      border: 'none',
                      backgroundColor: isDark ? '#F59E0B' : '#111111',
                      color: isDark ? '#111111' : '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    Search
                  </button>
                </div>

                {/* Autocomplete Dropdown */}
                {showAutocomplete && suggestions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      right: 0,
                      backgroundColor: cardBg,
                      border: `1.5px solid ${borderCol}`,
                      borderRadius: '14px',
                      boxShadow: '0 18px 40px rgba(0,0,0,0.22)',
                      zIndex: 40,
                      textAlign: 'left',
                      overflow: 'hidden'
                    }}
                  >
                    {suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSuggestionSelect(sug)}
                        style={{
                          width: '100%',
                          padding: '0.72rem 1rem',
                          border: 'none',
                          borderBottom: idx < suggestions.length - 1 ? `1px solid ${borderCol}` : 'none',
                          backgroundColor: 'transparent',
                          color: textPrimary,
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{sug.label}</div>
                          {sug.sublabel && <div style={{ fontSize: '0.73rem', color: textSecondary }}>{sug.sublabel}</div>}
                        </div>
                        <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#D97706' }}>
                          {sug.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick KPI Strip */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem' }}>
                {[
                  { label: `${stats.active || 0} Active Schemes`, color: '#16A34A' },
                  { label: `${stats.closingSoon || 0} Closing Soon`, color: '#DC2626' },
                  { label: `${stats.alwaysOpen || 0} Always Open`, color: '#7C3AED' },
                  { label: `${stats.verifiedLinks || 0} Official Links Verified`, color: '#D97706' }
                ].map((k, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.35rem 0.78rem',
                      borderRadius: '9999px',
                      backgroundColor: cardBg,
                      border: `1px solid ${borderCol}`,
                      color: textPrimary
                    }}
                  >
                    <span style={{ color: k.color, marginRight: '0.35rem' }}>●</span>
                    {k.label}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('match')}
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.35rem 0.85rem',
                    borderRadius: '9999px',
                    border: 'none',
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem'
                  }}
                >
                  <Sparkles size={13} />
                  <span>Check My Eligibility Match</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. STUDENT WORKSPACE MODE (MATCH / DASHBOARD / CHECKLIST)           */}
      {/* =================================================================== */}
      {workspaceMode !== 'discover' ? (
        <div style={{ maxWidth: '1280px', margin: '1.75rem auto 0', padding: '0 1.25rem' }}>
          <StudentScholarshipDashboard
            initialSection={workspaceMode}
            bookmarkedIds={bookmarkedIds}
            trackedApplications={trackedApplications}
            onToggleBookmark={handleToggleBookmark}
            onOpenDetails={handleOpenDetails}
            onTrack={(s) => setTrackingModalItem(s)}
            onOpenAuth={onOpenAuth}
            onProfileUpdated={loadSectionsAndEngagement}
          />
        </div>
      ) : (
        <div style={{ maxWidth: '1280px', margin: '1.75rem auto 0', padding: '0 1.25rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* ================================================================= */}
          {/* 3. POPULAR SCHOLARSHIP CATEGORIES STRIP                           */}
          {/* ================================================================= */}
          {!hasActiveFilters && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: textPrimary }}>Popular Scholarship Categories</h2>
                <span style={{ fontSize: '0.78rem', color: textSecondary, fontWeight: 600 }}>Click any category to filter</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.65rem' }}>
                {(popularCategories || []).slice(0, 10).map((cat) => {
                  const Icon = CATEGORY_ICON_MAP[cat.id] || GraduationCap;
                  const count = categoryCounts[cat.id] ?? categoryCounts[cat.name] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setPage(1);
                        directoryRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      style={{
                        backgroundColor: cardBg,
                        border: `1.5px solid ${borderCol}`,
                        borderRadius: '14px',
                        padding: '0.78rem 0.9rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <Icon size={16} color="#F59E0B" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {cat.name.replace(' Scholarships', '')}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '9999px', backgroundColor: surfaceBg, color: textSecondary }}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 4. DISCOVERY SHELVES (Live, Closing Soon, Always Open, Upcoming,  */}
          {/*    Recently Added, Recommended, Gov, Private, State-wise)         */}
          {/* ================================================================= */}
          {!hasActiveFilters && (
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '22px', padding: '1.35rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.15rem', paddingBottom: '0.85rem', borderBottom: `1px solid ${borderCol}` }}>
                {DISCOVERY_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeShelfTab === tab.id;
                  const count = (sections[tab.id] || []).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveShelfTab(tab.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.48rem 0.85rem',
                        borderRadius: '9999px',
                        border: active ? 'none' : `1px solid ${borderCol}`,
                        backgroundColor: active ? (isDark ? '#F59E0B' : '#111111') : surfaceBg,
                        color: active ? (isDark ? '#111111' : '#FFFFFF') : textPrimary,
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      <Icon size={14} />
                      <span>{tab.label}</span>
                      <span style={{ opacity: 0.8 }}>({count})</span>
                    </button>
                  );
                })}
              </div>

              {activeShelfList.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: textSecondary }}>
                  <Calendar size={28} style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
                  <div style={{ fontWeight: 700, color: textPrimary }}>
                    No {DISCOVERY_TABS.find((t) => t.id === activeShelfTab)?.label} Right Now
                  </div>
                  <p style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}>
                    We only publish real verified cycles with confirmed dates. Check Live or Always Open tabs above.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                  {activeShelfList.slice(0, 4).map((sch) => (
                    <ScholarshipCard
                      key={sch.id}
                      scholarship={sch}
                      isBookmarked={bookmarkedIds.includes(sch.id)}
                      trackingRecord={trackedApplications.find((a) => a.scholarshipId === sch.id)}
                      matchInfo={sch.matchInfo}
                      onToggleBookmark={handleToggleBookmark}
                      onOpenDetails={handleOpenDetails}
                      onTrack={(item) => setTrackingModalItem(item)}
                      compact
                    />
                  ))}
                </div>
              )}

              {/* Course-wise & State-wise Quick Explorer Row */}
              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: `1px solid ${borderCol}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: textSecondary }}>Course-wise Quick Filter:</span>
                  {['B.Tech', 'Undergraduate', 'Postgraduate'].map((cw) => (
                    <button
                      key={cw}
                      type="button"
                      onClick={() => {
                        setActiveCourseShelf(cw);
                        if (cw === 'B.Tech') setSelectedCourse('B.Tech');
                        else setEducationLevel(cw);
                        directoryRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      style={{
                        padding: '0.32rem 0.72rem',
                        borderRadius: '8px',
                        border: `1px solid ${borderCol}`,
                        backgroundColor: activeCourseShelf === cw ? (isDark ? 'rgba(245,158,11,0.18)' : '#FEF3C7') : surfaceBg,
                        color: textPrimary,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {cw} ({(sections.courseWise?.[cw] || []).length})
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: textSecondary }}>State-wise:</span>
                  {['All India', 'Uttar Pradesh', 'Assam & North East'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStateFilter(st);
                        directoryRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      style={{
                        padding: '0.32rem 0.72rem',
                        borderRadius: '8px',
                        border: `1px solid ${borderCol}`,
                        backgroundColor: surfaceBg,
                        color: textPrimary,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 5. MASTER DIRECTORY: SIDEBAR FILTERS (DESKTOP) + RESULTS + DRAWER */}
          {/* ================================================================= */}
          <div ref={directoryRef} style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.5rem', alignItems: 'start' }} className="pv-sch-main-grid">
            {/* DESKTOP LEFT SIDEBAR */}
            <aside
              className="pv-sch-desktop-sidebar"
              style={{
                backgroundColor: cardBg,
                border: `1.5px solid ${borderCol}`,
                borderRadius: '20px',
                padding: '1.25rem',
                position: 'sticky',
                top: '84px'
              }}
            >
              {renderFilterSidebarContent()}
            </aside>

            {/* MAIN RESULTS COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
              {/* Results Header + Sort + Mobile Filter Toggle */}
              <div
                style={{
                  backgroundColor: cardBg,
                  border: `1.5px solid ${borderCol}`,
                  borderRadius: '16px',
                  padding: '0.9rem 1.15rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: textPrimary }}>
                    All Scholarships ({totalCount})
                  </h2>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.76rem', color: textSecondary }}>
                    Showing verified database listings {hasActiveFilters ? 'matching active filters' : ''}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="pv-sch-mobile-filter-btn"
                    onClick={() => setMobileFilterOpen(true)}
                    style={{
                      display: 'none',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.85rem',
                      borderRadius: '10px',
                      border: `1.5px solid ${borderCol}`,
                      backgroundColor: surfaceBg,
                      color: textPrimary,
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    <SlidersHorizontal size={15} />
                    <span>Filters</span>
                  </button>

                  <select
                    value={sortBy}
                    onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                    style={{ ...selectStyle, width: 'auto', minWidth: '175px' }}
                  >
                    <option value="latest">Sort: Latest Added</option>
                    <option value="deadline">Sort: Deadline Soonest</option>
                    <option value="amount">Sort: Highest Amount</option>
                    <option value="popular">Sort: Most Popular</option>
                    {isLoggedIn && <option value="match">Sort: Best Profile Match</option>}
                  </select>
                </div>
              </div>

              {/* Error Banner */}
              {fetchError && (
                <div style={{ padding: '1rem', borderRadius: '14px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{fetchError}</span>
                  <button type="button" onClick={fetchFilteredScholarships} style={{ padding: '0.35rem 0.8rem', borderRadius: '8px', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeletons */}
              {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1rem' }}>
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      style={{
                        height: '250px',
                        borderRadius: '18px',
                        backgroundColor: cardBg,
                        border: `1.5px solid ${borderCol}`,
                        padding: '1.25rem',
                        opacity: 0.65
                      }}
                    >
                      <div style={{ height: '18px', width: '45%', backgroundColor: surfaceBg, borderRadius: '6px', marginBottom: '1rem' }} />
                      <div style={{ height: '24px', width: '90%', backgroundColor: surfaceBg, borderRadius: '6px', marginBottom: '0.6rem' }} />
                      <div style={{ height: '16px', width: '65%', backgroundColor: surfaceBg, borderRadius: '6px', marginBottom: '1.5rem' }} />
                      <div style={{ height: '48px', width: '100%', backgroundColor: surfaceBg, borderRadius: '10px' }} />
                    </div>
                  ))}
                </div>
              ) : scholarships.length === 0 ? (
                /* Empty State */
                <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '3rem 1.5rem', textAlign: 'center' }}>
                  <Search size={36} color="#94A3B8" style={{ marginBottom: '0.75rem' }} />
                  <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.15rem', fontWeight: 900, color: textPrimary }}>
                    No Scholarships Match Your Current Filters
                  </h3>
                  <p style={{ margin: '0 auto 1.25rem', maxWidth: '440px', fontSize: '0.86rem', color: textSecondary }}>
                    Try broadening your income limit, academic percentage, state, or set Application Status to "All Records" to include past cycles.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    style={{
                      padding: '0.65rem 1.35rem',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: isDark ? '#F59E0B' : '#111111',
                      color: isDark ? '#111111' : '#FFFFFF',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                /* Results Grid */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: '1rem' }}>
                  {scholarships.map((sch) => (
                    <ScholarshipCard
                      key={sch.id}
                      scholarship={sch}
                      isBookmarked={bookmarkedIds.includes(sch.id)}
                      trackingRecord={trackedApplications.find((a) => a.scholarshipId === sch.id)}
                      onToggleBookmark={handleToggleBookmark}
                      onOpenDetails={handleOpenDetails}
                      onTrack={(item) => setTrackingModalItem(item)}
                    />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', paddingTop: '0.75rem' }}>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    style={{ padding: '0.5rem 0.9rem', borderRadius: '10px', border: `1px solid ${borderCol}`, backgroundColor: cardBg, color: textPrimary, fontWeight: 700, cursor: page <= 1 ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    <ChevronLeft size={15} /> Prev
                  </button>
                  <span style={{ fontSize: '0.84rem', fontWeight: 800, color: textSecondary }}>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    style={{ padding: '0.5rem 0.9rem', borderRadius: '10px', border: `1px solid ${borderCol}`, backgroundColor: cardBg, color: textPrimary, fontWeight: 700, cursor: page >= totalPages ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ================================================================= */}
          {/* 6. HELPFUL STUDENT GUIDES STRIP                                   */}
          {/* ================================================================= */}
          {Array.isArray(scholarshipResourcesData) && scholarshipResourcesData.length > 0 && (
            <div style={{ backgroundColor: cardBg, border: `1.5px solid ${borderCol}`, borderRadius: '20px', padding: '1.35rem' }}>
              <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.02rem', fontWeight: 900, color: textPrimary }}>
                Official Portal Guides & Verification Advisory
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.75rem' }}>
                {scholarshipResourcesData.slice(0, 4).map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setActiveResource(res)}
                    style={{
                      backgroundColor: surfaceBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '12px',
                      padding: '0.9rem',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: textPrimary, marginBottom: '0.25rem' }}>{res.title}</div>
                    <div style={{ fontSize: '0.74rem', color: textSecondary }}>{res.summary}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MOBILE FILTER DRAWER */}
      {mobileFilterOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.65)', display: 'flex', justifyContent: 'flex-end' }}
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            style={{ width: '100%', maxWidth: '360px', height: '100%', backgroundColor: cardBg, padding: '1.25rem', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontWeight: 900, fontSize: '1rem', color: textPrimary }}>Filter Scholarships</span>
              <button type="button" onClick={() => setMobileFilterOpen(false)} style={{ background: surfaceBg, border: 'none', borderRadius: '8px', padding: '0.4rem', color: textPrimary, cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            {renderFilterSidebarContent()}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              style={{ marginTop: '1.25rem', width: '100%', padding: '0.75rem', borderRadius: '10px', border: 'none', backgroundColor: isDark ? '#F59E0B' : '#111111', color: isDark ? '#111111' : '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
            >
              Show {totalCount} Results
            </button>
          </div>
        </div>
      )}

      {/* MODALS */}
      {activeResource && (
        <ScholarshipResourceModal resource={activeResource} onClose={() => setActiveResource(null)} />
      )}
      <ScholarshipSubmitModal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onSubmitted={() => {
          fetchFilteredScholarships();
          loadSectionsAndEngagement();
        }}
      />
      {trackingModalItem && (
        <ScholarshipTrackModal
          scholarship={trackingModalItem}
          currentTracking={trackedApplications.find((a) => a.scholarshipId === trackingModalItem.id)}
          onClose={() => setTrackingModalItem(null)}
          onTrackUpdated={(rec) => {
            setTrackedApplications((prev) => {
              const filtered = prev.filter((a) => a.scholarshipId !== rec.scholarshipId);
              return [rec, ...filtered];
            });
          }}
        />
      )}

      <style>{`
        @media (max-width: 960px) {
          .pv-sch-main-grid {
            grid-template-columns: 1fr !important;
          }
          .pv-sch-desktop-sidebar {
            display: none !important;
          }
          .pv-sch-mobile-filter-btn {
            display: inline-flex !important;
          }
        }
      `}</style>
    </div>
  );
}
