import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  ChevronRight, 
  BookOpen, 
  FileText, 
  Download, 
  Eye, 
  Code, 
  Layers, 
  Cpu, 
  Radio, 
  Globe, 
  Database,
  ArrowLeft, 
  X, 
  Sparkles, 
  Calendar, 
  AlertCircle,
  ExternalLink,
  ChevronDown,
  RefreshCw,
  GraduationCap,
  Settings,
  Monitor,
  Pill,
  BarChart2,
  Compass,
  Palette,
  ChefHat,
  Sprout,
  SlidersHorizontal,
  ArrowRight,
  Check,
  Calculator,
  Atom,
  Users
} from 'lucide-react';
import MobileHeader from './MobileHeader';
import { 
  COURSE_CONFIG, 
  AVAILABLE_COURSES,
  normalizeCourseKey, 
  normalizeYearStr, 
  getYearsForCourse, 
  getSemestersForCourseYear,
  getSubjectsForCourseMapping
} from '../data/courseMapping.ts';
import { getAktuSyllabusForSubject } from '../data/aktuSyllabusData';
import { API_URL } from '../config/api';
import { notesData as localNotesData } from '../data/notesData';
import { pyqsData as localPyqsData } from '../data/pyqsData';
import { btechCatalogData } from '../data/btechCatalogData';
import ComingSoonBadge from './ComingSoonBadge';

// Pre-flattened local notes and pyqs for instant lookup
const ALL_LOCAL_NOTES = Object.values(localNotesData || {}).flat();
const ALL_LOCAL_PYQS = Object.values(localPyqsData || {}).flat();

// Pre-flattened catalog items from btechCatalogData
const BTECH_CATALOG_ITEMS = [];
if (typeof btechCatalogData === 'object' && btechCatalogData) {
  try {
    Object.values(btechCatalogData).forEach(yearObj => {
      if (yearObj && typeof yearObj === 'object') {
        Object.values(yearObj).forEach(branchItems => {
          if (Array.isArray(branchItems)) {
            branchItems.forEach(item => {
              if (item && item.name && item.code) {
                BTECH_CATALOG_ITEMS.push(item);
              }
            });
          }
        });
      }
    });
  } catch (err) {
    console.warn('[MobileNotesScreen] Catalog index error', err);
  }
}

// Canonical normalization helper for subjects
function normalizeSubjectMatch(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\[.*?\]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\bsystems\b/g, 'system')
    .replace(/\balgorithms\b/g, 'algorithm')
    .replace(/\btechnologies\b/g, 'technology')
    .replace(/\bnetworks\b/g, 'network')
    .replace(/\bapplications\b/g, 'application')
    .replace(/\bstructures\b/g, 'structure')
    .replace(/\bprinciples\b/g, 'principle')
    .replace(/\bconcepts\b/g, 'concept')
    .replace(/\bmethods\b/g, 'method');
}

// Resolve synthetic codes (e.g. BTech-501) to actual university codes (e.g. KCS-501)
function resolveAktuCode(subjectName, subjectCode) {
  if (!subjectName && !subjectCode) return null;
  const normName = normalizeSubjectMatch(subjectName);
  
  if (subjectCode && !subjectCode.toUpperCase().startsWith('BTECH-') && !subjectCode.toUpperCase().startsWith('CORE')) {
    return subjectCode;
  }
  
  if (normName) {
    const matched = BTECH_CATALOG_ITEMS.find(it => {
      const itNorm = normalizeSubjectMatch(it.name);
      return itNorm === normName || itNorm.includes(normName) || normName.includes(itNorm);
    });
    if (matched && matched.code) return matched.code;
  }
  return null;
}

// 10 Featured Courses matching Reference Screenshot Image 1
const FEATURED_COURSES = [
  { key: 'BTech', name: 'B.Tech', subLabel: '(All Branches)', icon: GraduationCap, color: '#861820', bg: '#FDF2F2' },
  { key: 'MTech', name: 'M.Tech', subLabel: '', icon: Settings, color: '#0284C7', bg: '#F0F9FF' },
  { key: 'BCA', name: 'BCA', subLabel: '', icon: Monitor, color: '#0284C7', bg: '#F0F9FF' },
  { key: 'MCA', name: 'MCA', subLabel: '', icon: FileText, color: '#0284C7', bg: '#F0F9FF' },
  { key: 'BPharma', name: 'B.Pharm', subLabel: '', icon: Pill, color: '#EF4444', bg: '#FEF2F2' },
  { key: 'BBA_BMS', name: 'BBA / BMS', subLabel: '', icon: BarChart2, color: '#DC2626', bg: '#FEF2F2' },
  { key: 'BArch', name: 'B.Arch', subLabel: '', icon: Compass, color: '#2563EB', bg: '#EFF6FF' },
  { key: 'BDes', name: 'B.Des', subLabel: '', icon: Palette, color: '#D97706', bg: '#FFFBEB' },
  { key: 'BHMCT', name: 'BHMCT', subLabel: '', icon: ChefHat, color: '#E11D48', bg: '#FFF1F2' },
  { key: 'BTechAgriculture', name: 'Agriculture', subLabel: '', icon: Sprout, color: '#16A34A', bg: '#F0FDF4' }
];

// Reference Branch Pills for B.Tech
const BTECH_BRANCHES = ['CSE', 'ECE', 'ME', 'EE', 'CE', 'IT', 'AI & DS', 'CS'];

// Helper to determine subject icon & pastel color
function getSubjectIcon(name = '', code = '') {
  const n = (name + ' ' + code).toLowerCase();
  if (n.includes('programming') || n.includes('pps') || n.includes('python') || n.includes('java') || n.includes('c++')) {
    return { icon: Code, bg: '#FEE2E2', color: '#EF4444' };
  }
  if (n.includes('math') || n.includes('calculus') || n.includes('discrete')) {
    return { icon: Calculator, bg: '#E0F2FE', color: '#0284C7' };
  }
  if (n.includes('physics') || n.includes('quantum') || n.includes('electromagnetics')) {
    return { icon: Atom, bg: '#DCFCE7', color: '#16A34A' };
  }
  if (n.includes('chemistry') || n.includes('environment') || n.includes('ecology') || n.includes('biology')) {
    return { icon: Users, bg: '#FEF3C7', color: '#D97706' };
  }
  if (n.includes('electronic') || n.includes('digital') || n.includes('computer') || n.includes('hardware')) {
    return { icon: Monitor, bg: '#F3E8FF', color: '#9333EA' };
  }
  if (n.includes('communication') || n.includes('english') || n.includes('soft skill') || n.includes('human value')) {
    return { icon: FileText, bg: '#FFE4E6', color: '#E11D48' };
  }
  return { icon: BookOpen, bg: '#FDF2F2', color: '#861820' };
}

