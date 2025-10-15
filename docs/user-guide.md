# Virtual Try-On Extension - User Guide

## Table of Contents
1. [Getting Started](#getting-started)
2. [Setting Up Your Persona](#setting-up-your-persona)
3. [Using the Extension](#using-the-extension)
4. [Features and Controls](#features-and-controls)
5. [Settings and Configuration](#settings-and-configuration)
6. [Troubleshooting](#troubleshooting)
7. [Tips and Best Practices](#tips-and-best-practices)

## Getting Started

### Installation
1. **Download the Extension**: Obtain the Virtual Try-On extension files
2. **Open Chrome Extensions**: Navigate to `chrome://extensions/`
3. **Enable Developer Mode**: Toggle the "Developer mode" switch
4. **Load Extension**: Click "Load unpacked" and select the extension folder
5. **Verify Installation**: Look for the Virtual Try-On icon in your Chrome toolbar

### First-Time Setup
1. Click the Virtual Try-On icon in your Chrome toolbar
2. Navigate to the "Persona" tab
3. Upload a clear photo of yourself (see [Persona Guidelines](#persona-guidelines))
4. Configure your initial settings in the "Settings" tab
5. Visit a supported e-commerce site to start using the extension

## Setting Up Your Persona

### Persona Guidelines
For best results, upload a photo that meets these criteria:

#### ✅ Recommended
- **Clear, well-lit photos** with good lighting
- **Full body or upper body** visible
- **Simple, solid background** (plain wall works best)
- **High resolution** (minimum 500x500 pixels)
- **Front-facing pose** with neutral expression
- **Form-fitting clothing** to show body shape
- **Recent photos** that reflect your current appearance

#### ❌ Avoid
- **Blurry or low-quality** images
- **Group photos** with multiple people
- **Busy backgrounds** or cluttered settings
- **Dark or poorly lit** photos
- **Extreme angles** or side profiles
- **Oversized clothing** that hides body shape
- **Old photos** that don't match your current appearance

### Upload Process
1. Click the "Persona" tab in the extension popup
2. Click "Select Image" or drag and drop your photo
3. The extension will validate your image automatically
4. Crop and adjust if needed (optional)
5. Click "Save Persona" to complete setup

### Managing Multiple Personas
- Currently supports one primary persona
- Future versions will support multiple personas
- You can update your persona at any time

## Using the Extension

### Supported Websites
The extension works best with:
- **Shopify-based stores** (most modern e-commerce sites)
- **Major fashion retailers** using standard product galleries
- **Sites with consistent image structures**

### How It Works
1. **Visit a supported store** (e.g., any Shopify-based clothing store)
2. **Browse products** as you normally would
3. **Automatic Detection**: The extension identifies clothing items
4. **Generation**: AI creates virtual try-on images
5. **Display**: Generated images replace or overlay original product photos

### Manual vs Automatic Generation

#### Automatic Mode (Default)
- Extension automatically generates try-on images for detected clothing
- Images appear as you scroll through product pages
- Best for browsing and discovery

#### Manual Mode
- Click the "👔 Try On" button on specific items
- More control over which items to generate
- Better for conserving API usage

## Features and Controls

### Image Controls
When a try-on image is generated, you'll see several controls:

#### 👁️ Toggle View
- Switch between original and generated images
- Compare the virtual try-on with the original product

#### 💾 Save Image
- Download the generated try-on image
- Save to your device for later reference

#### 🔀 Side-by-Side Comparison
- View original and generated images together
- Detailed comparison in a modal overlay

### Loading Indicators
- **Progress bars** show generation status
- **Estimated time** remaining
- **Error messages** if generation fails

### Error Handling
- **Retry buttons** for failed generations
- **Clear error messages** explaining issues
- **Fallback to original images** when needed

## Settings and Configuration

### Basic Settings
Access these in the extension popup:

#### Extension Toggle
- Enable/disable the extension
- Quick on/off switch

#### Auto-Generation
- Automatically generate try-on images
- Conserve API usage when disabled

### Advanced Settings
Access these via "Advanced Settings" or the options page:

#### API Configuration
- **Gemini API Key**: Your Google AI API key
- **Rate Limits**: Control API usage frequency
- **Request Settings**: Adjust generation parameters

#### Cache Management
- **Cache Size**: Limit storage usage
- **Auto-Cleanup**: Remove old cached images
- **Clear Cache**: Manual cache clearing

#### Performance Settings
- **Lazy Loading**: Generate images only when visible
- **Quality vs Speed**: Balance between quality and performance
- **Concurrent Requests**: Number of simultaneous generations

#### Privacy Settings
- **Data Collection**: Analytics and usage tracking
- **Local Storage**: Control what's stored locally
- **API Privacy**: Understand data sent to external services

### Rate Limiting
- **Per-minute limits**: Prevent API abuse
- **Daily quotas**: Manage usage over time
- **Reset schedules**: Automatic limit resets

## Troubleshooting

### Common Issues

#### Extension Not Loading
**Problem**: Extension icon doesn't appear or popup doesn't open
**Solutions**:
1. Refresh the page and try again
2. Check if Developer Mode is enabled in `chrome://extensions/`
3. Reload the extension from the extensions page
4. Check for JavaScript errors in the console

#### Images Not Detected
**Problem**: No try-on buttons or automatic generation
**Solutions**:
1. Verify you're on a supported website
2. Check if the extension is enabled
3. Look for product images (not logos or banners)
4. Try refreshing the page

#### Generation Failures
**Problem**: Try-on images fail to generate
**Solutions**:
1. Check your API key configuration
2. Verify internet connection
3. Check rate limits in settings
4. Try again after a few minutes

#### Poor Quality Results
**Problem**: Generated images don't look realistic
**Solutions**:
1. Improve your persona photo quality
2. Check product image quality
3. Adjust generation settings
4. Try different clothing items

#### Slow Performance
**Problem**: Extension slows down browsing
**Solutions**:
1. Enable lazy loading in settings
2. Reduce concurrent requests
3. Clear cache regularly
4. Disable auto-generation

### Error Messages

#### "API Key Not Configured"
- Add your Gemini API key in settings
- Get a key from [Google AI Studio](https://aistudio.google.com/)

#### "Rate Limit Exceeded"
- Wait for the limit to reset
- Adjust rate limit settings
- Consider upgrading your API plan

#### "Invalid Image Format"
- Use supported image formats (JPEG, PNG, WebP)
- Check image size limits
- Ensure images are not corrupted

#### "Storage Access Denied"
- Check extension permissions
- Reload the extension
- Clear browser cache

### Getting Help
1. **Check this guide** for common solutions
2. **Visit the GitHub repository** for known issues
3. **Contact support** through the extension
4. **Report bugs** with detailed information

## Tips and Best Practices

### For Best Results

#### Persona Photos
- Use natural, everyday photos
- Include your face and body shape
- Avoid heavy filters or editing
- Update your persona periodically

#### Browsing
- Start with automatic mode for discovery
- Switch to manual mode for specific items
- Use side-by-side comparison for important decisions
- Save favorite try-on images

#### Performance
- Enable lazy loading for better performance
- Clear cache periodically
- Monitor your API usage
- Adjust settings based on your needs

### Privacy Considerations
- Your persona images are stored locally
- API calls include necessary image data only
- Review Google's AI privacy policies
- Consider the implications of AI-generated images

### API Usage Management
- Monitor your usage in settings
- Set reasonable rate limits
- Understand Google AI pricing
- Use caching to reduce redundant calls

### Advanced Tips
- Use keyboard shortcuts for faster navigation
- Customize settings for different browsing scenarios
- Experiment with different generation parameters
- Share feedback to help improve the extension

## Keyboard Shortcuts

### In Popup
- `Tab`: Navigate between sections
- `Enter`: Select buttons and options
- `Escape`: Close popup

### On Web Pages
- `Hover`: Reveal try-on buttons
- `Click`: Generate try-on images
- `Right-click`: Access context menu options

## Frequently Asked Questions

### Q: Does this work on mobile browsers?
A: Currently desktop Chrome only. Mobile support is planned for future versions.

### Q: Can I use this with any clothing store?
A: Works best with Shopify-based stores. Support for other platforms is being added.

### Q: How accurate are the virtual try-ons?
A: Accuracy depends on persona photo quality and clothing item type. Results vary.

### Q: Is my data private?
A: Persona images are stored locally. API calls follow Google's privacy policies.

### Q: How much does it cost to use?
A: Depends on your Google AI API usage. Free tier available with paid options.

### Q: Can I share generated images?
A: Yes, you can save and share generated try-on images.

### Q: What if I don't like the results?
A: Try improving your persona photo or adjusting generation settings.

## Version History

### v1.0.0
- Initial release
- Basic virtual try-on functionality
- Shopify store support
- Gemini AI integration

### Future Updates
- Multiple persona support
- Additional e-commerce platforms
- Mobile browser support
- Advanced customization options

---

**Need more help?** Visit our [support page](https://support.example.com) or [GitHub repository](https://github.com/your-repo/virtual-try-on-extension) for additional resources.