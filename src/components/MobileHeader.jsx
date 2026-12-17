import React from 'react';
import { ArrowLeft, Bell, Search, Menu, Download } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { openInstallModal } from '../utils/pwaManager';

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
        backgroundColor: isDark ? 'rgba(5, 5, 5, 0.94)' : 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E4E4E7',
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
                border: '1.5px solid #111111',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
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
                <span style={{ color: isDark ? '#FFFFFF' : '#09090B' }}>PROFESSOR</span>
                <span style={{ color: isDark ? '#A1A1AA' : '#52525B' }}>VIRUS</span>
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

          {/* HOME RIGHT CONTROLS: Download Pill, Notification Bell & Menu */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            {/* Mobile Download Button */}
            <button
              type="button"
              onClick={() => openInstallModal('mobile-header')}
              aria-label="Download App"
              style={{
                height: '34px',
                padding: '0 0.7rem',
                borderRadius: '999px',
                backgroundColor: '#111111',
                border: '1px solid #111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
                color: '#FFFFFF',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)'
              }}
            >
              <Download size={13} strokeWidth={2.4} />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onOpenUpdates || (() => onNavigate('interview-pro'))}
              aria-label="Academic alerts and notifications"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: isDark ? '#0B0B0B' : '#FFFFFF',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E4E4E7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFFFFF' : '#111111',
                cursor: 'pointer',
                position: 'relative',
                boxShadow: isDark ? '0 2px 6px rgba(0, 0, 0, 0.4)' : '0 2px 6px rgba(0, 0, 0, 0.05)'
              }}
            >
              <Bell size={17} strokeWidth={2.2} />
              <span 
                style={{
                  position: 'absolute',
                  top: '5px',
                  right: '5px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#111111',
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
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #D4D4D8',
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
              onClick={() => openInstallModal('mobile-subpage')}
              aria-label="Download App"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: '#111111',
                border: '1px solid #111111',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                cursor: 'pointer'
              }}
            >
              <Download size={15} strokeWidth={2.3} />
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
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E4E4E7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#FFFFFF' : '#111111',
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
