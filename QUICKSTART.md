# Quick Start Guide - Load Extension in 5 Minutes

## Prerequisites
✅ Node.js 16+ installed  
✅ Google Chrome browser  
✅ Gemini API key ([Get one free](https://makersuite.google.com/app/apikey))

## Step 1: Install & Configure (2 min)

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env and add: GEMINI_API_KEY=your_actual_key_here
```

## Step 2: Build Extension (1 min)

```bash
npm run build
```

✅ Should see: `✅ Build completed successfully!`  
❌ If errors, see [SETUP.md](./SETUP.md#troubleshooting)

## Step 3: Load in Chrome (2 min)

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `build` folder
5. Done! 🎉

## Step 4: Test It

1. Click extension icon in Chrome toolbar
2. Go to **Persona** tab
3. Upload your photo
4. Visit a Shopify store (e.g., gymshark.com)
5. Browse products to see virtual try-on

## Common Issues

### Build fails with "GEMINI_API_KEY not found"
```bash
# Make sure .env file exists
ls -la .env
# Should show the file, not "No such file"

# Check .env contains your key
cat .env
# Should show: GEMINI_API_KEY=sk-...
```

### Extension doesn't load
- Check `chrome://extensions/` for error messages
- Try: Remove extension → Rebuild → Reload
- See detailed troubleshooting in [SETUP.md](./SETUP.md)

### Icon not showing
- Refresh the extensions page
- Restart Chrome
- Check build/icons/ folder exists

## Development Mode

```bash
# Watch mode - rebuilds on file changes
npm run dev

# After changes:
# 1. Go to chrome://extensions/
# 2. Click refresh icon on your extension
# 3. Reload any pages using the extension
```

## Debugging

**Background Script:**  
`chrome://extensions/` → Extension Details → Inspect views: "service worker"

**Popup:**  
Right-click extension icon → Inspect popup

**Content Script:**  
F12 on any Shopify page → Console tab

## Next Steps

- 📖 Read [SETUP.md](./SETUP.md) for detailed docs
- 🐛 Check [BUGS.md](./BUGS.md) for known issues
- 📚 See [README.md](./README.md) for full documentation

## Support

Stuck? Check these in order:
1. [SETUP.md Troubleshooting](./SETUP.md#troubleshooting)
2. [BUGS.md Testing Checklist](./BUGS.md#testing-checklist)
3. Create a GitHub issue
