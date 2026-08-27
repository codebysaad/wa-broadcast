/**
 * Utility functions for cleaning, formatting, validating phone numbers,
 * resolving Spintax, and interpolating contact variables.
 */

/**
 * Normalizes phone number into international WhatsApp format (without @s.whatsapp.net)
 * E.g., "0812-3456-7890" -> "6281234567890"
 * E.g., "+62 812 3456 7890" -> "6281234567890"
 * E.g., "81234567890" -> "6281234567890"
 */
function cleanPhoneNumber(rawNumber) {
  if (!rawNumber) return '';
  let cleaned = String(rawNumber).replace(/[^\d+]/g, '');

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // Indonesian format heuristics
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  return cleaned;
}

/**
 * Returns WhatsApp JID: "6281234567890@s.whatsapp.net"
 */
function formatToJid(rawNumber) {
  const cleaned = cleanPhoneNumber(rawNumber);
  if (!cleaned) return '';
  return `${cleaned}@s.whatsapp.net`;
}

/**
 * Validates whether the number has a valid length and format
 */
function isValidPhoneNumber(rawNumber) {
  const cleaned = cleanPhoneNumber(rawNumber);
  // Phone numbers internationally are between 8 and 16 digits
  return /^\d{8,16}$/.test(cleaned);
}

/**
 * Resolves Spintax format, e.g. "{Halo|Hai|Selamat pagi} apa kabar?"
 * Nested spintax is also resolved recursively.
 */
function resolveSpintax(text) {
  if (!text || typeof text !== 'string') return '';
  
  const spintaxRegex = /\{([^{}]+)\}/g;
  let matches;
  let resolved = text;
  
  while ((matches = spintaxRegex.exec(resolved)) !== null) {
    const choices = matches[1].split('|');
    const randomChoice = choices[Math.floor(Math.random() * choices.length)].trim();
    resolved = resolved.replace(matches[0], randomChoice);
    spintaxRegex.lastIndex = 0; // reset for nested patterns
  }
  
  return resolved;
}

/**
 * Interpolates variables in message template, e.g., {nama}, {name}, {nomor}, {phone}, {var1}, {var2}
 * Case-insensitive replacement.
 */
function interpolateVariables(template, contact = {}) {
  if (!template || typeof template !== 'string') return '';

  let result = template;

  // Standard variables
  const nameValue = contact.name || contact.nama || '';
  const phoneValue = contact.phone || contact.nomor || contact.no_hp || '';

  result = result.replace(/\{nama\}|\{name\}/gi, nameValue);
  result = result.replace(/\{nomor\}|\{phone\}|\{no_hp\}/gi, phoneValue);

  // Dynamic custom columns if any
  for (const [key, value] of Object.entries(contact)) {
    if (key !== 'name' && key !== 'nama' && key !== 'phone' && key !== 'nomor') {
      const regex = new RegExp(`\\{${key}\\}`, 'gi');
      result = result.replace(regex, value != null ? String(value) : '');
    }
  }

  // Finally resolve any spintax
  return resolveSpintax(result);
}

module.exports = {
  cleanPhoneNumber,
  formatToJid,
  isValidPhoneNumber,
  resolveSpintax,
  interpolateVariables
};
