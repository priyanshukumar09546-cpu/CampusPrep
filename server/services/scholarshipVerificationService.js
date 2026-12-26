// ============================================================================
// PROFESSORVIRUS — SCHOLARSHIP VERIFICATION, NORMALIZATION & MATCHING ENGINE
// Pure domain utilities shared across public API, matching engine, and admin CMS
// ============================================================================

export const PREDEFINED_SCHOLARSHIP_CATEGORIES = [
  { name: 'All Scholarships', id: 'all', icon: 'GraduationCap' },
  { name: 'Government Scholarships', id: 'government-scholarships', icon: 'Landmark' },
  { name: 'Private Scholarships', id: 'private-scholarships', icon: 'Briefcase' },
  { name: 'Merit Based', id: 'merit-based', icon: 'Award' },
  { name: 'Need Based', id: 'need-based', icon: 'HandHeart' },
  { name: 'International Scholarships', id: 'international-scholarships', icon: 'Globe' },
  { name: 'State Scholarships', id: 'state-scholarships', icon: 'MapPin' },
  { name: 'Minority Scholarships', id: 'minority-scholarships', icon: 'Users' },
  { name: 'SC/ST/OBC Scholarships', id: 'sc-st-obc-scholarships', icon: 'ShieldCheck' },
  { name: 'Women Scholarships', id: 'women-scholarships', icon: 'HeartHandshake' },
  { name: 'PwD Scholarships', id: 'pwd-scholarships', icon: 'Accessibility' },
  { name: 'Research Scholarships', id: 'research-scholarships', icon: 'Microscope' },
  { name: 'Sports Scholarships', id: 'sports-scholarships', icon: 'Trophy' },
  { name: 'Other Scholarships', id: 'other-scholarships', icon: 'Sparkles' }
];

export const EDUCATION_LEVELS = ['10th', '12th', 'Diploma', 'Undergraduate', 'Postgraduate', 'PhD'];

export const COURSE_OPTIONS = [
  'B.Tech',
  'BCA',
  'BBA',
  'B.Sc',
  'BA',
  'B.Com',
  'B.Pharm',
  'MBBS',
  'MBA',
  'MCA',
  'M.Tech',
  'M.Sc',
  'PhD',
  'Other Courses'
];

export const BRANCH_OPTIONS = [
  'All Branches',
  'CSE',
  'IT',
  'ECE',
  'Mechanical',
  'Civil',
  'Electrical',
  'Biotechnology',
  'Pure Sciences',
  'Commerce & Management',
  'Medical & Pharmacy'
];

export const STATE_OPTIONS = [
  'All India',
  'Uttar Pradesh',
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'West Bengal',
  'Gujarat',
  'Rajasthan',
  'Madhya Pradesh',
  'Bihar',
  'Assam & North East',
  'Kerala',
  'Punjab',
  'Haryana',
  'International'
];

export const CATEGORY_OPTIONS = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'PwD'];

export const APPLICATION_TRACK_STATUSES = [
  'Interested',
  'Preparing Documents',
  'Applied',
  'Under Review',
  'Selected',
  'Rejected'
];

export const STANDARD_DOCUMENTS_CHECKLIST = [
  { key: 'aadhaar_card', name: 'Aadhaar Card', category: 'Identity', description: 'Valid Aadhaar linked with active mobile number and NPCI bank seeding.' },
  { key: 'income_certificate', name: 'Income Certificate', category: 'Financial', description: 'Latest family annual income certificate issued by Tehsildar / competent revenue authority.' },
  { key: 'caste_certificate', name: 'Caste Certificate', category: 'Category', description: 'Valid SC/ST/OBC/EWS category certificate issued by state authority (if applicable).' },
  { key: 'domicile_certificate', name: 'Domicile Certificate', category: 'Residency', description: 'State residence / domicile certificate required for state and regional schemes.' },
  { key: 'previous_marksheet', name: 'Previous Year Marksheet', category: 'Academic', description: 'Attested marksheet of last qualifying examination (10th / 12th / previous semester).' },
  { key: 'current_admission_proof', name: 'Current Admission Proof', category: 'Enrollment', description: 'College Bonafide certificate, ID card, or seat allotment letter for the current year.' },
  { key: 'fee_receipt', name: 'Fee Receipt', category: 'Financial', description: 'Official tuition & non-refundable fee receipt from current academic session.' },
  { key: 'bank_passbook', name: 'Bank Passbook', category: 'Banking', description: 'Front page copy showing student name, account number, IFSC, and Aadhaar-seeded status.' },
  { key: 'passport_photo', name: 'Passport-size Photograph', category: 'Identity', description: 'Recent high-resolution colour photograph on light background.' }
];

