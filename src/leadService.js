// Talks to the lead API hosted on Hostinger (public/api/leads.php).
// Every lead is also kept in this browser (localStorage) as a fallback.

import { leadTrackingFields, trackLead } from './tracking'

const LEADS_KEY = 'kv_leads'
const SESSION_KEY = 'kv_owner_session'
const API = '/api/leads.php'

async function call(action, { method = 'GET', body, session } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (session?.token) headers['X-KV-Token'] = session.token

  let response
  try {
    response = await fetch(`${API}?action=${action}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // Lets the browser finish saving a lead even if WhatsApp opens / the app switches
      keepalive: action === 'create',
    })
  } catch {
    throw new Error('Could not reach the server. Check your internet connection.')
  }

  let data = {}
  try {
    data = await response.json()
  } catch {
    // PHP not running (e.g. local preview) or an HTML error page
  }
  if (!response.ok || data.error) {
    const error = new Error(data.error || 'The lead system is not available right now.')
    error.status = response.status
    throw error
  }
  return data
}

export function getLocalLeads() {
  try {
    return JSON.parse(localStorage.getItem(LEADS_KEY) || '[]')
  } catch {
    return []
  }
}

export function persistLead(formLead) {
  // Where the visitor came from (ad / campaign / Google) travels with every lead
  const tracking = leadTrackingFields()
  const lead = { ...formLead, source: tracking.source, attribution: tracking.attribution }
  try {
    localStorage.setItem(LEADS_KEY, JSON.stringify([lead, ...getLocalLeads()]))
  } catch {
    // storage full or blocked - the server copy still goes out
  }
  window.dispatchEvent(new Event('kv-leads-updated'))

  trackLead(lead)
  call('create', { method: 'POST', body: { ...lead, ...tracking } }).catch(error => console.error('Lead capture failed:', error))
}

export function getOwnerSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    return session?.token && session.expiresAt > Date.now() ? session : null
  } catch {
    return null
  }
}

export async function ownerSignIn(email, password) {
  const session = await call('login', { method: 'POST', body: { email, password } })
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function ownerSignOut() {
  localStorage.removeItem(SESSION_KEY)
}

export async function fetchOwnerLeads(session) {
  if (!session?.token) throw new Error('Please sign in to view leads.')
  const data = await call('list', { session })
  return data.leads || []
}

export async function updateOwnerLeadStatus(session, id, status) {
  await call('status', { method: 'POST', body: { id, status }, session })
}

export async function fetchOwnerStats(session, days) {
  return call(`stats&days=${Number(days) || 0}`, { session })
}

export async function fetchTrackingSettings(session) {
  return call('tracking', { session })
}

export async function saveTrackingSettings(session, settings) {
  return call('tracking', { method: 'POST', body: settings, session })
}

export async function importOwnerLeads(session, leads) {
  return call('import', { method: 'POST', body: { leads }, session })
}

// Reads a CSV exported from the Owner Dashboard (old Supabase or new) into leads.
export function parseLeadsCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i += 1
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }

  const [header = [], ...data] = rows.filter(cells => cells.some(cell => cell.trim()))
  const columns = {
    ID: 'id',
    Type: 'type',
    Status: 'status',
    'Created At': 'createdAt',
    Name: 'name',
    Mobile: 'mobile',
    'Location/City': 'location',
    'Event Type': 'eventType',
    Guests: 'guests',
    'Booking Date': 'date',
    'Booking Time': 'time',
    Budget: 'budget',
    Request: 'request',
    Source: 'source',
  }
  const keys = header.map(name => columns[name.replace(/^\uFEFF/, '').trim()])
  if (!keys.includes('name') || !keys.includes('mobile')) {
    throw new Error('This does not look like a lead CSV from the Owner Dashboard.')
  }
  return data.map(cells => Object.fromEntries(keys.map((key, index) => [key, cells[index] ?? '']).filter(([key]) => key)))
}

export async function ownerNeedsSetup() {
  const data = await call('setup_status')
  return Boolean(data.needsSetup)
}

export async function ownerSetup(code, email, password) {
  const session = await call('setup', { method: 'POST', body: { code, email, password } })
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}
