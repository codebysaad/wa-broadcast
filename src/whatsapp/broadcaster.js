const fs = require('fs');
const path = require('path');
const { delay } = require('@whiskeysockets/baileys');
const client = require('./client');
const { formatToJid, isValidPhoneNumber, interpolateVariables } = require('../services/numberFormatter');
const storageService = require('../services/storageService');

class Broadcaster {
  constructor() {
    this.status = 'idle'; // 'idle' | 'running' | 'paused' | 'stopped' | 'completed'
    this.queue = [];
    this.currentIndex = 0;
    this.stats = {
      total: 0,
      sent: 0,
      failed: 0,
      pending: 0
    };
    this.logs = [];
    this.campaignId = null;
    this.campaignName = '';
    this.messageTemplate = '';
    this.media = null;
    this.settings = {};
    this.io = null;

    this.isPaused = false;
    this.isStopped = false;
    this.pausePromiseResolve = null;
  }

  setSocketIO(io) {
    this.io = io;
  }

  emitState(extra = {}) {
    if (!this.io) return;
    this.io.emit('wa:broadcast_state', {
      status: this.status,
      stats: this.stats,
      currentIndex: this.currentIndex,
      currentContact: this.queue[this.currentIndex] || null,
      campaignId: this.campaignId,
      campaignName: this.campaignName,
      isPaused: this.isPaused,
      isStopped: this.isStopped,
      ...extra
    });
  }

  emitLog(logEntry) {
    this.logs.unshift(logEntry);
    // Keep max 500 in memory logs
    if (this.logs.length > 500) this.logs.pop();

    if (this.io) {
      this.io.emit('wa:broadcast_log', logEntry);
    }
  }

  emitCountdown(secondsLeft, totalSeconds, message = 'Jeda pengiriman berikutnya') {
    if (!this.io) return;
    this.io.emit('wa:broadcast_countdown', {
      secondsLeft,
      totalSeconds,
      message,
      progress: Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
    });
  }

  getState() {
    return {
      status: this.status,
      stats: this.stats,
      currentIndex: this.currentIndex,
      currentContact: this.queue[this.currentIndex] || null,
      campaignId: this.campaignId,
      campaignName: this.campaignName,
      isPaused: this.isPaused,
      isStopped: this.isStopped,
      logs: this.logs.slice(0, 50),
      media: this.media ? { originalName: this.media.originalName, type: this.media.type } : null
    };
  }

  async start(payload) {
    if (this.status === 'running' || this.status === 'paused') {
      throw new Error('Broadcast sedang berjalan. Harap tunggu atau hentikan sesi saat ini terlebih dahulu.');
    }

    if (!client.isConnected()) {
      throw new Error('WhatsApp belum terhubung! Silakan scan QR code terlebih dahulu.');
    }

    const { contacts, message, media, settings, campaignName } = payload;

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      throw new Error('Daftar kontak penerima kosong.');
    }

    if (!message && !media) {
      throw new Error('Pesan teks atau file lampiran media harus diisi.');
    }

    // Load and merge settings
    const appSettings = storageService.getSettings();
    this.settings = { ...appSettings, ...(settings || {}) };

    // Reset state
    this.campaignId = `camp_${Date.now()}`;
    this.campaignName = campaignName || `Broadcast ${new Date().toLocaleTimeString('id-ID')}`;
    this.queue = contacts;
    this.currentIndex = 0;
    this.messageTemplate = message || '';
    this.media = media || null;
    this.logs = [];
    this.stats = {
      total: contacts.length,
      sent: 0,
      failed: 0,
      pending: contacts.length
    };

    this.isPaused = false;
    this.isStopped = false;
    this.status = 'running';

    this.emitState();

    this.emitLog({
      timestamp: new Date().toLocaleTimeString('id-ID'),
      type: 'system',
      status: 'info',
      message: `🚀 Memulai broadcast "${this.campaignName}" ke ${contacts.length} penerima.`
    });

    // Run queue in background
    this.processQueue().catch((err) => {
      console.error('Error during broadcast execution:', err);
      this.status = 'idle';
      this.emitState();
    });

