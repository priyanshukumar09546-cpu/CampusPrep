import React from 'react';
import { ArrowLeft, Bell, Search, GraduationCap, Sparkles, SlidersHorizontal, Menu, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function MobileHeader({ activeTab, onNavigate, onOpenUpdates, onOpenSearch, selectedCourse = 'B.Tech' }) {
  const { isDark, toggleTheme } = useTheme();
  const isHome = activeTab === 'home' || activeTab === 'more' || activeTab === 'notes' || activeTab === 'pyqs' || activeTab === 'progress' || activeTab === 'profile' || activeTab === 'result-cgpa' || activeTab === 'pdf-maker' || activeTab === 'scholarships' || activeTab === 'internships-jobs' || activeTab === 'opportunity-detail' || activeTab === 'jobs' || activeTab === 'project-ideas' || activeTab === 'projects' || !activeTab;

  const getPageTitle = () => {
    switch (activeTab) {
      case 'prma-home': return 'PRMA Tech';
      case 'prma-internships-home': return 'PRMA Tech Internships';
      case 'prma-internships-domains': return 'Internship Domains';
      case 'prma-internships-apply': return 'Internship Application';
      case 'prma-internships-goodies': return 'Welcome Kit & Goodies';
      case 'prma-internships-review': return 'Application Status';
      case 'prma-internships-dashboard': return 'Intern Dashboard';
      case 'prma-services': return 'PRMA Tech Services';
      case 'prma-projects': return 'PRMA Tech Projects';
      case 'prma-about': return 'About PRMA Tech';
      case 'prma-admin': return 'PRMA Tech Admin';
      case 'prma-verify-offer': return 'Verify Offer Letter';
      case 'prma-submit': return 'Submit Internship Task';
      case 'notes': return `${selectedCourse || 'B.Tech'} Notes`;
      case 'pyqs': return `${selectedCourse || 'B.Tech'} PYQs`;
      case 'syllabus': return 'Syllabus';
      case 'quizzes': return 'Quizzes';
      case 'interview-pro':
      case 'interview-start':
      case 'interview-coding':
      case 'interview-technical':
      case 'interview-hr':
      case 'interview-report':
        return 'Interview Pro';
      case 'hoollow':
      case 'hoolow':
        return 'HOOLLOW AI Roadmap';
      case 'resume-maker': return 'LaTeX Resume Maker';
      case 'aistudy': return 'Ask Virus';
      case 'attendance-calculator': return 'Attendance Calculator';
      case 'timetable': return 'Timetable';
      case 'scholarships':
      case 'scholarship-detail':
        return 'Scholarships';
      case 'internships-jobs':
      case 'opportunity-detail':
        return 'Internships & Jobs';
      case 'project-ideas':
      case 'project-detail':
        return 'Project Ideas';
      case 'competitive-exams': return 'Competitive Exams';
      case 'important-links': return 'Important Links';
      case 'pdf-maker': return 'PDF Maker';
      case 'pdf-editor': return 'PDF Editor';
      case 'result-cgpa': return 'Result & SGPA';
      case 'more': return 'Tools & More';
      case 'login':
      case 'signin':
        return 'Sign In';
      case 'signup': return 'Create Account';
      default: return 'ProfessorVirus';
    }
  };

  const handleBack = () => {
    if (!onNavigate) {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = '/';
      }
      return;
    }
    if (activeTab === 'prma-internships-apply') {
      onNavigate('prma-internships-domains');
    } else if (
      activeTab === 'prma-internships-domains' ||
      activeTab === 'prma-internships-goodies' ||
      activeTab === 'prma-internships-review' ||
      activeTab === 'prma-internships-dashboard'
    ) {
      onNavigate('prma-internships-home');
    } else if (
      activeTab === 'prma-internships-home' ||
      activeTab === 'prma-services' ||
      activeTab === 'prma-projects' ||
      activeTab === 'prma-about'
    ) {
      onNavigate('prma-home');
    } else if (activeTab === 'prma-home') {
      onNavigate('home');
    } else {
      onNavigate('home');
    }
  };

  return (
    <header
      role="banner"
      className="pv-mobile-header"
      style={{
        position: 'sticky',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxWidth: '100vw',
        zIndex: 9997,
        backgroundColor: isDark ? 'rgba(5, 5, 5, 0.94)' : 'rgba(250, 247, 242, 0.96)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E8E2D5',
        padding: '0.6rem 1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '56px',
        boxSizing: 'border-box'
      }}
    >
      {isHome ? (
        <>
          {/* HOME BRANDING — Real ProfessorVirus Logo & Typography */}
          <div 
            onClick={() => onNavigate ? onNavigate('home') : (window.location.href = '/')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', minWidth: 0, flex: '1 1 auto', overflow: 'hidden' }}
          >
            <div 
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '2px solid #FFB800',
                backgroundColor: '#0B0B0B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(255, 184, 0, 0.35)',
                flexShrink: 0
              }}
            >
              <img 
                src="/assets/navbar_logo.png" 
                alt="ProfessorVirus Mascot" 
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/assets/navbar_logo.jpg';
                }}
              />
            </div>
            <div style={{ minWidth: 0, overflow: 'hidden' }}>
              <div 
                style={{
                  fontSize: '1rem',
                  fontWeight: 900,
                  lineHeight: 1.15,
                  letterSpacing: '0.01em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                  whiteSpace: 'nowrap'
                }}
              >
                <span style={{ color: isDark ? '#FFFFFF' : '#1F2421' }}>PROFESSOR</span>
                <span style={{ color: '#FFB800' }}>VIRUS</span>
              </div>
              <div 
                style={{
                  fontSize: '0.58rem',
                  color: isDark ? '#A1A1AA' : '#64748B',
                  fontWeight: 800,
                  letterSpacing: '0.02em',
                  textTransform: 'uppercase',
                  lineHeight: 1.1,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                NOTES • PYQ • TOOLS • ALL COURSES
              </div>
            </div>
          </div>

          {/* HOME RIGHT CONTROLS: Notification Bell with Red Badge Dot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            {/* Mobile Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D5CEBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFB800',
                cursor: 'pointer',
                boxShadow: isDark ? '0 2px 6px rgba(0, 0, 0, 0.4)' : '0 2px 6px rgba(0, 0, 0, 0.06)'
              }}
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              onClick={onOpenUpdates || (() => onNavigate('interview-pro'))}
              aria-label="Academic alerts and notifications"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D5CEBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFB800' : '#861820',
                cursor: 'pointer',
                position: 'relative',
                boxShadow: isDark ? '0 2px 6px rgba(0, 0, 0, 0.4)' : '0 2px 6px rgba(0, 0, 0, 0.06)'
              }}
            >
              <Bell size={18} strokeWidth={2.2} />
              <span 
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#DC2626',
                  border: isDark ? '1.5px solid #0B0B0B' : '1.5px solid #FFFFFF'
                }} 
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigate ? onNavigate('more') : (window.location.href = '/more')}
              aria-label="Navigation Menu"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'transparent',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFFFFF' : '#1F2421',
                cursor: 'pointer',
                padding: 0
              }}
            >
              <Menu size={22} strokeWidth={2.2} />
            </button>
          </div>
        </>
      ) : (
        <>
          {/* SUB-PAGE BACK BUTTON & TITLE */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D5CEBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFFFFF' : '#1F2421',
                cursor: 'pointer',
                boxShadow: isDark ? '0 1px 4px rgba(0, 0, 0, 0.4)' : '0 1px 4px rgba(0, 0, 0, 0.06)'
              }}
            >
              <ArrowLeft size={18} strokeWidth={2.3} />
            </button>
            <h1 
              style={{
                margin: 0,
                fontSize: '1.02rem',
                fontWeight: 800,
                color: isDark ? '#FFFFFF' : '#1F2421',
                letterSpacing: '-0.015em',
                lineHeight: 1.2
              }}
            >
              {getPageTitle()}
            </h1>
          </div>

          {/* SUB-PAGE RIGHT ACTIONS */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D5CEBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFB800',
                cursor: 'pointer'
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate ? onNavigate('notes') : (window.location.href = '/notes')}
              aria-label="Search study material"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D5CEBF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFB800' : '#861820',
                cursor: 'pointer'
              }}
            >
              <Search size={17} strokeWidth={2.2} />
            </button>
          </div>
        </>
      )}
    </header>
  );
}
