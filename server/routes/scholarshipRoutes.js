// ============================================================================
// PROFESSORVIRUS — BUDDY4STUDY-GRADE SCHOLARSHIP API ROUTER
// Public discovery, faceted search, autocomplete, matching engine,
// student profile/dashboard/checklist/notifications, reporting & Admin CMS
// ============================================================================

import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import nodemailer from 'nodemailer';
import {
  PREDEFINED_SCHOLARSHIP_CATEGORIES,
  EDUCATION_LEVELS,
  COURSE_OPTIONS,
  BRANCH_OPTIONS,
  STATE_OPTIONS,
  CATEGORY_OPTIONS,
  APPLICATION_TRACK_STATUSES,
  STANDARD_DOCUMENTS_CHECKLIST,
  slugifyText,
  verifyScholarshipUrl,
  isDedicatedScholarshipHostOrDeepPath,
  normalizeScholarshipRecord,
  matchStudentToScholarship,
  parseAmountNumeric,
  parseIncomeNumeric,
  parsePercentageRequirement
} from '../services/scholarshipVerificationService.js';

export default function createScholarshipRouter(deps) {
  const {
    ScholarshipModel,
    ScholarshipBookmarkModel,
    ScholarshipApplicationModel,
    ScholarshipProfileModel,
    ScholarshipChecklistModel,
    ScholarshipReportModel,
    ScholarshipNotificationModel,
    getScholarshipsList,
    setScholarshipsList,
    saveScholarshipsToDisk,
    getBookmarksList,
    saveBookmarksToDisk,
    getApplicationsList,
    saveApplicationsToDisk,
    isDbConnected,
    verifyUserToken,
    optionalUserToken,
    verifyAdminToken,
    logSystemActivity,
    dataDir,
    uploadsDir
  } = deps;

  const router = express.Router();

  // Disk fallback files for new collections when MongoDB is unavailable in local dev
  const PROFILES_FILE = path.join(dataDir, 'scholarship_profiles.json');
  const CHECKLISTS_FILE = path.join(dataDir, 'scholarship_checklists.json');
  const REPORTS_FILE = path.join(dataDir, 'scholarship_reports.json');
  const NOTIFICATIONS_FILE = path.join(dataDir, 'scholarship_notifications.json');
  const RECENTLY_VIEWED_FILE = path.join(dataDir, 'scholarship_recently_viewed.json');

  const readJsonArray = (filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {}
    return [];
  };

  const writeJsonArray = (filePath, arr) => {
    try {
      fs.writeFileSync(filePath, JSON.stringify(arr, null, 2), 'utf-8');
    } catch {}
  };

  // Safe image upload config for provider logos (Admin only)
  const logoDir = path.join(uploadsDir, 'scholarships');
  try {
    if (!fs.existsSync(logoDir)) fs.mkdirSync(logoDir, { recursive: true });
  } catch {}

  const logoStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, logoDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext) ? ext : '.png';
      cb(null, `provider-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
    }
  });

  const uploadLogo = multer({
    storage: logoStorage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
      if (allowed.includes(file.mimetype)) cb(null, true);
      else cb(new Error('Only PNG, JPG, WEBP, or SVG logos up to 2MB are allowed.'));
    }
  });

  const getActorUserId = (req) => {
    if (req.user?.userId || req.user?.id) return String(req.user.userId || req.user.id);
    const guestId = req.headers['x-guest-id'] || req.query?.guestId;
    if (guestId && typeof guestId === 'string' && guestId.trim().length > 2) {
      return `guest_${guestId.trim().slice(0, 64)}`;
    }
    return `guest_${String(req.ip || 'anon').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  };

  async function loadAllScholarships({ includeUnpublished = false } = {}) {
    let raw = [];
    if (isDbConnected()) {
      const query = includeUnpublished ? {} : { status: 'published', verified: true };
      raw = await ScholarshipModel.find(query).sort({ createdAt: -1 }).lean();
    } else {
      const all = getScholarshipsList();
      raw = includeUnpublished ? [...all] : all.filter((s) => s.status === 'published' && s.verified);
    }
    const now = new Date();
    return raw.map((r) => normalizeScholarshipRecord(r, now)).filter(Boolean);
  }

  async function loadStudentProfile(userId) {
    if (!userId) return null;
    if (isDbConnected() && ScholarshipProfileModel) {
      return await ScholarshipProfileModel.findOne({ userId }).lean();
    }
    return readJsonArray(PROFILES_FILE).find((p) => p.userId === userId) || null;
  }

  async function saveStudentProfile(userId, payload) {
    const clean = {
      userId,
      name: String(payload.name || '').trim().slice(0, 120),
      dob: String(payload.dob || '').trim().slice(0, 30),
      gender: String(payload.gender || '').trim().slice(0, 30),
      state: String(payload.state || '').trim().slice(0, 80),
      educationLevel: String(payload.educationLevel || '').trim().slice(0, 40),
      collegeName: String(payload.collegeName || '').trim().slice(0, 160),
      course: String(payload.course || '').trim().slice(0, 80),
      branch: String(payload.branch || '').trim().slice(0, 80),
      academicYear: String(payload.academicYear || '').trim().slice(0, 40),
      academicPercentage:
        payload.academicPercentage !== '' && payload.academicPercentage !== undefined && payload.academicPercentage !== null
          ? Number(payload.academicPercentage)
          : null,
      cgpa:
        payload.cgpa !== '' && payload.cgpa !== undefined && payload.cgpa !== null
          ? Number(payload.cgpa)
          : null,
      annualIncome:
        payload.annualIncome !== '' && payload.annualIncome !== undefined && payload.annualIncome !== null
          ? Number(payload.annualIncome)
          : null,
      category: String(payload.category || '').trim().slice(0, 40),
      disabilityStatus: Boolean(payload.disabilityStatus === true || payload.disabilityStatus === 'Yes' || payload.disabilityStatus === 'true'),
      otherDetails: String(payload.otherDetails || '').trim().slice(0, 600),
      emailAlertsEnabled: payload.emailAlertsEnabled !== false,
      updatedAt: new Date().toISOString()
    };

    if (isDbConnected() && ScholarshipProfileModel) {
      return await ScholarshipProfileModel.findOneAndUpdate(
        { userId },
        { $set: clean },
        { upsert: true, new: true }
      ).lean();
    }
    const list = readJsonArray(PROFILES_FILE);
    const idx = list.findIndex((p) => p.userId === userId);
    if (idx !== -1) list[idx] = { ...list[idx], ...clean };
    else list.push({ ...clean, createdAt: new Date().toISOString() });
    writeJsonArray(PROFILES_FILE, list);
    return clean;
  }

  async function loadUserChecklist(userId) {
    let record = null;
    if (isDbConnected() && ScholarshipChecklistModel) {
      record = await ScholarshipChecklistModel.findOne({ userId }).lean();
    } else {
      record = readJsonArray(CHECKLISTS_FILE).find((c) => c.userId === userId) || null;
    }

    if (!record) {
      return {
        userId,
        documents: STANDARD_DOCUMENTS_CHECKLIST.map((d) => ({
          ...d,
          ready: false,
          custom: false,
          updatedAt: null
        }))
      };
    }

    // Merge standard documents cleanly if missing any standard item
    const existingMap = new Map((record.documents || []).map((d) => [d.key || d.name.toLowerCase(), d]));
    const merged = STANDARD_DOCUMENTS_CHECKLIST.map((std) => {
      const hit = existingMap.get(std.key) || existingMap.get(std.name.toLowerCase());
      return hit ? { ...std, ...hit } : { ...std, ready: false, custom: false, updatedAt: null };
    });
    (record.documents || []).forEach((doc) => {
      if (doc.custom || (!STANDARD_DOCUMENTS_CHECKLIST.some((s) => s.key === doc.key || s.name.toLowerCase() === String(doc.name).toLowerCase()))) {
        merged.push(doc);
      }
    });
    return { userId, documents: merged, updatedAt: record.updatedAt };
  }

  async function saveUserChecklist(userId, documents) {
    const cleanDocs = (Array.isArray(documents) ? documents : []).map((d) => ({
      key: String(d.key || slugifyText(d.name)).slice(0, 80),
      name: String(d.name || 'Document').trim().slice(0, 140),
      category: String(d.category || 'Scholarship Specific').slice(0, 50),
      description: String(d.description || '').slice(0, 300),
      ready: Boolean(d.ready),
      custom: Boolean(d.custom),
      scholarshipTitle: String(d.scholarshipTitle || '').slice(0, 140),
      updatedAt: d.ready ? (d.updatedAt || new Date().toISOString()) : null
    }));

    if (isDbConnected() && ScholarshipChecklistModel) {
      return await ScholarshipChecklistModel.findOneAndUpdate(
        { userId },
        { $set: { userId, documents: cleanDocs, updatedAt: new Date() } },
        { upsert: true, new: true }
      ).lean();
    }
    const list = readJsonArray(CHECKLISTS_FILE);
    const idx = list.findIndex((c) => c.userId === userId);
    const rec = { userId, documents: cleanDocs, updatedAt: new Date().toISOString() };
    if (idx !== -1) list[idx] = rec;
    else list.push(rec);
    writeJsonArray(CHECKLISTS_FILE, list);
    return rec;
  }

  async function addNotification({ userId, type, title, message, scholarshipId = '', scholarshipSlug = '', sendEmail = false, userEmail = '' }) {
    if (!userId) return null;
    const item = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      type, // 'deadline_reminder' | 'new_match' | 'saved_alert' | 'status_update'
      title,
      message,
      scholarshipId,
      scholarshipSlug,
      read: false,
      createdAt: new Date().toISOString()
    };

    if (isDbConnected() && ScholarshipNotificationModel) {
      await ScholarshipNotificationModel.create(item);
    } else {
      const list = readJsonArray(NOTIFICATIONS_FILE);
      list.unshift(item);
      writeJsonArray(NOTIFICATIONS_FILE, list.slice(0, 500));
    }

    // Optional email delivery using existing ProfessorVirus SMTP infrastructure
    if (sendEmail && userEmail && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || `"ProfessorVirus Scholarships" <${process.env.SMTP_USER}>`,
          to: userEmail,
          subject: `[ProfessorVirus] ${title}`,
          text: `${message}\n\nCheck your Scholarship Dashboard at https://professorvirus.site/scholarships`
        });
      } catch (e) {
        console.warn('[SCHOLARSHIP EMAIL] Skipped SMTP dispatch:', e.message);
      }
    }
    return item;
  }

  async function syncStudentSmartNotifications(userId, userEmail = '') {
    const all = await loadAllScholarships();
    const profile = await loadStudentProfile(userId);

    let bookmarkedIds = [];
    let trackedApps = [];
    if (isDbConnected()) {
      const bms = await ScholarshipBookmarkModel.find({ userId }).select('scholarshipId').lean();
      bookmarkedIds = bms.map((b) => b.scholarshipId);
      trackedApps = await ScholarshipApplicationModel.find({ userId }).lean();
    } else {
      bookmarkedIds = getBookmarksList().filter((b) => b.userId === userId).map((b) => b.scholarshipId);
      trackedApps = getApplicationsList().filter((a) => a.userId === userId);
    }

    let existing = [];
    if (isDbConnected() && ScholarshipNotificationModel) {
      existing = await ScholarshipNotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();
    } else {
      existing = readJsonArray(NOTIFICATIONS_FILE).filter((n) => n.userId === userId);
    }

    const existingKeys = new Set(existing.map((n) => `${n.type}:${n.scholarshipId}`));

    // 1. Saved & tracked deadline alerts (<= 21 days remaining)
    const watchedIds = new Set([
      ...bookmarkedIds,
      ...trackedApps.filter((a) => ['Interested', 'Preparing Documents', 'Saved'].includes(a.status)).map((a) => a.scholarshipId)
    ]);

    for (const sch of all) {
      if (watchedIds.has(sch.id) && sch.applicationStatus === 'open' && sch.daysLeft !== null && sch.daysLeft >= 0 && sch.daysLeft <= 21) {
        const key = `saved_alert:${sch.id}`;
        if (!existingKeys.has(key)) {
          const created = await addNotification({
            userId,
            type: 'saved_alert',
            title: `Closing in ${sch.daysLeft} day${sch.daysLeft === 1 ? '' : 's'}: ${sch.title}`,
            message: `Deadline is ${sch.deadline}. Complete your checklist and submit via the official portal before closing.`,
            scholarshipId: sch.id,
            scholarshipSlug: sch.slug,
            sendEmail: Boolean(profile?.emailAlertsEnabled),
            userEmail
          });
          if (created) existing.unshift(created);
          existingKeys.add(key);
        }
      }

      // 2. Newly matching scholarships for saved profiles
      if (profile && sch.applicationStatus !== 'closed') {
        const match = matchStudentToScholarship(profile, sch);
        if (match.matchStatus === 'eligible') {
          const key = `new_match:${sch.id}`;
          if (!existingKeys.has(key)) {
            const created = await addNotification({
              userId,
              type: 'new_match',
              title: `100% Profile Match: ${sch.title}`,
              message: `${sch.amount} • Deadline: ${sch.deadline}. Matches all checked eligibility criteria in your student profile.`,
              scholarshipId: sch.id,
              scholarshipSlug: sch.slug
            });
            if (created) existing.unshift(created);
            existingKeys.add(key);
          }
        }
      }
    }

    return existing.slice(0, 40);
  }

  function applyScholarshipFilters(pool, query) {
    const {
      search = '',
      category = 'all',
      educationLevel = 'all',
      course = 'all',
      branch = 'all',
      type = 'all',
      eligibleYear = 'all',
      location = 'all',
      state = 'all',
      gender = 'all',
      categoryEligibility = 'all',
      incomeMax = '',
      minPercentage = '',
      meritBased = '',
      needBased = '',
      amountMin = '',
      applicationStatus = 'active', // 'active' (open + always_open + upcoming), 'open', 'upcoming', 'always_open', 'closed', 'all'
      deadlineFilter = 'all', // 'all' | 'closing_soon' | '7d' | '30d'
      showExpired = 'false',
      verifiedLinkOnly = 'false'
    } = query;

    let filtered = [...pool];

    // Status filter
    const effectiveStatus = showExpired === 'true' && applicationStatus === 'active' ? 'all' : applicationStatus;
    if (effectiveStatus === 'active') {
      filtered = filtered.filter((s) => s.applicationStatus !== 'closed');
    } else if (['open', 'upcoming', 'always_open', 'closed'].includes(effectiveStatus)) {
      filtered = filtered.filter((s) => s.applicationStatus === effectiveStatus);
    }

    if (verifiedLinkOnly === 'true') {
      filtered = filtered.filter((s) => s.applicationLinkVerified === true);
    }

    // Deadline window filter
    if (deadlineFilter === 'closing_soon' || deadlineFilter === '21d') {
      filtered = filtered.filter((s) => s.applicationStatus === 'open' && s.daysLeft !== null && s.daysLeft >= 0 && s.daysLeft <= 21);
    } else if (deadlineFilter === '7d') {
      filtered = filtered.filter((s) => s.applicationStatus === 'open' && s.daysLeft !== null && s.daysLeft >= 0 && s.daysLeft <= 7);
    } else if (deadlineFilter === '30d') {
      filtered = filtered.filter((s) => s.applicationStatus === 'open' && s.daysLeft !== null && s.daysLeft >= 0 && s.daysLeft <= 30);
    }

    // Keyword Search across name, provider, course, state, category, description
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((s) =>
        (s.title || '').toLowerCase().includes(q) ||
        (s.providerName || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q) ||
        (s.states || []).some((st) => st.toLowerCase().includes(q)) ||
        (s.courses || []).some((c) => c.toLowerCase().includes(q)) ||
        (s.categories || []).some((c) => c.toLowerCase().includes(q)) ||
        (s.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    // Primary Category bucket
    if (category && category !== 'all') {
      const catQ = category.toLowerCase();
      filtered = filtered.filter((item) => {
        const itemCat = (item.category || '').toLowerCase();
        const itemCatSlug = (item.categorySlug || '').toLowerCase();
        if (itemCat === catQ || itemCatSlug === catQ) return true;
        if (catQ === 'merit-based' || catQ === 'merit based') return item.meritBased || itemCat.includes('merit');
        if (catQ === 'need-based' || catQ === 'need based') return item.needBased || itemCat.includes('need');
        if (catQ.includes('women')) return itemCat.includes('women') || item.genderEligibility === 'Female';
        if (catQ.includes('pwd')) return itemCat.includes('pwd') || item.categories.includes('PwD');
        if (catQ.includes('research')) return itemCat.includes('research') || item.educationLevels.includes('PhD');
        if (catQ.includes('state')) return itemCat.includes('state') || !item.states.includes('All India');
        if (catQ.includes('minority')) return itemCat.includes('minority') || item.categories.includes('Minority');
        if (catQ.includes('sc-st-obc') || catQ.includes('sc/st')) {
          return itemCat.includes('sc') || item.categories.some((c) => ['SC', 'ST', 'OBC', 'EWS'].includes(c));
        }
        return Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(catQ.replace('-scholarships', '').replace(' scholarships', '')));
      });
    }

    // Education Level
    if (educationLevel && educationLevel !== 'all') {
      const elQ = educationLevel.toLowerCase();
      filtered = filtered.filter((s) =>
        (s.educationLevels || []).some((lvl) => lvl.toLowerCase() === elQ || lvl.toLowerCase().includes(elQ))
      );
    }

    // Course filter
    if (course && course !== 'all') {
      const cQ = course.toLowerCase();
      filtered = filtered.filter((item) => {
        const norm = (item.courses || []).map((c) => c.toLowerCase());
        if (norm.includes('all courses') || norm.includes('all degrees') || norm.includes('all streams')) return true;
        if (cQ === 'other courses') {
          return norm.some((c) => c.includes('other') || c.includes('science') || c.includes('b.sc') || c.includes('mbbs'));
        }
        return norm.some((c) => c.includes(cQ) || cQ.includes(c));
      });
    }

    // Branch filter
    if (branch && branch !== 'all' && branch !== 'All Branches') {
      const bQ = branch.toLowerCase();
      filtered = filtered.filter((item) => {
        const norm = (item.branches || []).map((b) => b.toLowerCase());
        return norm.includes('all branches') || norm.includes('all') || norm.some((b) => b.includes(bQ));
      });
    }

    // Provider Type (Government / Private / International)
    if (type && type !== 'all') {
      filtered = filtered.filter((item) => (item.type || '').toLowerCase() === type.toLowerCase());
    }

    // Eligible Year
    if (eligibleYear && eligibleYear !== 'all') {
      filtered = filtered.filter((item) => {
        const years = item.eligibleYears || [];
        return years.length === 0 || years.some((y) => y.toLowerCase().includes('all') || y.toLowerCase().includes(eligibleYear.toLowerCase()));
      });
    }

    // State / Location
    const stateFilter = state && state !== 'all' ? state : location;
    if (stateFilter && stateFilter !== 'all') {
      const sQ = stateFilter.toLowerCase();
      filtered = filtered.filter((item) => {
        const itemLoc = (item.location || '').toLowerCase();
        const itemStates = (item.states || []).map((x) => x.toLowerCase());
        if (sQ === 'all india') return itemLoc.includes('all india') || itemStates.includes('all india');
        return itemLoc.includes(sQ) || itemStates.some((st) => st.includes(sQ) || st === 'all india');
      });
    }

    // Gender
    if (gender && gender !== 'all') {
      const gQ = gender.toLowerCase();
      filtered = filtered.filter((item) => {
        const itemG = (item.genderEligibility || 'All').toLowerCase();
        return itemG === 'all' || itemG === gQ;
      });
    }

    // Social Category Eligibility (General, OBC, SC, ST, EWS, Minority, PwD)
    if (categoryEligibility && categoryEligibility !== 'all') {
      const ceQ = categoryEligibility.toLowerCase();
      filtered = filtered.filter((item) =>
        (item.categories || []).some((c) => c.toLowerCase() === ceQ)
      );
    }

    // Family Annual Income filter ("Show scholarships eligible for a student with family annual income <= X")
    if (incomeMax && !Number.isNaN(Number(incomeMax))) {
      const userInc = Number(incomeMax);
      filtered = filtered.filter((item) => !item.incomeLimitNumeric || item.incomeLimitNumeric >= userInc);
    }

    // Academic Percentage filter ("Show scholarships eligible for a student with percentage >= X")
    if (minPercentage && !Number.isNaN(Number(minPercentage))) {
      const userPct = Number(minPercentage);
      filtered = filtered.filter((item) => !item.percentageRequirement || item.percentageRequirement <= userPct);
    }

    // Merit-based & Need-based toggles
    if (meritBased === 'true') {
      filtered = filtered.filter((item) => item.meritBased === true);
    }
    if (needBased === 'true') {
      filtered = filtered.filter((item) => item.needBased === true);
    }

    // Minimum Scholarship Amount filter
    if (amountMin && !Number.isNaN(Number(amountMin))) {
      const minA = Number(amountMin);
      filtered = filtered.filter((item) => (item.amountNumeric || 0) >= minA);
    }

    return filtered;
  }

  function computeFacetCounts(pool) {
    const categoryCounts = { all: pool.length };
    PREDEFINED_SCHOLARSHIP_CATEGORIES.forEach((cat) => {
      if (cat.id === 'all') return;
      const count = applyScholarshipFilters(pool, { category: cat.id, applicationStatus: 'all' }).length;
      categoryCounts[cat.name] = count;
      categoryCounts[cat.id] = count;
    });

    const courseCounts = {};
    COURSE_OPTIONS.forEach((c) => {
      courseCounts[c] = applyScholarshipFilters(pool, { course: c, applicationStatus: 'all' }).length;
    });

    const educationLevelCounts = {};
    EDUCATION_LEVELS.forEach((lvl) => {
      educationLevelCounts[lvl] = applyScholarshipFilters(pool, { educationLevel: lvl, applicationStatus: 'all' }).length;
    });

    const statusCounts = {
      all: pool.length,
      active: pool.filter((s) => s.applicationStatus !== 'closed').length,
      open: pool.filter((s) => s.applicationStatus === 'open').length,
      upcoming: pool.filter((s) => s.applicationStatus === 'upcoming').length,
      always_open: pool.filter((s) => s.applicationStatus === 'always_open').length,
      closed: pool.filter((s) => s.applicationStatus === 'closed').length,
      closingSoon: pool.filter((s) => s.isClosingSoon).length
    };

    return { categoryCounts, courseCounts, educationLevelCounts, statusCounts };
  }

  // =========================================================================
  // 1. AUTOCOMPLETE SEARCH SUGGESTIONS (before :slug!)
  // =========================================================================
  router.get('/scholarships/autocomplete', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const all = await loadAllScholarships();
      if (!q) {
        return res.json({
          success: true,
          suggestions: all.slice(0, 6).map((s) => ({
            type: 'scholarship',
            label: s.title,
            sublabel: `${s.providerName} • ${s.amount}`,
            slug: s.slug,
            id: s.id,
            applicationStatus: s.applicationStatus
          }))
        });
      }

      const suggestions = [];
      const seen = new Set();

      // Match scholarships directly
      all.forEach((s) => {
        const hit =
          s.title.toLowerCase().includes(q) ||
          s.providerName.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          (s.courses || []).some((c) => c.toLowerCase().includes(q)) ||
          (s.states || []).some((st) => st.toLowerCase().includes(q));
        if (hit && !seen.has(`sch:${s.id}`)) {
          seen.add(`sch:${s.id}`);
          suggestions.push({
            type: 'scholarship',
            label: s.title,
            sublabel: `${s.providerName} • ${s.amount}`,
            slug: s.slug,
            id: s.id,
            applicationStatus: s.applicationStatus
          });
        }
      });

      // Suggest matching courses, states, categories
      COURSE_OPTIONS.filter((c) => c.toLowerCase().includes(q)).forEach((c) => {
        suggestions.push({ type: 'course', label: `Course: ${c}`, filterKey: 'course', filterValue: c });
      });
      STATE_OPTIONS.filter((st) => st.toLowerCase().includes(q)).forEach((st) => {
        suggestions.push({ type: 'state', label: `State: ${st}`, filterKey: 'state', filterValue: st });
      });
      CATEGORY_OPTIONS.filter((cat) => cat.toLowerCase().includes(q)).forEach((cat) => {
        suggestions.push({ type: 'category', label: `Eligibility Category: ${cat}`, filterKey: 'categoryEligibility', filterValue: cat });
      });

      res.json({ success: true, suggestions: suggestions.slice(0, 10) });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Autocomplete failed' });
    }
  });

  // =========================================================================
  // 2. HOMEPAGE DISCOVERY SECTIONS FEED
  // =========================================================================
  router.get('/scholarships/sections', optionalUserToken, async (req, res) => {
    try {
      const all = await loadAllScholarships();
      const active = all.filter((s) => s.applicationStatus !== 'closed');

      let recommended = active.filter((s) => s.featured);
      let userProfile = null;
      if (req.user?.userId || req.user?.id) {
        userProfile = await loadStudentProfile(String(req.user.userId || req.user.id));
        if (userProfile) {
          recommended = active
            .map((s) => ({ ...s, matchInfo: matchStudentToScholarship(userProfile, s) }))
            .sort((a, b) => b.matchInfo.matchScore - a.matchInfo.matchScore);
        }
      }

      res.json({
        success: true,
        sections: {
          live: active.filter((s) => s.applicationStatus === 'open').slice(0, 8),
          upcoming: active.filter((s) => s.applicationStatus === 'upcoming').slice(0, 8),
          alwaysOpen: active.filter((s) => s.applicationStatus === 'always_open').slice(0, 8),
          recentlyAdded: [...all].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 8),
          closingSoon: active
            .filter((s) => s.isClosingSoon)
            .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999))
            .slice(0, 8),
          recommended: recommended.slice(0, 8),
          government: active.filter((s) => (s.type || '').toLowerCase() === 'government').slice(0, 8),
          private: active.filter((s) => (s.type || '').toLowerCase() === 'private').slice(0, 8),
          stateWise: all.filter((s) => !(s.states || []).includes('All India')).slice(0, 8),
          courseWise: {
            'B.Tech': active.filter((s) => (s.courses || []).some((c) => c.toLowerCase().includes('b.tech') || c.toLowerCase().includes('all'))).slice(0, 4),
            'Undergraduate': active.filter((s) => (s.educationLevels || []).includes('Undergraduate')).slice(0, 4),
            'Postgraduate': active.filter((s) => (s.educationLevels || []).includes('Postgraduate')).slice(0, 4)
          }
        },
        popularCategories: PREDEFINED_SCHOLARSHIP_CATEGORIES,
        filterMetadata: {
          educationLevels: EDUCATION_LEVELS,
          courses: COURSE_OPTIONS,
          branches: BRANCH_OPTIONS,
          states: STATE_OPTIONS,
          categories: CATEGORY_OPTIONS,
          standardDocuments: STANDARD_DOCUMENTS_CHECKLIST,
          trackStatuses: APPLICATION_TRACK_STATUSES
        }
      });
    } catch (err) {
      console.error('Error building sections:', err);
      res.status(500).json({ success: false, message: 'Failed to load discovery sections' });
    }
  });

  // =========================================================================
  // 3. STATIC STATS / CATEGORIES / COURSES
  // =========================================================================
  router.get('/scholarships/categories', async (_req, res) => {
    try {
      const all = await loadAllScholarships();
      const activePool = all.filter((s) => s.applicationStatus !== 'closed');
      const { categoryCounts } = computeFacetCounts(activePool);
      const list = PREDEFINED_SCHOLARSHIP_CATEGORIES.map((c) => ({
        ...c,
        count: categoryCounts[c.id] || 0
      }));
      res.json({ success: true, categories: list });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to load categories' });
    }
  });

  router.get('/scholarships/courses', async (_req, res) => {
    try {
      const all = await loadAllScholarships();
      const activePool = all.filter((s) => s.applicationStatus !== 'closed');
      const { courseCounts } = computeFacetCounts(activePool);
      res.json({ success: true, courses: COURSE_OPTIONS, counts: courseCounts });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to load courses' });
    }
  });

  router.get('/scholarships/stats', async (_req, res) => {
    try {
      const all = await loadAllScholarships();
      const active = all.filter((s) => s.applicationStatus !== 'closed');
      res.json({
        success: true,
        stats: {
          total: all.length,
          active: active.length,
          open: all.filter((s) => s.applicationStatus === 'open').length,
          alwaysOpen: all.filter((s) => s.applicationStatus === 'always_open').length,
          upcoming: all.filter((s) => s.applicationStatus === 'upcoming').length,
          closed: all.filter((s) => s.applicationStatus === 'closed').length,
          closingSoon: active.filter((s) => s.isClosingSoon).length,
          verifiedLinks: all.filter((s) => s.applicationLinkVerified).length,
          government: active.filter((s) => s.type === 'Government').length,
          private: active.filter((s) => s.type === 'Private').length,
          international: active.filter((s) => s.type === 'International').length
        }
      });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to compute stats' });
    }
  });

  // =========================================================================
  // 4. MATCH PREVIEW (Stateless calculator OR authenticated saved profile)
  // =========================================================================
  router.post('/scholarships/match-preview', async (req, res) => {
    try {
      const profile = req.body || {};
      const includeClosed = Boolean(req.body?.includeClosed);
      const all = await loadAllScholarships();
      const pool = includeClosed ? all : all.filter((s) => s.applicationStatus !== 'closed');

      const results = pool.map((sch) => ({
        scholarship: sch,
        match: matchStudentToScholarship(profile, sch)
      }));

      const sortOrder = { eligible: 0, potentially_eligible: 1, missing_info: 2, not_eligible: 3 };
      results.sort((a, b) => {
        const diff = sortOrder[a.match.matchStatus] - sortOrder[b.match.matchStatus];
        if (diff !== 0) return diff;
        return b.match.matchScore - a.match.matchScore;
      });

      res.json({
        success: true,
        summary: {
          eligible: results.filter((r) => r.match.matchStatus === 'eligible').length,
          potentially_eligible: results.filter((r) => r.match.matchStatus === 'potentially_eligible').length,
          missing_info: results.filter((r) => r.match.matchStatus === 'missing_info').length,
          not_eligible: results.filter((r) => r.match.matchStatus === 'not_eligible').length
        },
        matches: results
      });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to evaluate scholarship eligibility' });
    }
  });

  // =========================================================================
  // 5. AUTHENTICATED STUDENT PROFILE, MATCHING, CHECKLIST & DASHBOARD
  // =========================================================================
  router.get('/scholarships/user/profile', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const profile = await loadStudentProfile(userId);
      res.json({
        success: true,
        profile: profile || {
          userId,
          name: req.user.name || '',
          dob: '',
          gender: '',
          state: '',
          educationLevel: '',
          collegeName: '',
          course: '',
          branch: req.user.branch || '',
          academicYear: req.user.year || '',
          academicPercentage: '',
          cgpa: '',
          annualIncome: '',
          category: '',
          disabilityStatus: false,
          otherDetails: '',
          emailAlertsEnabled: true
        }
      });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to load student scholarship profile' });
    }
  });

  router.put('/scholarships/user/profile', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const saved = await saveStudentProfile(userId, req.body || {});
      await syncStudentSmartNotifications(userId, req.user.email || '');
      res.json({ success: true, profile: saved, message: 'Scholarship profile saved successfully.' });
    } catch (err) {
      console.error('Save profile error:', err);
      res.status(500).json({ success: false, message: 'Failed to save scholarship profile' });
    }
  });

  router.get('/scholarships/user/match', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const profile = await loadStudentProfile(userId);
      const all = await loadAllScholarships();
      const pool = req.query.includeClosed === 'true' ? all : all.filter((s) => s.applicationStatus !== 'closed');

      if (!profile) {
        return res.json({
          success: true,
          profileCompleted: false,
          summary: { eligible: 0, potentially_eligible: 0, missing_info: pool.length, not_eligible: 0 },
          matches: pool.map((sch) => ({ scholarship: sch, match: matchStudentToScholarship({}, sch) }))
        });
      }

      const matches = pool.map((sch) => ({
        scholarship: sch,
        match: matchStudentToScholarship(profile, sch)
      }));

      const sortOrder = { eligible: 0, potentially_eligible: 1, missing_info: 2, not_eligible: 3 };
      matches.sort((a, b) => {
        const d = sortOrder[a.match.matchStatus] - sortOrder[b.match.matchStatus];
        return d !== 0 ? d : b.match.matchScore - a.match.matchScore;
      });

      res.json({
        success: true,
        profileCompleted: true,
        profile,
        summary: {
          eligible: matches.filter((r) => r.match.matchStatus === 'eligible').length,
          potentially_eligible: matches.filter((r) => r.match.matchStatus === 'potentially_eligible').length,
          missing_info: matches.filter((r) => r.match.matchStatus === 'missing_info').length,
          not_eligible: matches.filter((r) => r.match.matchStatus === 'not_eligible').length
        },
        matches
      });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to run scholarship matching' });
    }
  });

  router.get('/scholarships/user/checklist', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const checklist = await loadUserChecklist(userId);
      res.json({ success: true, checklist });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to fetch document checklist' });
    }
  });

  router.put('/scholarships/user/checklist', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const saved = await saveUserChecklist(userId, req.body?.documents || []);
      res.json({ success: true, checklist: saved });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to update document checklist' });
    }
  });

  router.post('/scholarships/user/checklist/add-scheme-docs', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const { documents = [], scholarshipTitle = '' } = req.body || {};
      const current = await loadUserChecklist(userId);
      const existingNames = new Set(current.documents.map((d) => d.name.toLowerCase()));
      const additions = [];

      for (const docName of documents) {
        const cleanName = String(docName || '').trim();
        if (!cleanName) continue;
        // Skip if already present by fuzzy keyword or exact name
        const alreadyCovered =
          existingNames.has(cleanName.toLowerCase()) ||
          current.documents.some((d) => cleanName.toLowerCase().includes(d.name.toLowerCase()));
        if (!alreadyCovered) {
          additions.push({
            key: `custom-${slugifyText(cleanName)}-${Date.now()}`,
            name: cleanName,
            category: 'Scholarship Specific',
            description: scholarshipTitle ? `Required for ${scholarshipTitle}` : 'Added from scholarship detail checklist',
            ready: false,
            custom: true,
            scholarshipTitle
          });
          existingNames.add(cleanName.toLowerCase());
        }
      }

      const updated = await saveUserChecklist(userId, [...current.documents, ...additions]);
      res.json({ success: true, addedCount: additions.length, checklist: updated });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to sync scholarship documents to checklist' });
    }
  });

  router.get('/scholarships/user/bookmarks', optionalUserToken, async (req, res) => {
    try {
      const userId = getActorUserId(req);
      let bookmarkedIds = [];
      if (isDbConnected()) {
        const bms = await ScholarshipBookmarkModel.find({ userId }).select('scholarshipId').lean();
        bookmarkedIds = bms.map((b) => b.scholarshipId);
      } else {
        bookmarkedIds = getBookmarksList().filter((b) => b.userId === userId).map((b) => b.scholarshipId);
      }
      res.json({ success: true, bookmarkedIds });
    } catch {
      res.status(500).json({ success: false, bookmarkedIds: [] });
    }
  });

  router.get('/scholarships/user/applications', optionalUserToken, async (req, res) => {
    try {
      const userId = getActorUserId(req);
      let applications = [];
      if (isDbConnected()) {
        applications = await ScholarshipApplicationModel.find({ userId }).sort({ updatedAt: -1 }).lean();
      } else {
        applications = getApplicationsList().filter((a) => a.userId === userId);
      }
      res.json({ success: true, applications });
    } catch {
      res.status(500).json({ success: false, applications: [] });
    }
  });

  router.get('/scholarships/user/recently-viewed', optionalUserToken, async (req, res) => {
    try {
      const userId = getActorUserId(req);
      const list = readJsonArray(RECENTLY_VIEWED_FILE).filter((r) => r.userId === userId);
      const all = await loadAllScholarships();
      const map = new Map(all.map((s) => [s.id, s]));
      const items = list
        .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
        .map((r) => map.get(r.scholarshipId))
        .filter(Boolean)
        .slice(0, 12);
      res.json({ success: true, scholarships: items });
    } catch {
      res.status(500).json({ success: false, scholarships: [] });
    }
  });

  router.post('/scholarships/user/recently-viewed', optionalUserToken, async (req, res) => {
    try {
      const userId = getActorUserId(req);
      const { scholarshipId } = req.body || {};
      if (!scholarshipId) return res.status(400).json({ success: false });
      const list = readJsonArray(RECENTLY_VIEWED_FILE).filter(
        (r) => !(r.userId === userId && r.scholarshipId === scholarshipId)
      );
      list.unshift({ userId, scholarshipId, viewedAt: new Date().toISOString() });
      writeJsonArray(RECENTLY_VIEWED_FILE, list.slice(0, 500));
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  router.get('/scholarships/user/notifications', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const notifications = await syncStudentSmartNotifications(userId, req.user.email || '');
      const unreadCount = notifications.filter((n) => !n.read).length;
      res.json({ success: true, notifications, unreadCount });
    } catch {
      res.status(500).json({ success: false, notifications: [], unreadCount: 0 });
    }
  });

  router.patch('/scholarships/user/notifications/read', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const { notificationId } = req.body || {};
      if (isDbConnected() && ScholarshipNotificationModel) {
        if (notificationId === 'all') {
          await ScholarshipNotificationModel.updateMany({ userId }, { $set: { read: true } });
        } else if (notificationId) {
          await ScholarshipNotificationModel.updateOne({ id: notificationId, userId }, { $set: { read: true } });
        }
      } else {
        const list = readJsonArray(NOTIFICATIONS_FILE);
        list.forEach((n) => {
          if (n.userId === userId && (notificationId === 'all' || n.id === notificationId)) {
            n.read = true;
          }
        });
        writeJsonArray(NOTIFICATIONS_FILE, list);
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  router.get('/scholarships/user/dashboard', verifyUserToken, async (req, res) => {
    try {
      const userId = String(req.user.userId || req.user.id);
      const all = await loadAllScholarships();
      const map = new Map(all.map((s) => [s.id, s]));

      const [profile, checklist, notifications] = await Promise.all([
        loadStudentProfile(userId),
        loadUserChecklist(userId),
        syncStudentSmartNotifications(userId, req.user.email || '')
      ]);

      let bookmarkedIds = [];
      let applications = [];
      if (isDbConnected()) {
        const bms = await ScholarshipBookmarkModel.find({ userId }).select('scholarshipId').lean();
        bookmarkedIds = bms.map((b) => b.scholarshipId);
        applications = await ScholarshipApplicationModel.find({ userId }).sort({ updatedAt: -1 }).lean();
      } else {
        bookmarkedIds = getBookmarksList().filter((b) => b.userId === userId).map((b) => b.scholarshipId);
        applications = getApplicationsList().filter((a) => a.userId === userId);
      }

      const savedScholarships = bookmarkedIds.map((id) => map.get(id)).filter(Boolean);
      const appliedItems = applications
        .map((app) => ({ ...app, statusSource: app.statusSource || 'self_reported', scholarship: map.get(app.scholarshipId) || null }))
        .filter((item) => item.scholarship);

      const recentlyViewed = readJsonArray(RECENTLY_VIEWED_FILE)
        .filter((r) => r.userId === userId)
        .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
        .map((r) => map.get(r.scholarshipId))
        .filter(Boolean)
        .slice(0, 10);

      const activePool = all.filter((s) => s.applicationStatus !== 'closed');
      const matches = profile
        ? activePool.map((s) => ({ scholarship: s, match: matchStudentToScholarship(profile, s) }))
        : [];

      const upcomingDeadlines = [...savedScholarships, ...appliedItems.map((a) => a.scholarship)]
        .filter((s, idx, arr) => s && s.applicationStatus === 'open' && arr.findIndex((x) => x.id === s.id) === idx)
        .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

      res.json({
        success: true,
        profile,
        matches,
        savedScholarships,
        appliedScholarships: appliedItems,
        upcomingDeadlines,
        recentlyViewed,
        checklist,
        notifications,
        unreadNotifications: notifications.filter((n) => !n.read).length
      });
    } catch (err) {
      console.error('Dashboard error:', err);
      res.status(500).json({ success: false, message: 'Failed to load student scholarship dashboard' });
    }
  });

  // =========================================================================
  // 6. MAIN PUBLIC LISTING & MULTI-FILTER SEARCH ENDPOINT
  // =========================================================================
  router.get('/scholarships', optionalUserToken, async (req, res) => {
    try {
      const {
        sort = 'latest',
        page = 1,
        limit = 15
      } = req.query;

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 15));

      const all = await loadAllScholarships();
      const filtered = applyScholarshipFilters(all, req.query);

      // Attach match scores automatically if authenticated user has a profile
      let userProfile = null;
      if (req.user?.userId || req.user?.id) {
        userProfile = await loadStudentProfile(String(req.user.userId || req.user.id));
      }

      let enriched = filtered.map((s) =>
        userProfile ? { ...s, userMatch: matchStudentToScholarship(userProfile, s) } : s
      );

      // Sorting
      if (sort === 'deadline') {
        enriched.sort((a, b) => {
          const da = a.daysLeft !== null ? a.daysLeft : 99999;
          const db = b.daysLeft !== null ? b.daysLeft : 99999;
          return da - db;
        });
      } else if (sort === 'popular') {
        enriched.sort((a, b) => (b.viewsCount || 0) + (b.bookmarksCount || 0) * 3 - ((a.viewsCount || 0) + (a.bookmarksCount || 0) * 3));
      } else if (sort === 'amount') {
        enriched.sort((a, b) => (b.amountNumeric || 0) - (a.amountNumeric || 0));
      } else if (sort === 'match' && userProfile) {
        enriched.sort((a, b) => (b.userMatch?.matchScore || 0) - (a.userMatch?.matchScore || 0));
      } else {
        enriched.sort((a, b) => new Date(b.publishedAt || b.createdAt || 0) - new Date(a.publishedAt || a.createdAt || 0));
      }

      const total = enriched.length;
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const paginated = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

      const facets = computeFacetCounts(all);

      res.json({
        success: true,
        scholarships: paginated,
        featuredScholarships: all.filter((s) => s.featured && s.applicationStatus !== 'closed').slice(0, 6),
        total,
        page: pageNum,
        totalPages,
        categoryCounts: facets.categoryCounts,
        courseCounts: facets.courseCounts,
        educationLevelCounts: facets.educationLevelCounts,
        statusCounts: facets.statusCounts,
        stats: {
          total: all.length,
          active: facets.statusCounts.active,
          government: all.filter((s) => s.applicationStatus !== 'closed' && s.type === 'Government').length,
          private: all.filter((s) => s.applicationStatus !== 'closed' && s.type === 'Private').length,
          international: all.filter((s) => s.applicationStatus !== 'closed' && s.type === 'International').length
        }
      });
    } catch (err) {
      console.error('Error listing scholarships:', err);
      res.status(500).json({ success: false, message: 'Failed to load scholarships' });
    }
  });

  // =========================================================================
  // 7. COMMUNITY SCHOLARSHIP SUBMISSION (Pending Admin Verification)
  // =========================================================================
  router.post('/scholarships/submit', async (req, res) => {
    try {
      const {
        title, providerName, officialWebsite, applicationUrl, type, category,
        amount, eligibleCourses, eligibleYears, educationLevels, academicCriteria,
        incomeCriteria, deadline, description, submitterName, submitterEmail
      } = req.body || {};

      if (!title || !providerName || !applicationUrl || !submitterName || !submitterEmail) {
        return res.status(400).json({ success: false, message: 'Please provide all required fields including official URL.' });
      }
      if (!applicationUrl.startsWith('http://') && !applicationUrl.startsWith('https://')) {
        return res.status(400).json({ success: false, message: 'Application URL must start with http:// or https://' });
      }

      const id = `sch-sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const slug = `${slugifyText(title)}-${Date.now().toString(36)}`;
      const urlReport = await verifyScholarshipUrl(applicationUrl);

      const newSch = {
        id,
        slug,
        title: title.trim(),
        providerId: slugifyText(providerName),
        providerName: providerName.trim(),
        officialWebsite: (officialWebsite || applicationUrl).trim(),
        description: (description || `${title} provided by ${providerName}`).trim(),
        category: category || 'Other Scholarships',
        categorySlug: slugifyText(category || 'Other Scholarships'),
        type: type || 'Private',
        amount: amount || 'Refer to Official Portal',
        amountNumeric: parseAmountNumeric(amount),
        eligibleCourses: Array.isArray(eligibleCourses) && eligibleCourses.length ? eligibleCourses : ['All Courses'],
        eligibleYears: Array.isArray(eligibleYears) && eligibleYears.length ? eligibleYears : ['All Years'],
        educationLevels: Array.isArray(educationLevels) && educationLevels.length ? educationLevels : ['Undergraduate'],
        academicCriteria: academicCriteria || 'Refer to official portal guidelines',
        incomeCriteria: incomeCriteria || 'Refer to official portal guidelines',
        deadline: deadline || 'Check Official Portal',
        sourceUrl: applicationUrl.trim(),
        applicationUrl: applicationUrl.trim(),
        applicationLinkVerified: urlReport.applicationLinkVerified,
        httpStatusCode: urlReport.statusCode,
        verificationNotes: urlReport.reason,
        verified: false,
        verificationStatus: 'pending_review',
        status: 'pending_verification',
        submittedBy: { name: submitterName, email: submitterEmail, isStudentSubmission: true },
        lastVerifiedAt: new Date(),
        createdAt: new Date()
      };

      if (isDbConnected()) {
        await ScholarshipModel.create(newSch);
      } else {
        const list = getScholarshipsList();
        list.unshift(newSch);
        setScholarshipsList(list);
        saveScholarshipsToDisk(list);
      }

      logSystemActivity?.('SCHOLARSHIP_SUBMITTED', `Student submitted "${newSch.title}" (${urlReport.applicationLinkVerified ? 'Link OK' : 'Needs Link Check'})`);
      res.status(201).json({
        success: true,
        message: 'Scholarship submitted! Our verification desk will validate the official application link before publishing.',
        scholarship: newSch,
        urlVerification: urlReport
      });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to submit scholarship' });
    }
  });

  // =========================================================================
  // 8. BOOKMARK / TRACK APPLICATION / REPORT ISSUE
  // =========================================================================
  router.post('/scholarships/:id/bookmark', optionalUserToken, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = getActorUserId(req);
      let isBookmarked = false;

      if (isDbConnected()) {
        const existing = await ScholarshipBookmarkModel.findOne({ userId, scholarshipId: id });
        if (existing) {
          await ScholarshipBookmarkModel.deleteOne({ _id: existing._id });
          await ScholarshipModel.updateOne({ id }, { $inc: { bookmarksCount: -1 } });
          isBookmarked = false;
        } else {
          await ScholarshipBookmarkModel.create({ userId, scholarshipId: id });
          await ScholarshipModel.updateOne({ id }, { $inc: { bookmarksCount: 1 } });
          isBookmarked = true;
        }
      } else {
        const bms = getBookmarksList();
        const idx = bms.findIndex((b) => b.userId === userId && b.scholarshipId === id);
        if (idx !== -1) {
          bms.splice(idx, 1);
          isBookmarked = false;
        } else {
          bms.push({ userId, scholarshipId: id, createdAt: new Date().toISOString() });
          isBookmarked = true;
        }
        saveBookmarksToDisk(bms);
      }

      res.json({ success: true, isBookmarked });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to toggle bookmark' });
    }
  });

  router.post('/scholarships/:id/track', optionalUserToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes = '', applicationReference = '' } = req.body || {};
      const validStatuses = [...APPLICATION_TRACK_STATUSES, 'Saved', 'Withdrawn'];
      if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: `Invalid status. Allowed: ${APPLICATION_TRACK_STATUSES.join(', ')}` });
      }

      const userId = getActorUserId(req);
      const data = {
        userId,
        scholarshipId: id,
        status,
        statusSource: 'self_reported',
        notes: String(notes).slice(0, 600),
        applicationReference: String(applicationReference).slice(0, 120),
        appliedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (isDbConnected()) {
        await ScholarshipApplicationModel.findOneAndUpdate(
          { userId, scholarshipId: id },
          { $set: data },
          { upsert: true, new: true }
        );
      } else {
        const apps = getApplicationsList();
        const idx = apps.findIndex((a) => a.userId === userId && a.scholarshipId === id);
        if (idx !== -1) apps[idx] = { ...apps[idx], ...data };
        else apps.push(data);
        saveApplicationsToDisk(apps);
      }

      if (req.user?.userId) {
        const all = await loadAllScholarships();
        const sch = all.find((s) => s.id === id);
        await addNotification({
          userId: String(req.user.userId),
          type: 'status_update',
          title: `Tracker Updated: ${sch?.title || id}`,
          message: `Status changed to "${status}" (Self-reported by student).`,
          scholarshipId: id,
          scholarshipSlug: sch?.slug || ''
        });
      }

      res.json({ success: true, application: data });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to track scholarship application' });
    }
  });

  router.post('/scholarships/:id/report', optionalUserToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { reason, details = '' } = req.body || {};
      if (!reason) {
        return res.status(400).json({ success: false, message: 'Please select an issue reason.' });
      }
      const all = await loadAllScholarships({ includeUnpublished: true });
      const sch = all.find((s) => s.id === id || s.slug === id);
      if (!sch) return res.status(404).json({ success: false, message: 'Scholarship not found' });

      const report = {
        id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scholarshipId: sch.id,
        scholarshipTitle: sch.title,
        reporterId: getActorUserId(req),
        reporterEmail: req.user?.email || '',
        reason: String(reason).slice(0, 120),
        details: String(details).slice(0, 800),
        status: 'open',
        adminNote: '',
        createdAt: new Date().toISOString()
      };

      if (isDbConnected() && ScholarshipReportModel) {
        await ScholarshipReportModel.create(report);
      } else {
        const reports = readJsonArray(REPORTS_FILE);
        reports.unshift(report);
        writeJsonArray(REPORTS_FILE, reports);
      }

      res.status(201).json({ success: true, message: 'Thank you. Our verification team has logged this report for review.', report });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to submit issue report' });
    }
  });

  // =========================================================================
  // 9. SINGLE SCHOLARSHIP DETAIL (MUST BE LAST AMONG GET /scholarships/*)
  // =========================================================================
  router.get('/scholarships/:slug', optionalUserToken, async (req, res) => {
    try {
      const { slug } = req.params;
      const all = await loadAllScholarships();
      const sch = all.find((s) => s.slug === slug || s.id === slug);

      if (!sch) {
        return res.status(404).json({ success: false, message: 'Scholarship not found or unpublished.' });
      }

      // Increment view count safely
      if (isDbConnected()) {
        await ScholarshipModel.updateOne({ id: sch.id }, { $inc: { viewsCount: 1 } }).catch(() => {});
      } else {
        const raw = getScholarshipsList();
        const idx = raw.findIndex((s) => s.id === sch.id);
        if (idx !== -1) {
          raw[idx].viewsCount = (raw[idx].viewsCount || 0) + 1;
          saveScholarshipsToDisk(raw);
        }
      }

      // Record recently viewed automatically
      const actorId = getActorUserId(req);
      const rv = readJsonArray(RECENTLY_VIEWED_FILE).filter(
        (r) => !(r.userId === actorId && r.scholarshipId === sch.id)
      );
      rv.unshift({ userId: actorId, scholarshipId: sch.id, viewedAt: new Date().toISOString() });
      writeJsonArray(RECENTLY_VIEWED_FILE, rv.slice(0, 500));

      let userMatch = null;
      if (req.user?.userId || req.user?.id) {
        const profile = await loadStudentProfile(String(req.user.userId || req.user.id));
        if (profile) userMatch = matchStudentToScholarship(profile, sch);
      }

      const relatedScholarships = all
        .filter((s) => s.id !== sch.id && (s.category === sch.category || s.type === sch.type))
        .slice(0, 4);

      res.json({
        success: true,
        scholarship: sch,
        userMatch,
        relatedScholarships
      });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to retrieve scholarship details' });
    }
  });

  // =========================================================================
  // 10. ADMIN SCHOLARSHIP CMS & VERIFICATION ROUTES (verifyAdminToken STRICT)
  // =========================================================================
  router.get('/admin/scholarships', verifyAdminToken, async (req, res) => {
    try {
      const { status = 'all', category = 'all', search = '', linkHealth = 'all' } = req.query;
      let all = await loadAllScholarships({ includeUnpublished: true });

      const reports = isDbConnected() && ScholarshipReportModel
        ? await ScholarshipReportModel.find({ status: 'open' }).lean()
        : readJsonArray(REPORTS_FILE).filter((r) => r.status === 'open');

      const stats = {
        totalScholarships: all.length,
        published: all.filter((s) => s.status === 'published').length,
        pendingVerification: all.filter((s) => s.status === 'pending_verification').length,
        verifiedLinks: all.filter((s) => s.applicationLinkVerified).length,
        needsReview: all.filter((s) => !s.applicationLinkVerified || s.verificationStatus === 'needs_review' || s.verificationStatus === 'broken_link').length,
        expired: all.filter((s) => s.applicationStatus === 'closed').length,
        openReports: reports.length
      };

      let filtered = all;
      if (status && status !== 'all') {
        if (status === 'expired' || status === 'closed') filtered = filtered.filter((s) => s.applicationStatus === 'closed');
        else if (['open', 'upcoming', 'always_open'].includes(status)) filtered = filtered.filter((s) => s.applicationStatus === status);
        else filtered = filtered.filter((s) => s.status === status);
      }
      if (category && category !== 'all') {
        filtered = filtered.filter((s) => s.category === category || s.categorySlug === category);
      }
      if (linkHealth === 'unverified') {
        filtered = filtered.filter((s) => !s.applicationLinkVerified);
      } else if (linkHealth === 'verified') {
        filtered = filtered.filter((s) => s.applicationLinkVerified);
      }
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        filtered = filtered.filter((s) =>
          s.title.toLowerCase().includes(q) ||
          s.providerName.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q)
        );
      }

      res.json({ success: true, scholarships: filtered, stats, openReportsCount: reports.length });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to load admin scholarships' });
    }
  });

  router.post('/admin/scholarships/upload-logo', verifyAdminToken, (req, res) => {
    uploadLogo.single('logo')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, message: err.message });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No image file provided' });
      }
      res.json({ success: true, logoUrl: `/uploads/scholarships/${req.file.filename}` });
    });
  });

  router.get('/admin/scholarships/reports', verifyAdminToken, async (req, res) => {
    try {
      let reports = [];
      if (isDbConnected() && ScholarshipReportModel) {
        reports = await ScholarshipReportModel.find({}).sort({ createdAt: -1 }).lean();
      } else {
        reports = readJsonArray(REPORTS_FILE);
      }
      res.json({ success: true, reports });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to fetch student reports' });
    }
  });

  router.patch('/admin/scholarships/reports/:reportId', verifyAdminToken, async (req, res) => {
    try {
      const { reportId } = req.params;
      const { status = 'resolved', adminNote = '' } = req.body || {};
      if (isDbConnected() && ScholarshipReportModel) {
        await ScholarshipReportModel.updateOne(
          { id: reportId },
          { $set: { status, adminNote, resolvedAt: new Date() } }
        );
      } else {
        const reports = readJsonArray(REPORTS_FILE);
        const idx = reports.findIndex((r) => r.id === reportId);
        if (idx !== -1) {
          reports[idx].status = status;
          reports[idx].adminNote = adminNote;
          reports[idx].resolvedAt = new Date().toISOString();
          writeJsonArray(REPORTS_FILE, reports);
        }
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to update report status' });
    }
  });

  router.post('/admin/scholarships', verifyAdminToken, async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.title || !body.providerName) {
        return res.status(400).json({ success: false, message: 'Title and Provider Name are required.' });
      }
      const id = `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const slug = `${slugifyText(body.title)}-${Date.now().toString(36)}`;
      const appUrl = String(body.applicationUrl || '').trim();
      const urlCheck = appUrl ? await verifyScholarshipUrl(appUrl) : { applicationLinkVerified: false, statusCode: 0, reason: 'No application URL entered' };

      const record = normalizeScholarshipRecord({
        ...body,
        id,
        slug,
        providerId: slugifyText(body.providerName),
        categorySlug: slugifyText(body.category || 'Other Scholarships'),
        amountNumeric: parseAmountNumeric(body.amount),
        incomeLimitNumeric: body.incomeLimitNumeric ?? parseIncomeNumeric(body.incomeCriteria),
        percentageRequirement: body.percentageRequirement ?? parsePercentageRequirement(body.academicCriteria),
        sourceUrl: body.sourceUrl || body.officialWebsite || appUrl,
        applicationUrl: appUrl,
        applicationLinkVerified: typeof body.applicationLinkVerified === 'boolean' ? body.applicationLinkVerified : urlCheck.applicationLinkVerified,
        httpStatusCode: urlCheck.statusCode || 200,
        verificationNotes: body.verificationNotes || urlCheck.reason,
        verified: body.status === 'published',
        verificationStatus: urlCheck.applicationLinkVerified ? 'verified' : 'needs_review',
        status: body.status || 'published',
        lastVerifiedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      });

      if (isDbConnected()) {
        await ScholarshipModel.create(record);
      } else {
        const list = getScholarshipsList();
        list.unshift(record);
        setScholarshipsList(list);
        saveScholarshipsToDisk(list);
      }
      logSystemActivity?.('ADMIN_SCHOLARSHIP_CREATE', `Created scholarship "${record.title}"`);
      res.status(201).json({ success: true, scholarship: record });
    } catch (err) {
      console.error('Admin create scholarship error:', err);
      res.status(500).json({ success: false, message: 'Failed to create scholarship' });
    }
  });

  router.put('/admin/scholarships/:id', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const body = { ...req.body };
      if (body.amount !== undefined) body.amountNumeric = parseAmountNumeric(body.amount);
      if (body.incomeCriteria !== undefined && body.incomeLimitNumeric === undefined) {
        body.incomeLimitNumeric = parseIncomeNumeric(body.incomeCriteria);
      }
      if (body.academicCriteria !== undefined && body.percentageRequirement === undefined) {
        body.percentageRequirement = parsePercentageRequirement(body.academicCriteria);
      }
      if (body.category) body.categorySlug = slugifyText(body.category);
      body.updatedAt = new Date().toISOString();

      if (body.rawApplicationUrl !== undefined && body.applicationUrl === undefined) {
        body.applicationUrl = body.rawApplicationUrl;
      }

      if (isDbConnected()) {
        await ScholarshipModel.updateOne({ id }, { $set: body });
      }
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      let updated = body;
      if (idx !== -1) {
        list[idx] = normalizeScholarshipRecord({ ...list[idx], ...body });
        updated = list[idx];
        saveScholarshipsToDisk(list);
      }
      res.json({ success: true, scholarship: updated });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Failed to update scholarship' });
    }
  });

  router.delete('/admin/scholarships/:id', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      if (isDbConnected()) await ScholarshipModel.deleteOne({ id });
      const list = getScholarshipsList().filter((s) => s.id !== id);
      setScholarshipsList(list);
      saveScholarshipsToDisk(list);
      res.json({ success: true, message: 'Scholarship deleted.' });
    } catch {
      res.status(500).json({ success: false, message: 'Failed to delete scholarship' });
    }
  });

  router.post('/admin/scholarships/:id/verify-link', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const all = await loadAllScholarships({ includeUnpublished: true });
      const sch = all.find((s) => s.id === id);
      if (!sch) return res.status(404).json({ success: false, message: 'Scholarship not found' });

      const targetUrl = req.body?.applicationUrl || sch.rawApplicationUrl || sch.applicationUrl || sch.officialWebsite;
      const result = await verifyScholarshipUrl(targetUrl);

      const patch = {
        applicationLinkVerified: result.applicationLinkVerified,
        verificationStatus: result.applicationLinkVerified ? 'verified' : (result.statusCode === 404 ? 'broken_link' : 'needs_review'),
        httpStatusCode: result.statusCode,
        verificationNotes: result.reason,
        lastVerifiedAt: result.checkedAt
      };
      if (result.applicationLinkVerified && targetUrl) {
        patch.applicationUrl = targetUrl;
      }

      if (isDbConnected()) await ScholarshipModel.updateOne({ id }, { $set: patch });
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      if (idx !== -1) {
        list[idx] = normalizeScholarshipRecord({ ...list[idx], ...patch });
        saveScholarshipsToDisk(list);
      }

      res.json({
        success: true,
        verificationStatus: patch.verificationStatus,
        applicationLinkVerified: result.applicationLinkVerified,
        httpStatus: result.statusCode,
        reason: result.reason,
        verifiedAt: result.checkedAt
      });
    } catch {
      res.status(500).json({ success: false, message: 'Link verification failed' });
    }
  });

  router.post('/admin/scholarships/:id/approve', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const patch = { status: 'published', verified: true, publishedAt: new Date().toISOString() };
      if (isDbConnected()) await ScholarshipModel.updateOne({ id }, { $set: patch });
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...patch };
        saveScholarshipsToDisk(list);
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  router.post('/admin/scholarships/:id/reject', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { reason = 'Archived by administrator' } = req.body || {};
      const patch = { status: 'archived', verified: false, verificationNotes: reason };
      if (isDbConnected()) await ScholarshipModel.updateOne({ id }, { $set: patch });
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...patch };
        saveScholarshipsToDisk(list);
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  router.post('/admin/scholarships/:id/toggle-status', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const { applicationStatus, status } = req.body || {};
      const patch = {};
      if (applicationStatus && ['open', 'upcoming', 'always_open', 'closed'].includes(applicationStatus)) {
        patch.applicationStatus = applicationStatus;
      }
      if (status && ['published', 'draft', 'archived', 'expired'].includes(status)) {
        patch.status = status;
        patch.verified = status === 'published';
      }
      if (isDbConnected()) await ScholarshipModel.updateOne({ id }, { $set: patch });
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      if (idx !== -1) {
        list[idx] = normalizeScholarshipRecord({ ...list[idx], ...patch });
        saveScholarshipsToDisk(list);
      }
      res.json({ success: true, patch });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  router.post('/admin/scholarships/:id/toggle-feature', verifyAdminToken, async (req, res) => {
    try {
      const { id } = req.params;
      const list = getScholarshipsList();
      const idx = list.findIndex((s) => s.id === id);
      let current = idx !== -1 ? list[idx] : null;
      if (!current && isDbConnected()) current = await ScholarshipModel.findOne({ id }).lean();
      if (!current) return res.status(404).json({ success: false });

      const newFeatured = !current.featured;
      if (isDbConnected()) await ScholarshipModel.updateOne({ id }, { $set: { featured: newFeatured } });
      if (idx !== -1) {
        list[idx].featured = newFeatured;
        saveScholarshipsToDisk(list);
      }
      res.json({ success: true, featured: newFeatured });
    } catch {
      res.status(500).json({ success: false });
    }
  });

  return router;
}
