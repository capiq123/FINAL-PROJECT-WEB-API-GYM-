const ADMIN_TOKEN_KEY = 'GYM_ADMIN_TOKEN';

function adminToken() {
  return getToken(ADMIN_TOKEN_KEY);
}

function ensureAdminToken() {
  const token = adminToken();
  if (!token) {
    throw new Error('Please login as admin first');
  }
  return token;
}

function toSqlDateTime(localDateTimeValue) {
  if (!localDateTimeValue) {
    return '';
  }
  return localDateTimeValue.replace('T', ' ') + ':00';
}

async function adminLogin() {
  clearStatus('admin-status');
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
    setStatus('admin-status', 'Admin login successful');
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

function adminLogout() {
  clearToken(ADMIN_TOKEN_KEY);
  setStatus('admin-status', 'Logged out successfully');
}

async function createTrainer() {
  clearStatus('admin-status');
  try {
    const payload = {
      user_id: Number(document.getElementById('trainer-user-id').value),
      specialization: document.getElementById('trainer-specialization').value.trim(),
      hourly_rate: Number(document.getElementById('trainer-hourly').value || 0),
      experience_years: Number(document.getElementById('trainer-exp').value || 0),
    };

    const result = await apiRequest('/trainers', 'POST', payload, ensureAdminToken());
    setStatus('admin-status', result.message);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function createClass() {
  clearStatus('admin-status');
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
    setStatus('admin-status', result.message);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

function renderAdminRows(type, items) {
  const body = document.getElementById('admin-table-body');
  body.innerHTML = '';

  items.forEach((item) => {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${item.id}</td><td>${type}</td><td>${JSON.stringify(item)}</td>`;
    body.appendChild(row);
  });
}

async function listTrainers() {
  try {
    const result = await apiRequest('/trainers', 'GET', null, ensureAdminToken());
    renderAdminRows('trainer', result.data);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function listClasses() {
  try {
    const result = await apiRequest('/classes', 'GET', null, ensureAdminToken());
    renderAdminRows('class', result.data);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function listBookings() {
  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureAdminToken());
    renderAdminRows('booking', result.data);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function listPayments() {
  try {
    const result = await apiRequest('/payments', 'GET', null, ensureAdminToken());
    renderAdminRows('payment', result.data);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function updateBookingStatus() {
  clearStatus('admin-status');
  try {
    const bookingId = Number(document.getElementById('update-booking-id').value);
    const status = document.getElementById('update-booking-status').value;

    const result = await apiRequest(
      `/bookings/${bookingId}`,
      'PATCH',
      { booking_status: status },
      ensureAdminToken()
    );

    setStatus('admin-status', result.message);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

async function updatePaymentStatus() {
  clearStatus('admin-status');
  try {
    const paymentId = Number(document.getElementById('update-payment-id').value);
    const status = document.getElementById('update-payment-status').value;

    const payload = { payment_status: status };
    if (status === 'paid') {
      payload.provider_transaction_id = `manual_${Date.now()}`;
    }

    const result = await apiRequest(
      `/payments/${paymentId}`,
      'PATCH',
      payload,
      ensureAdminToken()
    );

    setStatus('admin-status', result.message);
  } catch (error) {
    setStatus('admin-status', error.message, true);
  }
}

document.getElementById('btn-admin-login').addEventListener('click', adminLogin);
document.getElementById('btn-admin-logout').addEventListener('click', adminLogout);
document.getElementById('btn-create-trainer').addEventListener('click', createTrainer);
document.getElementById('btn-create-class').addEventListener('click', createClass);
document.getElementById('btn-list-trainers').addEventListener('click', listTrainers);
document.getElementById('btn-list-classes').addEventListener('click', listClasses);
document.getElementById('btn-list-bookings').addEventListener('click', listBookings);
document.getElementById('btn-list-payments').addEventListener('click', listPayments);
document.getElementById('btn-update-booking').addEventListener('click', updateBookingStatus);
document.getElementById('btn-update-payment').addEventListener('click', updatePaymentStatus);