// Helper to accurately extract unit number from a note object without fabricating
function extractNoteUnit(note) {
  if (!note) return null;
  if (note.unit !== undefined && note.unit !== null && note.unit !== '') {
    const u = Number(note.unit);
    if (!isNaN(u) && u > 0) return u;
  }
  if (note.unitNumber !== undefined && note.unitNumber !== null && note.unitNumber !== '') {
    const u = Number(note.unitNumber);
    if (!isNaN(u) && u > 0) return u;
  }
  const title = String(note.title || note.name || '');
  const match = title.match(/unit\s*[-:_#]?\s*([1-9])/i);
  if (match) {
    return parseInt(match[1], 10);
  }
  return null;
}

// Crisp inline SVG matching the Notes Hero Banner in Image 1
function NotesHeroArt() {
  return (
    <div style={{ flexShrink: 0, width: 'clamp(92px, 28vw, 125px)', maxWidth: '38%' }}>
      <svg viewBox="0 0 130 98" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto', display: 'block' }}>
      {/* Background Soft Glow */}
      <ellipse cx="65" cy="50" rx="55" ry="38" fill="#F8EAC9" fillOpacity="0.7" />

      {/* Stack of 3 Books */}
      {/* Book 1 - Red / Bottom */}
      <path d="M40 70 L95 62 L105 70 L50 78 Z" fill="#DC2626" />
      <path d="M40 70 L40 76 L50 84 L50 78 Z" fill="#991B1B" />
      <path d="M50 78 L50 84 L105 76 L105 70 Z" fill="#EF4444" />
      <path d="M44 72 L97 64 L102 68 L49 76 Z" fill="#FEF2F2" />

      {/* Book 2 - Gold / Middle */}
      <path d="M44 58 L96 52 L106 60 L54 66 Z" fill="#D6A13D" />
      <path d="M44 58 L44 64 L54 72 L54 66 Z" fill="#B8860B" />
      <path d="M54 66 L54 72 L106 66 L106 60 Z" fill="#F8EAC9" />
      <path d="M48 60 L98 54 L103 58 L53 64 Z" fill="#FFFDF5" />

      {/* Book 3 - Burgundy / Top */}
      <path d="M48 46 L98 42 L107 50 L57 54 Z" fill="#861820" />
      <path d="M48 46 L48 52 L57 60 L57 54 Z" fill="#681016" />
      <path d="M57 54 L57 60 L107 56 L107 50 Z" fill="#A72832" />

      {/* Graduation Cap on top of books */}
      <polygon points="68,20 95,28 68,36 41,28" fill="#14243D" />
      <path d="M52 32 L52 38 Q68 44 84 38 L84 32 Q68 37 52 32 Z" fill="#0A1424" />
      {/* Cap button & tassel */}
      <circle cx="68" cy="28" r="2.5" fill="#D6A13D" />
      <path d="M68 28 C64 34 58 36 56 42" stroke="#D6A13D" strokeWidth="1.5" fill="none" />
      <circle cx="56" cy="43" r="1.5" fill="#861820" />

      {/* Notepad with "NOTES" label */}
      <g transform="translate(14, 28) rotate(-6)">
        <rect x="0" y="0" width="36" height="46" rx="4" fill="#FFFFFF" stroke="#E9D9CC" strokeWidth="1" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.08))" />
        <rect x="0" y="0" width="36" height="8" rx="4" fill="#861820" />
        {/* Binder rings */}
        <circle cx="8" cy="4" r="1.5" fill="#FFFFFF" />
        <circle cx="18" cy="4" r="1.5" fill="#FFFFFF" />
        <circle cx="28" cy="4" r="1.5" fill="#FFFFFF" />
        {/* Label NOTES */}
        <text x="18" y="20" fill="#1E1B4B" fontSize="6.5" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">NOTES</text>
        {/* Ruled lines */}
        <line x1="6" y1="26" x2="30" y2="26" stroke="#E2E8F0" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="6" y1="31" x2="30" y2="31" stroke="#E2E8F0" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="6" y1="36" x2="24" y2="36" stroke="#E2E8F0" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Yellow Sticky Note with Checklist */}
      <g transform="translate(76, 26) rotate(4)">
        <rect x="0" y="0" width="46" height="52" rx="3" fill="#FEF08A" stroke="#FDE047" strokeWidth="0.8" filter="drop-shadow(0 3px 6px rgba(0,0,0,0.07))" />
        {/* Pin or tape on top */}
        <rect x="18" y="-2" width="10" height="4" rx="1" fill="#FACC15" fillOpacity="0.8" />
        
        {/* Items with checkmarks */}
        {/* Item 1 */}
        <path d="M4 12 L6.5 14.5 L10 9.5" stroke="#16A34A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="12" y="13.5" fill="#713F12" fontSize="5" fontWeight="700" fontFamily="sans-serif">Handwritten</text>
        
        {/* Item 2 */}
        <path d="M4 22 L6.5 24.5 L10 19.5" stroke="#16A34A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="12" y="23.5" fill="#713F12" fontSize="5" fontWeight="700" fontFamily="sans-serif">Unit-wise</text>

        {/* Item 3 */}
        <path d="M4 32 L6.5 34.5 L10 29.5" stroke="#16A34A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="12" y="33.5" fill="#713F12" fontSize="5" fontWeight="700" fontFamily="sans-serif">Exam Focused</text>

        {/* Item 4 */}
        <path d="M4 42 L6.5 44.5 L10 39.5" stroke="#16A34A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="12" y="43.5" fill="#713F12" fontSize="5" fontWeight="700" fontFamily="sans-serif">Updated</text>
      </g>
    </svg>
    </div>
  );
}

