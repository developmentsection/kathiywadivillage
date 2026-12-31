// Ad + visit tracking for kathiyawadivillage.com.
//
// 1. Remembers where a visitor came from (Facebook/Instagram ad, Google, ...),
//    so every lead saved on our server says which ad or campaign brought it.
// 2. Logs page views and clicks (call, WhatsApp, email, directions) to our own
//    database (/api/leads.php?action=event) for the Owner Dashboard.
// 3. Loads the Meta Pixel when a Pixel ID is saved in the Owner Dashboard, and
//    sends PageView, ViewContent (franchise page), Contact and Lead events.

const API = '/api/leads.php'
const ATTR_KEY = 'kv_attribution'
const VISITOR_KEY = 'kv_visitor'
const ATTR_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid']
const ATTR_DAYS = 30

let pixelReady = false
let pixelQueue = []

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked (private mode) - tracking still works for this page
  }
}

function cookie(name) {
  return document.cookie.split('; ').find(part => part.startsWith(`${name}=`))?.slice(name.length + 1) || ''
}

function visitorId() {
  let id = ''
  try {
    id = localStorage.getItem(VISITOR_KEY) || ''
    if (!id) {
      id = `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(VISITOR_KEY, id)
    }
  } catch {
    id = 'no-storage'
  }
  return id
}

/** Call once when the site opens. Keeps the latest ad/campaign for 30 days. */
export function captureAttribution() {
  const query = new URLSearchParams(window.location.search)
  const found = {}
  ATTR_PARAMS.forEach(key => {
    const value = query.get(key)
    if (value) found[key] = value.slice(0, 200)
  })
  const stored = readJson(ATTR_KEY)
  const expired = !stored?.at || Date.now() - new Date(stored.at).getTime() > ATTR_DAYS * 86400000
  const externalReferrer = document.referrer && !document.referrer.includes(window.location.hostname)

  if (Object.keys(found).length || expired || (externalReferrer && !stored?.utm_source && !stored?.fbclid)) {
    writeJson(ATTR_KEY, {
      ...found,
      landing: (window.location.pathname + window.location.search).slice(0, 300),
      referrer: externalReferrer ? document.referrer.slice(0, 300) : '',
      at: new Date().toISOString(),
    })
  }
  if (found.fbclid && !cookie('_fbc')) {
    // Same format the Meta Pixel uses; lets the server match ad clicks even if the pixel is blocked
    document.cookie = `_fbc=fb.1.${Date.now()}.${found.fbclid}; max-age=${90 * 86400}; path=/; SameSite=Lax; Secure`
  }
}

export function getAttribution() {
  return readJson(ATTR_KEY) || {}
}

/** A short, human label: "Facebook / Instagram ad", "Google search", "Direct" ... */
export function sourceLabel(attr = getAttribution()) {
  const utm = (attr.utm_source || '').toLowerCase()
  const medium = (attr.utm_medium || '').toLowerCase()
  const paid = /paid|cpc|ads?$|ppc/.test(medium)
  if (/^(fb|facebook|ig|instagram|meta)/.test(utm)) return paid || attr.fbclid ? 'Facebook / Instagram ad' : 'Facebook / Instagram'
  if (/^google/.test(utm)) return paid || attr.gclid ? 'Google ad' : 'Google'
  if (/whatsapp/.test(utm)) return 'WhatsApp'
  if (utm) return attr.utm_source.slice(0, 60)
  if (attr.fbclid) return 'Facebook / Instagram'
  if (attr.gclid) return 'Google ad'
  let host = ''
  try {
    host = attr.referrer ? new URL(attr.referrer).hostname.replace(/^www\./, '') : ''
  } catch {
    host = ''
  }
  if (!host) return 'Direct / unknown'
  if (/google\./.test(host)) return 'Google search'
  if (/instagram\.com$/.test(host)) return 'Instagram'
  if (/facebook\.com$|fb\.com$|fb\.me$/.test(host)) return 'Facebook'
  if (/bing\.com$|yahoo\.|duckduckgo/.test(host)) return 'Other search'
  return host.slice(0, 60)
}

/** Everything the server needs to store with a lead. */
export function leadTrackingFields() {
  const attribution = getAttribution()
  return {
    source: sourceLabel(attribution),
    attribution,
    pageUrl: window.location.href.slice(0, 500),
    pagePath: window.location.pathname,
    visitor: visitorId(),
    fbp: cookie('_fbp'),
    fbc: cookie('_fbc'),
  }
}

function sendEvent(name, detail = '') {
  const attribution = getAttribution()
  const body = JSON.stringify({
    name,
    path: window.location.pathname,
    source: sourceLabel(attribution),
    campaign: attribution.utm_campaign || '',
    detail: String(detail).slice(0, 160),
    visitor: visitorId(),
  })
  const url = `${API}?action=event`
  try {
    // sendBeacon survives the page switching to the phone dialer / WhatsApp
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))) return
  } catch {
    // fall through to fetch
  }
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
}

function fbq(...args) {
  if (pixelReady && window.fbq) window.fbq(...args)
  else pixelQueue.push(args)
}

function loadPixel(pixelId) {
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', pixelId)
  pixelReady = true
  pixelQueue.forEach(args => window.fbq(...args))
  pixelQueue = []
}

/** Turns on the Meta Pixel if one is saved in the Owner Dashboard. */
export function initPixel() {
  fetch(`${API}?action=public_config`, { headers: { Accept: 'application/json' } })
    .then(response => (response.ok ? response.json() : {}))
    .then(data => {
      if (/^\d{10,20}$/.test(data.pixelId || '')) loadPixel(data.pixelId)
      else pixelQueue = []
    })
    .catch(() => { pixelQueue = [] })
}

/** Call on every page change. */
export function trackPageView(path) {
  if (path.startsWith('/lead-dashboard')) return
  sendEvent('page_view')
  fbq('track', 'PageView')
  if (path === '/franchise') fbq('track', 'ViewContent', { content_name: 'Franchise', content_category: 'Franchise' })
}

const CLICK_TYPES = {
  call_click: { method: 'call' },
  whatsapp_click: { method: 'whatsapp' },
  email_click: { method: 'email' },
}

/** Call / WhatsApp / email / directions clicks. */
export function trackClick(name, detail = '') {
  sendEvent(name, detail)
  if (CLICK_TYPES[name]) {
    fbq('trackCustom', name === 'call_click' ? 'Call' : name === 'whatsapp_click' ? 'WhatsApp' : 'Email', { page: window.location.pathname })
    fbq('track', 'Contact', { content_name: detail || window.location.pathname, ...CLICK_TYPES[name] })
  } else if (name === 'directions_click') {
    fbq('track', 'FindLocation', { content_name: detail })
  }
}

/** Watches every link on the site, so new buttons are tracked automatically. */
export function watchLinkClicks() {
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]')
    if (!link) return
    const href = link.getAttribute('href') || ''
    if (href.startsWith('tel:')) trackClick('call_click', href.slice(4))
    else if (href.startsWith('mailto:')) trackClick('email_click', href.slice(7).split('?')[0])
    else if (/wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//.test(href)) trackClick('whatsapp_click', window.location.pathname)
    else if (/google\.[^/]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl/.test(href)) trackClick('directions_click', window.location.pathname)
  }, { capture: true })
}

/** A form was submitted and saved: same event ID as the server, so Meta counts it once. */
export function trackLead(lead) {
  fbq('track', 'Lead', { content_name: lead.type, content_category: `${lead.type} enquiry` }, { eventID: lead.id })
}
