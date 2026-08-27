const assert = require('assert');
const {
  cleanPhoneNumber,
  formatToJid,
  isValidPhoneNumber,
  resolveSpintax,
  interpolateVariables
} = require('./src/services/numberFormatter');
const storageService = require('./src/services/storageService');

console.log('--- Testing numberFormatter ---');

// 1. Phone number normalizations
assert.strictEqual(cleanPhoneNumber('081234567890'), '6281234567890');
assert.strictEqual(cleanPhoneNumber('+62 812-3456-7890'), '6281234567890');
assert.strictEqual(cleanPhoneNumber('81234567890'), '6281234567890');
assert.strictEqual(cleanPhoneNumber('6281234567890'), '6281234567890');
console.log('✅ Phone number normalization tests passed.');

// 2. Format to JID
assert.strictEqual(formatToJid('081234567890'), '6281234567890@s.whatsapp.net');
console.log('✅ Format to JID test passed.');

// 3. Validation
assert.strictEqual(isValidPhoneNumber('081234567890'), true);
assert.strictEqual(isValidPhoneNumber('123'), false);
console.log('✅ Phone validation tests passed.');

// 4. Spintax
const spintaxResult = resolveSpintax('{Halo|Hai|Selamat pagi} kawan');
assert(['Halo kawan', 'Hai kawan', 'Selamat pagi kawan'].includes(spintaxResult));
console.log(`✅ Spintax resolved test passed: "${spintaxResult}".`);

// 5. Interpolation
const interpResult = interpolateVariables('{Halo|Hai} {nama}, nomor Anda adalah {nomor}', {
  nama: 'Budi Santoso',
  nomor: '081234567890'
});
console.log(`✅ Interpolation result: "${interpResult}"`);
assert(interpResult.includes('Budi Santoso'));
assert(interpResult.includes('081234567890'));

console.log('\n--- Testing storageService ---');

// 6. Settings
const settings = storageService.getSettings();
assert(settings.minDelay >= 2);
assert(settings.maxDelay >= settings.minDelay);
console.log('✅ Default settings loaded successfully:', settings);

// 7. Templates
const testTpl = storageService.saveTemplate({
  title: 'Test Promo',
  message: 'Halo {nama}, promo spesial untuk Anda!'
});
assert.strictEqual(testTpl.title, 'Test Promo');
const templates = storageService.getTemplates();
assert(templates.some(t => t.id === testTpl.id));
storageService.deleteTemplate(testTpl.id);
console.log('✅ Template CRUD verified.');

console.log('\n========================================');
console.log('🎉 ALL UNIT TESTS PASSED SUCCESSFULLY! 🎉');
console.log('========================================');
