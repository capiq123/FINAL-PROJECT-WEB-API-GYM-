const TRAINER_TOKEN_KEY = 'GYM_TRAINER_TOKEN';

function trainerToken() {
  return getToken(TRAINER_TOKEN_KEY);
}

function ensureTrainerToken() {
  const token = trainerToken();
  if (!token) {
    throw new Error('Please login as trainer first');
  }
  return token;
}

async function trainerLogin() {
  clearStatus('trainer-status');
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
    setStatus('trainer-status', 'Trainer login successful');
  } catch (error) {
    setStatus('trainer-status', error.message, true);
  }
}

function trainerLogout() {
  clearToken(TRAINER_TOKEN_KEY);
  setStatus('trainer-status', 'Logged out successfully');
}

async function loadTrainerClasses() {
  clearStatus('trainer-status');
  try {
    const result = await apiRequest('/classes', 'GET', null, ensureTrainerToken());
    const body = document.getElementById('trainer-classes-body');
    body.innerHTML = '';

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${item.id}</td>
        <td>${item.title || ''}</td>
        <td>${item.start_time || ''}</td>
        <td>${item.location || ''}</td>
        <td>${item.status || ''}</td>
      `;
      body.appendChild(row);
    });
  } catch (error) {
    setStatus('trainer-status', error.message, true);
  }
}

async function loadTrainerBookings() {
  clearStatus('trainer-status');
  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureTrainerToken());
    const body = document.getElementById('trainer-bookings-body');
    body.innerHTML = '';

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${item.id}</td>
        <td>${item.user_id}</td>
        <td>${item.class_id}</td>
        <td>${item.booking_status || ''}</td>
        <td>${item.class_title || ''}</td>
      `;
      body.appendChild(row);
    });
  } catch (error) {
    setStatus('trainer-status', error.message, true);
  }
}

async function updateTrainerBookingStatus() {
  clearStatus('trainer-status');
  try {
    const bookingId = Number(document.getElementById('trainer-booking-id').value);
    const bookingStatus = document.getElementById('trainer-booking-status').value;

    const result = await apiRequest(
      `/bookings/${bookingId}`,
      'PATCH',
      { booking_status: bookingStatus },
      ensureTrainerToken()
    );

    setStatus('trainer-status', result.message);
    await loadTrainerBookings();
  } catch (error) {
    setStatus('trainer-status', error.message, true);
  }
}

document.getElementById('btn-trainer-login').addEventListener('click', trainerLogin);
document.getElementById('btn-trainer-logout').addEventListener('click', trainerLogout);
document.getElementById('btn-trainer-classes').addEventListener('click', loadTrainerClasses);
document.getElementById('btn-trainer-bookings').addEventListener('click', loadTrainerBookings);
document.getElementById('btn-trainer-update-booking').addEventListener('click', updateTrainerBookingStatus);
