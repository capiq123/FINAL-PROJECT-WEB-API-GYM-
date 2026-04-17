const MEMBER_TOKEN_KEY = 'GYM_MEMBER_TOKEN';

function memberToken() {
  return getToken(MEMBER_TOKEN_KEY);
}

function ensureMemberToken() {
  const token = memberToken();
  if (!token) {
    throw new Error('Please login first');
  }
  return token;
}

async function registerMember() {
  clearStatus('member-status');
  try {
    const payload = {
      full_name: document.getElementById('register-fullname').value.trim(),
      email: document.getElementById('register-email').value.trim(),
      password: document.getElementById('register-password').value,
      phone: document.getElementById('register-phone').value.trim(),
    };

    const result = await apiRequest('/auth/register', 'POST', payload);
    setStatus('member-status', result.message);
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

async function loginMember() {
  clearStatus('member-status');
  try {
    const payload = {
      email: document.getElementById('login-email').value.trim(),
      password: document.getElementById('login-password').value,
    };

    const result = await apiRequest('/auth/login', 'POST', payload);
    setToken(MEMBER_TOKEN_KEY, result.data.token);
    setStatus('member-status', 'Login successful');
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

function logoutMember() {
  clearToken(MEMBER_TOKEN_KEY);
  setStatus('member-status', 'Logged out successfully');
}

async function loadClasses() {
  clearStatus('member-status');
  try {
    const result = await apiRequest('/classes', 'GET', null, ensureMemberToken());
    const body = document.getElementById('classes-body');
    body.innerHTML = '';

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${item.id}</td>
        <td>${item.title || ''}</td>
        <td>${item.class_type || ''}</td>
        <td>${item.start_time || ''}</td>
        <td>${item.location || ''}</td>
        <td>${item.price || ''}</td>
      `;
      body.appendChild(row);
    });
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

async function createBooking() {
  clearStatus('member-status');
  try {
    const payload = {
      class_id: Number(document.getElementById('booking-class-id').value),
      notes: document.getElementById('booking-notes').value.trim(),
    };

    const result = await apiRequest('/bookings', 'POST', payload, ensureMemberToken());
    setStatus('member-status', result.message);
    await loadBookings();
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

async function loadBookings() {
  clearStatus('member-status');
  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureMemberToken());
    const body = document.getElementById('bookings-body');
    body.innerHTML = '';

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${item.id}</td>
        <td>${item.class_title || item.class_id}</td>
        <td>${item.booking_status || ''}</td>
        <td>${item.booked_at || ''}</td>
      `;
      body.appendChild(row);
    });
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

async function createPayment() {
  clearStatus('member-status');
  try {
    const payload = {
      booking_id: Number(document.getElementById('payment-booking-id').value),
      payment_method: document.getElementById('payment-method').value,
      provider: document.getElementById('payment-provider').value,
    };

    const result = await apiRequest('/payments', 'POST', payload, ensureMemberToken());
    setStatus('member-status', result.message);
    await loadPayments();
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

async function loadPayments() {
  clearStatus('member-status');
  try {
    const result = await apiRequest('/payments', 'GET', null, ensureMemberToken());
    const body = document.getElementById('payments-body');
    body.innerHTML = '';

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${item.id}</td>
        <td>${item.booking_id}</td>
        <td>${item.amount}</td>
        <td>${item.payment_status}</td>
        <td>${item.provider}</td>
      `;
      body.appendChild(row);
    });
  } catch (error) {
    setStatus('member-status', error.message, true);
  }
}

document.getElementById('btn-register').addEventListener('click', registerMember);
document.getElementById('btn-login').addEventListener('click', loginMember);
document.getElementById('btn-logout').addEventListener('click', logoutMember);
document.getElementById('btn-load-classes').addEventListener('click', loadClasses);
document.getElementById('btn-create-booking').addEventListener('click', createBooking);
document.getElementById('btn-load-bookings').addEventListener('click', loadBookings);
document.getElementById('btn-create-payment').addEventListener('click', createPayment);
document.getElementById('btn-load-payments').addEventListener('click', loadPayments);
