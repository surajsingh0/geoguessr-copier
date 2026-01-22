// ============================================
// GeoGuessr Round Image Copier - Popup Script
// ============================================

class PopupController {
  constructor() {
    this.captureBtn = document.getElementById('captureBtn');
    this.copyBtn = document.getElementById('copyBtn');
    this.downloadBtn = document.getElementById('downloadBtn');
    this.statusBar = document.getElementById('statusBar');
    this.previewImage = document.getElementById('previewImage');
    this.previewPlaceholder = document.getElementById('previewPlaceholder');
    this.hideUIToggle = document.getElementById('hideUIToggle');

    this.capturedImageData = null;
    this.hideUI = true; // Default to clean capture

    this.init();
  }

  init() {
    this.captureBtn.addEventListener('click', () => this.captureRound());
    this.copyBtn.addEventListener('click', () => this.copyToClipboard());
    this.downloadBtn.addEventListener('click', () => this.downloadImage());

    // Toggle handler
    this.hideUIToggle.addEventListener('change', (e) => {
      this.hideUI = e.target.checked;
      this.saveSettings();
      this.updateToggleState();
      this.syncToContentScript(); // Immediately notify content script
    });

    // Load saved settings
    this.loadSettings();

    // Check if we're on GeoGuessr
    this.checkPage();
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['hideUI']);
      if (result.hideUI !== undefined) {
        this.hideUI = result.hideUI;
        this.hideUIToggle.checked = this.hideUI;
      }
      this.updateToggleState();
    } catch (e) {
      console.log('Could not load settings');
    }
  }

  async saveSettings() {
    try {
      await chrome.storage.local.set({ hideUI: this.hideUI });
    } catch (e) {
      console.log('Could not save settings');
    }
  }

  async syncToContentScript() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url?.includes('geoguessr.com')) {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'setHideUI',
          hideUI: this.hideUI
        });
      }
    } catch (e) {
      // Content script might not be ready
      console.log('Could not sync to content script');
    }
  }

  updateToggleState() {
    const label = document.querySelector('.toggle-label');
    const desc = document.querySelector('.toggle-desc');

    if (this.hideUI) {
      label.textContent = 'Clean Capture';
      desc.textContent = 'UI overlays will be hidden';
    } else {
      label.textContent = 'Full Capture';
      desc.textContent = 'Capture with all UI elements';
    }
  }

  async checkPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.url?.includes('geoguessr.com')) {
        this.setStatus('Not on GeoGuessr', 'error');
        this.disableButtons();
      } else {
        // Check if it's a game page
        const isGame = tab.url.includes('/game/') ||
          tab.url.includes('/challenge/') ||
          tab.url.includes('/duels/') ||
          tab.url.includes('/battle-royale/');

        if (isGame) {
          this.setStatus('Ready - Game detected!', 'success');
        } else {
          this.setStatus('Navigate to a game to capture', 'default');
        }
      }
    } catch (error) {
      console.error('Error checking page:', error);
    }
  }

  setStatus(message, type = 'default') {
    const statusText = this.statusBar.querySelector('.status-text');
    statusText.textContent = message;
    this.statusBar.className = 'status-bar ' + type;
  }

  disableButtons() {
    this.captureBtn.disabled = true;
    this.copyBtn.disabled = true;
    this.downloadBtn.disabled = true;
  }

  enableButtons() {
    this.captureBtn.disabled = false;
    this.copyBtn.disabled = false;
    this.downloadBtn.disabled = false;
  }

  async captureRound() {
    this.captureBtn.classList.add('loading');
    this.setStatus('Capturing...', 'default');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Send message to content script with hideUI setting
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'capture',
        hideUI: this.hideUI
      });

      if (response?.success && response.imageData) {
        this.capturedImageData = response.imageData;
        this.showPreview(response.imageData);
        this.setStatus(this.hideUI ? 'Clean capture done!' : 'Captured!', 'success');
        this.showToast('Round captured!', 'success');
      } else {
        throw new Error(response?.error || 'Failed to capture');
      }
    } catch (error) {
      console.error('Capture error:', error);
      this.setStatus('Capture failed', 'error');
      this.showToast('Could not capture round image');
    } finally {
      this.captureBtn.classList.remove('loading');
    }
  }

  async copyToClipboard() {
    if (!this.capturedImageData) {
      await this.captureRound();
      if (!this.capturedImageData) return;
    }

    this.copyBtn.classList.add('loading');

    try {
      // Convert data URL to blob and copy directly in popup
      const response = await fetch(this.capturedImageData);
      const blob = await response.blob();

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);

      this.setStatus('Copied to clipboard!', 'success');
      this.showToast('Copied to clipboard!', 'success');
    } catch (error) {
      console.error('Copy error:', error);
      this.setStatus('Copy failed', 'error');
      this.showToast('Could not copy to clipboard');
    } finally {
      this.copyBtn.classList.remove('loading');
    }
  }

  async downloadImage() {
    if (!this.capturedImageData) {
      await this.captureRound();
      if (!this.capturedImageData) return;
    }

    this.downloadBtn.classList.add('loading');

    try {
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      link.download = `geoguessr-round-${timestamp}.png`;
      link.href = this.capturedImageData;
      link.click();

      this.setStatus('Downloaded!', 'success');
      this.showToast('Image downloaded!', 'success');
    } catch (error) {
      console.error('Download error:', error);
      this.setStatus('Download failed', 'error');
      this.showToast('Could not download image');
    } finally {
      this.downloadBtn.classList.remove('loading');
    }
  }

  showPreview(imageData) {
    this.previewImage.src = imageData;
    this.previewImage.classList.add('visible');
    this.previewPlaceholder.classList.add('hidden');
  }

  showToast(message, type = 'default') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
      existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
