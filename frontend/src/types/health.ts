// Response of GET /api/health/ (backend/config/views.py).
export interface Health {
  status: 'ok' | 'error'
  database: 'ok' | 'unreachable'
}
