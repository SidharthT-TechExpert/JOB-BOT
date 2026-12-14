/**
 * lib/security.js
 * Shared HTML escaping, URL scheme validation, entity decoding,
 * and safe inline JSON serialization helpers for generated HTML/PDF assets.
 */

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escapes untrusted text before interpolating into HTML element bodies or attributes.
 */
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Validates that a URL uses an allowed external protocol (http or https by default).
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 */
function sanitizeHttpUrl(rawUrl, fallback = '#') {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch (_) {
    // Invalid URL
  }
  return fallback;
}

/**
 * Decodes common HTML/XML entities from scraped feeds cleanly into plain text.
 */
function decodeHtmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code >= 32 && code <= 126 ? String.fromCharCode(code) : '';
    });
}

/**
 * Serializes data safely for embedding inside an HTML <script> tag.
 */
function safeJsonForScript(data) {
  const json = JSON.stringify(data) ?? 'null';
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

module.exports = {
  escapeHtml,
  sanitizeHttpUrl,
  decodeHtmlEntities,
  safeJsonForScript
};