    return {
      campaignId: this.campaignId,
      total: contacts.length
    };
  }

  async pause() {
    if (this.status !== 'running') return false;
    this.isPaused = true;
    this.status = 'paused';
    this.emitState();
    this.emitLog({
      timestamp: new Date().toLocaleTimeString('id-ID'),
      type: 'system',
      status: 'warning',
      message: '⏸️ Broadcast dijeda oleh pengguna.'
    });
    return true;
  }

  async resume() {
    if (this.status !== 'paused') return false;
    this.isPaused = false;
    this.status = 'running';
    if (this.pausePromiseResolve) {
      this.pausePromiseResolve();
      this.pausePromiseResolve = null;
    }
    this.emitState();
    this.emitLog({
      timestamp: new Date().toLocaleTimeString('id-ID'),
      type: 'system',
      status: 'info',
      message: '▶️ Melanjutkan pengiriman broadcast.'
    });
    return true;
  }

  async stop() {
    if (this.status === 'idle') return false;
    this.isStopped = true;
    this.isPaused = false;
    this.status = 'stopped';
    if (this.pausePromiseResolve) {
      this.pausePromiseResolve();
      this.pausePromiseResolve = null;
    }
    this.emitState();
    this.emitLog({
      timestamp: new Date().toLocaleTimeString('id-ID'),
      type: 'system',
      status: 'danger',
      message: '🛑 Broadcast dihentikan oleh pengguna.'
    });
    this.finishCampaign('stopped');
    return true;
  }

  async processQueue() {
    for (let i = 0; i < this.queue.length; i++) {
      this.currentIndex = i;

      // Handle Stop signal
      if (this.isStopped) {
        break;
      }

      // Handle Pause signal
      if (this.isPaused) {
        await new Promise((resolve) => {
          this.pausePromiseResolve = resolve;
        });
        if (this.isStopped) break;
      }

      const contact = this.queue[i];
      const rawNumber = contact.phone || contact.nomor || contact.no_hp;
      const contactName = contact.name || contact.nama || 'Pelanggan';

      this.emitState({ currentContact: contact });

      // Validate phone number
      if (!isValidPhoneNumber(rawNumber)) {
        this.stats.failed++;
        this.stats.pending--;
        this.emitLog({
          timestamp: new Date().toLocaleTimeString('id-ID'),
          phone: rawNumber || 'N/A',
          name: contactName,
          status: 'failed',
          message: 'Nomor telepon tidak valid'
        });
        this.emitState();
        continue;
      }

      const jid = formatToJid(rawNumber);
      const personalizedMessage = interpolateVariables(this.messageTemplate, contact);

      // Verify active WhatsApp connection with auto-wait for reconnection
      let sock = client.getSocket();
      if (!client.isConnected() || !sock) {
        this.emitLog({
          timestamp: new Date().toLocaleTimeString('id-ID'),
          type: 'system',
          status: 'warning',
          message: '⏳ Menunggu koneksi WhatsApp terhubung kembali...'
        });

        for (let wait = 0; wait < 20; wait++) {
          if (this.isStopped) break;
          await delay(1000);
          if (client.isConnected()) {
            sock = client.getSocket();
            break;
          }
        }

        if (this.isStopped) break;

        if (!sock) {
          this.stats.failed++;
          this.stats.pending--;
          this.emitLog({
            timestamp: new Date().toLocaleTimeString('id-ID'),
            phone: rawNumber,
            name: contactName,
            status: 'failed',
            message: 'Gagal: Koneksi WhatsApp terputus'
          });
          this.emitState();
          continue;
        }
      }

      try {
        // Anti-Bot: Simulate human typing indicator
        const typingSec = Math.max(1, Number(this.settings.typingDuration) || 2);
        await client.simulateTyping(jid, typingSec * 1000);

        // Prepare message payload
        let messagePayload = {};

        if (this.media && this.media.filePath && fs.existsSync(this.media.filePath)) {
          const fileBuffer = fs.readFileSync(this.media.filePath);
          const mime = this.media.mimeType || 'application/octet-stream';
          const fileName = this.media.originalName || 'file';

          if (mime.startsWith('image/')) {
            messagePayload = {
              image: fileBuffer,
              caption: personalizedMessage || undefined
            };
          } else if (mime.startsWith('video/')) {
            messagePayload = {
              video: fileBuffer,
              caption: personalizedMessage || undefined
            };
          } else if (mime.startsWith('audio/')) {
            messagePayload = {
              audio: fileBuffer,
              mimetype: mime,
              ptt: false
            };
          } else {
            // PDF, Excel, Word, Zip, or general documents
            messagePayload = {
              document: fileBuffer,
              mimetype: mime,
              fileName: fileName,
              caption: personalizedMessage || undefined
            };
          }
        } else {
          // Text only message
          messagePayload = {
            text: personalizedMessage
          };
        }

        // Send message with 1 retry attempt if needed
        let sendSuccess = false;
        let lastErr = null;

        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            sock = client.getSocket();
            if (!sock) throw new Error('WhatsApp socket tidak aktif');
            await sock.sendMessage(jid, messagePayload);
            sendSuccess = true;
            break;
          } catch (sendErr) {
            lastErr = sendErr;
            if (attempt === 1) {
              await delay(2000);
            }
          }
        }

        if (!sendSuccess) {
          throw lastErr || new Error('Gagal mengirim pesan');
        }

        this.stats.sent++;
        this.stats.pending--;

        this.emitLog({
          timestamp: new Date().toLocaleTimeString('id-ID'),
          phone: rawNumber,
          name: contactName,
          status: 'success',
          message: personalizedMessage ? personalizedMessage.substring(0, 60) + (personalizedMessage.length > 60 ? '...' : '') : (this.media?.originalName || 'Lampiran media terkirim')
        });
      } catch (err) {
        console.error(`Gagal mengirim ke ${rawNumber}:`, err.message || err);
        this.stats.failed++;
        this.stats.pending--;

        this.emitLog({
          timestamp: new Date().toLocaleTimeString('id-ID'),
          phone: rawNumber,
          name: contactName,
          status: 'failed',
          message: `Gagal: ${err.message || 'Error pengiriman'}`
        });
      }

      this.emitState();

      // Check if there are more items to send
      if (i < this.queue.length - 1 && !this.isStopped) {
        // Anti-Bot: Batch resting pause check
        if (
          this.settings.enableBatchRest &&
          this.settings.batchSize > 0 &&
          (i + 1) % this.settings.batchSize === 0
        ) {
          const restDuration = Number(this.settings.batchRestDuration) || 45;
          this.emitLog({
            timestamp: new Date().toLocaleTimeString('id-ID'),
            type: 'system',
            status: 'info',
            message: `☕ Istirahat batch otomatis selama ${restDuration} detik untuk keamanan akun...`
          });
          await this.performCountdown(restDuration, 'Istirahat batch otomatis (Anti-Bot)');
        } else {
          // Anti-Bot: Randomized human delay between messages
          const min = Math.max(2, Number(this.settings.minDelay) || 5);
          const max = Math.max(min, Number(this.settings.maxDelay) || 12);
          const randomDelay = Math.floor(Math.random() * (max - min + 1)) + min;

          await this.performCountdown(randomDelay, `Jeda acak anti-banned (${randomDelay} dtk)`);
        }
      }
    }

    if (!this.isStopped) {
      this.finishCampaign('completed');
    }
  }

  async performCountdown(totalSeconds, message) {
    for (let sec = totalSeconds; sec > 0; sec--) {
      if (this.isStopped) break;

      while (this.isPaused) {
        await new Promise((resolve) => {
          this.pausePromiseResolve = resolve;
        });
        if (this.isStopped) return;
      }

      this.emitCountdown(sec, totalSeconds, message);
      await delay(1000);
    }
    this.emitCountdown(0, totalSeconds, 'Selesai');
  }

  finishCampaign(finalStatus) {
    this.status = finalStatus;
    this.emitState();

    this.emitLog({
      timestamp: new Date().toLocaleTimeString('id-ID'),
      type: 'system',
      status: finalStatus === 'completed' ? 'success' : 'warning',
      message: `🏁 Broadcast selesai! Total: ${this.stats.total}, Berhasil: ${this.stats.sent}, Gagal: ${this.stats.failed}.`
    });

    // Save campaign record to persistent history
    storageService.saveCampaign({
      id: this.campaignId,
      name: this.campaignName,
      total: this.stats.total,
      sent: this.stats.sent,
      failed: this.stats.failed,
      status: finalStatus,
      message: this.messageTemplate,
      hasMedia: !!this.media,
      mediaName: this.media ? this.media.originalName : null,
      finishedAt: new Date().toISOString(),
      logs: this.logs
    });

    setTimeout(() => {
      if (this.status === 'completed' || this.status === 'stopped') {
        this.status = 'idle';
        this.emitState();
      }
    }, 5000);
  }
}

module.exports = new Broadcaster();
