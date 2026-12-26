// src/components/ExploreToolsSection.jsx
import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  FileText,
  Layers,
  ListChecks,
  GraduationCap,
  Calculator,
  CalendarCheck2,
  Clock,
  FilePenLine,
  Files,
  TrendingUp,
  Sparkles,
  FileBadge2,
  Award,
  Mic,
  Code2,
  Compass,
  FolderGit2,
  ShieldCheck,
  Landmark,
  Briefcase,
  Link2,
  Search,
  X,
  ArrowRight,
  Star
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ALL_22_TOOLS = [
  // ACADEMICS (5)
  {
    id: 'notes',
    route: 'notes',
    category: 'Academics',
    title: 'Engineering Notes',
    desc: 'Unit-wise study material & Quantum guides',
    icon: BookOpen,
    iconBg: '#DBEAFE',
    iconColor: '#2563EB',
    darkIconBg: 'rgba(37, 99, 235, 0.2)',
    darkIconColor: '#60A5FA',
    keywords: ['notes', 'study material', 'quantum', 'handwritten', 'engineering']
  },
  {
    id: 'pyqs',
    route: 'pyqs',
    category: 'Academics',
    title: 'AKTU PYQs & Solutions',
    desc: 'Previous year question papers 2017–2026',
    icon: FileText,
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    darkIconBg: 'rgba(217, 119, 6, 0.2)',
    darkIconColor: '#FBBF24',
    keywords: ['pyq', 'previous year papers', 'aktu', 'question papers', 'solutions']
  },
  {
    id: 'syllabus',
    route: 'syllabus',
    category: 'Academics',
    title: 'Curriculum & Syllabus',
    desc: 'Branch-wise official syllabus & credit schemes',
    icon: Layers,
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    darkIconBg: 'rgba(22, 163, 74, 0.2)',
    darkIconColor: '#4ADE80',
    keywords: ['syllabus', 'curriculum', 'units', 'subjects', 'branch']
  },
  {
    id: 'quizzes',
    route: 'quizzes',
    category: 'Academics',
    title: 'Practice Quizzes',
    desc: 'Interactive topic-wise quizzes & mock tests',
    icon: ListChecks,
    iconBg: '#F3E8FF',
    iconColor: '#7C3AED',
    darkIconBg: 'rgba(124, 58, 237, 0.22)',
    darkIconColor: '#C084FC',
    keywords: ['quizzes', 'mcq', 'practice', 'mock test', 'assessment']
  },
  {
    id: 'select-course',
    route: 'select-course',
    category: 'Academics',
    title: 'Choose Your Course Hub',
    desc: 'B.Tech, BCA, MCA, MBA & 24+ degree hubs',
    icon: GraduationCap,
    iconBg: '#EDE9FE',
    iconColor: '#6D28D9',
    darkIconBg: 'rgba(109, 40, 217, 0.22)',
    darkIconColor: '#A78BFA',
    keywords: ['course', 'degree', 'btech', 'bca', 'mca', 'mba', 'programs']
  },

  // PRODUCTIVITY & STUDENT UTILITIES (6)
  {
    id: 'result-cgpa',
    route: 'result-cgpa',
    category: 'Productivity & Student Utilities',
    title: 'Result & CGPA Analyzer',
    desc: 'Parse marksheets & calculate SGPA / CGPA',
    icon: Calculator,
    iconBg: '#DCFCE7',
    iconColor: '#059669',
    darkIconBg: 'rgba(5, 150, 105, 0.2)',
    darkIconColor: '#34D399',
    keywords: ['result', 'cgpa', 'sgpa', 'marksheet', 'percentage', 'backlog']
  },
  {
    id: 'attendance-calculator',
    route: 'attendance-calculator',
    category: 'Productivity & Student Utilities',
    title: 'Attendance Calculator',
    desc: '75% criteria tracker & safe bunk planner',
    icon: CalendarCheck2,
    iconBg: '#DBEAFE',
    iconColor: '#2563EB',
    darkIconBg: 'rgba(37, 99, 235, 0.2)',
    darkIconColor: '#60A5FA',
    keywords: ['attendance', 'bunk calculator', '75 percent', 'classes']
  },
  {
    id: 'timetable',
    route: 'timetable',
    category: 'Productivity & Student Utilities',
    title: 'Time Table & Schedule',
    desc: 'Weekly class planner & live next lecture',
    icon: Clock,
    iconBg: '#E0F2FE',
    iconColor: '#0284C7',
    darkIconBg: 'rgba(2, 132, 199, 0.2)',
    darkIconColor: '#38BDF8',
    keywords: ['timetable', 'schedule', 'routine', 'weekly planner']
  },
  {
    id: 'pdf-editor',
    route: 'pdf-editor',
    category: 'Productivity & Student Utilities',
    title: 'Free PDF Editor Studio',
    desc: 'Edit text, annotate, sign & convert PDFs',
    icon: FilePenLine,
    iconBg: '#F3E8FF',
    iconColor: '#7C3AED',
    darkIconBg: 'rgba(124, 58, 237, 0.22)',
    darkIconColor: '#C084FC',
    keywords: ['pdf editor', 'edit pdf', 'sign pdf', 'annotate', 'compress']
  },
  {
    id: 'pdf-maker',
    route: 'pdf-maker',
    category: 'Productivity & Student Utilities',
    title: 'PDF Maker & Splitter',
    desc: 'Merge, split, convert & organize PDFs',
    icon: Files,
    iconBg: '#FFEDD5',
    iconColor: '#EA580C',
    darkIconBg: 'rgba(234, 88, 12, 0.2)',
    darkIconColor: '#FB923C',
    keywords: ['pdf maker', 'merge pdf', 'split pdf', 'jpg to pdf', 'watermark']
  },
  {
    id: 'progress',
    route: 'progress',
    category: 'Productivity & Student Utilities',
    title: 'Progress & Goal Tracker',
    desc: 'Track study streaks, syllabus & GPA goals',
    icon: TrendingUp,
    iconBg: '#E0E7FF',
    iconColor: '#4F46E5',
    darkIconBg: 'rgba(79, 70, 229, 0.2)',
    darkIconColor: '#818CF8',
    keywords: ['progress', 'goal tracker', 'analytics', 'streak', 'performance']
  },

  // CAREER & PLACEMENT (7)
  {
    id: 'hoollow',
    route: 'hoollow',
    category: 'Career & Placement',
    title: 'HOOLLOW – AI Roadmap Generator',
    desc: 'Generate personalized tech learning roadmaps',
    icon: Sparkles,
    iconBg: '#EDE9FE',
    iconColor: '#7C3AED',
    darkIconBg: 'rgba(124, 58, 237, 0.22)',
    darkIconColor: '#C084FC',
    keywords: ['hoollow', 'ai roadmap', 'learning path', 'skills', 'roadmap']
  },
  {
    id: 'resume-maker',
    route: 'resume-maker',
    category: 'Career & Placement',
    title: '1-Page Resume Maker',
    desc: 'Build clean ATS-ready single page resumes',
    icon: FileBadge2,
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    darkIconBg: 'rgba(22, 163, 74, 0.2)',
    darkIconColor: '#4ADE80',
    keywords: ['resume maker', 'cv', 'ats resume', 'latex', 'placement']
  },
  {
    id: 'ats-checker',
    route: 'ats-checker',
    category: 'Career & Placement',
    title: 'ATS Score Checker',
    desc: 'Audit resume compatibility & get rubric score',
    icon: Award,
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    darkIconBg: 'rgba(217, 119, 6, 0.2)',
    darkIconColor: '#FBBF24',
    keywords: ['ats score', 'resume checker', 'audit', 'recruiter']
  },
  {
    id: 'interview-pro',
    route: 'interview-pro',
    category: 'Career & Placement',
    title: 'Interview Pro',
    desc: 'AI mock interviews across Aptitude, Tech & HR',
    icon: Mic,
    iconBg: '#FFE4E6',
    iconColor: '#E11D48',
    darkIconBg: 'rgba(225, 29, 72, 0.2)',
    darkIconColor: '#FB7185',
    keywords: ['interview pro', 'mock interview', 'aptitude', 'hr', 'viva']
  },
  {
    id: 'interview-coding',
    route: 'interview-coding',
    category: 'Career & Placement',
    title: 'Coding Interview IDE',
    desc: 'Practice DSA & live coding interviews',
    icon: Code2,
    iconBg: '#CCFBF1',
    iconColor: '#0D9488',
    darkIconBg: 'rgba(13, 148, 136, 0.2)',
    darkIconColor: '#2DD4BF',
    keywords: ['coding ide', 'dsa', 'algorithms', 'leetcode', 'programming']
  },
  {
    id: 'competitive-exams',
    route: 'competitive-exams',
    category: 'Career & Placement',
    title: 'Competitive Exams & Careers',
    desc: 'Roadmaps for GATE, CAT, UPSC & PSU jobs',
    icon: Compass,
    iconBg: '#DBEAFE',
    iconColor: '#1D4ED8',
    darkIconBg: 'rgba(29, 78, 216, 0.2)',
    darkIconColor: '#60A5FA',
    keywords: ['gate', 'cat', 'upsc', 'psu', 'competitive exams', 'careers']
  },
  {
    id: 'project-ideas',
    route: 'project-ideas',
    category: 'Career & Placement',
    title: 'Project Ideas & Repos',
    desc: 'Capstone projects with GitHub source code',
    icon: FolderGit2,
    iconBg: '#E0F2FE',
    iconColor: '#0369A1',
    darkIconBg: 'rgba(3, 105, 161, 0.2)',
    darkIconColor: '#38BDF8',
    keywords: ['projects', 'github', 'repos', 'capstone', 'mini project']
  },

  // STUDENT TOOLS (1)
  {
    id: 'plagiarism',
    route: 'plagiarism',
    category: 'Student Tools',
    title: 'Plagiarism Checker',
    desc: 'Check text originality & citation integrity',
    icon: ShieldCheck,
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    darkIconBg: 'rgba(22, 163, 74, 0.2)',
    darkIconColor: '#4ADE80',
    keywords: ['plagiarism', 'originality', 'similarity', 'assignments']
  },

  // OPPORTUNITIES (3)
  {
    id: 'scholarships',
    route: 'scholarships',
    category: 'Opportunities',
    title: 'Scholarships & Grants',
    desc: 'Verified national, state & CSR scholarships',
    icon: Landmark,
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    darkIconBg: 'rgba(217, 119, 6, 0.2)',
    darkIconColor: '#FBBF24',
    keywords: ['scholarships', 'grants', 'nsp', 'up scholarship', 'financial aid']
  },
  {
    id: 'internships-jobs',
    route: 'internships-jobs',
    category: 'Opportunities',
    title: 'Internships & Jobs',
    desc: 'Verified student internships & hiring drives',
    icon: Briefcase,
    iconBg: '#EDE9FE',
    iconColor: '#6D28D9',
    darkIconBg: 'rgba(109, 40, 217, 0.22)',
    darkIconColor: '#A78BFA',
    keywords: ['internships', 'jobs', 'fresher', 'hiring', 'off campus']
  },
  {
    id: 'important-links',
    route: 'important-links',
    category: 'Opportunities',
    title: 'Important University Links',
    desc: 'Quick access to AKTU & portal links',
    icon: Link2,
    iconBg: '#DBEAFE',
    iconColor: '#2563EB',
    darkIconBg: 'rgba(37, 99, 235, 0.2)',
    darkIconColor: '#60A5FA',
    keywords: ['important links', 'university links', 'aktu portal', 'oneview']
  }
];

