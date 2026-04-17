const MEMBER_TOKEN_KEY = 'GYM_MEMBER_TOKEN';

requireAuthRole({
  storageKey: MEMBER_TOKEN_KEY,
  role: 'member',
  loginPage: './login.html',
  allowPages: ['index.html', 'register.html', 'login.html', 'classes.html', 'create-booking.html', 'my-bookings.html', 'create-payment.html', 'my-payments.html', 'checkout.html'],
});

if (
  window.location.pathname.endsWith('/member/login.html')
  || window.location.pathname.endsWith('/member/register.html')
) {
  const token = getToken(MEMBER_TOKEN_KEY);
  if (token && getTokenRole(token) === 'member') {
    window.location.href = './index.html';
  }
}

function renderMemberPortalActions() {
  const token = getToken(MEMBER_TOKEN_KEY);
  const isMemberLoggedIn = Boolean(token && getTokenRole(token) === 'member');

  removePortalCards([
    '.card[href="./register.html"]',
    '.card[href="./login.html"]',
  ], isMemberLoggedIn);
}

renderMemberPortalActions();

function ensureMemberToken() {
  const token = getToken(MEMBER_TOKEN_KEY);
  if (!token) {
    throw new Error('Please login first');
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

async function registerMember(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      full_name: document.getElementById('register-fullname').value.trim(),
      email: document.getElementById('register-email').value.trim(),
      password: document.getElementById('register-password').value,
      phone: document.getElementById('register-phone').value.trim(),
    };

    const result = await apiRequest('/auth/register', 'POST', payload);
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loginMember(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      email: document.getElementById('login-email').value.trim(),
      password: document.getElementById('login-password').value,
    };

    const result = await apiRequest('/auth/login', 'POST', payload);
    setToken(MEMBER_TOKEN_KEY, result.data.token);
    setStatus('status-box', 'Login successful');
    setTimeout(() => {
      window.location.href = './index.html';
    }, 500);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

function logoutMember() {
  clearToken(MEMBER_TOKEN_KEY);
  sessionStorage.clear();
  localStorage.clear();
  setTimeout(() => {
    window.location.href = '../index.html';
  }, 100);
}

function renderMemberSessionInfo() {
  const topNav = document.querySelector('.top-nav');
  if (!topNav || document.getElementById('member-session-info')) {
    return;
  }

  const token = getToken(MEMBER_TOKEN_KEY);
  if (!token) {
    return;
  }

  const tokenRole = getTokenRole(token);
  if (tokenRole && tokenRole !== 'member') {
    return;
  }

  const payload = decodeJwtPayload(token);
  const username = payload?.full_name || 'Member';

  const existingLogoutBtn = document.getElementById('btn-logout');
  if (existingLogoutBtn) {
    existingLogoutBtn.style.display = 'inline-flex';
    if (existingLogoutBtn.dataset.bound !== 'true') {
      existingLogoutBtn.addEventListener('click', logoutMember);
      existingLogoutBtn.dataset.bound = 'true';
    }
  }

  const wrapper = document.createElement('div');
  wrapper.id = 'member-session-info';
  wrapper.className = 'actions';
  wrapper.style.marginLeft = 'auto';

  const label = document.createElement('span');
  label.className = 'session-badge';
  label.textContent = username;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'logout-btn';
  button.textContent = 'Logout';
  button.addEventListener('click', logoutMember);

  wrapper.appendChild(label);
  wrapper.appendChild(button);
  topNav.appendChild(wrapper);
}

async function loadClasses() {
  clearStatus('status-box');
  try {
    const result = await apiRequest('/classes', 'GET', null, ensureMemberToken());
    const body = document.getElementById('table-body');
    if (!body) return;
    body.innerHTML = '';

    if (!Array.isArray(result.data) || result.data.length === 0) {
      renderEmptyRow(body, 6);
      setStatus('status-box', 'Loaded 0 class record(s).');
      return;
    }

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      const classPrice = Number(item.price || 0);
      row.innerHTML = `<td>${safeCell(item.id)}</td><td>${safeCell(item.title)}</td><td>${safeCell(item.class_type)}</td><td>${formatDateTime(item.start_time)}</td><td>${safeCell(item.location)}</td><td>RM ${classPrice.toFixed(2)}</td>`;
      body.appendChild(row);
    });

    setStatus('status-box', `Loaded ${result.data.length} class record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function createBooking(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const classInput = document.getElementById('booking-class-id');
    if (classInput && classInput.tagName === 'SELECT') {
      if (!classInput.value) {
        throw new Error('Please select a class first');
      }

      const selectedOption = classInput.options[classInput.selectedIndex];
      if (!selectedOption || !selectedOption.dataset.classId) {
        throw new Error('Selected class is invalid. Please refresh classes and try again');
      }
    }

    const payload = {
      class_id: Number(document.getElementById('booking-class-id').value),
      notes: document.getElementById('booking-notes').value.trim(),
    };

    const result = await apiRequest('/bookings', 'POST', payload, ensureMemberToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadBookingClassOptions() {
  const classSelect = document.getElementById('booking-class-id');
  if (!classSelect || classSelect.tagName !== 'SELECT') {
    return;
  }

  clearStatus('status-box');

  try {
    const result = await apiRequest('/classes', 'GET', null, ensureMemberToken());
    classSelect.innerHTML = '<option value="">Select class...</option>';

    if (!Array.isArray(result.data) || result.data.length === 0) {
      setStatus('status-box', 'No classes available yet. Please wait for admin to create classes.', true);
      return;
    }

    result.data.forEach((item) => {
      const option = document.createElement('option');
      option.value = String(item.id);
      option.dataset.classId = String(item.id);
      const readableStartTime = formatDateTime(item.start_time);
      const amount = Number(item.price || 0);
      option.textContent = `#${item.id} - ${item.title || 'Untitled Class'} • ${readableStartTime} • RM ${amount.toFixed(2)}`;
      classSelect.appendChild(option);
    });
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function loadBookings() {
  clearStatus('status-box');

  try {
    const result = await apiRequest('/bookings', 'GET', null, ensureMemberToken());
    const body = document.getElementById('table-body');
    if (!body) return;
    body.innerHTML = '';

    if (!Array.isArray(result.data) || result.data.length === 0) {
      renderEmptyRow(body, 4);
      setStatus('status-box', 'Loaded 0 booking record(s).');
      return;
    }

    result.data.forEach((item) => {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${safeCell(item.id)}</td><td>${safeCell(item.class_title || item.class_id)}</td><td>${safeCell(item.booking_status)}</td><td>${formatDateTime(item.booked_at)}</td>`;
      body.appendChild(row);
    });

    setStatus('status-box', `Loaded ${result.data.length} booking record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function createPayment(event) {
  event.preventDefault();
  clearStatus('status-box');

  try {
    const payload = {
      booking_id: Number(document.getElementById('payment-booking-id').value),
      payment_method: document.getElementById('payment-method').value,
      provider: document.getElementById('payment-provider').value,
    };

    const result = await apiRequest('/payments', 'POST', payload, ensureMemberToken());
    setStatus('status-box', result.message);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

const paymentPageState = {
  payments: [],
  pendingPayments: [],
  historyPayments: [],
  selectedBookingId: null,
  selectedPayment: null,
  stripe: null,
  elements: null,
  cardNumberElement: null,
  cardExpiryElement: null,
  cardCvcElement: null,
  stripeConfigured: false,
  cardNumberComplete: false,
  cardExpiryComplete: false,
  cardCvcComplete: false,
  processing: false,
  manualCardMode: false,
};

function isStripePublishableKeyConfigured(key) {
  return Boolean(
    key
    && /^pk_(test|live)_/.test(key)
    && key !== 'pk_test_51234567890123456789'
  );
}

function isStripePublishableKeyFormatValid(key) {
  return Boolean(key && /^pk_(test|live)_/.test(key));
}

function updatePaymentCheckoutState() {
  const confirmBtn = document.getElementById('btn-confirm-payment');
  const cancelBtn = document.getElementById('btn-cancel-payment');
  const billingNameInput = document.getElementById('checkout-billing-name');

  if (!confirmBtn || !cancelBtn || !billingNameInput) {
    return;
  }

  const billingName = billingNameInput.value.trim();
  const selectedAmount = Number(paymentPageState.selectedPayment?.amount || 0);

  const canSubmit = Boolean(
    paymentPageState.selectedPayment
    && (paymentPageState.stripeConfigured || paymentPageState.manualCardMode)
    && !paymentPageState.processing
    && billingName
    && paymentPageState.cardNumberComplete
    && paymentPageState.cardExpiryComplete
    && paymentPageState.cardCvcComplete
  );

  confirmBtn.disabled = !canSubmit;
  cancelBtn.disabled = !paymentPageState.selectedPayment || paymentPageState.processing;
  confirmBtn.textContent = paymentPageState.processing
    ? 'Processing...'
    : `Confirm Payment${selectedAmount > 0 ? ` (RM ${selectedAmount.toFixed(2)})` : ''}`;
}

function mountManualCardFallbackInputs() {
  const cardNumberHost = document.getElementById('stripe-card-number');
  const cardExpiryHost = document.getElementById('stripe-card-expiry');
  const cardCvcHost = document.getElementById('stripe-card-cvc');

  if (!cardNumberHost || !cardExpiryHost || !cardCvcHost) {
    return;
  }

  paymentPageState.manualCardMode = true;

  cardNumberHost.innerHTML = '<input id="manual-card-number" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="16-digit card number" style="width:100%; border:none; outline:none; background:transparent;" />';
  cardExpiryHost.innerHTML = '<input id="manual-card-expiry" type="text" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" style="width:100%; border:none; outline:none; background:transparent;" />';
  cardCvcHost.innerHTML = '<input id="manual-card-cvc" type="text" inputmode="numeric" autocomplete="cc-csc" placeholder="3-4 digits" style="width:100%; border:none; outline:none; background:transparent;" />';

  const numberInput = document.getElementById('manual-card-number');
  const expiryInput = document.getElementById('manual-card-expiry');
  const cvcInput = document.getElementById('manual-card-cvc');

  const syncState = () => {
    const number = (numberInput?.value || '').replace(/\D/g, '');
    const expiry = (expiryInput?.value || '').trim();
    const cvc = (cvcInput?.value || '').replace(/\D/g, '');

    paymentPageState.cardNumberComplete = number.length >= 13;
    paymentPageState.cardExpiryComplete = /^\d{2}\/\d{2}$/.test(expiry);
    paymentPageState.cardCvcComplete = cvc.length >= 3 && cvc.length <= 4;
    updatePaymentCheckoutState();
  };

  if (numberInput) numberInput.addEventListener('input', syncState);
  if (expiryInput) {
    expiryInput.addEventListener('input', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      const digits = target.value.replace(/\D/g, '').slice(0, 4);
      target.value = digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
      syncState();
    });
  }
  if (cvcInput) cvcInput.addEventListener('input', syncState);

  syncState();
}

function renderPendingPayments() {
  const list = document.getElementById('pending-payments-list');
  if (!list) {
    return;
  }

  list.innerHTML = '';

  if (paymentPageState.pendingPayments.length === 0) {
    list.innerHTML = '<div class="payment-card-item"><p>No pending payments.</p></div>';
    return;
  }

  paymentPageState.pendingPayments.forEach((item) => {
    const amount = Number(item.amount || 0);
    const isActive = Number(item.booking_id) === Number(paymentPageState.selectedBookingId);
    const card = document.createElement('article');
    card.className = 'payment-card-item';
    card.style.borderColor = isActive ? '#0ea5e9' : '#d6dee8';
    card.innerHTML = `
      <strong>${safeCell(item.class_title || `Booking #${item.booking_id}`)}</strong>
      <p>Booking #${safeCell(item.booking_id)}</p>
      <p>Amount: RM ${amount.toFixed(2)}</p>
      <button class="payment-pay-now-btn" data-booking-id="${safeCell(item.booking_id)}" type="button">Pay Now</button>
    `;
    list.appendChild(card);
  });
}

function renderPaymentHistory() {
  const list = document.getElementById('payment-history-list');
  if (!list) {
    return;
  }

  list.innerHTML = '';

  if (paymentPageState.historyPayments.length === 0) {
    list.innerHTML = '<div class="payment-card-item"><p>No payment history yet.</p></div>';
    return;
  }

  paymentPageState.historyPayments.forEach((item) => {
    const amount = Number(item.amount || 0);
    const paymentLabel = item.id ? `Payment #${safeCell(item.id)}` : `Booking #${safeCell(item.booking_id)}`;

    const card = document.createElement('article');
    card.className = 'payment-card-item';
    card.innerHTML = `
      <strong>${paymentLabel}</strong>
      <p>Class: ${safeCell(item.class_title || item.class_id)}</p>
      <p>Amount: RM ${amount.toFixed(2)}</p>
      <p>Method: ${safeCell(item.payment_method)}</p>
      <p>Status: ${safeCell(item.payment_status)}</p>
      <p>Transaction ID: ${safeCell(item.provider_transaction_id)}</p>
      <p>Payment Date: ${formatDateTime(item.paid_at || item.created_at)}</p>
    `;
    list.appendChild(card);
  });
}

function setSelectedPayment(bookingId) {
  const selected = paymentPageState.pendingPayments.find(
    (item) => Number(item.booking_id) === Number(bookingId)
  ) || null;

  paymentPageState.selectedBookingId = selected ? Number(selected.booking_id) : null;
  paymentPageState.selectedPayment = selected;

  const label = document.getElementById('checkout-selected-booking');
  if (label) {
    if (selected) {
      const amount = Number(selected.amount || 0);
      label.textContent = `Booking #${selected.booking_id} - ${safeCell(selected.class_title || selected.class_id)} - RM ${amount.toFixed(2)}`;
    } else {
      label.textContent = 'Select a pending payment to continue.';
    }
  }

  renderPendingPayments();
  updatePaymentCheckoutState();
}

function clearSelectedPayment() {
  setSelectedPayment(null);
}

function mountStripePaymentElements(publishableKey) {
  paymentPageState.stripe = Stripe(publishableKey);
  paymentPageState.elements = paymentPageState.stripe.elements();

  const style = {
    base: {
      color: '#334155',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '16px',
      '::placeholder': {
        color: '#94a3b8',
      },
    },
    invalid: {
      color: '#b91c1c',
    },
  };

  paymentPageState.cardNumberElement = paymentPageState.elements.create('cardNumber', { style });
  paymentPageState.cardExpiryElement = paymentPageState.elements.create('cardExpiry', { style });
  paymentPageState.cardCvcElement = paymentPageState.elements.create('cardCvc', { style });

  paymentPageState.cardNumberElement.mount('#stripe-card-number');
  paymentPageState.cardExpiryElement.mount('#stripe-card-expiry');
  paymentPageState.cardCvcElement.mount('#stripe-card-cvc');

  paymentPageState.cardNumberElement.on('change', (event) => {
    paymentPageState.cardNumberComplete = Boolean(event.complete);
    if (event.error) {
      setStatus('status-box', event.error.message, true);
    }
    updatePaymentCheckoutState();
  });

  paymentPageState.cardExpiryElement.on('change', (event) => {
    paymentPageState.cardExpiryComplete = Boolean(event.complete);
    if (event.error) {
      setStatus('status-box', event.error.message, true);
    }
    updatePaymentCheckoutState();
  });

  paymentPageState.cardCvcElement.on('change', (event) => {
    paymentPageState.cardCvcComplete = Boolean(event.complete);
    if (event.error) {
      setStatus('status-box', event.error.message, true);
    }
    updatePaymentCheckoutState();
  });

  paymentPageState.stripeConfigured = true;
  updatePaymentCheckoutState();
}

async function initializePaymentCheckout() {
  const checkoutForm = document.getElementById('payment-checkout-form');
  if (!checkoutForm) {
    return;
  }

  try {
    const keyData = await apiRequest('/payments/stripe-key', 'GET', null, ensureMemberToken());
    if (!isStripePublishableKeyFormatValid(keyData.publishableKey)) {
      paymentPageState.stripeConfigured = false;
      setStatus('status-box', 'Stripe publishable key is missing or invalid in .env.', true);
      mountManualCardFallbackInputs();
      updatePaymentCheckoutState();
      return;
    }

    if (!isStripePublishableKeyConfigured(keyData.publishableKey) || keyData.isConfigured === false) {
      paymentPageState.stripeConfigured = false;
      mountManualCardFallbackInputs();
      setStatus('status-box', 'Stripe keys are still placeholders. Card fields are editable in demo mode, but real payment requires valid Stripe keys.', true);
      updatePaymentCheckoutState();
      return;
    }

    mountStripePaymentElements(keyData.publishableKey);
  } catch (error) {
    paymentPageState.stripeConfigured = false;
    mountManualCardFallbackInputs();
    setStatus('status-box', error.message || 'Failed to initialize payment elements', true);
    updatePaymentCheckoutState();
  }
}

async function loadPayments() {
  clearStatus('status-box');

  try {
    const result = await apiRequest('/payments', 'GET', null, ensureMemberToken());
    if (!Array.isArray(result.data)) {
      setStatus('status-box', 'Invalid payment response from server', true);
      return;
    }

    paymentPageState.payments = [...result.data];
    paymentPageState.pendingPayments = paymentPageState.payments.filter((item) => item.payment_status === 'pending');
    paymentPageState.historyPayments = paymentPageState.payments.filter((item) => item.payment_status !== 'pending');

    renderPendingPayments();
    renderPaymentHistory();

    if (
      paymentPageState.selectedBookingId
      && !paymentPageState.pendingPayments.some((item) => Number(item.booking_id) === Number(paymentPageState.selectedBookingId))
    ) {
      clearSelectedPayment();
    }

    if (!paymentPageState.selectedPayment && paymentPageState.pendingPayments.length > 0) {
      setSelectedPayment(paymentPageState.pendingPayments[0].booking_id);
    }

    setStatus('status-box', `Loaded ${paymentPageState.payments.length} payment record(s).`);
  } catch (error) {
    setStatus('status-box', error.message, true);
  }
}

async function submitCheckoutPayment(event) {
  event.preventDefault();
  clearStatus('status-box');

  if (!paymentPageState.selectedPayment) {
    setStatus('status-box', 'Please select a pending payment first.', true);
    return;
  }

  const billingNameInput = document.getElementById('checkout-billing-name');
  const billingName = billingNameInput ? billingNameInput.value.trim() : '';

  if (!billingName) {
    setStatus('status-box', 'Please enter billing name.', true);
    return;
  }

  paymentPageState.processing = true;
  updatePaymentCheckoutState();

  try {
    if (paymentPageState.manualCardMode && !paymentPageState.stripeConfigured) {
      const token = ensureMemberToken();
      let paymentId = paymentPageState.selectedPayment.id;

      if (!paymentId) {
        const createResult = await apiRequest(
          '/payments',
          'POST',
          {
            booking_id: Number(paymentPageState.selectedPayment.booking_id),
            payment_method: 'card',
            provider: 'manual',
          },
          token
        );
        paymentId = createResult?.data?.id;
      }

      if (!paymentId) {
        throw new Error('Unable to create payment record for demo confirmation.');
      }

      await apiRequest(
        `/payments/${paymentId}`,
        'PATCH',
        {
          payment_status: 'paid',
          provider_transaction_id: `demo_${Date.now()}`,
          paid_at: new Date().toISOString(),
        },
        token
      );

      setStatus('status-box', 'Payment marked as paid (demo mode). Updating records...');
      clearSelectedPayment();
      if (billingNameInput) {
        billingNameInput.value = '';
      }
      await loadPayments();
      return;
    }

    if (!paymentPageState.stripeConfigured || !paymentPageState.cardNumberElement) {
      setStatus('status-box', 'Stripe is not initialized. Configure keys and refresh.', true);
      return;
    }

    const intentData = await apiRequest(
      '/payments/create-intent',
      'POST',
      { booking_id: Number(paymentPageState.selectedPayment.booking_id) },
      ensureMemberToken()
    );

    const stripeResult = await paymentPageState.stripe.confirmCardPayment(intentData.clientSecret, {
      payment_method: {
        card: paymentPageState.cardNumberElement,
        billing_details: {
          name: billingName,
        },
      },
    });

    if (stripeResult.error) {
      throw new Error(stripeResult.error.message || 'Card payment failed');
    }

    if (!stripeResult.paymentIntent || stripeResult.paymentIntent.status !== 'succeeded') {
      throw new Error('Payment was not completed.');
    }

    await apiRequest(
      '/payments/confirm',
      'POST',
      {
        booking_id: Number(paymentPageState.selectedPayment.booking_id),
        stripe_transaction_id: stripeResult.paymentIntent.id,
      },
      ensureMemberToken()
    );

    setStatus('status-box', 'Payment successful. Updating records...');
    clearSelectedPayment();
    if (billingNameInput) {
      billingNameInput.value = '';
    }
    await loadPayments();
  } catch (error) {
    setStatus('status-box', error.message || 'Payment failed', true);
  } finally {
    paymentPageState.processing = false;
    updatePaymentCheckoutState();
  }
}

const registerForm = document.getElementById('register-form');
if (registerForm) registerForm.addEventListener('submit', registerMember);

const loginForm = document.getElementById('login-form');
if (loginForm) loginForm.addEventListener('submit', loginMember);

const logoutBtn = document.getElementById('btn-logout');
if (logoutBtn) logoutBtn.addEventListener('click', logoutMember);

const loadClassesBtn = document.getElementById('btn-load-classes');
if (loadClassesBtn) loadClassesBtn.addEventListener('click', loadClasses);

const bookingForm = document.getElementById('booking-form');
if (bookingForm) bookingForm.addEventListener('submit', createBooking);

const refreshBookingClassesBtn = document.getElementById('btn-refresh-booking-classes');
if (refreshBookingClassesBtn) refreshBookingClassesBtn.addEventListener('click', loadBookingClassOptions);

if (bookingForm) {
  loadBookingClassOptions();
}

const loadBookingsBtn = document.getElementById('btn-load-bookings');
if (loadBookingsBtn) loadBookingsBtn.addEventListener('click', loadBookings);

const paymentForm = document.getElementById('payment-form');
if (paymentForm) paymentForm.addEventListener('submit', createPayment);

const loadPaymentsBtn = document.getElementById('btn-load-payments');
if (loadPaymentsBtn) loadPaymentsBtn.addEventListener('click', loadPayments);

const pendingPaymentsList = document.getElementById('pending-payments-list');
if (pendingPaymentsList) {
  pendingPaymentsList.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (!target.classList.contains('payment-pay-now-btn')) {
      return;
    }

    const bookingId = target.getAttribute('data-booking-id');
    if (!bookingId) {
      return;
    }

    setSelectedPayment(Number(bookingId));
  });
}

const cancelPaymentBtn = document.getElementById('btn-cancel-payment');
if (cancelPaymentBtn) cancelPaymentBtn.addEventListener('click', clearSelectedPayment);

const checkoutBillingName = document.getElementById('checkout-billing-name');
if (checkoutBillingName) checkoutBillingName.addEventListener('input', updatePaymentCheckoutState);

const paymentCheckoutForm = document.getElementById('payment-checkout-form');
if (paymentCheckoutForm) {
  paymentCheckoutForm.addEventListener('submit', submitCheckoutPayment);
  loadPayments();
  initializePaymentCheckout();
}

renderMemberSessionInfo();

document.addEventListener('DOMContentLoaded', renderMemberSessionInfo);
