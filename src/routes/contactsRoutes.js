const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');
const { cleanPhoneNumber, isValidPhoneNumber } = require('../services/numberFormatter');

// Configure Multer for contact spreadsheet uploads
const uploadDir = path.join(__dirname, '../../data/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `contacts_${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB limit
});

/**
 * Helper to process and normalize contact lists
 */
function processContactsList(rawList) {
  const seenNumbers = new Set();
  const validContacts = [];
  const invalidContacts = [];
  const duplicateContacts = [];

  for (const item of rawList) {
    const rawPhone = item.phone || item.nomor || item.no_hp || item.telepon || item.hp || item.whatsapp || '';
    const name = item.name || item.nama || item.penerima || 'Pelanggan';
    const cleaned = cleanPhoneNumber(rawPhone);

    if (!isValidPhoneNumber(cleaned)) {
      invalidContacts.push({
        rawPhone,
        name,
        reason: 'Nomor tidak valid atau terlalu pendek'
      });
      continue;
    }

    if (seenNumbers.has(cleaned)) {
      duplicateContacts.push({
        phone: cleaned,
        name,
        reason: 'Nomor duplikat'
      });
      continue;
    }

    seenNumbers.add(cleaned);
    validContacts.push({
      ...item,
      phone: cleaned,
      name: name
    });
  }

  return {
    contacts: validContacts,
    summary: {
      total: rawList.length,
      valid: validContacts.length,
      invalid: invalidContacts.length,
      duplicates: duplicateContacts.length
    },
    invalidContacts,
    duplicateContacts
  };
}

// POST /api/contacts/upload (Excel / CSV upload)
router.post('/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah.' });
    }

    const filePath = req.file.path;
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawRows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    // Clean up uploaded temp file
    try {
      fs.unlinkSync(filePath);
    } catch (_) {}

    if (!rawRows || rawRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'File Excel/CSV kosong atau tidak memiliki data baris.'
      });
    }

    // Standardize column keys to lowercase
    const normalizedRows = rawRows.map((row) => {
      const normalized = {};
      for (const [key, val] of Object.entries(row)) {
        const cleanKey = key.trim().toLowerCase().replace(/\s+/g, '_');
        normalized[cleanKey] = typeof val === 'string' ? val.trim() : val;
      }
      return normalized;
    });

    const result = processContactsList(normalizedRows);

    res.json({
      success: true,
      message: `Berhasil memproses file. Ditemukan ${result.summary.valid} kontak valid.`,
      data: result
    });
  } catch (error) {
    console.error('Error processing contact file:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal memproses file spreadsheet: ' + error.message
    });
  }
});

// POST /api/contacts/parse (Manual text parsing)
router.post('/parse', (req, res) => {
  try {
    const { rawText } = req.body;
    if (!rawText || typeof rawText !== 'string') {
      return res.status(400).json({ success: false, message: 'Teks input kontak tidak boleh kosong.' });
    }

    // Split by newlines or commas/semicolons
    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const rawList = [];

    for (const line of lines) {
      // Supports formats:
      // 1. "08123456789, Budi Santoso"
      // 2. "Budi Santoso; 08123456789"
      // 3. "08123456789"
      if (line.includes(',') || line.includes(';') || line.includes('\t')) {
        const parts = line.split(/[,;\t]+/).map((p) => p.trim());
        let phone = '';
        let name = '';

        if (/^[\d+\s()-]+$/.test(parts[0])) {
          phone = parts[0];
          name = parts.slice(1).join(' ');
        } else if (/^[\d+\s()-]+$/.test(parts[1])) {
          phone = parts[1];
          name = parts[0];
        } else {
          phone = parts[0];
          name = parts[1] || 'Pelanggan';
        }

        rawList.push({ phone, name: name || 'Pelanggan' });
      } else {
        rawList.push({ phone: line, name: 'Pelanggan' });
      }
    }

    const result = processContactsList(rawList);

    res.json({
      success: true,
      message: `Berhasil memproses teks. Ditemukan ${result.summary.valid} kontak valid.`,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Gagal memproses kontak: ' + error.message
    });
  }
});

module.exports = router;
