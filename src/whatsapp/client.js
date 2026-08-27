const {
  default: makeWASocket,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
  delay
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');

const SESSIONS_DIR = path.join(__dirname, '../../sessions');

class WhatsAppClient {
  constructor() {
    this.sock = null;
    this.status = 'disconnected'; // 'disconnected' | 'connecting' | 'qr_ready' | 'connected'
    this.qrCodeData = null;
    this.userInfo = null;
    this.io = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.isExplicitLogout = false;
    this.isInitializing = false;
    this.reconnectTimeout = null;

    // Ensure session directory exists
    if (!fs.existsSync(SESSIONS_DIR)) {
      fs.mkdirSync(SESSIONS_DIR, { recursive: true });
    }
  }

  setSocketIO(io) {
    this.io = io;
  }

  emitStatus(extraData = {}) {
    if (!this.io) return;
    this.io.emit('wa:status', {
      status: this.status,
      qr: this.qrCodeData,
      user: this.userInfo,
      timestamp: new Date().toISOString(),
      ...extraData
    });
  }

  async initialize() {
    if (this.isInitializing) {
      console.log('⏳ Initialization already in progress, skipping duplicate call.');
      return;
    }

    this.isInitializing = true;

    // Clear any pending reconnect timers
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    // Safely close existing socket instance if any
    if (this.sock) {
      try {
        this.sock.ev.removeAllListeners();
        this.sock.end(new Error('Re-initializing connection'));
      } catch (_) {}
      this.sock = null;
    }

    try {
      this.status = 'connecting';
      this.emitStatus();

      const { state, saveCreds } = await useMultiFileAuthState(SESSIONS_DIR);
      const { version } = await fetchLatestBaileysVersion().catch(() => ({
        version: [2, 3000, 1015901307],
        isLatest: true
      }));

      const logger = pino({ level: 'silent' });

      // Use makeCacheableSignalKeyStore for Signal decryption stability (prevents Bad MAC errors)
      this.sock = makeWASocket({
        version,
        logger,
        printQRInTerminal: false,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        browser: Browsers.ubuntu('Chrome'),
        syncFullHistory: false,
        markOnlineOnConnect: true,
        connectTimeoutMs: 60_000,
        keepAliveIntervalMs: 20_000,
        generateHighQualityLinkPreview: true,
        getMessage: async (key) => ({ conversation: 'Antigravity WhatsApp' })
      });

      // Save credentials whenever updated
      this.sock.ev.on('creds.update', saveCreds);

      // Handle connection updates
      this.sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          try {
            this.status = 'qr_ready';
            this.qrCodeData = await QRCode.toDataURL(qr, {
              margin: 2,
              width: 320,
              color: {
                dark: '#0f172a',
                light: '#ffffff'
              }
            });
            console.log('⚡ New WhatsApp QR Code generated');
            this.emitStatus();
          } catch (err) {
            console.error('Failed to generate QR code data URL:', err);
          }
        }

        if (connection === 'close') {
          const statusCode = (lastDisconnect?.error)?.output?.statusCode;
          const shouldReconnect = statusCode !== DisconnectReason.loggedOut && statusCode !== 401 && !this.isExplicitLogout;

          console.log(`❌ WhatsApp Connection closed. Status code: ${statusCode}. Reconnecting: ${shouldReconnect}`);

          this.qrCodeData = null;
          this.userInfo = null;
          this.status = 'disconnected';
          this.emitStatus();

          if (statusCode === DisconnectReason.loggedOut || statusCode === 401 || this.isExplicitLogout) {
            this.isExplicitLogout = false;
            this.cleanSession();
            // Automatically initialize a fresh QR code
            this.reconnectTimeout = setTimeout(() => {
              this.initialize();
            }, 2000);
          } else if (shouldReconnect) {
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
              this.reconnectAttempts++;
              const backoff = Math.min(2500 * this.reconnectAttempts, 15000);
              console.log(`🔄 Reconnecting in ${backoff / 1000}s (Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
              this.reconnectTimeout = setTimeout(() => {
                this.initialize();
              }, backoff);
            }
          }
        } else if (connection === 'open') {
          this.reconnectAttempts = 0;
          this.status = 'connected';
          this.qrCodeData = null;

          const rawId = this.sock.user?.id || '';
          const phone = rawId.split(':')[0] || rawId.split('@')[0];
          const name = this.sock.user?.name || 'WhatsApp User';

          this.userInfo = {
            id: rawId,
            phone,
            name
          };

          console.log(`✅ WhatsApp Connected successfully! User: ${name} (+${phone})`);
          this.emitStatus();
        }
      });

      this.isInitializing = false;
      return true;
    } catch (error) {
      console.error('Error initializing WhatsApp client:', error);
      this.isInitializing = false;
      this.status = 'disconnected';
      this.emitStatus({ error: error.message });
      return false;
    }
  }

  async logout() {
    this.isExplicitLogout = true;
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    try {
      if (this.sock) {
        await this.sock.logout().catch(() => {});
        this.sock.ev.removeAllListeners();
        this.sock.end();
        this.sock = null;
      }
    } catch (err) {
      console.error('Error during logout:', err);
    }
    this.cleanSession();
    this.status = 'disconnected';
    this.qrCodeData = null;
    this.userInfo = null;
    this.emitStatus();
    
    // Automatically reinitialize so a new QR code is ready
    setTimeout(() => {
      this.initialize();
    }, 1500);

    return true;
  }

  cleanSession() {
    try {
      if (fs.existsSync(SESSIONS_DIR)) {
        const files = fs.readdirSync(SESSIONS_DIR);
        for (const file of files) {
          const curPath = path.join(SESSIONS_DIR, file);
          if (fs.lstatSync(curPath).isDirectory()) {
            fs.rmSync(curPath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(curPath);
          }
        }
      }
      console.log('🧹 Sessions folder cleaned');
    } catch (err) {
      console.error('Error cleaning session folder:', err);
    }
  }

  getStatus() {
    return {
      status: this.status,
      qr: this.qrCodeData,
      user: this.userInfo,
      timestamp: new Date().toISOString()
    };
  }

  isConnected() {
    return this.status === 'connected' && this.sock != null;
  }

  getSocket() {
    return this.sock;
  }

  /**
   * Simulate "typing..." presence update for anti-bot behavior
   */
  async simulateTyping(jid, durationMs = 2500) {
    if (!this.isConnected() || !this.sock) return;
    try {
      await this.sock.sendPresenceUpdate('composing', jid);
      await delay(durationMs);
      await this.sock.sendPresenceUpdate('paused', jid);
    } catch (err) {
      console.warn(`Presence update failed for ${jid}:`, err.message);
    }
  }

  /**
   * Check if a phone number is registered on WhatsApp
   */
  async isRegistered(jid) {
    if (!this.isConnected() || !this.sock) return false;
    try {
      const [result] = await this.sock.onWhatsApp(jid);
      return result?.exists || false;
    } catch (err) {
      return true; // fallback to true to attempt sending if query fails
    }
  }
}

module.exports = new WhatsAppClient();
