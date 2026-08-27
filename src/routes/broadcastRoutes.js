const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const broadcaster = require('../whatsapp/broadcaster');
const storageService = require('../services/storageService');

// Media upload storage setup
const uploadsDir = path.join(__dirname, '../../data/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${uniqueSuffix}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB media file limit
});

// POST /api/broadcast/start
router.post('/start', upload.single('media'), async (req, res) => {
  try {
    let { contacts, message, campaignName, settings } = req.body;

    // If contacts sent as JSON string in multipart/form-data
    if (typeof contacts === 'string') {
      try {
        contacts = JSON.parse(contacts);
      } catch (_) {
        return res.status(400).json({ success: false, message: 'Format data kontak tidak valid.' });
      }
    }

    if (typeof settings === 'string') {
      try {
        settings = JSON.parse(settings);
      } catch (_) {}
    }

    let mediaData = null;
    if (req.file) {
      const mimeType = mime.lookup(req.file.originalname) || req.file.mimetype || 'application/octet-stream';
      let mediaType = 'document';

      if (mimeType.startsWith('image/')) mediaType = 'image';
      else if (mimeType.startsWith('video/')) mediaType = 'video';
      else if (mimeType.startsWith('audio/')) mediaType = 'audio';

      mediaData = {
        filePath: req.file.path,
        originalName: req.file.originalname,
        mimeType: mimeType,
        type: mediaType,
        size: req.file.size
      };
    }

    const result = await broadcaster.start({
      contacts,
      message,
      campaignName,
      settings,
      media: mediaData
    });

    res.json({
      success: true,
      message: 'Broadcast berhasil dimulai!',
      data: result
    });
  } catch (error) {
    console.error('Error starting broadcast:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Gagal memulai broadcast'
    });
  }
});

// POST /api/broadcast/pause
router.post('/pause', async (req, res) => {
  try {
    await broadcaster.pause();
    res.json({ success: true, message: 'Broadcast berhasil dijeda.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/broadcast/resume
router.post('/resume', async (req, res) => {
  try {
    await broadcaster.resume();
    res.json({ success: true, message: 'Broadcast dilanjutkan.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/broadcast/stop
router.post('/stop', async (req, res) => {
  try {
    await broadcaster.stop();
    res.json({ success: true, message: 'Broadcast berhasil dihentikan.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/broadcast/state
router.get('/state', (req, res) => {
  res.json({
    success: true,
    data: broadcaster.getState()
  });
});

// GET /api/broadcast/history
router.get('/history', (req, res) => {
  const campaigns = storageService.getCampaigns();
  res.json({
    success: true,
    data: campaigns
  });
});

// GET /api/broadcast/history/:id
router.get('/history/:id', (req, res) => {
  const campaign = storageService.getCampaignById(req.params.id);
  if (!campaign) {
    return res.status(404).json({ success: false, message: 'Riwayat broadcast tidak ditemukan.' });
  }
  res.json({
    success: true,
    data: campaign
  });
});

// DELETE /api/broadcast/history/:id
router.delete('/history/:id', (req, res) => {
  storageService.deleteCampaign(req.params.id);
  res.json({
    success: true,
    message: 'Riwayat broadcast berhasil dihapus.'
  });
});

// DELETE /api/broadcast/history (Clear all)
router.delete('/history', (req, res) => {
  storageService.clearHistory();
  res.json({
    success: true,
    message: 'Semua riwayat broadcast berhasil dibersihkan.'
  });
});

module.exports = router;
