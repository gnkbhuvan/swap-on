import { ImageDetector } from './imageDetector.js';
import { DOMManipulator } from './domManipulator.js';
import { ViewportObserver } from './viewportObserver.js';
import { SettingsStorage, PersonaStorage } from '../utils/storage.js';
import { UrlUtils } from '../utils/helpers.js';
import { SHOPIFY_SELECTORS } from '../utils/constants.js';

/**
 * Main content script for virtual try-on functionality
 */
class VirtualTryOnContent {
  constructor() {
    this.imageDetector = new ImageDetector();
    this.domManipulator = new DOMManipulator();
    this.viewportObserver = new ViewportObserver();
    this.settings = null;
    this.persona = null;
    this.isEnabled = false;
    this.processedImages = new Set();
    this.initialized = false;
  }

  /**
   * Initialize the content script
   */
  async initialize() {
    try {
      // Load settings and persona
      await this.loadConfiguration();
      
      // Check if extension is enabled and persona exists
      if (!this.settings.enabled || !this.persona) {
        console.log('Virtual Try-On: Extension disabled or no persona configured');
        return;
      }

      // Check if current site is supported
      if (!this.isCurrentSiteSupported()) {
        console.log('Virtual Try-On: Current site not supported');
        return;
      }

      this.isEnabled = true;
      this.initialized = true;
      
      console.log('Virtual Try-On: Initialized on', window.location.hostname);
      
      // Start monitoring for images
      this.startImageMonitoring();
      
      // Listen for messages from background script
      this.setupMessageListeners();
      
    } catch (error) {
      console.error('Virtual Try-On: Initialization failed:', error);
    }
  }

  /**
   * Load configuration from storage
   */
  async loadConfiguration() {
    try {
      const [settings, persona] = await Promise.all([
        SettingsStorage.getSettings(),
        PersonaStorage.getPersona()
      ]);
      
      this.settings = settings;
      this.persona = persona;
    } catch (error) {
      console.error('Virtual Try-On: Failed to load configuration:', error);
      throw error;
    }
  }

  /**
   * Check if current site is supported
   */
  isCurrentSiteSupported() {
    const currentDomain = UrlUtils.getDomain(window.location.href);
    return this.settings.supportedSites.some(site => 
      currentDomain.includes(site)
    );
  }

  /**
   * Start monitoring for product images
   */
  startImageMonitoring() {
    // Initial scan
    this.scanForImages();
    
    // Set up MutationObserver for dynamic content
    this.setupMutationObserver();
    
    // Set up viewport observer for lazy loading
    this.setupViewportObserver();
  }

  /**
   * Scan for product images on the page
   */
  async scanForImages() {
    try {
      const clothingImages = await this.imageDetector.detectClothingImages();
      
      for (const imageData of clothingImages) {
        if (!this.processedImages.has(imageData.hash)) {
          this.processedImages.add(imageData.hash);
          
          if (this.settings.autoGenerate) {
            // Auto-generate if enabled
            await this.generateTryOnImage(imageData);
          } else {
            // Add hover button for manual generation
            this.addTryOnButton(imageData);
          }
        }
      }
    } catch (error) {
      console.error('Virtual Try-On: Failed to scan for images:', error);
    }
  }

  /**
   * Generate try-on image for a clothing item
   */
  async generateTryOnImage(imageData) {
    try {
      // Show loading indicator
      this.domManipulator.showLoadingIndicator(imageData.element);
      
      // Send request to background script
      const response = await chrome.runtime.sendMessage({
        type: 'GENERATE_TRY_ON_IMAGE',
        payload: {
          clothingImage: imageData.src,
          personaImage: this.persona.imageBase64,
          imageHash: imageData.hash
        }
      });
      
      if (response.success) {
        // Replace original image with generated one
        await this.domManipulator.replaceWithGeneratedImage(
          imageData.element,
          response.generatedImage
        );
      } else {
        console.error('Virtual Try-On: Generation failed:', response.error);
        this.domManipulator.showErrorIndicator(imageData.element, response.error);
      }
    } catch (error) {
      console.error('Virtual Try-On: Failed to generate try-on image:', error);
      this.domManipulator.showErrorIndicator(imageData.element, error.message);
    }
  }

