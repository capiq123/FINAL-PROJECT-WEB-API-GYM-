const ADMIN_TOKEN_KEY = 'GYM_ADMIN_TOKEN';

requireAuthRole({
  storageKey: ADMIN_TOKEN_KEY,
  role: 'admin',
  loginPage: './login.html',
  allowPages: ['login.html', 'index.html', 'create-trainer.html', 'create-class.html', 'list-data.html', 'update-booking.html', 'update-payment.html'],
});

if (window.location.pathname.endsWith('/admin/login.html')) {
  const token = getToken(ADMIN_TOKEN_KEY);
  if (token && getTokenRole(token) === 'admin') {
    window.location.href = './index.html';
  }
}

function renderAdminPortalActions() {
  const token = getToken(ADMIN_TOKEN_KEY);
  const isAdminLoggedIn = Boolean(token && getTokenRole(token) === 'admin');

  removePortalCards([
    '.card[href="./login.html"]',
  ], isAdminLoggedIn);
}

renderAdminPortalActions();

function ensureAdminToken() {
  const token = getToken(ADMIN_TOKEN_KEY);
  if (!token) {
    throw new Error('Please login as admin first');
  }
  return token;
}

function toSqlDateTime(localDateTimeValue) {
  if (!localDateTimeValue) return '';
  return localDateTimeValue.replace('T', ' ') + ':00';
}

function safeCell(value) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value);
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return safeCell(dateStr);
  const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
  return date.toLocaleString('en-US', options);
}

async function adminLogin(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      email: document.getElementById('admin-email').value.trim(),
      password: document.getElementById('admin-password').value,
    };

    const result = await apiRequest('/auth/login', 'POST', payload);
    if (result.data.user.role !== 'admin') {
      throw new Error('This account is not an admin account');
    }

    setToken(ADMIN_TOKEN_KEY, result.data.token);
    setStatus('status-box', 'Admin login successful');
    setTimeout(() => {
      window.location.href = './index.html';
    }, 500);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

function adminLogout() {
  clearToken(ADMIN_TOKEN_KEY);
  sessionStorage.clear();
  localStorage.clear();
  setTimeout(() => {
    window.location.href = '../index.html';
  }, 100);
}

function renderAdminSessionInfo() {
  const topNav = document.querySelector('.top-nav');
  if (!topNav || document.getElementById('admin-session-info')) {
    return;
  }

  const token = getToken(ADMIN_TOKEN_KEY);
  if (!token || getTokenRole(token) !== 'admin') {
    return;
  }

  const payload = decodeJwtPayload(token);
  const username = payload?.full_name || 'Admin';

  const wrapper = document.createElement('div');
  wrapper.id = 'admin-session-info';
  wrapper.className = 'actions';

  const label = document.createElement('span');
  label.className = 'session-badge';
  label.textContent = username;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'logout-btn';
  button.textContent = 'Logout';
  button.addEventListener('click', adminLogout);

  wrapper.appendChild(label);
  wrapper.appendChild(button);
  topNav.appendChild(wrapper);
}

