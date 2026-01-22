// ============================================
// GeoGuessr Round Image Copier - Background Script
// ============================================

// Handle keyboard shortcut
chrome.commands.onCommand.addListener(async (command) => {
    if (command === 'capture-round') {
        await captureAndCopy();
    }
});

// Handle messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'captureTab') {
        captureCurrentTab()
            .then(imageData => sendResponse({ imageData }))
            .catch(error => sendResponse({ error: error.message }));
        return true;
    }

    if (request.action === 'captureAndCopy') {
        captureAndCopy()
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
});

async function captureCurrentTab() {
    try {
        // Get active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            throw new Error('No active tab found');
        }

        // Capture visible tab immediately - no delay, no modifications
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
            format: 'png',
            quality: 100
        });

        if (!dataUrl) {
            throw new Error('No image data returned');
        }

        return dataUrl;
    } catch (error) {
        console.error('Capture error:', error);
        throw error;
    }
}

async function captureAndCopy() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab?.url?.includes('geoguessr.com')) {
            throw new Error('Not on GeoGuessr');
        }

        // First, tell content script to hide the button
        try {
            await chrome.tabs.sendMessage(tab.id, { action: 'hideButton' });
        } catch (e) {
            // Content script might not be ready, continue anyway
        }

        // Small delay for button to hide
        await new Promise(r => setTimeout(r, 100));

        // Capture
        const imageData = await captureCurrentTab();

        // Tell content script to show button again and copy
        try {
            await chrome.tabs.sendMessage(tab.id, {
                action: 'showButtonAndCopy',
                imageData
            });
        } catch (e) {
            console.error('Could not send to content script:', e);
        }

        return imageData;
    } catch (error) {
        // Tell content script to show button again
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            await chrome.tabs.sendMessage(tab.id, { action: 'showButton' });
        } catch (e) { }

        throw error;
    }
}

// Install handler
chrome.runtime.onInstalled.addListener((details) => {
    console.log('GeoGuessr Round Image Copier', details.reason);
});
