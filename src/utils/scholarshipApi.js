// src/utils/scholarshipApi.js
// Unified authenticated + guest-safe API client for ProfessorVirus Scholarships

const GUEST_STORAGE_KEY = 'pv_scholarship_guest_id';

export function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return (
    localStorage.getItem('professorvirus_token') ||
    sessionStorage.getItem('professorvirus_token') ||
    ''
  );
}

export function getStoredStudentUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      localStorage.getItem('professorvirus_user') ||
      sessionStorage.getItem('professorvirus_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getOrCreateGuestId() {
  if (typeof window === 'undefined') return 'server';
  let gid = localStorage.getItem(GUEST_STORAGE_KEY);
  if (!gid) {
    gid = `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(GUEST_STORAGE_KEY, gid);
  }
  return gid;
}

export async function scholarshipFetch(url, options = {}) {
  const token = getAuthToken();
  const guestId = getOrCreateGuestId();
  const headers = {
    ...(options.headers || {}),
    'x-guest-id': guestId
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return { success: false, status: res.status, message: 'Server returned non-JSON response' };
  }
  const data = await res.json();
  return { ...data, status: res.status };
}

export function formatLastVerifiedDate(dateVal) {
  if (!dateVal) return 'Not verified yet';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
