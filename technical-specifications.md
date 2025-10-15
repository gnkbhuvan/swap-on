# Technical Specifications

## 1. Chrome Extension Manifest (Manifest V3)

```json
{
  "manifest_version": 3,
  "name": "Virtual Try-On Assistant",
  "version": "1.0.0",
  "description": "AI-powered virtual clothing try-on for e-commerce sites",
  "permissions": [
    "activeTab",
    "storage",
    "scripting"
  ],
  "host_permissions": [
    "https://*.shopify.com/*",
    "https://*.myshopify.com/*",
    "https://generativelanguage.googleapis.com/*"
  ],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["https://*.shopify.com/*", "https://*.myshopify.com/*"],
      "js": ["contentScript.js"],
      "css": ["contentStyles.css"],
      "run_at": "document_idle"
    }
  ],
  "action": {
    "default_popup": "popup.html",
    "default_title": "Virtual Try-On",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "options_page": "options.html",
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "web_accessible_resources": [
    {
      "resources": ["images/*", "fonts/*"],
      "matches": ["https://*.shopify.com/*", "https://*.myshopify.com/*"]
    }
  ]
}
```

## 2. React Component Specifications

### 2.1 Popup Component Structure

```jsx
// src/components/Popup/Popup.jsx
import React, { useState, useEffect } from 'react';
import PersonaSetup from '../PersonaSetup/PersonaSetup';
import Settings from '../Settings/Settings';
import UsageStats from '../UsageStats/UsageStats';

const Popup = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [personaExists, setPersonaExists] = useState(false);
  const [extensionEnabled, setExtensionEnabled] = useState(true);

  useEffect(() => {
    // Check if persona exists in storage
    chrome.storage.local.get(['userPersona'], (result) => {
      setPersonaExists(!!result.userPersona);
    });
    
    // Check extension status
    chrome.storage.local.get(['settings'], (result) => {
      setExtensionEnabled(result.settings?.enabled ?? true);
    });
  }, []);

  return (
    <div className="popup-container">
      <header className="popup-header">
        <h1>Virtual Try-On</h1>
        <div className="status-indicator">
          <span className={`status ${extensionEnabled ? 'active' : 'inactive'}`}>
            {extensionEnabled ? 'Active' : 'Inactive'}
          </span>
        </div>
      </header>
      
      <nav className="popup-nav">
        <button onClick={() => setActiveTab('home')}>Home</button>
        <button onClick={() => setActiveTab('persona')}>Persona</button>
        <button onClick={() => setActiveTab('settings')}>Settings</button>
      </nav>
      
      <main className="popup-content">
        {activeTab === 'home' && <UsageStats />}
        {activeTab === 'persona' && <PersonaSetup />}
        {activeTab === 'settings' && <Settings />}
      </main>
    </div>
  );
};

export default Popup;
```

### 2.2 Persona Setup Component

```jsx
// src/components/PersonaSetup/PersonaSetup.jsx
import React, { useState, useRef } from 'react';

const PersonaSetup = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const savePersona = async () => {
    if (!selectedImage) return;
    
    setIsProcessing(true);
    try {
      // Convert image to base64
      const base64Image = await convertToBase64(selectedImage);
      
      // Generate image hash for caching
      const imageHash = await generateImageHash(base64Image);
      
      // Save to Chrome storage
      await chrome.storage.local.set({
        userPersona: {
          imageBase64: base64Image,
          uploadDate: Date.now(),
          imageHash: imageHash,
          isActive: true
        }
      });
      
      // Notify background script
      chrome.runtime.sendMessage({
        type: 'PERSONA_UPDATED',
        payload: { imageHash, base64Image }
      });
      
    } catch (error) {
      console.error('Error saving persona:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="persona-setup">
      <h2>Setup Your Virtual Persona</h2>
      <p>Upload a clear photo of yourself to generate virtual try-ons</p>
      
      <div className="image-upload-area">
        {previewUrl ? (
          <div className="image-preview">
            <img src={previewUrl} alt="Persona preview" />
            <button onClick={() => fileInputRef.current.click()}>
              Change Image
            </button>
          </div>
        ) : (
          <div className="upload-placeholder">
            <div className="upload-icon">📷</div>
            <p>Click to upload your photo</p>
            <button onClick={() => fileInputRef.current.click()}>
              Select Image
            </button>
          </div>
        )}
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelect}
          style={{ display: 'none' }}
        />
      </div>
      
      {previewUrl && (
        <div className="persona-actions">
          <button
            onClick={savePersona}
            disabled={isProcessing}
            className="save-button"
          >
            {isProcessing ? 'Processing...' : 'Save Persona'}
          </button>
        </div>
      )}
      
      <div className="persona-guidelines">
        <h3>Photo Guidelines:</h3>
        <ul>
          <li>Use a clear, well-lit photo</li>
          <li>Full body or upper body visible</li>
          <li>Simple background works best</li>
          <li>High resolution (minimum 500x500px)</li>
        </ul>
      </div>
    </div>
  );
};

export default PersonaSetup;
```

