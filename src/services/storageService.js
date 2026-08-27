const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const TEMPLATES_FILE = path.join(DATA_DIR, 'templates.json');
const CAMPAIGNS_FILE = path.join(DATA_DIR, 'campaigns.json');

// Default application settings
const DEFAULT_SETTINGS = {
  minDelay: 5, // minimum delay in seconds
  maxDelay: 12, // maximum delay in seconds
  typingDuration: 3, // simulate typing indicator for X seconds
  enableBatchRest: true,
  batchSize: 20, // rest every 20 messages
  batchRestDuration: 45, // rest for 45 seconds
  autoRetryFailed: false,
  maxRetryCount: 1
};

function readJsonFile(filePath, defaultValue) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), 'utf8');
      return defaultValue;
    }
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return defaultValue;
  }
}

function writeJsonFile(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    return false;
  }
}

class StorageService {
  // Settings
  getSettings() {
    const settings = readJsonFile(SETTINGS_FILE, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...settings };
  }

  saveSettings(newSettings) {
    const current = this.getSettings();
    const updated = { ...current, ...newSettings };
    writeJsonFile(SETTINGS_FILE, updated);
    return updated;
  }

  // Templates
  getTemplates() {
    return readJsonFile(TEMPLATES_FILE, []);
  }

  saveTemplate(template) {
    const templates = this.getTemplates();
    const id = template.id || `tpl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const existingIndex = templates.findIndex(t => t.id === id);

    const templateData = {
      id,
      title: template.title || 'Untitled Template',
      message: template.message || '',
      mediaUrl: template.mediaUrl || null,
      mediaType: template.mediaType || null,
      mediaName: template.mediaName || null,
      createdAt: template.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      templates[existingIndex] = { ...templates[existingIndex], ...templateData };
    } else {
      templates.unshift(templateData);
    }

    writeJsonFile(TEMPLATES_FILE, templates);
    return templateData;
  }

  deleteTemplate(id) {
    const templates = this.getTemplates();
    const filtered = templates.filter(t => t.id !== id);
    writeJsonFile(TEMPLATES_FILE, filtered);
    return true;
  }

  // Broadcast Campaigns & History
  getCampaigns() {
    return readJsonFile(CAMPAIGNS_FILE, []);
  }

  getCampaignById(id) {
    const campaigns = this.getCampaigns();
    return campaigns.find(c => c.id === id) || null;
  }

  saveCampaign(campaignData) {
    const campaigns = this.getCampaigns();
    const id = campaignData.id || `camp_${Date.now()}`;
    const existingIndex = campaigns.findIndex(c => c.id === id);

    const record = {
      id,
      name: campaignData.name || `Broadcast ${new Date().toLocaleDateString('id-ID')}`,
      total: campaignData.total || 0,
      sent: campaignData.sent || 0,
      failed: campaignData.failed || 0,
      status: campaignData.status || 'completed',
      startedAt: campaignData.startedAt || new Date().toISOString(),
      finishedAt: campaignData.finishedAt || null,
      message: campaignData.message || '',
      hasMedia: !!campaignData.hasMedia,
      mediaName: campaignData.mediaName || null,
      logs: campaignData.logs || []
    };

    if (existingIndex >= 0) {
      campaigns[existingIndex] = { ...campaigns[existingIndex], ...record };
    } else {
      campaigns.unshift(record);
    }

    // Keep max 100 historical campaigns
    if (campaigns.length > 100) {
      campaigns.splice(100);
    }

    writeJsonFile(CAMPAIGNS_FILE, campaigns);
    return record;
  }

  deleteCampaign(id) {
    const campaigns = this.getCampaigns();
    const filtered = campaigns.filter(c => c.id !== id);
    writeJsonFile(CAMPAIGNS_FILE, filtered);
    return true;
  }

  clearHistory() {
    writeJsonFile(CAMPAIGNS_FILE, []);
    return true;
  }
}

module.exports = new StorageService();
