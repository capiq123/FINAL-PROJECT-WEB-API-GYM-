const TRAINER_TOKEN_KEY = 'GYM_TRAINER_TOKEN';

requireAuthRole({
  storageKey: TRAINER_TOKEN_KEY,
  role: 'trainer',
  loginPage: './login.html',
  allowPages: ['login.html', 'index.html', 'classes.html', 'bookings.html', 'attendance.html'],
});

if (window.location.pathname.endsWith('/trainer/login.html')) {
  const token = getToken(TRAINER_TOKEN_KEY);
  if (token && getTokenRole(token) === 'trainer') {
    window.location.href = './index.html';
  }
}

function renderTrainerPortalActions() {
  const token = getToken(TRAINER_TOKEN_KEY);
  const isTrainerLoggedIn = Boolean(token && getTokenRole(token) === 'trainer');

  removePortalCards([
    '.card[href="./login.html"]',
  ], isTrainerLoggedIn);
}

renderTrainerPortalActions();

function ensureTrainerToken() {
  const token = getToken(TRAINER_TOKEN_KEY);
  if (!token) {
    throw new Error('Please login as trainer first');
  }
  return token;
}

function safeCell(value) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return String(value);
}

function renderEmptyRow(body, columnCount) {
  body.innerHTML = `<tr><td colspan="${columnCount}">No records found.</td></tr>`;
}

function formatDateTime(dateValue) {
  if (!dateValue) {
    return '-';
  }

  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return String(dateValue);
  }

  return parsed.toLocaleString('en-MY', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function trainerLogin(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      email: document.getElementById('trainer-email').value.trim(),
      password: document.getElementById('trainer-password').value,
    };

    const result = await apiRequest('/auth/login', 'POST', payload);

    if (result.data.user.role !== 'trainer') {
      throw new Error('This account is not a trainer account');
    }

    setToken(TRAINER_TOKEN_KEY, result.data.token);
    setStatus('status-box', 'Trainer login successful');
    setTimeout(() => {
      window.location.href = './index.html';
    }, 500);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

function trainerLogout() {
  clearToken(TRAINER_TOKEN_KEY);
  sessionStorage.clear();
  localStorage.clear();
  setTimeout(() => {
    window.location.href = '../index.html';
  }, 100);
}

function renderTrainerSessionInfo() {
  const topNav = document.querySelector('.top-nav');
  if (!topNav || document.getElementById('trainer-session-info')) {
    return;
  }

  const token = getToken(TRAINER_TOKEN_KEY);
  if (!token) {
    return;
  }

  const tokenRole = getTokenRole(token);
  if (tokenRole && tokenRole !== 'trainer') {
    return;
  }

  const payload = decodeJwtPayload(token);
  const username = payload?.full_name || 'Trainer';

  const existingLogoutBtn = document.getElementById('btn-trainer-logout');
  if (existingLogoutBtn) {
    existingLogoutBtn.style.display = 'inline-flex';
    if (existingLogoutBtn.dataset.bound !== 'true') {
      existingLogoutBtn.addEventListener('click', trainerLogout);
      existingLogoutBtn.dataset.bound = 'true';
    }
  }

  const wrapper = document.createElement('div');
  wrapper.id = 'trainer-session-info';
  wrapper.className = 'actions';
  wrapper.style.marginLeft = 'auto';

  const label = document.createElement('span');
  label.className = 'session-badge';
  label.textContent = username;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'logout-btn';
  button.textContent = 'Logout';
  button.addEventListener('click', trainerLogout);

  wrapper.appendChild(label);
  wrapper.appendChild(button);
  topNav.appendChild(wrapper);
}

async function loadTrainerClasses() {
  clearStatus('status-box');

  try {
    const result = await apiRequest('/classes', 'GET', null, ensureTrainerToken());
    const body = document.getElementById('table-body');
    if (!body) return;
    body.innerHTML = '';

    if (!Array.isArray(result.data) || result.data.length === 0) {
      renderEmptyRow(body, 5);
      setStatus('status-box', 'Loaded 0 class record(s).');
      return;
    }

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${safeCell(item.id)}</td><td>${safeCell(item.title)}</td><td>${formatDateTime(item.start_time)}</td><td>${safeCell(item.location)}</td><td>${safeCell(item.status)}</td>`;
      body.appendChild(row);
    });

    setStatus('status-box', `Loaded ${result.data.length} class record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadTrainerBookings() {
  clearStatus('status-box');

  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureTrainerToken());
    const body = document.getElementById('table-body');
    if (!body) return;
    body.innerHTML = '';

    if (!Array.isArray(result.data) || result.data.length === 0) {
      renderEmptyRow(body, 5);
      setStatus('status-box', 'Loaded 0 booking record(s).');
      return;
    }

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${safeCell(item.id)}</td><td>${safeCell(item.user_id)}</td><td>${safeCell(item.class_id)}</td><td>${safeCell(item.booking_status)}</td><td>${safeCell(item.class_title)}</td>`;
      body.appendChild(row);
    });

    setStatus('status-box', `Loaded ${result.data.length} booking record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function updateAttendance(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const bookingId = Number(document.getElementById('trainer-booking-id').value);
    const status = document.getElementById('trainer-booking-status').value;

    const result = await apiRequest(
      `/bookings/${bookingId}`,
      'PATCH',
      { booking_status: status },
      ensureTrainerToken()
    );

    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

const trainerLoginForm = document.getElementById('trainer-login-form');
if (trainerLoginForm) trainerLoginForm.addEventListener('submit', trainerLogin);

const trainerLogoutBtn = document.getElementById('btn-trainer-logout');
if (trainerLogoutBtn) trainerLogoutBtn.addEventListener('click', trainerLogout);

const trainerClassesBtn = document.getElementById('btn-trainer-classes');
if (trainerClassesBtn) trainerClassesBtn.addEventListener('click', loadTrainerClasses);

const trainerBookingsBtn = document.getElementById('btn-trainer-bookings');
if (trainerBookingsBtn) trainerBookingsBtn.addEventListener('click', loadTrainerBookings);

const attendanceForm = document.getElementById('trainer-attendance-form');
if (attendanceForm) attendanceForm.addEventListener('submit', updateAttendance);

renderTrainerSessionInfo();

document.addEventListener('DOMContentLoaded', renderTrainerSessionInfo);