## 3. Content Script Implementation

### 3.1 Image Detection Algorithm

```javascript
// src/content/imageDetector.js
class ImageDetector {
  constructor() {
    this.shopifySelectors = [
      '.product-single__photo img',
      '.product__media img',
      '[data-product-image] img',
      '.product-gallery__image img',
      '.product-photo img',
      '.product-image img'
    ];
    
    this.clothingKeywords = [
      'shirt', 'dress', 'pants', 'jacket', 'coat', 'blouse',
      'skirt', 'shorts', 'top', 'sweater', 'hoodie', 'jeans'
    ];
  }

  async detectClothingImages() {
    const productImages = this.findProductImages();
    const clothingImages = await this.filterClothingImages(productImages);
    return clothingImages;
  }

  findProductImages() {
    const images = [];
    
    this.shopifySelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        if (this.isValidProductImage(element)) {
          images.push({
            element,
            src: element.src,
            alt: element.alt || '',
            title: element.title || ''
          });
        }
      });
    });
    
    return images;
  }

  isValidProductImage(imgElement) {
    // Filter out non-product images
    const src = imgElement.src.toLowerCase();
    const alt = (imgElement.alt || '').toLowerCase();
    
    // Skip logos, icons, and small images
    if (src.includes('logo') || src.includes('icon') || 
        imgElement.naturalWidth < 200 || imgElement.naturalHeight < 200) {
      return false;
    }
    
    // Check if it's likely a clothing product
    return this.isClothingRelated(alt) || this.isInProductContext(imgElement);
  }

  isClothingRelated(text) {
    return this.clothingKeywords.some(keyword => 
      text.includes(keyword)
    );
  }

  isInProductContext(element) {
    // Check if image is in a product-related container
    const parent = element.closest('.product, .product-single, .product-page');
    return !!parent;
  }

  async filterClothingImages(images) {
    // Use a simple heuristic for now - can be enhanced with ML
    return images.filter(img => {
      const text = (img.alt + ' ' + img.title).toLowerCase();
      return this.isClothingRelated(text) || this.isInProductContext(img.element);
    });
  }

  generateImageHash(imageSrc) {
    // Simple hash function for caching
    let hash = 0;
    for (let i = 0; i < imageSrc.length; i++) {
      const char = imageSrc.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }
}

export default ImageDetector;
```

### 3.2 DOM Manipulator

