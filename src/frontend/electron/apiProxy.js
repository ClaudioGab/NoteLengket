/**
 * Satu-satunya jalur dari UI ke backend. Dijalankan di proses utama Electron,
 * sehingga backend tidak perlu membuka CORS untuk halaman web mana pun.
 */
let baseUrl = null;
const METHODS = ['GET', 'POST', 'PUT', 'DELETE'];

function setBackendUrl(url) {
  baseUrl = url;
}

async function apiRequest({ method, path, body } = {}) {
  if (!baseUrl) {
    return { ok: false, error: 'Backend belum siap.' };
  }
  if (!METHODS.includes(method) || typeof path !== 'string' || !path.startsWith('/api/')) {
    return { ok: false, error: 'Permintaan tidak diizinkan.' };
  }
  try {
    const response = await fetch(baseUrl + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000)
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) {
      const error = data?.message || data?.error || `HTTP ${response.status}`;
      return { ok: false, status: response.status, error };
    }
    return { ok: true, status: response.status, data };
  } catch {
    return { ok: false, error: 'Backend tidak bisa dihubungi. Periksa log backend StickyDesk.' };
  }
}

module.exports = { apiRequest, setBackendUrl };
