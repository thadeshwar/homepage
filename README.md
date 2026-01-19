# Minimal New Tab

A beautiful, minimal Chrome new tab extension with a clean clock and weather forecast.

## Features

- 🕐 Large, elegant clock with 12-hour format
- 📅 Current date display
- 🌤️ 5-day weather forecast (requires free API key)
- ⚙️ Settings panel for customization
- 🎨 Clean dark theme (rgb 38, 38, 38)

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `homepage` folder

## Weather Setup

1. Click the hamburger menu (☰) in the top-left corner
2. Get a free API key from [OpenWeatherMap](https://openweathermap.org/api)
3. Enter your API key and location
4. Click **Save Settings**

## Files

```
homepage/
├── manifest.json    # Chrome extension config
├── index.html       # Main page structure
├── styles.css       # Styling
├── script.js        # Clock & weather logic
├── icons/           # Extension icons
└── README.md
```