```javascript
// src/content/domManipulator.js
class DOMManipulator {
  constructor() {
    this.processedImages = new Set();
    this.loadingIndicators = new Map();
  }

  async replaceWithGeneratedImage(originalImg, generatedImageBase64) {
    const imageHash = this.generateImageHash(originalImg.src);
    
    if (this.processedImages.has(imageHash)) {
      return;
    }
    
    this.processedImages.add(imageHash);
    
    // Create loading indicator
    const loadingIndicator = this.createLoadingIndicator(originalImg);
    this.loadingIndicators.set(imageHash, loadingIndicator);
    
    try {
      // Create new image element with generated image
      const newImg = originalImg.cloneNode();
      newImg.src = `data:image/jpeg;base64,${generatedImageBase64}`;
      newImg.classList.add('virtual-tryon-generated');
      
      // Add toggle functionality
      newImg.addEventListener('click', () => {
        this.toggleOriginalGenerated(originalImg, newImg);
      });
      
      // Replace original image
      originalImg.parentNode.replaceChild(newImg, originalImg);
      
      // Add comparison controls
      this.addComparisonControls(newImg, originalImg);
      
    } catch (error) {
      console.error('Error replacing image:', error);
      this.removeLoadingIndicator(loadingIndicator);
    }
  }

  createLoadingIndicator(originalImg) {
    const indicator = document.createElement('div');
    indicator.className = 'virtual-tryon-loading';
    indicator.innerHTML = `
      <div class="loading-spinner"></div>
      <span>Generating virtual try-on...</span>
    `;
    
    // Position over the original image
    const rect = originalImg.getBoundingClientRect();
    indicator.style.position = 'absolute';
    indicator.style.top = `${rect.top}px`;
    indicator.style.left = `${rect.left}px`;
    indicator.style.width = `${rect.width}px`;
    indicator.style.height = `${rect.height}px`;
    
    document.body.appendChild(indicator);
    return indicator;
  }

  removeLoadingIndicator(indicator) {
    if (indicator && indicator.parentNode) {
      indicator.parentNode.removeChild(indicator);
    }
  }

  addComparisonControls(generatedImg, originalImg) {
    const controls = document.createElement('div');
    controls.className = 'virtual-tryon-controls';
    controls.innerHTML = `
      <button class="toggle-btn" title="Toggle original/generated">
        <span>👁️</span>
      </button>
      <button class="save-btn" title="Save try-on image">
        <span>💾</span>
      </button>
    `;
    
    const toggleBtn = controls.querySelector('.toggle-btn');
    toggleBtn.addEventListener('click', () => {
      this.toggleOriginalGenerated(originalImg, generatedImg);
    });
    
    const saveBtn = controls.querySelector('.save-btn');
    saveBtn.addEventListener('click', () => {
      this.saveTryOnImage(generatedImg.src);
    });
    
    generatedImg.parentNode.appendChild(controls);
  }

  toggleOriginalGenerated(originalImg, generatedImg) {
    const isShowingOriginal = originalImg.style.display !== 'none';
    
    if (isShowingOriginal) {
      originalImg.style.display = 'none';
      generatedImg.style.display = 'block';
    } else {
      originalImg.style.display = 'block';
      generatedImg.style.display = 'none';
    }
  }

  saveTryOnImage(imageSrc) {
    // Create download link
    const link = document.createElement('a');
    link.href = imageSrc;
    link.download = `virtual-tryon-${Date.now()}.jpg`;
    link.click();
  }

  generateImageHash(imageSrc) {
    // Same hash function as in ImageDetector
    let hash = 0;
    for (let i = 0; i < imageSrc.length; i++) {
      const char = imageSrc.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }
}

export default DOMManipulator;
```

## 4. Background Service Worker

### 4.1 Gemini API Integration

```javascript
// src/background/geminiAPI.js
class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta';
    this.model = 'models/gemini-2.5-flash-image';
    this.rateLimiter = new RateLimiter();
  }

  async initialize() {
    // Get API key from storage
    const result = await chrome.storage.local.get(['apiKey']);
    this.apiKey = result.apiKey;
    
    if (!this.apiKey) {
      throw new Error('Gemini API key not configured');
    }
  }

  async generateTryOnImage(personaImage, clothingImage) {
    await this.rateLimiter.waitForSlot();
    
    const requestBody = {
      contents: [{
        parts: [
          {
            text: "Generate a realistic image of this person wearing this clothing item. Maintain the person's appearance and body type while showing how the clothing would look on them. Ensure proper fit and natural positioning."
          },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: personaImage
            }
          },
          {
            inline_data: {
              mime_type: "image/jpeg", 
              data: clothingImage
            }
          }
        ]
      }],
      generationConfig: {
        temperature: 0.4,
        topK: 32,
        topP: 1,
        maxOutputTokens: 4096,
        candidateCount: 1
      }
    };

    try {
      const response = await fetch(
        `${this.baseURL}/${this.model}:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody)
        }
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.inline_data?.data) {
        return data.candidates[0].content.parts[0].inline_data.data;
      } else {
        throw new Error('No generated image in response');
      }
      
    } catch (error) {
      console.error('Gemini API error:', error);
      throw error;
    }
  }
}

class RateLimiter {
  constructor() {
    this.requestsPerMinute = 60;
    this.requests = [];
  }

  async waitForSlot() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Remove old requests
    this.requests = this.requests.filter(time => time > oneMinuteAgo);
    
    if (this.requests.length >= this.requestsPerMinute) {
      const oldestRequest = Math.min(...this.requests);
      const waitTime = oldestRequest + 60000 - now;
      
      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    
    this.requests.push(now);
  }
}

export default GeminiAPI;
```

### 4.2 Cache Manager

```javascript
// src/background/cacheManager.js
class CacheManager {
  constructor() {
    this.maxCacheSize = 50; // Maximum number of cached images
    this.maxCacheAge = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
  }

