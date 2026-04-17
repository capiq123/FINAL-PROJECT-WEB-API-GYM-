function resolveApiBaseUrl() {
  const configured = (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL)
    ? String(window.APP_CONFIG.API_BASE_URL).trim()
    : '';

  if (!configured) {
    return 'http://localhost:5000/api/v1';
  }

  if (configured.startsWith(':')) {
    return `${window.location.protocol}//localhost${configured}`;
  }

  if (configured.startsWith('//')) {
    return `${window.location.protocol}${configured}`;
  }

  if (/^localhost:\d+/i.test(configured)) {
    return `${window.location.protocol}//${configured}`;
  }

  return configured;
}

const API_BASE_URL = resolveApiBaseUrl();

async function apiRequest(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = { success: false, message: 'Invalid JSON response from server' };
  }

  if (!response.ok) {
    throw new Error(data.message || `HTTP ${response.status}`);
  }

  return data;
}

function setStatus(elementId, message, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) {
    return;
  }

  el.textContent = message;
  el.className = `status show ${isError ? 'error' : 'success'}`;
}

function clearStatus(elementId) {
  const el = document.getElementById(elementId);
  if (!el) {
    return;
  }

  el.textContent = '';
  el.className = 'status';
}

function getToken(storageKey) {
  return localStorage.getItem(storageKey) || '';
}

function decodeJwtPayload(token) {
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) {
      return null;
    }

    const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(normalized);
    return JSON.parse(decoded);
  } catch (error) {
    return null;
  }
}

function getTokenRole(token) {
  const payload = decodeJwtPayload(token);
  return payload?.role || '';
}

function requireAuthRole({
  storageKey,
  role,
  loginPage,
  allowPages = [],
}) {
  const currentPage = window.location.pathname.split('/').pop();

  if (allowPages.includes(currentPage)) {
    return;
  }

  const token = getToken(storageKey);

  if (!token) {
    window.location.href = loginPage;
    return;
  }

  const tokenRole = getTokenRole(token);
  if (tokenRole !== role) {
    clearToken(storageKey);
    window.location.href = loginPage;
  }
}

function setToken(storageKey, token) {
  localStorage.setItem(storageKey, token);
}

function clearToken(storageKey) {
  localStorage.removeItem(storageKey);
}

function setCardDisabledState(card, isDisabled, label) {
  if (!card) {
    return;
  }

  if (isDisabled) {
    card.classList.add('card-disabled');
    card.setAttribute('aria-disabled', 'true');
    card.setAttribute('tabindex', '-1');
    card.setAttribute('title', label || 'Already logged in');

    if (!card.dataset.disabledBound) {
      card.addEventListener('click', (event) => {
        event.preventDefault();
      });
      card.dataset.disabledBound = 'true';
    }

    return;
  }

  card.classList.remove('card-disabled');
  card.removeAttribute('aria-disabled');
  card.removeAttribute('tabindex');
  card.removeAttribute('title');
}

function disablePortalCards(cardSelectors, isDisabled, label) {
  cardSelectors.forEach((selector) => {
    const card = document.querySelector(selector);
    setCardDisabledState(card, isDisabled, label);
  });
}

function removePortalCards(cardSelectors, shouldRemove) {
  if (!shouldRemove) {
    return;
  }

  cardSelectors.forEach((selector) => {
    const card = document.querySelector(selector);
    if (card) {
      card.remove();
    }
  });
}