// Dedicated scholarship portal hosts where "/" IS the actual scholarship application portal
const DEDICATED_SCHOLARSHIP_PORTAL_HOSTS = [
  'scholarships.gov.in',
  'nsp.gov.in',
  'scholarship.up.gov.in',
  'online-inspire.gov.in',
  'ongcscholar.org',
  'santoorscholarships.com',
  'scholarships.reliancefoundation.org',
  'parivartanecss.com',
  'vidyasaarathi.co.in',
  'buddy4study.com',
  'mahadbt.maharashtra.gov.in',
  'ssp.postmatric.karnataka.gov.in'
];

const GENERIC_ROOT_PATHS = new Set(['', '/', '/en', '/in', '/en/india', '/home', '/index.html']);

export function slugifyText(str = '') {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isDedicatedScholarshipHostOrDeepPath(urlString) {
  if (!urlString || typeof urlString !== 'string') {
    return { validSyntax: false, isDedicated: false, isGenericHomepage: true };
  }
  try {
    const parsed = new URL(urlString.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { validSyntax: false, isDedicated: false, isGenericHomepage: true };
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const cleanPath = (parsed.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';

    const matchesDedicatedHost = DEDICATED_SCHOLARSHIP_PORTAL_HOSTS.some(
      (d) => host === d || host.endsWith('.' + d)
    );
    if (matchesDedicatedHost) {
      return { validSyntax: true, isDedicated: true, isGenericHomepage: false, host };
    }

    const isGeneric = GENERIC_ROOT_PATHS.has(cleanPath);
    return {
      validSyntax: true,
      isDedicated: !isGeneric,
      isGenericHomepage: isGeneric,
      host
    };
  } catch {
    return { validSyntax: false, isDedicated: false, isGenericHomepage: true };
  }
}

export async function verifyScholarshipUrl(targetUrl) {
  const checkedAt = new Date().toISOString();
  const pathCheck = isDedicatedScholarshipHostOrDeepPath(targetUrl);

  if (!targetUrl || !pathCheck.validSyntax) {
    return {
      reachable: false,
      statusCode: 0,
      isGenericHomepage: true,
      applicationLinkVerified: false,
      finalUrl: '',
      reason: 'No valid official application URL provided.',
      checkedAt
    };
  }

  let statusCode = 0;
  let reachable = false;
  let finalUrl = targetUrl;
  let networkError = '';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    let resp = await fetch(targetUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ProfessorVirusVerifier/2.0)' }
    }).catch(() => null);

    if (!resp || resp.status === 405 || resp.status === 403 || resp.status >= 400) {
      const controller2 = new AbortController();
      const timer2 = setTimeout(() => controller2.abort(), 7500);
      resp = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller2.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ProfessorVirusVerifier/2.0)' }
      }).catch((err) => {
        networkError = err?.message || 'Network timeout or blocked';
        return null;
      });
      clearTimeout(timer2);
    }
    clearTimeout(timer);

    if (resp) {
      statusCode = resp.status;
      finalUrl = resp.url || targetUrl;
      reachable = resp.status >= 200 && resp.status < 400;
    }
  } catch (err) {
    networkError = err?.message || 'Probe failed';
  }

  const finalCheck = isDedicatedScholarshipHostOrDeepPath(finalUrl);

  // Generic corporate homepages never pass automatic application link verification
  if (finalCheck.isGenericHomepage || pathCheck.isGenericHomepage) {
    return {
      reachable,
      statusCode,
      isGenericHomepage: true,
      applicationLinkVerified: false,
      finalUrl,
      reason: 'URL points to a generic homepage rather than a dedicated scholarship portal or scheme application page.',
      checkedAt
    };
  }

  if (statusCode === 404 || statusCode === 410 || statusCode >= 500) {
    return {
      reachable: false,
      statusCode,
      isGenericHomepage: false,
      applicationLinkVerified: false,
      finalUrl,
      reason: `Official portal returned HTTP ${statusCode} (page unavailable or expired).`,
      checkedAt
    };
  }

  if (reachable && finalCheck.isDedicated) {
    return {
      reachable: true,
      statusCode,
      isGenericHomepage: false,
      applicationLinkVerified: true,
      finalUrl,
      reason: `Verified HTTP ${statusCode} dedicated scholarship destination.`,
      checkedAt
    };
  }

  // Some Indian .gov.in portals drop automated bot connections (statusCode 0) or return 403 WAF
  const isOfficialGovDedicated =
    finalCheck.host &&
    (finalCheck.host.endsWith('.gov.in') || finalCheck.host.endsWith('.nic.in')) &&
    DEDICATED_SCHOLARSHIP_PORTAL_HOSTS.some((d) => finalCheck.host === d || finalCheck.host.endsWith('.' + d));

  return {
    reachable: false,
    statusCode,
    isGenericHomepage: false,
    applicationLinkVerified: Boolean(isOfficialGovDedicated),
    finalUrl,
    reason: isOfficialGovDedicated
      ? 'Official Government Portal domain verified (portal blocks automated headless bots).'
      : `Could not verify live destination (${networkError || `HTTP ${statusCode || 'Timeout'}`}). Requires admin confirmation.`,
    checkedAt
  };
}