  async getCachedImage(imageHash) {
    try {
      const result = await chrome.storage.local.get(['imageCache']);
      const cache = result.imageCache || {};
      
      const cachedItem = cache[imageHash];
      if (!cachedItem) {
        return null;
      }
      
      // Check if cache is expired
      if (Date.now() - cachedItem.timestamp > this.maxCacheAge) {
        await this.removeCachedImage(imageHash);
        return null;
      }
      
      // Update access count
      cachedItem.accessCount = (cachedItem.accessCount || 0) + 1;
      await this.updateCacheItem(imageHash, cachedItem);
      
      return cachedItem.generatedImage;
      
    } catch (error) {
      console.error('Error getting cached image:', error);
      return null;
    }
  }

  async cacheImage(imageHash, generatedImage, originalUrl) {
    try {
      const result = await chrome.storage.local.get(['imageCache']);
      const cache = result.imageCache || {};
      
      // Check cache size and evict if necessary
      if (Object.keys(cache).length >= this.maxCacheSize) {
        await this.evictLeastRecentlyUsed(cache);
      }
      
      cache[imageHash] = {
        generatedImage,
        originalUrl,
        timestamp: Date.now(),
        accessCount: 1
      };
      
      await chrome.storage.local.set({ imageCache: cache });
      
    } catch (error) {
      console.error('Error caching image:', error);
    }
  }

  async evictLeastRecentlyUsed(cache) {
    // Find item with lowest access count and oldest timestamp
    let lruKey = null;
    let lruScore = Infinity;
    
    for (const [key, item] of Object.entries(cache)) {
      const score = (item.accessCount || 0) + (Date.now() - item.timestamp) / 1000000;
      if (score < lruScore) {
        lruScore = score;
        lruKey = key;
      }
    }
    
    if (lruKey) {
      delete cache[lruKey];
    }
  }

  async removeCachedImage(imageHash) {
    try {
      const result = await chrome.storage.local.get(['imageCache']);
      const cache = result.imageCache || {};
      
      delete cache[imageHash];
      await chrome.storage.local.set({ imageCache: cache });
      
    } catch (error) {
      console.error('Error removing cached image:', error);
    }
  }

  async updateCacheItem(imageHash, item) {
    try {
      const result = await chrome.storage.local.get(['imageCache']);
      const cache = result.imageCache || {};
      
      cache[imageHash] = item;
      await chrome.storage.local.set({ imageCache: cache });
      
    } catch (error) {
      console.error('Error updating cache item:', error);
    }
  }

  async clearCache() {
    try {
      await chrome.storage.local.remove(['imageCache']);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }
}

export default CacheManager;
```

## 5. CSS Specifications

### 5.1 Content Script Styles

```css
/* src/content/contentStyles.css */
.virtual-tryon-loading {
  position: absolute;
  background: rgba(255, 255, 255, 0.9);
  border: 2px solid #4285f4;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(2px);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #4285f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 8px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.virtual-tryon-generated {
  cursor: pointer;
  transition: transform 0.2s ease;
}

.virtual-tryon-generated:hover {
  transform: scale(1.02);
}

.virtual-tryon-controls {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 8px;
  z-index: 10001;
}

.virtual-tryon-controls button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.virtual-tryon-controls button:hover {
  background: white;
  transform: scale(1.1);
}

.virtual-tryon-controls button span {
  font-size: 16px;
}
```

## 6. Build Configuration

### 6.1 Webpack Configuration

```javascript
// webpack.config.js
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  mode: 'production',
  entry: {
    popup: './src/popup.jsx',
    options: './src/options.jsx',
    contentScript: './src/content/contentScript.js',
    background: './src/background/background.js'
  },
  output: {
    path: path.resolve(__dirname, 'build'),
    filename: '[name].js',
    clean: true
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', '@babel/preset-react']
          }
        }
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      },
      {
        test: /\.(png|jpg|jpeg|gif|svg)$/,
        type: 'asset/resource'
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './public/popup.html',
      filename: 'popup.html',
      chunks: ['popup']
    }),
    new HtmlWebpackPlugin({
      template: './public/options.html',
      filename: 'options.html',
      chunks: ['options']
    })
  ],
  resolve: {
    extensions: ['.js', '.jsx']
  }
};
```

This technical specification provides detailed implementation guidance for the Chrome extension components. The code is structured to be modular, maintainable, and follows best practices for Chrome extension development with React.