async function createTrainer(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      user_id: Number(document.getElementById('trainer-user-id').value),
      specialization: document.getElementById('trainer-specialization').value.trim(),
      hourly_rate: Number(document.getElementById('trainer-hourly').value || 0),
      experience_years: Number(document.getElementById('trainer-exp').value || 0),
    };

    const result = await apiRequest('/trainers', 'POST', payload, ensureAdminToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function createClass(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      trainer_id: Number(document.getElementById('class-trainer-id').value),
      title: document.getElementById('class-title').value.trim(),
      class_type: document.getElementById('class-type').value,
      capacity: Number(document.getElementById('class-capacity').value),
      start_time: toSqlDateTime(document.getElementById('class-start').value),
      end_time: toSqlDateTime(document.getElementById('class-end').value),
      location: document.getElementById('class-location').value.trim(),
      price: Number(document.getElementById('class-price').value),
      status: 'scheduled',
    };

    const result = await apiRequest('/classes', 'POST', payload, ensureAdminToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

function getListColumns(type) {
  if (type === 'trainer') {
    return [
      { key: 'id', label: 'Trainer ID' },
      { key: 'user_id', label: 'User ID' },
      { key: 'specialization', label: 'Specialization' },
      { key: 'hourly_rate', label: 'Hourly Rate (RM)' },
      { key: 'experience_years', label: 'Experience (Years)' },
      { key: 'created_at', label: 'Created At', format: 'date' },
    ];
  }

  if (type === 'class') {
    return [
      { key: 'id', label: 'Class ID' },
      { key: 'trainer_id', label: 'Trainer ID' },
      { key: 'title', label: 'Title' },
      { key: 'class_type', label: 'Type' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'start_time', label: 'Start Time', format: 'date' },
      { key: 'end_time', label: 'End Time', format: 'date' },
      { key: 'location', label: 'Location' },
      { key: 'price', label: 'Price (RM)' },
      { key: 'status', label: 'Status' },
    ];
  }

  if (type === 'booking') {
    return [
      { key: 'id', label: 'Booking ID' },
      { key: 'user_id', label: 'User ID' },
      { key: 'class_id', label: 'Class ID' },
      { key: 'booking_status', label: 'Status' },
      { key: 'booked_at', label: 'Booked At', format: 'date' },
      { key: 'cancelled_at', label: 'Cancelled At', format: 'date' },
      { key: 'notes', label: 'Notes' },
    ];
  }

  if (type === 'payment') {
    return [
      { key: 'id', label: 'Payment ID' },
      { key: 'booking_id', label: 'Booking ID' },
      { key: 'amount', label: 'Amount (RM)' },
      { key: 'currency', label: 'Currency' },
      { key: 'payment_method', label: 'Method' },
      { key: 'provider', label: 'Provider' },
      { key: 'provider_transaction_id', label: 'Transaction ID' },
      { key: 'payment_status', label: 'Status' },
      { key: 'paid_at', label: 'Paid At', format: 'date' },
    ];
  }

  return [{ key: 'id', label: 'ID' }];
}

function renderRows(type, items) {
  const head = document.getElementById('table-head');
  const body = document.getElementById('table-body');
  if (!head || !body) return;

  const columns = getListColumns(type);

  head.innerHTML = `<tr>${columns.map((column) => `<th>${column.label}</th>`).join('')}</tr>`;
  body.innerHTML = '';

  if (!Array.isArray(items) || items.length === 0) {
    body.innerHTML = `<tr><td colspan="${columns.length}">No records found.</td></tr>`;
    return;
  }

  items.forEach((item) => {
    const row = document.createElement('tr');
    row.innerHTML = columns.map((column) => {
      let value;

      if (column.format === 'date') {
        value = formatDateTime(item[column.key]);
      } else if (type === 'payment' && column.key === 'currency') {
        value = 'RM';
      } else if (type === 'payment' && column.key === 'amount') {
        const amount = Number(item[column.key] || 0);
        value = `RM ${amount.toFixed(2)}`;
      } else if (type === 'trainer' && column.key === 'hourly_rate') {
        const hourlyRate = Number(item[column.key] || 0);
        value = `RM ${hourlyRate.toFixed(2)}`;
      } else if (type === 'class' && column.key === 'price') {
        const classPrice = Number(item[column.key] || 0);
        value = `RM ${classPrice.toFixed(2)}`;
      } else {
        value = safeCell(item[column.key]);
      }

      return `<td>${value}</td>`;
    }).join('');
    body.appendChild(row);
  });
}

async function loadTrainers() {
  try {
    const result = await apiRequest('/trainers', 'GET', null, ensureAdminToken());
    renderRows('trainer', result.data);
    setStatus('status-box', `Loaded ${result.data.length} trainer record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadClasses() {
  try {
    const result = await apiRequest('/classes', 'GET', null, ensureAdminToken());
    renderRows('class', result.data);
    setStatus('status-box', `Loaded ${result.data.length} class record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadBookings() {
  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureAdminToken());
    renderRows('booking', result.data);
    setStatus('status-box', `Loaded ${result.data.length} booking record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadPayments() {
  try {
    const result = await apiRequest('/payments', 'GET', null, ensureAdminToken());
    renderRows('payment', result.data);
    setStatus('status-box', `Loaded ${result.data.length} payment record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function updateBooking(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const bookingId = Number(document.getElementById('update-booking-id').value);
    const status = document.getElementById('update-booking-status').value;

    const result = await apiRequest(`/bookings/${bookingId}`, 'PATCH', { booking_status: status }, ensureAdminToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function updatePayment(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const paymentId = Number(document.getElementById('update-payment-id').value);
    const status = document.getElementById('update-payment-status').value;
    const payload = { payment_status: status };

    if (status === 'paid') {
      payload.provider_transaction_id = `manual_${Date.now()}`;
    }

    const result = await apiRequest(`/payments/${paymentId}`, 'PATCH', payload, ensureAdminToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

const adminLoginForm = document.getElementById('admin-login-form');
if (adminLoginForm) adminLoginForm.addEventListener('submit', adminLogin);

const adminLogoutBtn = document.getElementById('btn-admin-logout');
if (adminLogoutBtn) adminLogoutBtn.addEventListener('click', adminLogout);

const trainerForm = document.getElementById('trainer-form');
if (trainerForm) trainerForm.addEventListener('submit', createTrainer);

const classForm = document.getElementById('class-form');
if (classForm) classForm.addEventListener('submit', createClass);

const btnListTrainers = document.getElementById('btn-list-trainers');
if (btnListTrainers) btnListTrainers.addEventListener('click', loadTrainers);

const btnListClasses = document.getElementById('btn-list-classes');
if (btnListClasses) btnListClasses.addEventListener('click', loadClasses);

const btnListBookings = document.getElementById('btn-list-bookings');
if (btnListBookings) btnListBookings.addEventListener('click', loadBookings);

const btnListPayments = document.getElementById('btn-list-payments');
if (btnListPayments) btnListPayments.addEventListener('click', loadPayments);

const bookingUpdateForm = document.getElementById('booking-update-form');
if (bookingUpdateForm) bookingUpdateForm.addEventListener('submit', updateBooking);

const paymentUpdateForm = document.getElementById('payment-update-form');
if (paymentUpdateForm) paymentUpdateForm.addEventListener('submit', updatePayment);

renderAdminSessionInfo();
