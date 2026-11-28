const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 500, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors || {};
  }
}

let refreshPromise = null;
let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function performRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => {
        if (!res.ok) {
          throw new ApiError('Session expired. Please sign in again.', res.status);
        }
        return res.json();
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function parseErrorResponse(response) {
  try {
    const data = await response.json();
    return new ApiError(
      data.message || `Request failed (${response.status})`,
      response.status,
      data.fieldErrors || {}
    );
  } catch {
    return new ApiError(`Request failed (${response.status})`, response.status);
  }
}

export async function apiRequest(path, options = {}, config = {}) {
  const { skipAuthRefresh = false } = config;
  const url = `${API_BASE_URL}${path}`;

  const fetchOptions = {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch {
    throw new ApiError(
      'Unable to reach the SignBridge server. Please check that the backend is running.',
      0
    );
  }

  const isAuthEndpoint =
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/signup') ||
    path.startsWith('/api/auth/refresh');

  if (response.status === 401 && !skipAuthRefresh && !isAuthEndpoint) {
    try {
      await performRefresh();
      response = await fetch(url, fetchOptions);
    } catch (refreshErr) {
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
      throw refreshErr;
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}