  /**
   * Add try-on button to image
   */
  addTryOnButton(imageData) {
    const button = document.createElement('button');
    button.className = 'virtual-tryon-button';
    button.innerHTML = '👔 Try On';
    button.title = 'Generate virtual try-on';
    
    button.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      button.disabled = true;
      button.innerHTML = '⏳ Generating...';
      
      await this.generateTryOnImage(imageData);
      
      // Remove button after generation
      if (button.parentNode) {
        button.parentNode.removeChild(button);
      }
    });
    
    // Position button near the image
    this.domManipulator.addButtonToImage(imageData.element, button);
  }

  /**
   * Set up MutationObserver for dynamic content
   */
  setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldRescan = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          // Check if new images were added
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.tagName === 'IMG' || node.querySelector('img')) {
                shouldRescan = true;
              }
            }
          });
        }
      });
      
      if (shouldRescan) {
        // Debounce rescan
        clearTimeout(this.rescanTimeout);
        this.rescanTimeout = setTimeout(() => {
          this.scanForImages();
        }, 1000);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    this.mutationObserver = observer;
  }

  /**
   * Set up viewport observer for lazy loading
   */
  setupViewportObserver() {
    this.viewportObserver.initialize((imageData) => {
      if (this.settings.autoGenerate && !this.processedImages.has(imageData.hash)) {
        this.processedImages.add(imageData.hash);
        this.generateTryOnImage(imageData);
      }
    });
  }

  /**
   * Set up message listeners
   */
  setupMessageListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case 'SETTINGS_UPDATED':
          this.handleSettingsUpdate(message.payload);
          break;
        case 'PERSONA_UPDATED':
          this.handlePersonaUpdate(message.payload);
          break;
        case 'TOGGLE_EXTENSION':
          this.handleToggleExtension(message.payload);
          break;
        case 'SCAN_IMAGES':
          this.scanForImages();
          sendResponse({ success: true });
          break;
        default:
          console.warn('Virtual Try-On: Unknown message type:', message.type);
      }
    });
  }

  /**
   * Handle settings update
   */
  async handleSettingsUpdate(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    
    if (!this.settings.enabled && this.isEnabled) {
      // Disable extension
      this.disable();
    } else if (this.settings.enabled && !this.isEnabled) {
      // Enable extension
      await this.initialize();
    }
  }

  /**
   * Handle persona update
   */
  async handlePersonaUpdate(newPersona) {
    this.persona = newPersona;
    
    if (this.isEnabled && this.persona) {
      // Clear processed images to allow regeneration with new persona
      this.processedImages.clear();
      await this.scanForImages();
    }
  }

  /**
   * Handle extension toggle
   */
  async handleToggleExtension(payload) {
    if (payload.enabled) {
      await this.initialize();
    } else {
      this.disable();
    }
  }

  /**
   * Disable the extension
   */
  disable() {
    this.isEnabled = false;
    
    // Remove all virtual try-on elements
    this.domManipulator.removeAllTryOnElements();
    
    // Clear processed images
    this.processedImages.clear();
    
    // Disconnect observers
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    
    this.viewportObserver.disconnect();
    
    console.log('Virtual Try-On: Disabled');
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.disable();
  }
}

// Initialize the content script
let virtualTryOn = null;

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', async () => {
    virtualTryOn = new VirtualTryOnContent();
    await virtualTryOn.initialize();
  });
} else {
  // DOM is already ready
  (async () => {
    virtualTryOn = new VirtualTryOnContent();
    await virtualTryOn.initialize();
  })();
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  if (virtualTryOn) {
    virtualTryOn.cleanup();
  }
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VirtualTryOnContent;
}