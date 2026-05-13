# Gemini AI Copilot Chrome Extension

This project is structured as a Chrome Extension powered by Google Gemini.

## Features
- **Smart Summary**: Get a concise summary of any article or webpage.
- **Key Takeaways**: Extract the top 5 most important points or action items.
- **Contextual Chat**: Ask the AI questions specifically about the content of the page you're viewing.

## How to use this as a Chrome Extension

1. **Download the project**: Click the "Download" button in the AI Studio header to get the ZIP file.
2. **Install Dependencies**: Open your terminal in the project folder and run `npm install`.
3. **Build the extension**: Run `npm run build`. This will create a `dist` folder.
4. **Load into Chrome**:
   - Open Chrome and go to `chrome://extensions/`.
   - Enable **Developer mode** (top right toggle).
   - Click **Load unpacked**.
   - Select the `dist` folder created by the build process.
5. **Open it**: Click the extension icon in your browser toolbar while on any webpage!

## Requirements
- Node.js and npm.
- A Gemini API Key (already integrated if you use the AI Studio environment, otherwise set it in your `.env` file).
