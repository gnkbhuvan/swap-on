import { GeminiAPI } from './geminiAPI.js';
import { CacheManager } from './cacheManager.js';
import { RateLimiter } from './rateLimiter.js';
import { ErrorHandler } from './errorHandler.js';
import { SettingsStorage, PersonaStorage, ImageCacheStorage, AnalyticsStorage } from '../utils/storage.js';
import { ANALYTICS_EVENTS, ERROR_MESSAGES } from '../utils/constants.js';
import { ErrorUtils } from '../utils/helpers.js';

/**
 * Background service worker for handling API calls and extension logic
 */
class VirtualTryOnBackground {
  constructor() {
    this.geminiAPI = new GeminiAPI();
    this.cacheManager = new CacheManager();
    this.rateLimiter = new RateLimiter();
    this.errorHandler = new ErrorHandler();
    this.settings = null;
    this.persona = null;
    this.initialized = false;
  }

  /**
   * Initialize background service worker
   */
  async initialize() {
    try {
      // Load configuration
      await this.loadConfiguration();
      
      // Initialize API
      await this.geminiAPI.initialize();
      
      // Set up message listeners
      this.setupMessageListeners();
      
      // Set up alarm for periodic tasks
      this.setupAlarms();
      
      this.initialized = true;
      console.log('Virtual Try-On Background: Initialized successfully');
      
    } catch (error) {
      console.error('Virtual Try-On Background: Initialization failed:', error);
      this.errorHandler.handleError(error, { context: 'background.initialize' });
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
      
      // Update rate limiter with settings
      this.rateLimiter.updateSettings(settings.rateLimit);
      
    } catch (error) {
      console.error('Virtual Try-On Background: Failed to load configuration:', error);
      throw error;
    }
  }