export default function MobileNotesScreen({ 
  courseKey = 'BTech', 
  selectedYearProp = '1st Year',
  selectedBranchProp = 'CSE',
  dbNotes = [], 
  onSelectCourse,
  onSelectYear,
  onSelectBranch,
  onOpenViewer, 
  onRequestNotes,
  onNavigate 
}) {
  const normKey = normalizeCourseKey(courseKey);

  // 1. Navigation Flow States: Course -> Branch -> Year -> Semester -> Subject
  const [selectedCourse, setSelectedCourse] = useState(normKey || 'BTech');
  const [selectedBranch, setSelectedBranch] = useState(selectedBranchProp || 'CSE');
  const [selectedYear, setSelectedYear] = useState(normalizeYearStr(selectedYearProp) || '1st Year');
  const [selectedSem, setSelectedSem] = useState(() => {
    const norm = normalizeCourseKey(courseKey) || 'BTech';
    const normYear = normalizeYearStr(selectedYearProp) || '1st Year';
    const sems = COURSE_CONFIG[norm]?.sems?.[normYear] || [1, 2];
    return `Semester ${sems[0] || 1}`;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Unit filter state for active subject details
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('ALL');

  // Modals
  const [showAllCoursesModal, setShowAllCoursesModal] = useState(false);
  const [showAllBranchesModal, setShowAllBranchesModal] = useState(false);
  const [showSyllabusModal, setShowSyllabusModal] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // 2. Active Subject Detail Screen (Full Unit notes & PYQs)
  const [activeSubjectDetail, setActiveSubjectDetail] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('notes'); // 'notes' | 'pyqs' | 'syllabus'

  // Reset unit filter when subject changes
  useEffect(() => {
    setSelectedUnitFilter('ALL');
  }, [activeSubjectDetail]);

  // Live subject data fetched from database API
  const [subjectLiveNotes, setSubjectLiveNotes] = useState([]);
  const [subjectLivePyqs, setSubjectLivePyqs] = useState([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Sync course if prop changes
  useEffect(() => {
    if (courseKey) {
      const n = normalizeCourseKey(courseKey);
      setSelectedCourse(n);
    }
  }, [courseKey]);

  useEffect(() => {
    if (selectedYearProp) {
      setSelectedYear(normalizeYearStr(selectedYearProp));
    }
  }, [selectedYearProp]);

  useEffect(() => {
    if (selectedBranchProp) {
      setSelectedBranch(selectedBranchProp);
    }
  }, [selectedBranchProp]);

  // Year options for the selected course dynamically as per COURSE_CONFIG
  const yearOptions = useMemo(() => {
    return getYearsForCourse(selectedCourse);
  }, [selectedCourse]);

  // Semester options: strictly the corresponding semesters for the selected course and year
  const semesterTabs = useMemo(() => {
    const norm = normalizeCourseKey(selectedCourse);
    const normYear = normalizeYearStr(selectedYear);
    const sems = COURSE_CONFIG[norm]?.sems?.[normYear] || [1, 2];
    return sems.map(s => `Semester ${s}`);
  }, [selectedCourse, selectedYear]);

  // Automatically keep selectedSem aligned with supported semesters of selected course & year
  useEffect(() => {
    const norm = normalizeCourseKey(selectedCourse);
    const normYear = normalizeYearStr(selectedYear);
    const sems = COURSE_CONFIG[norm]?.sems?.[normYear] || [1, 2];
    const validTabs = sems.map(s => `Semester ${s}`);
    if (!validTabs.includes(selectedSem)) {
      setSelectedSem(validTabs[0] || 'Semester 1');
    }
  }, [selectedCourse, selectedYear, selectedSem]);

  // Course change handler
  const handleCourseChange = (newCourse) => {
    const norm = normalizeCourseKey(newCourse);
    setSelectedCourse(norm);
    try {
      localStorage.setItem('campusprep_selected_course', norm);
    } catch (e) {}

    const years = getYearsForCourse(norm);
    const defaultYear = years[0] || '1st Year';
    setSelectedYear(defaultYear);

    const sems = COURSE_CONFIG[norm]?.sems?.[defaultYear] || [1, 2];
    setSelectedSem(`Semester ${sems[0] || 1}`);
    setActiveSubjectDetail(null);

    if (onSelectCourse) onSelectCourse(norm);
    if (onSelectYear) onSelectYear(defaultYear);
  };

  // Year change handler: sets selectedYear and auto-selects first corresponding semester of that year
  const handleYearChange = (newYear) => {
    const normYear = normalizeYearStr(newYear);
    setSelectedYear(normYear);

    const norm = normalizeCourseKey(selectedCourse);
    const sems = COURSE_CONFIG[norm]?.sems?.[normYear] || [1, 2];
    const defaultSem = `Semester ${sems[0] || 1}`;
    setSelectedSem(defaultSem);
    setActiveSubjectDetail(null);

    if (onSelectYear) onSelectYear(normYear);
  };

  // Branch change handler
  const handleBranchChange = (newBranch) => {
    setSelectedBranch(newBranch);
    setActiveSubjectDetail(null);
    if (onSelectBranch) onSelectBranch(newBranch);
  };

  const isBTech = normalizeCourseKey(selectedCourse) === 'BTech';

  // Extract semester number integer
  const semNum = useMemo(() => {
    const match = String(selectedSem).match(/\d+/);
    return match ? parseInt(match[0], 10) : 1;
  }, [selectedSem]);

  // Subjects belonging strictly to Course + Branch + Year + Semester
  const subjectsList = useMemo(() => {
    const branchParam = isBTech ? (selectedBranch === 'CS' ? 'CSE' : selectedBranch) : null;
    const rawSubs = getSubjectsForCourseMapping(selectedCourse, selectedYear, semNum, branchParam);

    let list = (rawSubs || []).map(sub => {
      const iconMeta = getSubjectIcon(sub.name, sub.code);
      return {
        id: sub.code || sub.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        code: sub.code || '',
        name: sub.name,
        semester: sub.semester || semNum,
        course: selectedCourse,
        branch: branchParam,
        year: selectedYear,
        icon: iconMeta.icon,
        iconBg: iconMeta.bg,
        iconColor: iconMeta.color
      };
    });

    // Fallback standard subjects for 1st Year if empty
    if (list.length === 0 && selectedYear === '1st Year') {
      const fallbackList = [
        { code: 'BCS101', name: 'Programming for Problem Solving' },
        { code: 'BAS101', name: 'Mathematics-I' },
        { code: 'BAS201', name: 'Physics' },
        { code: 'BAS301', name: 'Chemistry' },
        { code: 'BCS102', name: 'Digital Electronics' },
        { code: 'BAS401', name: 'Technical Communication' }
      ];
      list = fallbackList.map(s => {
        const meta = getSubjectIcon(s.name, s.code);
        return {
          id: s.code,
          code: s.code,
          name: s.name,
          semester: 1,
          course: selectedCourse,
          branch: 'CSE',
          year: '1st Year',
          icon: meta.icon,
          iconBg: meta.bg,
          iconColor: meta.color
        };
      });
    }

    // Filter by search query if any
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      );
    }

    return list;
  }, [selectedCourse, selectedBranch, selectedYear, semNum, searchQuery, isBTech]);

  // Fetch real notes and PYQs when a subject is opened
  useEffect(() => {
    if (!activeSubjectDetail) {
      setSubjectLiveNotes([]);
      setSubjectLivePyqs([]);
      return;
    }

    let isSubscribed = true;
    setIsLoadingDetail(true);
    setSubjectLiveNotes([]);
    setSubjectLivePyqs([]);

    const subName = activeSubjectDetail.name;
    const subCode = activeSubjectDetail.code;

    const notesUrl = `${API_URL}/api/notes?course=${encodeURIComponent(selectedCourse)}&branch=${encodeURIComponent(selectedBranch || '')}&year=${encodeURIComponent(selectedYear || '')}&semester=${encodeURIComponent(selectedSem || '')}&subject=${encodeURIComponent(subName)}&subjectCode=${encodeURIComponent(subCode || '')}`;
    const pyqsUrl = `${API_URL}/api/pyqs?course=${encodeURIComponent(selectedCourse)}&branch=${encodeURIComponent(selectedBranch || '')}&year=${encodeURIComponent(selectedYear || '')}&semester=${encodeURIComponent(selectedSem || '')}&subject=${encodeURIComponent(subName)}&subjectCode=${encodeURIComponent(subCode || '')}`;

    Promise.all([
      fetch(notesUrl, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ notes: [] })),
      fetch(pyqsUrl, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ pyqs: [] }))
    ]).then(([notesData, pyqsData]) => {
      if (!isSubscribed) return;
      let fetchedNotes = Array.isArray(notesData.notes) ? notesData.notes : [];
      if (fetchedNotes.length === 0) {
        const clean = String(subCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const hyphen = clean.replace(/^([A-Z]+)(\d+)$/, '$1-$2');
        const resolvedCode = resolveAktuCode(subName, subCode);
        const resolvedClean = resolvedCode ? String(resolvedCode).toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
        const candidates = [resolvedCode, resolvedClean, subCode, clean, hyphen, subCode?.toUpperCase(), subCode?.toLowerCase()].filter(Boolean);
        for (const k of candidates) {
          if (k && localNotesData[k] && localNotesData[k].length > 0) {
            fetchedNotes = localNotesData[k];
            break;
          }
        }
        if (fetchedNotes.length === 0 && subName) {
          const normName = normalizeSubjectMatch(subName);
          fetchedNotes = ALL_LOCAL_NOTES.filter(n => {
            const nSub = normalizeSubjectMatch(n.subject || n.title || '');
            return nSub && (nSub === normName || nSub.includes(normName) || normName.includes(nSub));
          });
        }
      }

      // Filter notes strictly by selectedYear and selectedBranch
      const targetYearNorm = normalizeYearStr(selectedYear);
      fetchedNotes = fetchedNotes.filter(n => {
        if (selectedYear && targetYearNorm) {
          const ny = normalizeYearStr(n.year);
          if (ny && ny !== targetYearNorm) return false;
        }
        if (selectedBranch && targetYearNorm !== '1st Year') {
          const nb = String(n.branch || n.branchId || '').toUpperCase();
          const sb = String(selectedBranch).toUpperCase();
          if (nb && nb !== 'ALL' && nb !== sb) return false;
        }
        return true;
      });

      let fetchedPyqs = Array.isArray(pyqsData.pyqs) ? pyqsData.pyqs : [];
      if (fetchedPyqs.length === 0) {
        const clean = String(subCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const hyphen = clean.replace(/^([A-Z]+)(\d+)$/, '$1-$2');
        const resolvedCode = resolveAktuCode(subName, subCode);
        const resolvedClean = resolvedCode ? String(resolvedCode).toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
        const candidates = [resolvedCode, resolvedClean, subCode, clean, hyphen, subCode?.toUpperCase(), subCode?.toLowerCase()].filter(Boolean);
        for (const k of candidates) {
          if (k && localPyqsData[k] && localPyqsData[k].length > 0) {
            fetchedPyqs = localPyqsData[k];
            break;
          }
        }
        if (fetchedPyqs.length === 0 && subName) {
          const normName = normalizeSubjectMatch(subName);
          fetchedPyqs = ALL_LOCAL_PYQS.filter(p => {
            const pSub = normalizeSubjectMatch(p.subject || p.title || '');
            return pSub && (pSub === normName || pSub.includes(normName) || normName.includes(pSub));
          });
        }
      }

      setSubjectLiveNotes(fetchedNotes);
      setSubjectLivePyqs(fetchedPyqs);
      setIsLoadingDetail(false);
    });

    return () => {
      isSubscribed = false;
    };
  }, [activeSubjectDetail, selectedCourse, selectedBranch, selectedYear, selectedSem]);

  // Supported units for the active subject (from AKTU syllabus or notes data)
  const supportedUnits = useMemo(() => {
    if (!activeSubjectDetail) return [1, 2, 3, 4, 5];

    const syllabus = getAktuSyllabusForSubject(activeSubjectDetail.code, activeSubjectDetail.name);
    const syllabusUnits = (syllabus?.units || [])
      .map(u => Number(u.unitNo || u.unit))
      .filter(u => !isNaN(u) && u > 0);

    const notesUnits = subjectLiveNotes
      .map(n => extractNoteUnit(n))
      .filter(u => u !== null);

    const allUnits = new Set([...syllabusUnits, ...notesUnits]);

    // If syllabus has specific units, use those (plus any units found in notes)
    if (syllabusUnits.length > 0) {
      const sorted = Array.from(allUnits).sort((a, b) => a - b);
      return sorted.length > 0 ? sorted : [1, 2, 3, 4, 5];
    }

    // If notes have explicit units, adapt to max unit (e.g. 4 or 5)
    if (notesUnits.length > 0) {
      const maxU = Math.max(...notesUnits);
      const count = maxU >= 5 ? 5 : (maxU === 4 ? 4 : 5);
      const arr = [];
      for (let i = 1; i <= count; i++) arr.push(i);
      return arr;
    }

    // Default standard AKTU university curriculum has 5 units
    return [1, 2, 3, 4, 5];
  }, [activeSubjectDetail, subjectLiveNotes]);

  // Filtered notes list honoring selectedUnitFilter
  const filteredNotes = useMemo(() => {
    if (selectedUnitFilter === 'ALL') {
      return subjectLiveNotes;
    }
    const targetUnit = Number(selectedUnitFilter);
    return subjectLiveNotes.filter(note => extractNoteUnit(note) === targetUnit);
  }, [subjectLiveNotes, selectedUnitFilter]);

  // Dynamic note count calculation with comprehensive resolved code & normalized name matching
  const getSubjectCounts = (sub, idx) => {
    let noteCount = 0;
    let pyqCount = 0;

    const normName = normalizeSubjectMatch(sub.name);
    const resolvedCode = resolveAktuCode(sub.name, sub.code);
    const subCodeClean = String(sub.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const resolvedCodeClean = resolvedCode ? String(resolvedCode).toUpperCase().replace(/[^A-Z0-9]/g, '') : '';

    // 1. Check dbNotes (from database API)
    if (Array.isArray(dbNotes) && dbNotes.length > 0) {
      noteCount = dbNotes.filter(n => {
        const nCodeClean = String(n.subjectCode || n.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (resolvedCodeClean && nCodeClean === resolvedCodeClean) return true;
        if (subCodeClean && !subCodeClean.startsWith('BTECH') && nCodeClean === subCodeClean) return true;

        const nSub = normalizeSubjectMatch(n.subject || n.subjectName || n.title || '');
        if (normName && nSub) {
          if (nSub === normName) return true;
          if (normName.length >= 4 && nSub.includes(normName)) return true;
          if (nSub.length >= 4 && normName.includes(nSub)) return true;
        }
        return false;
      }).length;
    }

    // 2. Check localNotesData (static offline library)
    if (noteCount === 0) {
      if (resolvedCode) {
        const cands = [
          resolvedCode,
          resolvedCode.toUpperCase(),
          resolvedCode.toLowerCase(),
          resolvedCodeClean,
          resolvedCodeClean.toLowerCase()
        ];
        for (const c of cands) {
          if (localNotesData[c] && localNotesData[c].length > 0) {
            noteCount = localNotesData[c].length;
            break;
          }
        }
      }

      if (noteCount === 0 && sub.code) {
        const cands = [sub.code, sub.code.toUpperCase(), sub.code.toLowerCase(), subCodeClean];
        for (const c of cands) {
          if (localNotesData[c] && localNotesData[c].length > 0) {
            noteCount = localNotesData[c].length;
            break;
          }
        }
      }

      if (noteCount === 0 && normName && normName.length >= 3) {
        noteCount = ALL_LOCAL_NOTES.filter(n => {
          const nSub = normalizeSubjectMatch(n.subject || n.title || '');
          return nSub && (nSub === normName || nSub.includes(normName) || normName.includes(nSub));
        }).length;
      }
    }

    // 3. Check localPyqsData
    if (resolvedCode) {
      const cands = [
        resolvedCode,
        resolvedCode.toUpperCase(),
        resolvedCode.toLowerCase(),
        resolvedCodeClean,
        resolvedCodeClean.toLowerCase()
      ];
      for (const c of cands) {
        if (localPyqsData[c] && localPyqsData[c].length > 0) {
          pyqCount = localPyqsData[c].length;
          break;
        }
      }
    }

    if (pyqCount === 0 && sub.code) {
      const cands = [sub.code, sub.code.toUpperCase(), sub.code.toLowerCase(), subCodeClean];
      for (const c of cands) {
        if (localPyqsData[c] && localPyqsData[c].length > 0) {
          pyqCount = localPyqsData[c].length;
          break;
        }
      }
    }

    if (pyqCount === 0 && normName && normName.length >= 3) {
      pyqCount = ALL_LOCAL_PYQS.filter(p => {
        const pSub = normalizeSubjectMatch(p.subject || p.title || '');
        return pSub && (pSub === normName || pSub.includes(normName) || normName.includes(pSub));
      }).length;
    }

    return {
      notes: noteCount,
      pyqs: pyqCount
    };
  };

  return (
    <div 
      className="pv-mobile-notes-screen"
      style={{
        backgroundColor: '#FFFCF7',
        minHeight: '100%',
        paddingBottom: '32px',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflowX: 'clip',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif"
      }}
    >
      {/* 1. COMPACT BRANDED HEADER */}
      <MobileHeader
        activeTab="notes"
        onNavigate={onNavigate}
        onOpenUpdates={() => {
          const modal = document.querySelector('[data-student-updates-modal]');
          if (modal) modal.style.display = 'block';
          else if (onNavigate) onNavigate('interview-pro');
        }}
      />

      {/* ========================================================================= */}
      {/* SCREEN A: SUBJECT DETAILS OVERLAY (When a subject card is tapped) */}
      {/* ========================================================================= */}
      {activeSubjectDetail && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#FFFCF7',
          zIndex: 1000,
          overflowY: 'auto',
          paddingBottom: '80px',
          boxSizing: 'border-box'
        }}>
          {/* Detail Sticky Header */}
          <div style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            backgroundColor: '#FFFCF7',
            borderBottom: '1px solid #E9D9CC',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(20, 36, 61, 0.03)'
          }}>
            <button
              onClick={() => setActiveSubjectDetail(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                color: '#861820',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                padding: '4px 0'
              }}
            >
              <ArrowLeft size={16} /> Back to Subjects
            </button>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748B' }}>
              {selectedCourse} • {activeSubjectDetail.code || selectedYear}
            </span>
          </div>

          <div style={{ padding: '14px' }}>
            {/* Subject Banner */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              backgroundColor: '#111111',
              padding: '14px',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              marginBottom: '14px'
            }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: activeSubjectDetail.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeSubjectDetail.iconColor,
                flexShrink: 0
              }}>
                {React.createElement(activeSubjectDetail.icon, { size: 22, strokeWidth: 2.2 })}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                  {activeSubjectDetail.code && (
                    <span style={{
                      backgroundColor: '#F8EAC9',
                      color: '#681016',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}>
                      {activeSubjectDetail.code}
                    </span>
                  )}
                  <span style={{ fontSize: '10.5px', color: '#66758B', fontWeight: 600 }}>
                    {selectedYear} • {selectedSem}
                  </span>
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 900, color: '#14243D', margin: 0, lineHeight: 1.25 }}>
                  {activeSubjectDetail.name}
                </h3>
              </div>
            </div>

            {/* Sub-Tabs: Notes | PYQs | Syllabus */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              backgroundColor: '#F8EAC9',
              borderRadius: '10px',
              padding: '3px',
              gap: '4px',
              marginBottom: '14px'
            }}>
              {[
                { id: 'notes', label: 'Notes' },
                { id: 'pyqs', label: 'PYQs' },
                { id: 'syllabus', label: 'Syllabus' }
              ].map(t => {
                const isTabActive = activeDetailTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveDetailTab(t.id)}
                    style={{
                      padding: '7px 0',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: isTabActive ? '#861820' : 'transparent',
                      color: isTabActive ? '#FFFFFF' : '#681016',
                      fontSize: '11.5px',
                      fontWeight: isTabActive ? 800 : 600,
                      cursor: 'pointer',
                      boxShadow: isTabActive ? '0 1px 4px rgba(134, 24, 32, 0.25)' : 'none'
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT 1: Notes */}
            {activeDetailTab === 'notes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Compact Unit Filter Strip */}
                {!isLoadingDetail && subjectLiveNotes.length > 0 && (
                  <div 
                    aria-label="Filter notes by unit"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflowX: 'auto',
                      WebkitOverflowScrolling: 'touch',
                      scrollbarWidth: 'none',
                      msOverflowStyle: 'none',
                      padding: '2px 0 6px',
                      marginBottom: '2px'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedUnitFilter('ALL')}
                      style={{
                        padding: '5px 12px',
                        borderRadius: '9999px',
                        border: selectedUnitFilter === 'ALL' ? 'none' : '1.5px solid #E9D9CC',
                        backgroundColor: selectedUnitFilter === 'ALL' ? '#861820' : '#FFFFFF',
                        color: selectedUnitFilter === 'ALL' ? '#FFFFFF' : '#14243D',
                        fontSize: '11px',
                        fontWeight: selectedUnitFilter === 'ALL' ? 800 : 700,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: 'pointer',
                        boxShadow: selectedUnitFilter === 'ALL' ? '0 2px 6px rgba(134, 24, 32, 0.22)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      All Units {subjectLiveNotes.length > 0 ? `(${subjectLiveNotes.length})` : ''}
                    </button>

                    {supportedUnits.map(unitNum => {
                      const isSelected = selectedUnitFilter === unitNum;
                      const countForUnit = subjectLiveNotes.filter(n => extractNoteUnit(n) === unitNum).length;

                      return (
                        <button
                          key={unitNum}
                          type="button"
                          onClick={() => setSelectedUnitFilter(unitNum)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '9999px',
                            border: isSelected ? 'none' : '1.5px solid #E9D9CC',
                            backgroundColor: isSelected ? '#861820' : '#FFFFFF',
                            color: isSelected ? '#FFFFFF' : '#14243D',
                            fontSize: '11px',
                            fontWeight: isSelected ? 800 : 700,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            cursor: 'pointer',
                            boxShadow: isSelected ? '0 2px 6px rgba(134, 24, 32, 0.22)' : 'none',
                            transition: 'all 0.15s ease',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <span>Unit {unitNum}</span>
                          {countForUnit > 0 && (
                            <span style={{
                              fontSize: '9.5px',
                              fontWeight: 800,
                              padding: '1px 5px',
                              borderRadius: '9999px',
                              backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.28)' : '#F8EAC9',
                              color: isSelected ? '#FFFFFF' : '#861820'
                            }}>
                              {countForUnit}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {isLoadingDetail ? (
                  <div style={{ textAlign: 'center', padding: '24px 10px', color: '#66758B' }}>
                    <Sparkles size={24} style={{ animation: 'spin 1.5s linear infinite', color: '#861820', margin: '0 auto 8px' }} />
                    <p style={{ fontSize: '12px', fontWeight: 600 }}>Loading notes from library...</p>
                  </div>
                ) : subjectLiveNotes.length === 0 ? (
                  <ComingSoonBadge
                    variant="banner"
                    resourceType="Lecture Notes"
                    subjectName={activeSubjectDetail.name}
                  />
                ) : filteredNotes.length === 0 ? (
                  <div>
                    <ComingSoonBadge
                      variant="banner"
                      resourceType={`Unit ${selectedUnitFilter} Notes`}
                      subjectName={activeSubjectDetail.name}
                    />
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '10px' }}>
                      <button
                        onClick={() => setSelectedUnitFilter('ALL')}
                        style={{
                          backgroundColor: '#F8EAC9',
                          color: '#681016',
                          border: '1px solid #D6A13D',
                          borderRadius: '8px',
                          padding: '7px 14px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Show All Units ({subjectLiveNotes.length})
                      </button>
                      {onRequestNotes && (
                        <button
                          onClick={() => onRequestNotes(activeSubjectDetail, selectedUnitFilter)}
                          style={{
                            backgroundColor: '#861820',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '7px 14px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Request Unit {selectedUnitFilter}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  filteredNotes.map((note, idx) => {
                    const rawUrl = note.driveUrl || note.fileUrl || note.pdfUrl || note.url || note.resourceUrl;
                    const unitNo = extractNoteUnit(note);

                    return (
                      <div
                        key={note.id || idx}
                        style={{
                          backgroundColor: '#0B0B0B',
                          borderRadius: '12px',
                          padding: '12px',
                          border: '1px solid #E9D9CC',
                          boxShadow: '0 1px 3px rgba(20, 36, 61, 0.03)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            backgroundColor: unitNo ? '#F8EAC9' : '#F1F5F9',
                            color: unitNo ? '#861820' : '#475569',
                            padding: '2px 6px',
                            borderRadius: '4px'
                          }}>
                            {unitNo ? `Unit ${unitNo}` : (note.category || 'Complete Notes')}
                          </span>
                          <span style={{ fontSize: '10px', color: '#66758B', fontWeight: 600 }}>
                            {note.source || 'Curated PDF'}
                          </span>
                        </div>

                        <h4 style={{ fontSize: '12.5px', fontWeight: 800, color: '#14243D', margin: '0 0 10px', lineHeight: 1.3 }}>
                          {note.title || (unitNo ? `${activeSubjectDetail.name} — Unit ${unitNo}` : activeSubjectDetail.name)}
                        </h4>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => {
                              if (onOpenViewer) {
                                onOpenViewer({
                                  note,
                                  subject: { name: activeSubjectDetail.name, code: activeSubjectDetail.code },
                                  unit: unitNo || 'All'
                                });
                              } else if (rawUrl) {
                                window.open(rawUrl, '_blank', 'noopener,noreferrer');
                              }
                            }}
                            style={{
                              flex: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              backgroundColor: '#861820',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '8px',
                              padding: '8px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            <Eye size={14} /> Read Note
                          </button>

                          {rawUrl && (
                            <a
                              href={rawUrl}
                              download
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '8px 12px',
                                backgroundColor: '#FFFCF7',
                                color: '#14243D',
                                border: '1px solid #E9D9CC',
                                borderRadius: '8px',
                                textDecoration: 'none'
                              }}
                            >
                              <Download size={14} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB CONTENT 2: PYQs */}
            {activeDetailTab === 'pyqs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {subjectLivePyqs.length === 0 ? (
                  <ComingSoonBadge
                    variant="banner"
                    resourceType="Previous Year Question Papers (PYQs)"
                    subjectName={activeSubjectDetail.name}
                  />
                ) : (
                  subjectLivePyqs.map((pyq, idx) => (
                    <div
                      key={pyq.id || idx}
                      style={{
                        backgroundColor: '#0B0B0B',
                        borderRadius: '12px',
                        padding: '12px',
                        border: '1px solid #E9D9CC',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <span style={{ fontSize: '10px', fontWeight: 800, color: '#681016', backgroundColor: '#F8EAC9', padding: '2px 6px', borderRadius: '4px' }}>
                          {pyq.year || pyq.session || 'Paper'}
                        </span>
                        <h4 style={{ fontSize: '12.5px', fontWeight: 800, color: '#14243D', margin: '4px 0 0' }}>
                          {pyq.subject || activeSubjectDetail.name}
                        </h4>
                      </div>
                      <button
                        onClick={() => {
                          const url = pyq.pdfUrl || pyq.url || pyq.fileUrl;
                          if (url) window.open(url, '_blank', 'noopener,noreferrer');
                        }}
                        style={{
                          backgroundColor: '#F8EAC9',
                          color: '#861820',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Download size={13} /> View
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB CONTENT 3: Syllabus */}
            {activeDetailTab === 'syllabus' && (
              <div style={{ backgroundColor: '#0B0B0B', borderRadius: '14px', border: '1px solid #E9D9CC', padding: '14px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#14243D', margin: '0 0 6px' }}>
                  {activeSubjectDetail.name} Curriculum Structure
                </h3>
                <p style={{ fontSize: '11.5px', color: '#66758B', lineHeight: 1.4, margin: '0 0 14px' }}>
                  Standard university syllabus covering fundamental concepts across Units 1 to 5.
                </p>
                <a
                  href="https://aktu.ac.in/syllabus.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#861820',
                    color: '#FFFFFF',
                    padding: '8px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    textDecoration: 'none'
                  }}
                >
                  <ExternalLink size={14} /> Open Official Syllabus Portal
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SCREEN B: MAIN MOBILE NOTES WORKSPACE (Matching Image 1) */}
      {/* ========================================================================= */}
      <div style={{ padding: '8px 10px 84px', maxWidth: '560px', margin: '0 auto', boxSizing: 'border-box' }}>
        
        {/* 2. BURGUNDY & GOLD HERO BANNER */}
        <div style={{
          position: 'relative',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #FFFCF7 0%, #F8EAC9 40%, #FFFFFF 100%)',
          border: '1px solid #E9D9CC',
          padding: '14px 14px',
          boxShadow: '0 3px 12px rgba(134, 24, 32, 0.05)',
          marginBottom: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          overflow: 'hidden'
        }}>
          {/* Left Hero Content */}
          <div style={{ flex: '1 1 0%', minWidth: 0, zIndex: 1 }}>
            {/* Pill Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: '#F8EAC9',
              border: '1px solid #D6A13D',
              borderRadius: '9999px',
              padding: '2px 8px',
              fontSize: '9.5px',
              fontWeight: 800,
              color: '#681016',
              letterSpacing: '0.04em',
              marginBottom: '6px'
            }}>
              HIGH QUALITY NOTES
            </div>

            <h1 style={{
              fontSize: '17px',
              fontWeight: 900,
              color: '#14243D',
              margin: '0 0 5px 0',
              lineHeight: 1.22,
              letterSpacing: '-0.02em'
            }}>
              Subject-wise Notes<br />for All <span style={{ color: '#861820' }}>Years</span>
            </h1>

            <p style={{
              fontSize: '10.5px',
              color: '#66758B',
              margin: 0,
              lineHeight: 1.35,
              maxWidth: '220px'
            }}>
              Handwritten & curated notes, unit-wise PDFs, easy to read and exam-focused.
            </p>
          </div>

          {/* Right Hero Artwork */}
          <NotesHeroArt />
        </div>

        {/* 3. SEARCH INPUT WITH FILTER (Image 1) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#0B0B0B',
          borderRadius: '9999px',
          border: '1.5px solid #E9D9CC',
          padding: '6px 12px',
          boxShadow: '0 1px 3px rgba(20, 36, 61, 0.02)',
          marginBottom: '12px'
        }}>
          <Search size={16} color="#66758B" style={{ marginRight: '8px', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search notes, subject, unit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '12px',
              color: '#14243D',
              fontWeight: 600,
              padding: 0
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', padding: '0 4px', cursor: 'pointer', color: '#66758B' }}
            >
              <X size={14} />
            </button>
          )}
          <button
            onClick={() => setShowFilterDrawer(true)}
            aria-label="Filter Options"
            style={{
              background: 'none',
              border: 'none',
              padding: '2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              color: '#861820'
            }}
          >
            <SlidersHorizontal size={15} strokeWidth={2.4} />
          </button>
        </div>

        {/* 4. SELECT COURSE SECTION (Image 1) */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#14243D', margin: 0 }}>
              Select Course
            </h2>
            <button
              onClick={() => setShowAllCoursesModal(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#861820',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px'
              }}
            >
              View All <ArrowRight size={11} />
            </button>
          </div>

          {/* 10 Course Grid (2 rows x 5 columns) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: '6px'
          }}>
            {FEATURED_COURSES.map(course => {
              const isSelected = selectedCourse === course.key;
              const IconComp = course.icon;

              return (
                <button
                  key={course.key}
                  onClick={() => handleCourseChange(course.key)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '8px 2px 7px',
                    borderRadius: '12px',
                    border: isSelected ? '1.5px solid #861820' : '1.5px solid #E9D9CC',
                    backgroundColor: isSelected ? '#FDF2F2' : '#FFFFFF',
                    boxShadow: isSelected ? '0 2px 6px rgba(134, 24, 32, 0.12)' : '0 1px 2px rgba(20, 36, 61, 0.02)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    minWidth: 0,
                    width: '100%',
                    boxSizing: 'border-box'
                  }}
                >
                  <div style={{
                    color: isSelected ? '#861820' : course.color,
                    marginBottom: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <IconComp size={18} strokeWidth={2.2} />
                  </div>
                  <span style={{
                    fontSize: '9.5px',
                    fontWeight: 800,
                    color: isSelected ? '#861820' : '#14243D',
                    textAlign: 'center',
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                    padding: '0 2px'
                  }}>
                    {course.name}
                  </span>
                  {course.subLabel && (
                    <span style={{
                      fontSize: '7.5px',
                      color: isSelected ? '#861820' : '#66758B',
                      fontWeight: 700,
                      lineHeight: 1,
                      marginTop: '1px'
                    }}>
                      {course.subLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. SELECT BRANCH (B.Tech) SECTION (Image 1) */}
        {isBTech && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#14243D', margin: 0 }}>
                Select Branch (B.Tech)
              </h2>
              <button
                onClick={() => setShowAllBranchesModal(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#861820',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                View All <ArrowRight size={11} />
              </button>
            </div>

            {/* Horizontal Branch Chips Scroll */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              padding: '2px 0 4px'
            }}>
              {BTECH_BRANCHES.map(branch => {
                const isSelected = selectedBranch === branch;
                return (
                  <button
                    key={branch}
                    onClick={() => handleBranchChange(branch)}
                    style={{
                      padding: '5px 14px',
                      borderRadius: '9999px',
                      border: isSelected ? 'none' : '1.5px solid #E9D9CC',
                      backgroundColor: isSelected ? '#861820' : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : '#14243D',
                      fontSize: '11px',
                      fontWeight: isSelected ? 800 : 700,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      cursor: 'pointer',
                      boxShadow: isSelected ? '0 2px 6px rgba(134, 24, 32, 0.22)' : 'none'
                    }}
                  >
                    {branch}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. SELECT YEAR TABS (Image 1) */}
        <div style={{ marginBottom: '12px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#14243D', margin: '0 0 6px 0' }}>
            Select Year
          </h2>

          {/* Year Segmented Pill */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${yearOptions.length}, minmax(0, 1fr))`,
            backgroundColor: '#0B0B0B',
            border: '1.5px solid #E9D9CC',
            borderRadius: '9999px',
            padding: '3px',
            gap: '2px',
            boxShadow: '0 1px 2px rgba(20, 36, 61, 0.02)'
          }}>
            {yearOptions.map(year => {
              const isSelected = selectedYear === year;
              return (
                <button
                  key={year}
                  onClick={() => handleYearChange(year)}
                  style={{
                    padding: '6px 0',
                    borderRadius: '9999px',
                    border: 'none',
                    backgroundColor: isSelected ? '#861820' : 'transparent',
                    color: isSelected ? '#FFFFFF' : '#66758B',
                    fontSize: '11px',
                    fontWeight: isSelected ? 800 : 700,
                    textAlign: 'center',
                    cursor: 'pointer',
                    boxShadow: isSelected ? '0 2px 5px rgba(134, 24, 32, 0.2)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {year}
                </button>
              );
            })}
          </div>

          {/* Semester Selector Horizontal Pills */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${semesterTabs.length}, minmax(0, 1fr))`,
            backgroundColor: '#0B0B0B',
            border: '1.5px solid #E9D9CC',
            borderRadius: '9999px',
            padding: '3px',
            gap: '2px',
            marginTop: '6px',
            boxShadow: '0 1px 2px rgba(20, 36, 61, 0.02)'
          }}>
            {semesterTabs.map(sem => {
              const isSelected = selectedSem === sem;
              return (
                <button
                  key={sem}
                  onClick={() => setSelectedSem(sem)}
                  style={{
                    padding: '5px 0',
                    borderRadius: '9999px',
                    border: isSelected ? '1.5px solid #D6A13D' : '1.5px solid transparent',
                    backgroundColor: isSelected ? '#F8EAC9' : 'transparent',
                    color: isSelected ? '#681016' : '#66758B',
                    fontSize: '11px',
                    fontWeight: isSelected ? 800 : 600,
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {sem}
                </button>
              );
            })}
          </div>
        </div>

        {/* 7. SUBJECTS GRID (Image 1) */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#14243D', margin: 0 }}>
              Subjects ({selectedSem})
            </h2>
            <button
              onClick={() => setShowSyllabusModal(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#861820',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px'
              }}
            >
              View Syllabus <ArrowRight size={11} />
            </button>
          </div>

          {/* 2-Column Subject Cards Grid */}
          {subjectsList.length === 0 ? (
            <div style={{
              backgroundColor: '#0B0B0B',
              borderRadius: '16px',
              border: '1.5px dashed #FCD34D',
              padding: '24px 14px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px'
            }}>
              <BookOpen size={30} style={{ color: '#D6A13D' }} />
              <ComingSoonBadge variant="badge" />
              <p style={{ fontSize: '11px', margin: 0, color: '#66758B' }}>
                Curriculum resources for {selectedCourse} {selectedYear} ({selectedSem}) are currently in preparation.
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '8px'
            }}>
              {subjectsList.map((subject, idx) => {
                const IconComp = subject.icon;
                const counts = getSubjectCounts(subject, idx);

                return (
                  <div
                    key={subject.id || idx}
                    onClick={() => {
                      setActiveSubjectDetail(subject);
                      setActiveDetailTab('notes');
                    }}
                    style={{
                      backgroundColor: '#0B0B0B',
                      borderRadius: '14px',
                      padding: '10px 10px',
                      border: '1.5px solid #E9D9CC',
                      boxShadow: '0 1px 3px rgba(20, 36, 61, 0.02)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      minWidth: 0,
                      boxSizing: 'border-box'
                    }}
                  >
                    {/* Top Row: Icon Box + Arrow */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '10px',
                        backgroundColor: subject.iconBg,
                        color: subject.iconColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <IconComp size={16} strokeWidth={2.4} />
                      </div>

                      <div style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        backgroundColor: '#F8EAC9',
                        color: '#861820',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <ArrowRight size={11} strokeWidth={2.5} />
                      </div>
                    </div>

                    {/* Subject Code */}
                    <div style={{
                      fontSize: '10.5px',
                      fontWeight: 900,
                      color: '#14243D',
                      marginBottom: '2px',
                      letterSpacing: '-0.01em'
                    }}>
                      {subject.code || 'CORE'}
                    </div>

                    {/* Subject Name */}
                    <div style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#14243D',
                      lineHeight: 1.25,
                      marginBottom: '8px',
                      height: '28px',
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}>
                      {subject.name}
                    </div>

                    {/* Bottom Stats: Notes & PYQ counts */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '9.5px',
                      color: '#66758B',
                      borderTop: '1px solid #FFFCF7',
                      paddingTop: '6px',
                      flexWrap: 'wrap'
                    }}>
                      {counts.notes === 0 && counts.pyqs === 0 ? (
                        <ComingSoonBadge variant="chip" />
                      ) : (
                        <>
                          {counts.notes > 0 && (
                            <span style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '3px',
                              fontWeight: 700,
                              color: '#861820',
                              backgroundColor: '#FDF2F2',
                              padding: '2px 6px',
                              borderRadius: '4px'
                            }}>
                              <FileText size={10} color="#861820" /> Notes {counts.notes}
                            </span>
                          )}
                          {counts.pyqs > 0 && (
                            <span style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '3px',
                              fontWeight: 600,
                              color: '#0284C7',
                              backgroundColor: '#F0F9FF',
                              padding: '2px 6px',
                              borderRadius: '4px'
                            }}>
                              <BookOpen size={10} color="#0284C7" /> PYQ {counts.pyqs}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODALS: All Courses / All Branches / Syllabus / Filters */}
      {/* ========================================================================= */}

      {/* All Courses Modal */}
      {showAllCoursesModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          zIndex: 1100
        }}>
          <div style={{
            backgroundColor: '#0B0B0B',
            width: '100%',
            maxWidth: '520px',
            borderTopLeftRadius: '20px',
            borderTopRightRadius: '20px',
            padding: '16px',
            maxHeight: '75vh',
            overflowY: 'auto',
            boxSizing: 'border-box'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#14243D', margin: 0 }}>
                All Degree Courses
              </h3>
              <button
                onClick={() => setShowAllCoursesModal(false)}
                style={{ background: 'none', border: 'none', color: '#66758B', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {AVAILABLE_COURSES.map(c => (
                <button
                  key={c.key}
                  onClick={() => {
                    handleCourseChange(c.key);
                    setShowAllCoursesModal(false);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: selectedCourse === c.key ? '1.5px solid #861820' : '1px solid #E9D9CC',
                    backgroundColor: selectedCourse === c.key ? '#FDF2F2' : '#FFFFFF',
                    color: selectedCourse === c.key ? '#861820' : '#14243D',
                    fontSize: '11px',
                    fontWeight: 700,
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* All Branches Modal */}
      {showAllBranchesModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(20, 36, 61, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          zIndex: 1100
        }}>
          <div style={{
            backgroundColor: '#0B0B0B',
            width: '100%',
            maxWidth: '520px',
            borderTopLeftRadius: '20px',
            borderTopRightRadius: '20px',
            padding: '16px',
            boxSizing: 'border-box'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#14243D', margin: 0 }}>
                Select B.Tech Branch
              </h3>
              <button
                onClick={() => setShowAllBranchesModal(false)}
                style={{ background: 'none', border: 'none', color: '#66758B', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {BTECH_BRANCHES.map(b => (
                <button
                  key={b}
                  onClick={() => {
                    handleBranchChange(b);
                    setShowAllBranchesModal(false);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: selectedBranch === b ? '1.5px solid #861820' : '1px solid #E9D9CC',
                    backgroundColor: selectedBranch === b ? '#FDF2F2' : '#FFFFFF',
                    color: selectedBranch === b ? '#861820' : '#14243D',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    textAlign: 'center',
                    cursor: 'pointer'
                  }}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Syllabus Modal */}
      {showSyllabusModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(20, 36, 61, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '16px'
        }}>
          <div style={{
            backgroundColor: '#0B0B0B',
            width: '100%',
            maxWidth: '460px',
            borderRadius: '18px',
            padding: '18px',
            boxSizing: 'border-box'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#14243D', margin: 0 }}>
                {selectedCourse} Syllabus
              </h3>
              <button
                onClick={() => setShowSyllabusModal(false)}
                style={{ background: 'none', border: 'none', color: '#66758B', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '12px', color: '#66758B', lineHeight: 1.45, margin: '0 0 14px' }}>
              Official curriculum for {selectedCourse} {isBTech ? selectedBranch : ''} • {selectedYear} ({selectedSem}). Covers Units 1 through 5 and practical curriculum.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <a
                href="https://aktu.ac.in/syllabus.html"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: '#861820',
                  color: '#FFFFFF',
                  padding: '9px',
                  borderRadius: '10px',
                  fontSize: '12px',
                  fontWeight: 800,
                  textDecoration: 'none'
                }}
              >
                <ExternalLink size={14} /> Open Official Portal
              </a>
              <button
                onClick={() => setShowSyllabusModal(false)}
                style={{
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: '1px solid #E9D9CC',
                  backgroundColor: '#FFFCF7',
                  color: '#14243D',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Options Drawer */}
      {showFilterDrawer && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(20, 36, 61, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          zIndex: 1100
        }}>
          <div style={{
            backgroundColor: '#0B0B0B',
            width: '100%',
            maxWidth: '520px',
            borderTopLeftRadius: '20px',
            borderTopRightRadius: '20px',
            padding: '16px',
            boxSizing: 'border-box'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#14243D', margin: 0 }}>
                Filter Subjects
              </h3>
              <button
                onClick={() => setShowFilterDrawer(false)}
                style={{ background: 'none', border: 'none', color: '#66758B', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#66758B' }}>SEMESTER FILTER</span>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${semesterTabs.length}, minmax(0, 1fr))`, gap: '6px' }}>
                {semesterTabs.map(sem => (
                  <button
                    key={sem}
                    onClick={() => {
                      setSelectedSem(sem);
                      setShowFilterDrawer(false);
                    }}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: selectedSem === sem ? '1.5px solid #861820' : '1px solid #E9D9CC',
                      backgroundColor: selectedSem === sem ? '#FDF2F2' : '#FFFFFF',
                      color: selectedSem === sem ? '#861820' : '#14243D',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {sem}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
