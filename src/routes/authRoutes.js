const express = require('express');
const router = express.Router();
const client = require('../whatsapp/client');

// GET /api/auth/status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: client.getStatus()
  });
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  try {
    await client.logout();
    res.json({
      success: true,
      message: 'Berhasil keluar dari sesi WhatsApp'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Gagal logout'
    });
  }
});

// POST /api/auth/reconnect
router.post('/reconnect', async (req, res) => {
  try {
    client.cleanSession();
    await client.initialize();
    res.json({
      success: true,
      message: 'Mereset koneksi WhatsApp dan meminta QR code baru...'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Gagal mereset koneksi'
    });
  }
});

module.exports = router;
