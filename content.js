// ============================================
// GeoGuessr Round Image Copier - Content Script  
// Precise selectors based on actual GeoGuessr DOM
// ============================================

class GeoGuessrImageCapture {
    constructor() {
        this.hideUI = true;
        this.init();
    }

    init() {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sendResponse);
            return true;
        });

        this.loadSettings();
        this.injectFloatingButton();
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.local.get(['hideUI']);
            if (result.hideUI !== undefined) {
                this.hideUI = result.hideUI;
            }
        } catch (e) { }
    }

    // PRECISE selectors based on actual GeoGuessr DOM structure
    getHideCSS() {
        return `
      /* Top HUD - Logo, Compass bar, Round/Score info */
      [class*="game_topHud"],
      [class*="game_inGameLogos"],
      [class*="panorama-compass_"],
      [class*="game_status"],
      [class*="slanted-wrapper_"],
      [class*="live-players-count_"],
      [class*="status_section"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Left side controls - Compass, Settings, Friends */
      [class*="game_controls"],
      aside[class*="game_controls"],
      [class*="styles_root__EvsEF"],
      [class*="compass_compass"],
      [class*="friend-chat"],
      [class*="styles_control"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Game reactions button */
      [class*="game-reactions_"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Guess Map - bottom right */
      [class*="game_guessMap"],
      [class*="guess-map_guessMap"],
      [class*="guess-map_toggle"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Google branding inside panorama */
      .gm-style-cc,
      .gmnoprint,
      .gm-bundled-control,
      .gm-iv-container,
      .gm-iv-address,
      img[alt="Google Maps Logo"],
      img[src*="google-logo"],
      a[href*="maps.google.com"],
      [class*="gm-compass"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Our extension elements */
      #geoguessr-copier-btn,
      #geoguessr-copier-notification {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      /* Footer attributions */
      [class*="game-layout__attribution"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }
    `;
    }

    injectHideStyle() {
        const styleId = 'geoguessr-copier-hide-style';
        let style = document.getElementById(styleId);

        if (!style) {
            style = document.createElement('style');
            style.id = styleId;
            document.head.appendChild(style);
        }

        style.textContent = this.getHideCSS();
        return style;
    }

    removeHideStyle(style) {
        if (style) {
            style.textContent = '';
        }
    }

    async handleMessage(request, sendResponse) {
        try {
            switch (request.action) {
                case 'capture':
                    if (request.hideUI !== undefined) {
                        this.hideUI = request.hideUI;
                    }
                    const imageData = await this.captureRoundImage();
                    sendResponse({ success: true, imageData });
                    break;

                case 'copy':
                    await this.copyImageToClipboard(request.imageData);
                    sendResponse({ success: true });
                    break;

                case 'triggerQuickCapture':
                    await this.quickCapture();
                    sendResponse({ success: true });
                    break;

                case 'setHideUI':
                    this.hideUI = request.hideUI;
                    // Update button tooltip to reflect current mode
                    const btn = document.getElementById('geoguessr-copier-btn');
                    if (btn) {
                        btn.title = this.hideUI ? 'Capture Clean Panorama' : 'Capture Full Screenshot';
                    }
                    sendResponse({ success: true });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('GeoGuessr Copier Error:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async captureRoundImage() {
        let style = null;

        try {
            if (this.hideUI) {
                style = this.injectHideStyle();
                // Wait for CSS to apply and repaint
                await this.wait(200);
            }

            const imageData = await this.requestScreenshot();
            return imageData;

        } finally {
            if (style) {
                this.removeHideStyle(style);
            }
        }
    }

    async requestScreenshot() {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ action: 'captureTab' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                if (response?.imageData) {
                    resolve(response.imageData);
                } else {
                    reject(new Error(response?.error || 'Capture failed'));
                }
            });
        });
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async copyImageToClipboard(imageDataUrl) {
        const response = await fetch(imageDataUrl);
        const blob = await response.blob();
        await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
        ]);
    }

    injectFloatingButton() {
        if (!this.isGamePage()) {
            setTimeout(() => this.checkAndInject(), 2000);
            return;
        }
        this.createButton();
    }

    isGamePage() {
        const path = window.location.pathname;
        return path.includes('/game/') ||
            path.includes('/challenge/') ||
            path.includes('/duels/') ||
            path.includes('/battle-royale/') ||
            path.includes('/team-duels/') ||
            path.includes('/streaks/');
    }

    checkAndInject() {
        if (this.isGamePage() && !document.getElementById('geoguessr-copier-btn')) {
            this.createButton();
        }
    }

    createButton() {
        if (document.getElementById('geoguessr-copier-btn')) return;

        const button = document.createElement('button');
        button.id = 'geoguessr-copier-btn';
        button.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    `;
        button.title = this.hideUI ? 'Capture Clean Panorama' : 'Capture Full Screenshot';

        button.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await this.quickCapture();
        });

        document.body.appendChild(button);
    }

    async quickCapture() {
        const button = document.getElementById('geoguessr-copier-btn');
        let style = null;

        try {
            button?.classList.add('capturing');

            if (this.hideUI) {
                style = this.injectHideStyle();
            } else {
                // Just hide our button
                if (button) {
                    button.style.opacity = '0';
                    button.style.visibility = 'hidden';
                }
            }

            // Wait for CSS changes to apply
            await this.wait(250);

            // Capture
            const imageData = await this.requestScreenshot();

            // Restore immediately
            if (style) {
                this.removeHideStyle(style);
            }
            if (button) {
                button.style.opacity = '';
                button.style.visibility = '';
            }

            // Copy to clipboard
            await this.copyImageToClipboard(imageData);

            button?.classList.remove('capturing');
            button?.classList.add('success');
            this.showNotification(this.hideUI ? 'Clean panorama copied!' : 'Screenshot copied!');

            setTimeout(() => button?.classList.remove('success'), 1500);

        } catch (error) {
            if (style) this.removeHideStyle(style);
            if (button) {
                button.style.opacity = '';
                button.style.visibility = '';
                button.classList.remove('capturing');
                button.classList.add('error');
            }
            this.showNotification(error.message, 'error');
            setTimeout(() => button?.classList.remove('error'), 1500);
        }
    }

    showNotification(message, type = 'success') {
        const existing = document.getElementById('geoguessr-copier-notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.id = 'geoguessr-copier-notification';
        notification.className = `geoguessr-copier-notification ${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        requestAnimationFrame(() => notification.classList.add('visible'));

        setTimeout(() => {
            notification.classList.remove('visible');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new GeoGuessrImageCapture());
} else {
    new GeoGuessrImageCapture();
}

// Re-inject on SPA navigation
let lastUrl = location.href;
new MutationObserver(() => {
    if (location.href !== lastUrl) {
        lastUrl = location.href;
        setTimeout(() => new GeoGuessrImageCapture().checkAndInject(), 1000);
    }
}).observe(document.body, { subtree: true, childList: true });
