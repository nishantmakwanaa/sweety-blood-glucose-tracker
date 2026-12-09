const API_BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(status, message, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const errObj = data?.error || {};
    throw new ApiError(
      response.status,
      errObj.message || 'Request failed. Please try again.',
      errObj.code || 'API_ERROR',
      errObj.details || null
    );
  }

  return data;
}

export const authApi = {
  register(payload) {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload) {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return request('/api/auth/logout', {
      method: 'POST',
    });
  },
  me() {
    return request('/api/auth/me');
  },
};

export const readingsApi = {
  list(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    return request(`/api/readings${qs ? `?${qs}` : ''}`);
  },
  create(payload) {
    return request('/api/readings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return request(`/api/readings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return request(`/api/readings/${id}`, {
      method: 'DELETE',
    });
  },
};

export const reportsApi = {
  daily(date) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/api/reports/daily${qs}`);
  },
  monthToDate(date) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/api/reports/month-to-date${qs}`);
  },
  monthly(month) {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return request(`/api/reports/monthly${qs}`);
  },
};
