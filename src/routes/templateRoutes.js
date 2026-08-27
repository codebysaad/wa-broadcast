const express = require('express');
const router = express.Router();
const storageService = require('../services/storageService');

// GET /api/templates
router.get('/templates', (req, res) => {
  const templates = storageService.getTemplates();
  res.json({
    success: true,
    data: templates
  });
});

// POST /api/templates
router.post('/templates', (req, res) => {
  try {
    const { id, title, message, mediaUrl, mediaType, mediaName } = req.body;
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Judul dan isi pesan template harus diisi.'
      });
    }

    const saved = storageService.saveTemplate({
      id,
      title,
      message,
      mediaUrl,
      mediaType,
      mediaName
    });

    res.json({
      success: true,
      message: 'Template berhasil disimpan!',
      data: saved
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/templates/:id
router.delete('/templates/:id', (req, res) => {
  try {
    storageService.deleteTemplate(req.params.id);
    res.json({
      success: true,
      message: 'Template berhasil dihapus.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/settings
router.get('/settings', (req, res) => {
  const settings = storageService.getSettings();
  res.json({
    success: true,
    data: settings
  });
});

// POST /api/settings
router.post('/settings', (req, res) => {
  try {
    const newSettings = req.body;
    const updated = storageService.saveSettings(newSettings);
    res.json({
      success: true,
      message: 'Pengaturan anti-banned berhasil disimpan!',
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