export function parseAmountNumeric(amountStr = '') {
  if (typeof amountStr === 'number' && !Number.isNaN(amountStr)) return amountStr;
  const s = String(amountStr || '').toLowerCase();
  if (!s) return 0;

  if (s.includes('100% tuition') || s.includes('full tuition') || s.includes('full scholarship')) {
    return 1000000;
  }

  const nums = [];
  const regex = /(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|lakhs|crore|k)?/gi;
  let m;
  while ((m = regex.exec(s)) !== null) {
    let val = parseFloat(m[1].replace(/,/g, ''));
    if (Number.isNaN(val)) continue;
    const unit = (m[2] || '').toLowerCase();
    if (unit.startsWith('lac') || unit.startsWith('lakh')) val *= 100000;
    else if (unit === 'crore') val *= 10000000;
    else if (unit === 'k') val *= 1000;
    nums.push(val);
  }
  if (nums.length === 0) return 0;
  let maxVal = Math.max(...nums);
  if (s.includes('€') || s.includes('eur')) maxVal *= 90;
  else if (s.includes('$') || s.includes('usd')) maxVal *= 85;
  if (s.includes('/ month') || s.includes('/month') || s.includes('per month') || s.includes('p.m')) {
    maxVal *= 12;
  }
  return Math.round(maxVal);
}

export function parseIncomeNumeric(val) {
  if (typeof val === 'number' && !Number.isNaN(val) && val > 0) return val;
  const s = String(val || '').toLowerCase();
  if (!s || s.includes('no income') || s.includes('not specified') || s.includes('no limit')) return null;

  const match = s.match(/(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|lakhs|crore|k)?/i);
  if (!match) return null;
  let num = parseFloat(match[1].replace(/,/g, ''));
  if (Number.isNaN(num)) return null;
  const unit = (match[2] || '').toLowerCase();
  if (unit.startsWith('lac') || unit.startsWith('lakh')) num *= 100000;
  else if (unit === 'crore') num *= 10000000;
  else if (unit === 'k') num *= 1000;
  return Math.round(num);
}

export function parsePercentageRequirement(val) {
  if (typeof val === 'number' && !Number.isNaN(val) && val > 0) return val;
  const s = String(val || '').toLowerCase();
  if (!s || s.includes('not specified')) return null;
  // Look for explicit percentages like "60%" or "55 %"
  const pct = s.match(/(\d{2}(?:\.\d+)?)\s*%/);
  if (pct) return parseFloat(pct[1]);
  const cgpa = s.match(/(\d(?:\.\d+)?)\s*cgpa/i);
  if (cgpa) return Math.round(parseFloat(cgpa[1]) * 9.5 * 10) / 10;
  return null;
}