export default function ExploreToolsSection({ onNavigate }) {
  const { isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_22_TOOLS;
    return ALL_22_TOOLS.filter((tool) => {
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        (tool.keywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [searchQuery]);

  const handleOpenTool = (tool) => {
    if (onNavigate) {
      onNavigate(tool.route);
    }
  };

  // Light / Dark color palette preserving existing branding & design theme
  const sectionBg = isDark ? 'transparent' : '#FFFFFF';
  const containerBg = isDark
    ? 'linear-gradient(180deg, #0D0D12 0%, #09090D 100%)'
    : 'linear-gradient(180deg, #FFFFFF 0%, #F7F9FF 100%)';
  const containerBorder = isDark ? '#27272A' : '#E2E8F0';
  const containerShadow = isDark
    ? '0 14px 40px rgba(0, 0, 0, 0.45)'
    : '0 10px 34px rgba(37, 99, 235, 0.06)';

  const cardBg = isDark ? '#14141A' : '#FFFFFF';
  const cardBorder = isDark ? '#27272A' : '#E6EAF2';
  const headingColor = isDark ? '#F4F4F5' : '#0F172A';
  const subtitleColor = isDark ? '#A1A1AA' : '#64748B';
  const searchBg = isDark ? '#14141A' : '#FFFFFF';
  const arrowCircleBg = isDark ? '#1E1E26' : '#F4F6FB';
  const arrowCircleColor = isDark ? '#CBD5E1' : '#334155';

  return (
    <section
      aria-label="Explore All Tools"
      style={{
        backgroundColor: sectionBg,
        padding: '1.25rem 0 3.25rem',
        position: 'relative'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          padding: '0 1.5rem'
        }}
      >
        {/* UNIFIED DASHBOARD CONTAINER */}
        <div
          className="pv-explore-all-container"
          style={{
            background: containerBg,
            borderRadius: '26px',
            border: `1.5px solid ${containerBorder}`,
            padding: '2rem 2rem 1.85rem',
            boxShadow: containerShadow,
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* HEADER ROW: Title & Subtitle (Left) + Live Search Input (Right) */}
          <div
            className="pv-explore-all-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1.15rem',
              marginBottom: '1.65rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(124, 58, 237, 0.25), rgba(79, 70, 229, 0.25))'
                    : 'linear-gradient(135deg, #EDE9FE 0%, #E0E7FF 100%)',
                  border: `1px solid ${isDark ? 'rgba(139, 92, 246, 0.35)' : '#DDD6FE'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Star size={20} fill="#7C3AED" color="#7C3AED" />
              </div>

              <div>
                <h2
                  style={{
                    fontFamily: "'Outfit', system-ui, -apple-system, sans-serif",
                    fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)',
                    fontWeight: 900,
                    color: headingColor,
                    margin: 0,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.15
                  }}
                >
                  Explore All Tools
                </h2>
                <p
                  style={{
                    margin: '0.2rem 0 0',
                    fontSize: '0.88rem',
                    color: subtitleColor,
                    fontWeight: 500
                  }}
                >
                  Search and access all student tools and resources in one place.
                </p>
              </div>
            </div>

            {/* Search Input Pill */}
            <div
              className="pv-explore-search-wrap"
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '370px'
              }}
            >
              <Search
                size={17}
                color={subtitleColor}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none'
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search tools and resources"
                placeholder="Search tools, resources..."
                style={{
                  width: '100%',
                  padding: '0.72rem 2.4rem 0.72rem 2.65rem',
                  borderRadius: '999px',
                  border: `1.5px solid ${containerBorder}`,
                  backgroundColor: searchBg,
                  color: headingColor,
                  fontSize: '0.86rem',
                  fontWeight: 500,
                  outline: 'none',
                  boxSizing: 'border-box',
                  boxShadow: isDark ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.03)',
                  transition: 'border-color 0.16s ease, box-shadow 0.16s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#4F46E5';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.12)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = containerBorder;
                  e.currentTarget.style.boxShadow = isDark ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.03)';
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: arrowCircleBg,
                    border: 'none',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: subtitleColor
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* 22-TOOL RESPONSIVE GRID OR EMPTY STATE */}
          {filteredTools.length === 0 ? (
            <div
              style={{
                padding: '3rem 1.5rem',
                textAlign: 'center',
                borderRadius: '18px',
                border: `1.5px dashed ${containerBorder}`,
                backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.8)',
                marginBottom: '1.25rem'
              }}
            >
              <Search size={32} color={subtitleColor} style={{ margin: '0 auto 0.65rem', opacity: 0.7 }} />
              <div style={{ fontSize: '1rem', fontWeight: 800, color: headingColor }}>
                No tools match "{searchQuery}"
              </div>
              <p style={{ margin: '0.35rem 0 1rem', fontSize: '0.84rem', color: subtitleColor }}>
                Try searching for Notes, PYQs, CGPA, Resume, Interview, PDF, or Scholarships.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  padding: '0.55rem 1.25rem',
                  borderRadius: '999px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                  color: '#FFFFFF',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div
              className="pv-all-22-tools-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: '0.9rem'
              }}
            >
              {filteredTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleOpenTool(tool)}
                    className="pv-tool-grid-card"
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      backgroundColor: cardBg,
                      border: `1.5px solid ${cardBorder}`,
                      borderRadius: '16px',
                      padding: '0.95rem 0.95rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      cursor: 'pointer',
                      minHeight: '78px',
                      boxSizing: 'border-box',
                      boxShadow: isDark
                        ? '0 2px 10px rgba(0, 0, 0, 0.25)'
                        : '0 2px 10px rgba(15, 23, 42, 0.03)',
                      transition: 'transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                      {/* Soft Pastel Icon Container */}
                      <div
                        className="pv-tool-card-icon"
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          backgroundColor: isDark ? tool.darkIconBg : tool.iconBg,
                          color: isDark ? tool.darkIconColor : tool.iconColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <Icon size={20} strokeWidth={2.2} />
                      </div>

                      {/* Tool Name + Short Description */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          className="pv-tool-card-title"
                          style={{
                            fontFamily: "'Outfit', system-ui, -apple-system, sans-serif",
                            fontSize: '0.88rem',
                            fontWeight: 800,
                            color: headingColor,
                            lineHeight: 1.25,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {tool.title}
                        </div>
                        <div
                          className="pv-tool-card-desc"
                          style={{
                            fontSize: '0.73rem',
                            color: subtitleColor,
                            marginTop: '0.18rem',
                            lineHeight: 1.3,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontWeight: 500
                          }}
                        >
                          {tool.desc}
                        </div>
                      </div>
                    </div>

                    {/* Small Circular Right Arrow */}
                    <span
                      className="pv-tool-card-arrow"
                      aria-hidden="true"
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: arrowCircleBg,
                        color: arrowCircleColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'transform 0.18s ease, background-color 0.18s ease, color 0.18s ease'
                      }}
                    >
                      <ArrowRight size={14} strokeWidth={2.4} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* BOTTOM CENTERED "VIEW ALL TOOLS" BUTTON WITH DIVIDER LINES */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              marginTop: '1.65rem'
            }}
          >
            <div
              style={{
                flex: 1,
                maxWidth: '220px',
                height: '1px',
                background: isDark
                  ? 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 100%)'
                  : 'linear-gradient(90deg, transparent 0%, #CBD5E1 100%)'
              }}
            />

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('more')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '999px',
                padding: '0.72rem 1.65rem',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(79, 70, 229, 0.28)',
                transition: 'transform 0.18s ease, box-shadow 0.18s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 10px 26px rgba(79, 70, 229, 0.36)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(79, 70, 229, 0.28)';
              }}
            >
              <span>View All Tools</span>
              <ArrowRight size={16} strokeWidth={2.5} />
            </button>

            <div
              style={{
                flex: 1,
                maxWidth: '220px',
                height: '1px',
                background: isDark
                  ? 'linear-gradient(90deg, rgba(255,255,255,0.14) 0%, transparent 100%)'
                  : 'linear-gradient(90deg, #CBD5E1 0%, transparent 100%)'
              }}
            />
          </div>
        </div>
      </div>

      <style>{`
        .pv-tool-grid-card:hover {
          transform: translateY(-2px);
          border-color: #6366F1 !important;
          box-shadow: ${isDark ? '0 10px 24px rgba(99, 102, 241, 0.2)' : '0 10px 24px rgba(79, 70, 229, 0.1)'} !important;
        }
        .pv-tool-grid-card:hover .pv-tool-card-arrow {
          background-color: #4F46E5 !important;
          color: #FFFFFF !important;
          transform: translateX(2px);
        }

        @media (max-width: 1120px) {
          .pv-all-22-tools-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          }
        }

        @media (max-width: 720px) {
          .pv-explore-all-container {
            padding: 1.25rem 1rem !important;
            border-radius: 20px !important;
          }
          .pv-explore-search-wrap {
            max-width: 100% !important;
          }
          .pv-all-22-tools-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.65rem !important;
          }
          .pv-tool-grid-card {
            padding: 0.72rem 0.65rem !important;
            min-height: 68px !important;
            gap: 0.45rem !important;
          }
          .pv-tool-card-icon {
            width: 34px !important;
            height: 34px !important;
            border-radius: 10px !important;
          }
          .pv-tool-card-title {
            font-size: 0.76rem !important;
          }
          .pv-tool-card-desc {
            font-size: 0.65rem !important;
          }
          .pv-tool-card-arrow {
            width: 22px !important;
            height: 22px !important;
          }
        }
      `}</style>
    </section>
  );
}
