# Virtual Try-On Extension - Setup Guide

## Prerequisites

- Node.js 16+ and npm installed
- Google Chrome browser
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

## Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone <repository-url>
cd virtual-try-on-extension

# Install dependencies
npm install
```

## Step 2: Configure API Key

```bash
# Copy the example environment file
cp .env.example .env
```

Edit the `.env` file and add your Gemini API key:
```
GEMINI_API_KEY=your_actual_api_key_here
```

**Important:** Never commit the `.env` file to version control!

## Step 3: Build the Extension

```bash
# Production build
npm run build

# OR for development with watch mode
npm run dev
```

This will create a `build/` directory with the compiled extension.

## Step 4: Load Extension in Chrome

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the `build` directory from your project
6. The extension should now appear in your extensions list

## Step 5: Configure Your Persona

1. Click the extension icon in Chrome toolbar
2. Navigate to the **Persona** tab
3. Upload a clear, well-lit photo of yourself
4. Follow the photo guidelines:
   - Full body or upper body shot
   - Good lighting
   - Clear background
   - Facing camera directly

## Step 6: Test the Extension

1. Visit a supported Shopify store (e.g., fashion retailers)
2. Navigate to a product page with clothing items
3. The extension should automatically detect clothing images
4. Click on a detected item to generate a try-on preview

## Troubleshooting

### Build Errors

**Error: GEMINI_API_KEY not found**
- Make sure you created the `.env` file
- Verify the API key is correctly set in `.env`
- Rebuild the extension after adding the key

**Webpack errors**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Extension Not Loading

1. Check Chrome console for errors: `chrome://extensions/` → Details → Inspect views
2. Verify manifest.json is valid
3. Ensure all required files are in the build directory
4. Try disabling and re-enabling the extension

### API Errors

**401 Unauthorized**
- Verify your Gemini API key is valid
- Check if API key has necessary permissions
- Ensure you've enabled the Gemini API in Google Cloud Console

**Rate Limit Exceeded**
- Wait a few minutes before trying again
- Check your API quota in Google Cloud Console
- Consider upgrading your API plan if needed

### Images Not Generating

1. Open Chrome DevTools (F12) on the product page
2. Check Console for error messages
3. Verify the extension is enabled for the current site
4. Ensure you've uploaded a persona image
5. Check network requests to Gemini API

## Development Tips

### Hot Reload

When using `npm run dev`, the extension will rebuild on file changes. However, you'll need to:
1. Go to `chrome://extensions/`
2. Click the refresh icon on your extension
3. Reload any pages where the extension is active

### Debugging

**Background Script**
- `chrome://extensions/` → Extension Details → Inspect views: "service worker"

**Content Script**
- Open DevTools on the target page (F12)
- Console logs from content scripts appear here

**Popup**
- Right-click extension icon → Inspect popup

### Testing on Different Sites

Supported sites (Shopify-based):
- Fashion Nova
- Gymshark
- Allbirds
- Any store using Shopify's default product gallery

### Viewing Logs

```bash
# Watch webpack build output
npm run dev

# View background service worker logs
# Go to chrome://extensions/ → Extension Details → Inspect views
```

## Common Issues

### Issue: Extension icon not showing
**Solution:** Check manifest.json icons paths are correct

### Issue: Content script not injecting
**Solution:** 
- Verify host permissions in manifest.json
- Check if site is in supported sites list
- Inspect page to see if script is loaded

### Issue: Cached images not working
**Solution:**
- Clear extension storage: DevTools → Application → Storage → Clear site data
- Rebuild extension

## Project Structure

```
virtual-try-on-extension/
├── build/              # Compiled extension (load this in Chrome)
├── src/
│   ├── background/     # Service worker and API logic
│   ├── content/        # Content scripts for page injection
│   ├── components/     # React components
│   └── utils/          # Helper utilities
├── public/             # Static assets
├── .env               # Your API key (DO NOT COMMIT)
├── .env.example       # Example env file
└── manifest.json      # Extension manifest
```

## Next Steps

- Review the [User Guide](./docs/user-guide.md)
- Check the [Developer Documentation](./docs/developer-guide.md)
- Report bugs via GitHub issues
- Contribute via pull requests

## Support

If you encounter issues:
1. Check this guide's troubleshooting section
2. Search existing GitHub issues
3. Create a new issue with:
   - Chrome version
   - Error messages
   - Steps to reproduce
   - Screenshots if applicable