export function computeApplicationStatus(sch, now = new Date()) {
  const deadlineStr = String(sch?.deadline || '').toLowerCase();
  if (sch?.applicationStatus === 'upcoming') {
    if (!sch.applicationStartDate || new Date(sch.applicationStartDate).getTime() > now.getTime()) {
      return 'upcoming';
    }
  }
  if (
    sch?.applicationStartDate &&
    !Number.isNaN(new Date(sch.applicationStartDate).getTime()) &&
    new Date(sch.applicationStartDate).getTime() > now.getTime()
  ) {
    return 'upcoming';
  }
  if (
    sch?.applicationStatus === 'always_open' ||
    /rolling|always open|ongoing|year.?round|lab notification/i.test(deadlineStr)
  ) {
    return 'always_open';
  }
  if (sch?.status === 'expired' || sch?.applicationStatus === 'closed') {
    return 'closed';
  }
  if (sch?.deadlineDate) {
    const d = new Date(sch.deadlineDate);
    if (!Number.isNaN(d.getTime()) && d.getTime() < now.getTime() - 86400000) {
      return 'closed';
    }
  }
  return 'open';
}

export function computeDaysLeft(sch, now = new Date()) {
  const appStatus = computeApplicationStatus(sch, now);
  if (appStatus === 'always_open') return null;
  if (!sch?.deadlineDate) return null;
  const d = new Date(sch.deadlineDate);
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - now.getTime()) / 86400000);
}

export function inferEducationLevels(raw) {
  if (Array.isArray(raw.educationLevels) && raw.educationLevels.length > 0) {
    return raw.educationLevels;
  }
  const levels = new Set();
  const text = `${raw.title || ''} ${raw.description || ''} ${(raw.eligibleCourses || []).join(' ')} ${(raw.tags || []).join(' ')}`.toLowerCase();

  if (text.includes('10th') || text.includes('class 10') || text.includes('pre-matric')) levels.add('10th');
  if (text.includes('12th') || text.includes('class 12') || text.includes('post-matric') || text.includes('inter')) levels.add('12th');
  if (text.includes('diploma') || text.includes('polytechnic') || text.includes('iti')) levels.add('Diploma');
  if (text.includes('b.tech') || text.includes('b.e') || text.includes('bca') || text.includes('bba') || text.includes('b.sc') || text.includes('b.com') || text.includes('b.pharm') || text.includes('mbbs') || text.includes('undergraduate') || text.includes('ug')) {
    levels.add('Undergraduate');
  }
  if (text.includes('m.tech') || text.includes('mca') || text.includes('mba') || text.includes('m.sc') || text.includes('postgraduate') || text.includes('pg') || text.includes('master')) {
    levels.add('Postgraduate');
  }
  if (text.includes('phd') || text.includes('doctoral') || text.includes('jrf') || text.includes('research fellow')) {
    levels.add('PhD');
  }
  if (levels.size === 0) levels.add('Undergraduate');
  return Array.from(levels);
}

export function inferCategoriesArray(raw) {
  if (Array.isArray(raw.categories) && raw.categories.length > 0) return raw.categories;
  const ce = String(raw.categoryEligibility || '').toUpperCase();
  const cat = String(raw.category || '').toLowerCase();
  if (!ce || ce === 'ALL' || ce === 'ALL CATEGORIES') {
    if (cat.includes('minority')) return ['Minority'];
    if (cat.includes('pwd')) return ['PwD'];
    return ['General', 'OBC', 'SC', 'ST', 'EWS'];
  }
  const found = [];
  if (ce.includes('GENERAL')) found.push('General');
  if (ce.includes('OBC')) found.push('OBC');
  if (ce.includes('SC')) found.push('SC');
  if (ce.includes('ST')) found.push('ST');
  if (ce.includes('EWS')) found.push('EWS');
  if (ce.includes('MINORITY')) found.push('Minority');
  if (ce.includes('PWD') || ce.includes('DISABILITY')) found.push('PwD');
  return found.length > 0 ? found : ['General', 'OBC', 'SC', 'ST', 'EWS'];
}