  /**
   * Set up message listeners
   */
  setupMessageListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
    });
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message, sender, sendResponse) {
    try {
      if (!this.initialized) {
        sendResponse({ 
          success: false, 
          error: 'Background service worker not initialized' 
        });
        return;
      }

      let response;
      
      switch (message.type) {
        case 'GENERATE_TRY_ON_IMAGE':
          response = await this.handleGenerateTryOnImage(message.payload);
          break;
          
        case 'GET_CACHE_STATS':
          response = await this.handleGetCacheStats();
          break;
          
        case 'CLEAR_CACHE':
          response = await this.handleClearCache();
          break;
          
        case 'GET_SETTINGS':
          response = await this.handleGetSettings();
          break;
          
        case 'UPDATE_SETTINGS':
          response = await this.handleUpdateSettings(message.payload);
          break;
          
        case 'GET_PERSONA':
          response = await this.handleGetPersona();
          break;
          
        case 'UPDATE_PERSONA':
          response = await this.handleUpdatePersona(message.payload);
          break;
          
        case 'GET_ANALYTICS':
          response = await this.handleGetAnalytics();
          break;
          
        case 'TRACK_EVENT':
          response = await this.handleTrackEvent(message.payload);
          break;
          
        default:
          console.warn('Virtual Try-On Background: Unknown message type:', message.type);
          response = { success: false, error: 'Unknown message type' };
      }
      
      sendResponse(response);
      
    } catch (error) {
      console.error('Virtual Try-On Background: Message handling failed:', error);
      sendResponse({ 
        success: false, 
        error: ErrorUtils.getUserFriendlyMessage(error) 
      });
    }
  }

  /**
   * Handle try-on image generation request
   */
  async handleGenerateTryOnImage(payload) {
    try {
      const { clothingImage, personaImage, imageHash } = payload;
      
      // Validate request
      if (!clothingImage || !personaImage) {
        throw new Error('Missing required image data');
      }
      
      // Check rate limit
      if (!await this.rateLimiter.canMakeRequest()) {
        throw new Error(ERROR_MESSAGES.RATE_LIMIT);
      }
      
      // Check cache first
      const cachedImage = await this.cacheManager.getCachedImage(imageHash);
      if (cachedImage) {
        await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.CACHE_HIT, {
          imageHash,
          source: 'background'
        });
        
        return {
          success: true,
          generatedImage: cachedImage.generatedImage,
          fromCache: true
        };
      }
      
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.CACHE_MISS, {
        imageHash,
        source: 'background'
      });
      
      // Generate new image
      const generatedImage = await this.geminiAPI.generateTryOnImage(
        personaImage,
        clothingImage
      );
      
      // Cache the result
      await this.cacheManager.cacheImage(imageHash, {
        generatedImage,
        originalUrl: clothingImage,
        generatedAt: Date.now()
      });
      
      // Update rate limiter
      await this.rateLimiter.recordRequest();
      
      // Track analytics
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.IMAGE_GENERATION, {
        imageHash,
        success: true,
        fromCache: false
      });
      
      return {
        success: true,
        generatedImage,
        fromCache: false
      };
      
    } catch (error) {
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.IMAGE_GENERATION, {
        success: false,
        error: error.message
      });
      
      return {
        success: false,
        error: ErrorUtils.getUserFriendlyMessage(error)
      };
    }
  }

  /**
   * Handle cache statistics request
   */
  async handleGetCacheStats() {
    try {
      const stats = await this.cacheManager.getStats();
      return { success: true, stats };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle cache clear request
   */
  async handleClearCache() {
    try {
      await this.cacheManager.clearCache();
      await AnalyticsStorage.trackEvent('cache_cleared', { source: 'background' });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle get settings request
   */
  async handleGetSettings() {
    try {
      const settings = await SettingsStorage.getSettings();
      return { success: true, settings };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle update settings request
   */
  async handleUpdateSettings(newSettings) {
    try {
      const success = await SettingsStorage.saveSettings(newSettings);
      if (success) {
        this.settings = { ...this.settings, ...newSettings };
        
        // Update rate limiter if rate limit settings changed
        if (newSettings.rateLimit) {
          this.rateLimiter.updateSettings(newSettings.rateLimit);
        }
        
        await AnalyticsStorage.trackEvent('settings_updated', {
          source: 'background',
          changes: Object.keys(newSettings)
        });
      }
      
      return { success };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle get persona request
   */
  async handleGetPersona() {
    try {
      const persona = await PersonaStorage.getPersona();
      return { success: true, persona };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle update persona request
   */
  async handleUpdatePersona(newPersona) {
    try {
      const success = await PersonaStorage.savePersona(newPersona);
      if (success) {
        this.persona = newPersona;
        await AnalyticsStorage.trackEvent('persona_updated', {
          source: 'background'
        });
      }
      
      return { success };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle get analytics request
   */
  async handleGetAnalytics() {
    try {
      const analytics = await AnalyticsStorage.getAnalytics();
      return { success: true, analytics };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle track event request
   */
  async handleTrackEvent(payload) {
    try {
      const { event, data } = payload;
      const success = await AnalyticsStorage.trackEvent(event, data);
      return { success };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Set up alarms for periodic tasks
   */
  setupAlarms() {
    if (!chrome.alarms) {
      console.warn('Virtual Try-On Background: chrome.alarms API not available');
      return;
    }
    
    // Clean up old cache entries daily
    chrome.alarms.create('cacheCleanup', {
      delayInMinutes: 60 * 24, // 24 hours
      periodInMinutes: 60 * 24 // Repeat daily
    });
    
    // Reset rate limits daily
    chrome.alarms.create('rateLimitReset', {
      delayInMinutes: 60 * 24, // 24 hours
      periodInMinutes: 60 * 24 // Repeat daily
    });
    
    // Listen for alarm events
    chrome.alarms.onAlarm.addListener((alarm) => {
      this.handleAlarm(alarm);
    });
  }

  /**
   * Handle alarm events
   */
  async handleAlarm(alarm) {
    try {
      switch (alarm.name) {
        case 'cacheCleanup':
          await this.cacheManager.cleanup();
          console.log('Virtual Try-On Background: Cache cleanup completed');
          break;
          
        case 'rateLimitReset':
          await this.rateLimiter.reset();
          console.log('Virtual Try-On Background: Rate limit reset completed');
          break;
          
        default:
          console.warn('Virtual Try-On Background: Unknown alarm:', alarm.name);
      }
    } catch (error) {
      console.error('Virtual Try-On Background: Alarm handling failed:', error);
      this.errorHandler.handleError(error, { context: 'background.handleAlarm', alarm });
    }
  }

  /**
   * Handle extension installation/update
   */
  async handleInstallation(details) {
    try {
      if (details.reason === 'install') {
        // First-time installation
        await AnalyticsStorage.trackEvent('extension_installed', {
          version: chrome.runtime.getManifest().version,
          timestamp: Date.now()
        });
        
        // Set default settings
        await SettingsStorage.saveSettings({
          enabled: true,
          autoGenerate: true,
          supportedSites: ['shopify.com', 'myshopify.com']
        });
        
      } else if (details.reason === 'update') {
        // Extension update
        await AnalyticsStorage.trackEvent('extension_updated', {
          version: chrome.runtime.getManifest().version,
          previousVersion: details.previousVersion,
          timestamp: Date.now()
        });
      }
    } catch (error) {
      console.error('Virtual Try-On Background: Installation handling failed:', error);
      this.errorHandler.handleError(error, { context: 'background.handleInstallation', details });
    }
  }

  /**
   * Clean up resources
   */
  cleanup() {
    if (this.geminiAPI) {
      this.geminiAPI.cleanup();
    }
    
    if (this.cacheManager) {
      this.cacheManager.cleanup();
    }
    
    if (this.rateLimiter) {
      this.rateLimiter.cleanup();
    }
  }
}

// Initialize background service worker
let backgroundService = null;

// Handle extension installation/update
chrome.runtime.onInstalled.addListener(async (details) => {
  if (!backgroundService) {
    backgroundService = new VirtualTryOnBackground();
  }
  
  await backgroundService.handleInstallation(details);
  await backgroundService.initialize();
});

// Handle extension startup
chrome.runtime.onStartup.addListener(async () => {
  if (!backgroundService) {
    backgroundService = new VirtualTryOnBackground();
  }
  
  await backgroundService.initialize();
});

// Handle extension suspension (for cleanup)
chrome.runtime.onSuspend.addListener(() => {
  if (backgroundService) {
    backgroundService.cleanup();
  }
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VirtualTryOnBackground;
}