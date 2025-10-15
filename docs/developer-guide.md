# Virtual Try-On Extension - Developer Guide

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Development Setup](#development-setup)
3. [Project Structure](#project-structure)
4. [Key Components](#key-components)
5. [API Integration](#api-integration)
6. [Testing](#testing)
7. [Building and Deployment](#building-and-deployment)
8. [Contributing Guidelines](#contributing-guidelines)
9. [Debugging and Troubleshooting](#debugging-and-troubleshooting)

## Architecture Overview

### High-Level Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Content       │    │   Background    │    │   External      │
│   Script        │◄──►│   Service       │◄──►│   APIs          │
│                 │    │   Worker        │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   DOM           │    │   Cache         │    │   Gemini AI     │
│   Manipulation  │    │   Manager       │    │   API           │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Component Communication
- **Content Script ↔ Background**: Chrome message passing API
- **Background ↔ External APIs**: HTTP requests with authentication
- **Content Script ↔ DOM**: Direct manipulation and event handling
- **All Components ↔ Storage**: Chrome storage API

### Data Flow
1. **User Action** → Content Script detects clothing images
2. **Image Processing** → Background script calls Gemini API
3. **Generation** → AI processes persona + clothing images
4. **Caching** → Results stored locally for performance
5. **Display** → Generated images replace original product photos

## Development Setup

### Prerequisites
- **Node.js** 16+ and npm
- **Google Chrome** browser
- **Google Gemini API key** from [AI Studio](https://aistudio.google.com/)
- **Git** for version control

### Initial Setup
```bash
# Clone the repository
git clone <repository-url>
cd virtual-try-on-extension

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your API key
# GEMINI_API_KEY=your_api_key_here

# Start development server
npm run dev
```

### Loading Extension in Chrome
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" toggle
3. Click "Load unpacked"
4. Select the `build` directory
5. Verify the extension icon appears in toolbar

### Development Workflow
```bash
# Development with hot reload
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Package for distribution
npm run package
```

## Project Structure

### Directory Layout
```
virtual-try-on-extension/
├── manifest.json              # Chrome extension manifest
├── package.json               # Node.js dependencies
├── webpack.config.js          # Build configuration
├── babel.config.js            # Babel transpilation
├── public/                    # Static assets
│   ├── popup.html            # Popup HTML template
│   ├── options.html          # Options page HTML
│   └── icons/                # Extension icons
├── src/                      # Source code
│   ├── popup.jsx             # Main popup component
│   ├── options.jsx           # Options page component
│   ├── components/           # React components
│   │   ├── Popup/           # Popup components
│   │   ├── PersonaSetup/    # Persona setup components
│   │   ├── Settings/        # Settings components
│   │   └── UsageStats/      # Statistics components
│   ├── content/              # Content scripts
│   │   ├── contentScript.js  # Main content script
│   │   ├── imageDetector.js  # Image detection logic
│   │   ├── domManipulator.js # DOM manipulation
│   │   ├── viewportObserver.js # Lazy loading
│   │   └── contentStyles.css # Content script styles
│   ├── background/           # Background service worker
│   │   ├── background.js     # Main background script
│   │   ├── geminiAPI.js      # Gemini API integration
│   │   ├── cacheManager.js   # Image caching
│   │   ├── rateLimiter.js    # Rate limiting
│   │   └── errorHandler.js   # Error handling
│   ├── utils/                # Utility functions
│   │   ├── constants.js      # App constants
│   │   ├── storage.js        # Storage abstraction
│   │   └── helpers.js        # Helper functions
│   └── styles/               # Global styles
│       ├── popup.css         # Popup styles
│       └── options.css       # Options page styles
├── tests/                    # Test files
├── docs/                     # Documentation
└── build/                    # Build output
```

### Key Files Explained

#### `manifest.json`
- Chrome extension configuration
- Permissions and host permissions
- Content script and background worker setup

#### `webpack.config.js`
- Build configuration for React components
- Entry points for different extension parts
- Asset handling and optimization

#### `src/content/contentScript.js`
- Main content script entry point
- Coordinates image detection and DOM manipulation
- Handles communication with background script

#### `src/background/background.js`
- Background service worker
- Manages API calls and caching
- Handles extension lifecycle events

## Key Components

### Content Script System

#### ImageDetector
```javascript
// Detects clothing images on web pages
class ImageDetector {
  async detectClothingImages() {
    // Multi-factor detection:
    // 1. DOM selectors for product images
    // 2. Text analysis of alt/title attributes
    // 3. URL pattern matching
    // 4. Context analysis
  }
}
```

#### DOMManipulator
```javascript
// Handles UI elements and image replacement
class DOMManipulator {
  async replaceWithGeneratedImage(original, generated) {
    // Replace original with generated image
    // Add comparison controls
    // Handle user interactions
  }
}
```

#### ViewportObserver
```javascript
// Implements lazy loading for performance
class ViewportObserver {
  observe(element, callback) {
    // Intersection Observer implementation
    // Triggers generation when images enter viewport
  }
}
```

### Background Service Worker

#### GeminiAPI
```javascript
// Google Gemini API integration
class GeminiAPI {
  async generateTryOnImage(persona, clothing) {
    // API request formatting
    // Error handling and retries
    // Response processing
  }
}
```

#### CacheManager
```javascript
// Local image caching system
class CacheManager {
  async getCachedImage(hash) {
    // LRU cache implementation
    // Expiration handling
    // Storage optimization
  }
}
```

#### RateLimiter
```javascript
// API rate limiting
class RateLimiter {
  async canMakeRequest() {
    // Per-minute and daily limits
    // Automatic reset scheduling
    // Usage tracking
  }
}
```

### React Components

#### Popup Component
```jsx
// Main extension popup interface
const Popup = () => {
  // Tab navigation
  // Settings management
  // Persona status display
  // Usage statistics
};
```

#### PersonaSetup Component
```jsx
// Persona image upload and management
const PersonaSetup = () => {
  // File upload handling
  // Image validation
  // Preview and cropping
  // Storage management
};
```

## API Integration

### Google Gemini API

#### Authentication
```javascript
// API key configuration
const geminiAPI = new GeminiAPI();
await geminiAPI.initialize();
```

#### Request Format
```javascript
const requestBody = {
  contents: [{
    parts: [
      { text: "Generate virtual try-on image..." },
      { inline_data: { mime_type: "image/jpeg", data: personaImage } },
      { inline_data: { mime_type: "image/jpeg", data: clothingImage } }
    ]
  }],
  generationConfig: {
    temperature: 0.4,
    topK: 32,
    maxOutputTokens: 4096
  }
};
```

#### Error Handling
```javascript
try {
  const response = await geminiAPI.generateTryOnImage(persona, clothing);
  return response;
} catch (error) {
  // Categorize and handle different error types
  // Implement retry logic
  // Provide user feedback
}
```

### Chrome Extension APIs

#### Storage API
```javascript
// Local storage abstraction
class StorageManager {
  static async get(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  }
}
```

#### Message Passing
```javascript
// Content script to background
chrome.runtime.sendMessage({
  type: 'GENERATE_TRY_ON_IMAGE',
  payload: { clothingImage, personaImage }
});

// Background script response
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Handle message and respond
});
```

## Testing

### Unit Testing
```javascript
// Example test for ImageDetector
describe('ImageDetector', () => {
  test('should detect clothing images', async () => {
    const detector = new ImageDetector();
    const images = await detector.detectClothingImages();
    expect(images).toHaveLength(expect.any(Number));
  });
});
```

### Integration Testing
```javascript
// Test API integration
describe('GeminiAPI', () => {
  test('should generate try-on image', async () => {
    const api = new GeminiAPI();
    await api.initialize();
    
    const result = await api.generateTryOnImage(persona, clothing);
    expect(result).toBeDefined();
  });
});
```

### End-to-End Testing
```javascript
// Test full extension flow
describe('Extension E2E', () => {
  test('should complete try-on generation', async () => {
    // Load extension
    // Navigate to test site
    // Trigger image detection
    // Verify generation
    // Check UI updates
  });
});
```

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Building and Deployment

### Build Process
```bash
# Development build
npm run dev

# Production build
npm run build

# Package for distribution
npm run package
```

### Build Configuration
```javascript
// webpack.config.js
module.exports = {
  mode: 'production',
  entry: {
    popup: './src/popup.jsx',
    options: './src/options.jsx',
    contentScript: './src/content/contentScript.js',
    background: './src/background/background.js'
  },
  // ... configuration
};
```

### Chrome Web Store Submission
1. **Build the extension**: `npm run build && npm run package`
2. **Create developer account**: [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/developer/dashboard)
3. **Prepare listing**: Description, screenshots, privacy policy
4. **Upload package**: Submit the generated ZIP file
5. **Review process**: Wait for Google review and approval

### Version Management
```json
// package.json
{
  "version": "1.0.0",
  "scripts": {
    "version:patch": "npm version patch",
    "version:minor": "npm version minor",
    "version:major": "npm version major"
  }
}
```

## Contributing Guidelines

### Code Style
- **ESLint configuration**: `.eslintrc.js`
- **Prettier formatting**: `.prettierrc`
- **Conventional commits**: Follow semantic versioning

### Pull Request Process
1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/new-feature`
3. **Make changes** with proper testing
4. **Run tests**: `npm test`
5. **Lint code**: `npm run lint`
6. **Commit changes**: Use conventional commit format
7. **Push branch**: `git push origin feature/new-feature`
8. **Create pull request**: With detailed description

### Commit Message Format
```
type(scope): description

feat(popup): add persona upload functionality
fix(api): handle rate limit errors
docs(readme): update installation instructions
```

### Code Review Guidelines
- **Functionality**: Does it work as intended?
- **Performance**: Is it efficient and optimized?
- **Security**: Are there any security concerns?
- **Accessibility**: Does it meet accessibility standards?
- **Documentation**: Is the code well documented?

## Debugging and Troubleshooting

### Chrome DevTools

#### Content Script Debugging
1. Open DevTools on target webpage
2. Go to "Sources" tab
3. Find content script files under "Content scripts"
4. Set breakpoints and debug

#### Background Script Debugging
1. Go to `chrome://extensions/`
2. Find "Virtual Try-On" extension
3. Click "Service worker" link
4. Debug in opened DevTools

#### Popup Debugging
1. Right-click extension icon
2. Select "Inspect popup"
3. Debug in opened DevTools

### Common Issues

#### Extension Not Loading
```javascript
// Check manifest.json syntax
// Verify file paths
// Ensure proper permissions
```

#### API Integration Issues
```javascript
// Check API key configuration
// Verify network requests
// Monitor rate limits
```

#### Memory Leaks
```javascript
// Clean up event listeners
// Clear intervals and timeouts
// Dispose of observers
```

### Performance Monitoring
```javascript
// Use Chrome Performance tab
// Monitor memory usage
// Check network requests
// Analyze bundle size
```

### Logging Strategy
```javascript
// Development logging
console.log('Debug info:', data);

// Production logging
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info:', data);
}

// Error tracking
try {
  // Code that might fail
} catch (error) {
  console.error('Operation failed:', error);
  // Send to error tracking service
}
```

## Advanced Topics

### Security Considerations
- **Content Security Policy**: Proper CSP configuration
- **Input Validation**: Sanitize all user inputs
- **API Security**: Secure API key handling
- **Data Privacy**: Minimize data collection

### Performance Optimization
- **Code Splitting**: Lazy load components
- **Image Optimization**: Compress and cache images
- **Bundle Analysis**: Monitor bundle size
- **Memory Management**: Prevent memory leaks

### Accessibility
- **ARIA Labels**: Proper screen reader support
- **Keyboard Navigation**: Full keyboard accessibility
- **Color Contrast**: Meet WCAG standards
- **Focus Management**: Proper focus handling

### Internationalization
- **i18n Support**: Multiple language support
- **RTL Support**: Right-to-left languages
- **Cultural Considerations**: Localized experiences

---

**Need more help?** Check our [API documentation](./api-reference.md) or [troubleshooting guide](./troubleshooting.md).