export function normalizeScholarshipRecord(raw, now = new Date()) {
  if (!raw) return null;
  const s = typeof raw.toObject === 'function' ? raw.toObject() : { ...raw };

  const applicationStatus = computeApplicationStatus(s, now);
  const daysLeft = computeDaysLeft(s, now);
  const amountNumeric = s.amountNumeric || parseAmountNumeric(s.amount || s.scholarshipAmount);
  const incomeLimitNumeric =
    s.incomeLimitNumeric !== undefined ? s.incomeLimitNumeric : parseIncomeNumeric(s.incomeCriteria);
  const percentageRequirement =
    s.percentageRequirement !== undefined ? s.percentageRequirement : parsePercentageRequirement(s.academicCriteria);

  const educationLevels = inferEducationLevels(s);
  const categories = inferCategoriesArray(s);
  const courses = Array.isArray(s.courses) && s.courses.length > 0
    ? s.courses
    : (Array.isArray(s.eligibleCourses) && s.eligibleCourses.length > 0 ? s.eligibleCourses : ['All Courses']);
  const branches = Array.isArray(s.branches) && s.branches.length > 0
    ? s.branches
    : (Array.isArray(s.eligibleBranches) && s.eligibleBranches.length > 0 ? s.eligibleBranches : ['All Branches']);
  const states = Array.isArray(s.states) && s.states.length > 0
    ? s.states
    : [s.location || 'All India'];

  const meritBased = typeof s.meritBased === 'boolean'
    ? s.meritBased
    : /merit|percentile|cgpa|rank|topper|inspire|jrf/i.test(`${s.category} ${s.academicCriteria} ${s.eligibility} ${(s.tags || []).join(' ')}`);
  const needBased = typeof s.needBased === 'boolean'
    ? s.needBased
    : Boolean(incomeLimitNumeric || /need|income|ews|parivartan|economically/i.test(`${s.category} ${s.incomeCriteria} ${s.eligibility}`));

  const urlCheck = isDedicatedScholarshipHostOrDeepPath(s.applicationUrl);
  let applicationLinkVerified = s.applicationLinkVerified;
  if (typeof applicationLinkVerified !== 'boolean') {
    applicationLinkVerified =
      Boolean(s.applicationUrl) &&
      s.verificationStatus === 'verified' &&
      !urlCheck.isGenericHomepage &&
      (s.httpStatusCode === 200 || (urlCheck.host && (urlCheck.host.endsWith('.gov.in') || urlCheck.host.endsWith('.nic.in'))));
  }

  return {
    ...s,
    scholarship_name: s.scholarship_name || s.title,
    provider: s.provider || s.providerName,
    official_website: s.official_website || s.officialWebsite || '',
    application_url: applicationLinkVerified ? (s.application_url || s.applicationUrl || '') : '',
    applicationUrl: applicationLinkVerified ? (s.applicationUrl || '') : '',
    rawApplicationUrl: s.applicationUrl || '',
    applicationLinkVerified,
    source_url: s.source_url || s.sourceUrl || '',
    last_verified_at: s.last_verified_at || s.lastVerifiedAt || null,
    educationLevels,
    education_level: educationLevels,
    courses,
    eligibleCourses: courses,
    branches,
    eligibleBranches: branches,
    states,
    categories,
    incomeLimitNumeric,
    income_limit: incomeLimitNumeric,
    percentageRequirement,
    percentage_requirement: percentageRequirement,
    meritBased,
    needBased,
    amountNumeric,
    applicationStatus,
    daysLeft,
    isClosingSoon: applicationStatus === 'open' && daysLeft !== null && daysLeft >= 0 && daysLeft <= 21,
    required_documents: s.required_documents || s.documentsRequired || [],
    documentsRequired: s.documentsRequired || s.required_documents || [],
    importantDates: s.importantDates || {
      applicationStart: s.applicationStartDate || 'Annual Cycle',
      deadline: s.deadline || 'Check Official Portal',
      verificationNote: applicationLinkVerified ? 'Official link verified' : 'Official application link not verified'
    },
    faqs: Array.isArray(s.faqs) ? s.faqs : []
  };
}

/**
 * Deterministic Student Profile -> Scholarship Eligibility Matcher
 * Returns: matchStatus ('eligible' | 'potentially_eligible' | 'not_eligible' | 'missing_info'),
 *          matchScore (0-100), passedRules, failedRules, missingFields
 */
