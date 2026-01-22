# 🌍 GeoGuessr Round Image Copier

A Chrome extension to easily capture and copy GeoGuessr round panorama images to your clipboard or download them.

## ✨ Features

- **One-Click Capture** - Capture the current round panorama with a single click
- **Floating Button** - Quick access button appears on game pages
- **Copy to Clipboard** - Instantly copy images to paste anywhere
- **Download Images** - Save round images as PNG files
- **Keyboard Shortcut** - Use `Ctrl+Shift+C` (or `Cmd+Shift+C` on Mac) for quick capture

## 📦 Installation

### From Source (Developer Mode)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the `geoguessr-round-image-copier-ext` folder
6. The extension icon will appear in your toolbar

## 🎮 Usage

### Method 1: Floating Button
1. Start a GeoGuessr game
2. Click the purple floating button in the bottom-right corner
3. The panorama is captured and copied to your clipboard!

### Method 2: Popup
1. Click the extension icon in your browser toolbar
2. Click **Capture Round** to capture the current view
3. Click **Copy to Clipboard** or **Download Image**

### Method 3: Keyboard Shortcut
- Press `Ctrl+Shift+C` (Windows/Linux) or `Cmd+Shift+C` (Mac)
- The image is automatically captured and copied!

## 🖼️ Preview

The popup includes a preview panel showing your last captured image before copying or downloading.

## 🔧 Permissions

This extension requires:
- `activeTab` - To access the current GeoGuessr page
- `clipboardWrite` - To copy images to your clipboard
- Access to `geoguessr.com` - To inject the capture functionality

## 📝 Notes

- Works on all GeoGuessr game modes (Classic, Battle Royale, Duels, etc.)
- Images are captured as high-quality PNG files
- The floating button only appears on active game pages

## 🐛 Troubleshooting

**"Could not find panorama canvas"**
- Make sure you're in an active game round (not the results screen)
- Try refreshing the page

**"Clipboard access denied"**
- Some browsers restrict clipboard access
- Try using the Download option instead

**Button not appearing**
- Make sure you're on a game page (`/game/` or `/challenge/` URL)
- Try refreshing the page

## 📄 License

MIT License - Feel free to modify and share!

---

Made with ❤️ for the GeoGuessr community