export function matchStudentToScholarship(rawProfile, rawScholarship) {
  const s = normalizeScholarshipRecord(rawScholarship);
  const p = rawProfile || {};

  const passedRules = [];
  const failedRules = [];
  const missingFields = [];

  // Helper for numeric percentage on profile (percentage takes priority, or CGPA * 9.5)
  const studentPct =
    p.academicPercentage !== undefined && p.academicPercentage !== null && p.academicPercentage !== ''
      ? Number(p.academicPercentage)
      : (p.cgpa !== undefined && p.cgpa !== null && p.cgpa !== '' ? Number(p.cgpa) * 9.5 : null);

  // 1. Education Level check
  const reqLevels = (s.educationLevels || []).map((x) => String(x).toLowerCase());
  if (reqLevels.length > 0) {
    if (!p.educationLevel) {
      missingFields.push({ field: 'educationLevel', label: 'Education Level', reason: `Required: ${s.educationLevels.join(' / ')}` });
    } else {
      const stuLvl = String(p.educationLevel).toLowerCase();
      const matched = reqLevels.some((l) => l === stuLvl || (stuLvl === 'undergraduate' && l.includes('12th') && s.courses.some((c) => c.toLowerCase().includes('b.tech'))));
      if (matched || reqLevels.some((l) => l.includes(stuLvl) || stuLvl.includes(l))) {
        passedRules.push({ field: 'educationLevel', label: 'Education Level', reason: `${p.educationLevel} matches (${s.educationLevels.join(', ')})` });
      } else {
        failedRules.push({ field: 'educationLevel', label: 'Education Level', reason: `Requires ${s.educationLevels.join(' or ')}, your profile is ${p.educationLevel}` });
      }
    }
  }

  // 2. Course check
  const reqCourses = (s.courses || []).map((x) => String(x).toLowerCase());
  const allowsAllCourses = reqCourses.length === 0 || reqCourses.some((c) => c.includes('all') || c.includes('other'));
  if (!allowsAllCourses) {
    if (!p.course) {
      missingFields.push({ field: 'course', label: 'Course', reason: `Required course: ${s.courses.join(', ')}` });
    } else {
      const stuCourse = String(p.course).toLowerCase();
      const matched = reqCourses.some((c) => c.includes(stuCourse) || stuCourse.includes(c));
      if (matched) {
        passedRules.push({ field: 'course', label: 'Course', reason: `${p.course} is eligible` });
      } else {
        failedRules.push({ field: 'course', label: 'Course', reason: `For ${s.courses.join(', ')}, your profile lists ${p.course}` });
      }
    }
  } else {
    passedRules.push({ field: 'course', label: 'Course', reason: 'Open across eligible degree programmes' });
  }

  // 3. State / Domicile check
  const reqStates = (s.states || []).map((x) => String(x).toLowerCase());
  const isAllIndia = reqStates.length === 0 || reqStates.some((st) => st.includes('all india') || st.includes('international'));
  if (!isAllIndia) {
    if (!p.state) {
      missingFields.push({ field: 'state', label: 'State / Domicile', reason: `Restricted to: ${s.states.join(', ')}` });
    } else {
      const stuState = String(p.state).toLowerCase();
      const matched = reqStates.some((st) => st.includes(stuState) || stuState.includes(st));
      if (matched) {
        passedRules.push({ field: 'state', label: 'State / Domicile', reason: `${p.state} matches regional domicile rule` });
      } else {
        failedRules.push({ field: 'state', label: 'State / Domicile', reason: `Restricted to ${s.states.join(', ')}, profile state is ${p.state}` });
      }
    }
  } else {
    passedRules.push({ field: 'state', label: 'State Scope', reason: s.location || 'All India eligible' });
  }

  // 4. Gender check
  const reqGender = String(s.genderEligibility || 'All').toLowerCase();
  if (reqGender !== 'all' && reqGender !== 'any') {
    if (!p.gender) {
      missingFields.push({ field: 'gender', label: 'Gender', reason: `Scheme is exclusively for ${s.genderEligibility} applicants` });
    } else if (String(p.gender).toLowerCase() === reqGender) {
      passedRules.push({ field: 'gender', label: 'Gender', reason: `${s.genderEligibility}-exclusive scheme matches your profile` });
    } else {
      failedRules.push({ field: 'gender', label: 'Gender', reason: `Exclusively for ${s.genderEligibility} candidates` });
    }
  }

  // 5. Category & Disability check
  const reqCats = (s.categories || []).map((x) => String(x).toLowerCase());
  const isAllCats = reqCats.length === 0 || (reqCats.includes('general') && reqCats.includes('obc') && reqCats.includes('sc') && reqCats.includes('st'));
  const isPwdScheme = reqCats.includes('pwd') || String(s.category || '').toLowerCase().includes('pwd') || String(s.categoryEligibility || '').toLowerCase().includes('pwd');

  if (isPwdScheme) {
    if (p.disabilityStatus === undefined || p.disabilityStatus === null || p.disabilityStatus === '') {
      missingFields.push({ field: 'disabilityStatus', label: 'Disability (PwD) Status', reason: 'Required to evaluate Specially-Abled (PwD) eligibility (>=40%)' });
    } else if (p.disabilityStatus === true || p.disabilityStatus === 'Yes' || p.disabilityStatus === 'yes') {
      passedRules.push({ field: 'disabilityStatus', label: 'Disability Status', reason: 'Matches PwD eligibility criteria' });
    } else {
      failedRules.push({ field: 'disabilityStatus', label: 'Disability Status', reason: 'Scheme requires valid PwD disability certification (>=40%)' });
    }
  } else if (!isAllCats) {
    if (!p.category) {
      missingFields.push({ field: 'category', label: 'Social Category', reason: `Scheme reserved for ${s.categories.join(', ')}` });
    } else {
      const stuCat = String(p.category).toLowerCase();
      if (reqCats.includes(stuCat)) {
        passedRules.push({ field: 'category', label: 'Category', reason: `${p.category} category is eligible` });
      } else {
        failedRules.push({ field: 'category', label: 'Category', reason: `Reserved for ${s.categories.join(', ')}, your profile is ${p.category}` });
      }
    }
  }

  // 6. Family Annual Income limit
  if (s.incomeLimitNumeric && s.incomeLimitNumeric > 0) {
    if (p.annualIncome === undefined || p.annualIncome === null || p.annualIncome === '') {
      missingFields.push({ field: 'annualIncome', label: 'Family Annual Income', reason: `Income limit: <= ₹${s.incomeLimitNumeric.toLocaleString('en-IN')}/year` });
    } else {
      const stuIncome = Number(p.annualIncome);
      if (!Number.isNaN(stuIncome) && stuIncome <= s.incomeLimitNumeric) {
        passedRules.push({ field: 'annualIncome', label: 'Annual Income', reason: `₹${stuIncome.toLocaleString('en-IN')} is within ₹${s.incomeLimitNumeric.toLocaleString('en-IN')} limit` });
      } else {
        failedRules.push({ field: 'annualIncome', label: 'Annual Income', reason: `Family income ₹${stuIncome.toLocaleString('en-IN')} exceeds ₹${s.incomeLimitNumeric.toLocaleString('en-IN')} cap` });
      }
    }
  }

  // 7. Academic Percentage / CGPA threshold
  if (s.percentageRequirement && s.percentageRequirement > 0) {
    if (studentPct === null || Number.isNaN(studentPct)) {
      missingFields.push({ field: 'academicPercentage', label: 'Academic % / CGPA', reason: `Minimum ${s.percentageRequirement}% required` });
    } else if (studentPct >= s.percentageRequirement) {
      passedRules.push({ field: 'academicPercentage', label: 'Academic Score', reason: `${studentPct.toFixed(1)}% meets >=${s.percentageRequirement}% requirement` });
    } else {
      failedRules.push({ field: 'academicPercentage', label: 'Academic Score', reason: `${studentPct.toFixed(1)}% is below ${s.percentageRequirement}% requirement` });
    }
  }

  // Compute matchStatus & transparent percentage score
  const totalEvaluated = passedRules.length + failedRules.length + missingFields.length;
  let matchStatus = 'eligible';
  if (failedRules.length > 0) {
    matchStatus = 'not_eligible';
  } else if (missingFields.length > 0) {
    matchStatus = missingFields.length >= 3 ? 'missing_info' : 'potentially_eligible';
  }

  let matchScore = 0;
  if (totalEvaluated > 0) {
    const rawRatio = (passedRules.length + (missingFields.length * 0.35)) / totalEvaluated;
    matchScore = Math.round(rawRatio * 100);
  }
  if (failedRules.length > 0) {
    matchScore = Math.min(matchScore, Math.max(10, Math.round((passedRules.length / Math.max(1, totalEvaluated)) * 65)));
  }

  const explanation =
    matchStatus === 'eligible'
      ? `All ${passedRules.length} verified eligibility rules match your student profile.`
      : matchStatus === 'potentially_eligible'
      ? `No disqualifying criteria found, but ${missingFields.length} profile detail(s) are needed to confirm eligibility.`
      : matchStatus === 'missing_info'
      ? `Complete ${missingFields.length} missing profile fields (${missingFields.map((m) => m.label).join(', ')}) before checking eligibility.`
      : `Not eligible based on ${failedRules.length} criterion: ${failedRules[0]?.reason}`;

  return {
    scholarshipId: s.id,
    slug: s.slug,
    matchStatus,
    matchScore,
    passedRules,
    failedRules,
    missingFields,
    explanation
  };
}
