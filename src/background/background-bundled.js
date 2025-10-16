// Bundled background script for Chrome extension
// This file combines all modules into a single file to avoid ES6 import issues

// Constants
const GEMINI_API_CONFIG = {
  baseURL: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'models/gemini-2.5-flash-image',
  maxRetries: 3,
  timeout: 30000
};

const STORAGE_KEYS = {
  USER_PERSONA: 'userPersona',
  SETTINGS: 'settings',
  IMAGE_CACHE: 'imageCache',
  API_USAGE: 'apiUsage',
  ANALYTICS: 'analytics'
};

const DEFAULT_SETTINGS = {
  enabled: true,
  autoGenerate: true,
  supportedSites: ['shopify.com', 'myshopify.com'],
  apiUsage: {
    dailyCount: 0,
    lastReset: Date.now()
  },
  cache: {
    maxSize: 50,
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  },
  rateLimit: {
    requestsPerMinute: 60,
    requestsPerDay: 1000
  }
};

const ERROR_MESSAGES = {
  NO_PERSONA: 'Please set up your persona first',
  API_ERROR: 'Failed to generate try-on image',
  NETWORK_ERROR: 'Network connection failed',
  INVALID_IMAGE: 'Invalid image format',
  RATE_LIMIT: 'API rate limit exceeded',
  STORAGE_ERROR: 'Storage access denied',
  PERMISSION_DENIED: 'Extension permissions required'
};

const ANALYTICS_EVENTS = {
  PERSONA_UPLOAD: 'persona_upload',
  IMAGE_GENERATION: 'image_generation',
  CACHE_HIT: 'cache_hit',
  CACHE_MISS: 'cache_miss',
  EXTENSION_TOGGLE: 'extension_toggle',
  SETTINGS_CHANGE: 'settings_change'
};

const DEV_FLAGS = {
  DEBUG_MODE: false,
  MOCK_API: false,
  SKIP_CACHE: false
};

// Storage Manager
class StorageManager {
  static async get(keys) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(result);
        }
      });
    });
  }

  static async set(data) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  static async remove(keys) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.remove(keys, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  static async clear() {
    return new Promise((resolve, reject) => {
      chrome.storage.local.clear(() => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }
}

// Storage Classes
class SettingsStorage {
  static async getSettings() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.SETTINGS);
      return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] };
    } catch (error) {
      console.error('Error getting settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  static async saveSettings(settings) {
    try {
      await StorageManager.set({
        [STORAGE_KEYS.SETTINGS]: {
          ...settings,
          updatedAt: Date.now()
        }
      });
      return true;
    } catch (error) {
      console.error('Error saving settings:', error);
      return false;
    }
  }
}

class PersonaStorage {
  static async getPersona() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.USER_PERSONA);
      return result[STORAGE_KEYS.USER_PERSONA] || null;
    } catch (error) {
      console.error('Error getting persona:', error);
      return null;
    }
  }

  static async savePersona(persona) {
    try {
      await StorageManager.set({
        [STORAGE_KEYS.USER_PERSONA]: {
          ...persona,
          updatedAt: Date.now()
        }
      });
      return true;
    } catch (error) {
      console.error('Error saving persona:', error);
      return false;
    }
  }
}

class ImageCacheStorage {
  static async getCachedImage(imageHash) {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.IMAGE_CACHE);
      const cache = result[STORAGE_KEYS.IMAGE_CACHE] || {};
      return cache[imageHash] || null;
    } catch (error) {
      console.error('Error getting cached image:', error);
      return null;
    }
  }

  static async cacheImage(imageHash, imageData) {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.IMAGE_CACHE);
      const cache = result[STORAGE_KEYS.IMAGE_CACHE] || {};
      
      cache[imageHash] = {
        ...imageData,
        cachedAt: Date.now()
      };
      
      await StorageManager.set({ [STORAGE_KEYS.IMAGE_CACHE]: cache });
      return true;
    } catch (error) {
      console.error('Error caching image:', error);
      return false;
    }
  }

  static async removeCachedImage(imageHash) {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.IMAGE_CACHE);
      const cache = result[STORAGE_KEYS.IMAGE_CACHE] || {};
      
      delete cache[imageHash];
      await StorageManager.set({ [STORAGE_KEYS.IMAGE_CACHE]: cache });
      return true;
    } catch (error) {
      console.error('Error removing cached image:', error);
      return false;
    }
  }

  static async clearCache() {
    try {
      await StorageManager.remove(STORAGE_KEYS.IMAGE_CACHE);
      return true;
    } catch (error) {
      console.error('Error clearing cache:', error);
      return false;
    }
  }

  static async getCacheStats() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.IMAGE_CACHE);
      const cache = result[STORAGE_KEYS.IMAGE_CACHE] || {};
      
      const stats = {
        count: Object.keys(cache).length,
        totalSize: 0,
        oldestEntry: null,
        newestEntry: null
      };

      Object.values(cache).forEach(entry => {
        stats.totalSize += entry.generatedImage?.length || 0;
        
        if (!stats.oldestEntry || entry.cachedAt < stats.oldestEntry.cachedAt) {
          stats.oldestEntry = entry;
        }
        
        if (!stats.newestEntry || entry.cachedAt > stats.newestEntry.cachedAt) {
          stats.newestEntry = entry;
        }
      });

      return stats;
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return { count: 0, totalSize: 0, oldestEntry: null, newestEntry: null };
    }
  }
}

class AnalyticsStorage {
  static async trackEvent(event, data = {}) {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.ANALYTICS);
      const analytics = result[STORAGE_KEYS.ANALYTICS] || { events: [] };
      
      analytics.events.push({
        event,
        data,
        timestamp: Date.now()
      });
      
      // Keep only last 1000 events
      if (analytics.events.length > 1000) {
        analytics.events = analytics.events.slice(-1000);
      }
      
      await StorageManager.set({ [STORAGE_KEYS.ANALYTICS]: analytics });
      return true;
    } catch (error) {
      console.error('Error tracking event:', error);
      return false;
    }
  }

  static async getAnalytics() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.ANALYTICS);
      return result[STORAGE_KEYS.ANALYTICS] || { events: [] };
    } catch (error) {
      console.error('Error getting analytics:', error);
      return { events: [] };
    }
  }
}

// Error Utils
class ErrorUtils {
  static getUserFriendlyMessage(error) {
    if (error.name === 'NetworkError' || error.message.includes('fetch')) {
      return 'Network connection failed. Please check your internet connection.';
    }
    
    if (error.message.includes('rate limit')) {
      return 'Too many requests. Please wait a moment and try again.';
    }
    
    if (error.message.includes('storage')) {
      return 'Storage access denied. Please check extension permissions.';
    }
    
    if (error.message.includes('API')) {
      return 'Service temporarily unavailable. Please try again later.';
    }
    
    return error.message || 'An unexpected error occurred.';
  }

  static logError(error, context = {}) {
    console.error('Extension Error:', {
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
  }
}

// API Error Class
class APIError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }
}

// Gemini API Class
class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = GEMINI_API_CONFIG.baseURL;
    this.model = GEMINI_API_CONFIG.model;
    this.maxRetries = GEMINI_API_CONFIG.maxRetries;
    this.timeout = GEMINI_API_CONFIG.timeout;
    this.initialized = false;
  }

  async initialize() {
    try {
      // Get API key from environment variable (injected at build time)
      this.apiKey = process.env.GEMINI_API_KEY;
      
      if (!this.apiKey) {
        throw new Error('Gemini API key not configured. Please set GEMINI_API_KEY environment variable and rebuild.');
      }
      
      this.initialized = true;
      console.log('GeminiAPI: Initialized successfully');
      
    } catch (error) {
      console.error('GeminiAPI: Initialization failed:', error);
      throw error;
    }
  }

  async generateTryOnImage(personaImage, clothingImage) {
    if (!this.initialized) {
      throw new Error('GeminiAPI not initialized');
    }

    const requestBody = this.buildRequestBody(personaImage, clothingImage);
    
    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.makeAPIRequest(requestBody);
        return this.processResponse(response);
        
      } catch (error) {
        lastError = error;
        console.warn(`GeminiAPI: Attempt ${attempt} failed:`, error);
        
        if (this.isNonRetryableError(error)) {
          break;
        }
        
        if (attempt < this.maxRetries) {
          await this.delay(Math.pow(2, attempt) * 1000);
        }
      }
    }
    
    throw lastError;
  }

  buildRequestBody(personaImage, clothingImage) {
    return {
      contents: [{
        parts: [
          {
            text: "Generate a realistic image of this person wearing this clothing item. Maintain the person's appearance, body type, and facial features while showing how the clothing would look on them. Ensure proper fit, natural positioning, and realistic lighting. The person should appear to be actually wearing the clothing item, not just holding it or having it superimposed."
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
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH", 
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_NONE"
        }
      ]
    };
  }

  async makeAPIRequest(requestBody) {
    const url = `${this.baseURL}/${this.model}:generateContent?key=${this.apiKey}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new APIError(
          `API request failed: ${response.status}`,
          response.status,
          errorData
        );
      }
      
      const data = await response.json();
      return data;
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      throw error;
    }
  }

  processResponse(response) {
    if (response.error) {
      throw new APIError(
        response.error.message || 'API error occurred',
        response.error.code,
        response.error
      );
    }
    
    if (!response.candidates || response.candidates.length === 0) {
      throw new Error('No generation candidates returned');
    }
    
    const candidate = response.candidates[0];
    
    if (!candidate.content || !candidate.content.parts) {
      throw new Error('No content in generation candidate');
    }
    
    const imagePart = candidate.content.parts.find(part => 
      part.inline_data && part.inline_data.mime_type.startsWith('image/')
    );
    
    if (!imagePart) {
      throw new Error('No image in generation response');
    }
    
    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
      console.warn('GeminiAPI: Generation did not complete normally:', candidate.finishReason);
    }
    
    return imagePart.inline_data.data;
  }

  isNonRetryableError(error) {
    if (error instanceof APIError) {
      if (error.status === 401 || error.status === 403) {
        return true;
      }
      if (error.status === 400) {
        return true;
      }
      if (error.status === 429) {
        return true;
      }
    }
    
    if (error.message.includes('Failed to fetch')) {
      return true;
    }
    
    return false;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  cleanup() {
    this.apiKey = null;
    this.initialized = false;
    console.log('GeminiAPI: Cleaned up');
  }
}

// Cache Manager Class
class CacheManager {
  constructor() {
    this.maxSize = 50;
    this.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
    this.cache = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      await this.loadCacheFromStorage();
      this.initialized = true;
      console.log('CacheManager: Initialized with', this.cache.size, 'items');
    } catch (error) {
      console.error('CacheManager: Initialization failed:', error);
      throw error;
    }
  }

  async loadCacheFromStorage() {
    try {
      const result = await ImageCacheStorage.getCacheStats();
      console.log('CacheManager: Loaded cache stats:', result);
    } catch (error) {
      console.error('CacheManager: Failed to load cache from storage:', error);
    }
  }

  async getCachedImage(imageHash) {
    try {
      const cachedItem = await ImageCacheStorage.getCachedImage(imageHash);
      
      if (!cachedItem) {
        return null;
      }
      
      if (this.isExpired(cachedItem)) {
        await this.removeCachedImage(imageHash);
        return null;
      }
      
      cachedItem.accessCount = (cachedItem.accessCount || 0) + 1;
      cachedItem.lastAccessed = Date.now();
      
      await ImageCacheStorage.cacheImage(imageHash, cachedItem);
      
      return cachedItem;
      
    } catch (error) {
      console.error('CacheManager: Failed to get cached image:', error);
      return null;
    }
  }

  async cacheImage(imageHash, imageData) {
    try {
      if (this.cache.size >= this.maxSize) {
        await this.evictLeastRecentlyUsed();
      }
      
      const cacheItem = {
        ...imageData,
        cachedAt: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now()
      };
      
      this.cache.set(imageHash, cacheItem);
      
      const success = await ImageCacheStorage.cacheImage(imageHash, cacheItem);
      
      if (success) {
        console.log('CacheManager: Cached image', imageHash);
      }
      
      return success;
      
    } catch (error) {
      console.error('CacheManager: Failed to cache image:', error);
      return false;
    }
  }

  async removeCachedImage(imageHash) {
    try {
      this.cache.delete(imageHash);
      
      const success = await ImageCacheStorage.removeCachedImage(imageHash);
      
      if (success) {
        console.log('CacheManager: Removed cached image', imageHash);
      }
      
      return success;
      
    } catch (error) {
      console.error('CacheManager: Failed to remove cached image:', error);
      return false;
    }
  }

  async clearCache() {
    try {
      this.cache.clear();
      
      const success = await ImageCacheStorage.clearCache();
      
      if (success) {
        console.log('CacheManager: Cleared all cached images');
      }
      
      return success;
      
    } catch (error) {
      console.error('CacheManager: Failed to clear cache:', error);
      return false;
    }
  }

  isExpired(cacheItem) {
    if (!cacheItem.cachedAt) {
      return false;
    }
    
    const age = Date.now() - cacheItem.cachedAt;
    return age > this.maxAge;
  }

  async evictLeastRecentlyUsed() {
    try {
      const itemsToEvict = Math.ceil(this.maxSize * 0.1);
      
      const sortedItems = Array.from(this.cache.entries())
        .sort(([, a], [, b]) => (a.lastAccessed || a.cachedAt) - (b.lastAccessed || b.cachedAt))
        .slice(0, itemsToEvict);
      
      for (const [imageHash] of sortedItems) {
        await this.removeCachedImage(imageHash);
      }
      
      console.log(`CacheManager: Evicted ${itemsToEvict} items from cache`);
      
    } catch (error) {
      console.error('CacheManager: Failed to evict items:', error);
    }
  }

  async getStats() {
    try {
      const storageStats = await ImageCacheStorage.getCacheStats();
      
      return {
        ...storageStats,
        memorySize: this.cache.size,
        hitRate: 0,
        efficiency: this.calculateEfficiency()
      };
      
    } catch (error) {
      console.error('CacheManager: Failed to get stats:', error);
      return {
        count: 0,
        totalSize: 0,
        memorySize: 0,
        hitRate: 0,
        efficiency: 0
      };
    }
  }

  calculateEfficiency() {
    if (this.cache.size === 0) {
      return 0;
    }
    
    let validItems = 0;
    this.cache.forEach((item) => {
      if (!this.isExpired(item)) {
        validItems++;
      }
    });
    
    return (validItems / this.cache.size) * 100;
  }

  cleanup() {
    this.cache.clear();
    this.initialized = false;
    console.log('CacheManager: Cleaned up');
  }
}

// Rate Limiter Class
class RateLimiter {
  constructor() {
    this.requestsPerMinute = 60;
    this.requestsPerDay = 1000;
    this.requests = [];
    this.dailyResetTime = null;
    this.initialized = false;
  }

  async initialize(settings = {}) {
    try {
      this.updateSettings(settings);
      await this.loadPersistedData();
      this.scheduleDailyReset();
      this.initialized = true;
      console.log('RateLimiter: Initialized');
    } catch (error) {
      console.error('RateLimiter: Initialization failed:', error);
      throw error;
    }
  }

  updateSettings(settings) {
    if (settings.requestsPerMinute !== undefined) {
      this.requestsPerMinute = settings.requestsPerMinute;
    }
    if (settings.requestsPerDay !== undefined) {
      this.requestsPerDay = settings.requestsPerDay;
    }
    
    console.log('RateLimiter: Settings updated', {
      requestsPerMinute: this.requestsPerMinute,
      requestsPerDay: this.requestsPerDay
    });
  }

  async loadPersistedData() {
    try {
      const result = await chrome.storage.local.get(['rateLimitData']);
      const data = result.rateLimitData || {};
      
      if (data.requests && Array.isArray(data.requests)) {
        this.requests = data.requests.filter(request => 
          this.isValidRequest(request)
        );
      }
      
      if (data.dailyResetTime) {
        this.dailyResetTime = data.dailyResetTime;
      }
      
      if (this.needsDailyReset()) {
        await this.resetDaily();
      }
      
    } catch (error) {
      console.error('RateLimiter: Failed to load persisted data:', error);
    }
  }

  async persistData() {
    try {
      await chrome.storage.local.set({
        rateLimitData: {
          requests: this.requests,
          dailyResetTime: this.dailyResetTime
        }
      });
    } catch (error) {
      console.error('RateLimiter: Failed to persist data:', error);
    }
  }

  async canMakeRequest() {
    try {
      this.cleanupOldRequests();
      
      const recentRequests = this.getRequestsInLastMinute();
      if (recentRequests.length >= this.requestsPerMinute) {
        return false;
      }
      
      const todayRequests = this.getRequestsToday();
      if (todayRequests.length >= this.requestsPerDay) {
        return false;
      }
      
      return true;
      
    } catch (error) {
      console.error('RateLimiter: Failed to check request allowance:', error);
      return false;
    }
  }

  async recordRequest() {
    try {
      const request = {
        timestamp: Date.now(),
        id: this.generateRequestId()
      };
      
      this.requests.push(request);
      await this.persistData();
      
      console.log('RateLimiter: Request recorded', {
        totalRequests: this.requests.length,
        requestsInLastMinute: this.getRequestsInLastMinute().length,
        requestsToday: this.getRequestsToday().length
      });
      
      return true;
      
    } catch (error) {
      console.error('RateLimiter: Failed to record request:', error);
      return false;
    }
  }

  getRequestsInLastMinute() {
    const oneMinuteAgo = Date.now() - 60000;
    return this.requests.filter(request => 
      request.timestamp > oneMinuteAgo
    );
  }

  getRequestsToday() {
    if (!this.dailyResetTime) {
      return this.requests;
    }
    
    return this.requests.filter(request => 
      request.timestamp > this.dailyResetTime
    );
  }

  cleanupOldRequests() {
    const oneHourAgo = Date.now() - 3600000;
    const originalLength = this.requests.length;
    
    this.requests = this.requests.filter(request => 
      request.timestamp > oneHourAgo
    );
    
    const cleanedUp = originalLength - this.requests.length;
    if (cleanedUp > 0) {
      console.log(`RateLimiter: Cleaned up ${cleanedUp} old requests`);
    }
  }

  needsDailyReset() {
    if (!this.dailyResetTime) {
      return true;
    }
    
    const now = Date.now();
    const lastReset = this.dailyResetTime;
    const oneDay = 24 * 60 * 60 * 1000;
    
    return (now - lastReset) >= oneDay;
  }

  async resetDaily() {
    try {
      this.dailyResetTime = Date.now();
      await this.persistData();
      
      console.log('RateLimiter: Daily reset completed');
      
    } catch (error) {
      console.error('RateLimiter: Failed to reset daily counters:', error);
    }
  }

  scheduleDailyReset() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    
    setTimeout(() => {
      this.resetDaily();
      this.scheduleDailyReset();
    }, msUntilMidnight);
  }

  generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  isValidRequest(request) {
    return request && 
           typeof request.timestamp === 'number' && 
           request.timestamp > 0 &&
           typeof request.id === 'string';
  }

  cleanup() {
    this.requests = [];
    this.dailyResetTime = null;
    this.initialized = false;
    console.log('RateLimiter: Cleaned up');
  }
}

// Error Handler Class
class ErrorHandler {
  constructor() {
    this.errorCounts = new Map();
    this.errorThresholds = {
      API_ERROR: 5,
      NETWORK_ERROR: 3,
      STORAGE_ERROR: 2,
      RATE_LIMIT_ERROR: 10
    };
    this.errorHistory = [];
    this.maxHistorySize = 100;
  }

  async handleError(error, context = {}) {
    try {
      const errorCategory = this.categorizeError(error);
      
      ErrorUtils.logError(error, context);
      this.trackError(errorCategory);
      
      const strategy = this.getErrorStrategy(errorCategory, error);
      await this.executeStrategy(strategy, error, context);
      
      if (strategy.notifyUser) {
        await this.notifyUser(error, strategy);
      }
      
    } catch (handlingError) {
      console.error('ErrorHandler: Failed to handle error:', handlingError);
      console.error('Original error:', error);
    }
  }

  categorizeError(error) {
    if (!error) {
      return 'UNKNOWN_ERROR';
    }

    const message = error.message || '';
    const name = error.name || '';
    
    if (name === 'APIError' || message.includes('API')) {
      if (message.includes('rate limit') || message.includes('quota')) {
        return 'RATE_LIMIT_ERROR';
      }
      if (message.includes('authentication') || message.includes('unauthorized')) {
        return 'AUTH_ERROR';
      }
      return 'API_ERROR';
    }
    
    if (name === 'NetworkError' || message.includes('fetch') || 
        message.includes('network') || message.includes('connection')) {
      return 'NETWORK_ERROR';
    }
    
    if (message.includes('storage') || message.includes('quota') ||
        message.includes('permission')) {
      return 'STORAGE_ERROR';
    }
    
    if (message.includes('validation') || message.includes('invalid') ||
        message.includes('required')) {
      return 'VALIDATION_ERROR';
    }
    
    if (message.includes('timeout') || message.includes('timed out')) {
      return 'TIMEOUT_ERROR';
    }
    
    if (message.includes('image') || message.includes('generation') ||
        message.includes('processing')) {
      return 'IMAGE_PROCESSING_ERROR';
    }
    
    return 'UNKNOWN_ERROR';
  }

  trackError(category) {
    const currentCount = this.errorCounts.get(category) || 0;
    this.errorCounts.set(category, currentCount + 1);
    
    this.errorHistory.push({
      category,
      timestamp: Date.now(),
      count: currentCount + 1
    });
    
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory = this.errorHistory.slice(-this.maxHistorySize);
    }
  }

  getErrorStrategy(category, error) {
    const threshold = this.errorThresholds[category] || 5;
    const count = this.errorCounts.get(category) || 0;
    
    const baseStrategy = {
      retry: false,
      notifyUser: false,
      logLevel: 'error',
      escalate: false,
      customAction: null
    };
    
    switch (category) {
      case 'RATE_LIMIT_ERROR':
        return {
          ...baseStrategy,
          notifyUser: true,
          logLevel: 'warn',
          customAction: 'show_rate_limit_message'
        };
        
      case 'AUTH_ERROR':
        return {
          ...baseStrategy,
          notifyUser: true,
          logLevel: 'error',
          customAction: 'show_auth_error'
        };
        
      case 'NETWORK_ERROR':
        return {
          ...baseStrategy,
          retry: count < 3,
          notifyUser: count >= 2,
          logLevel: 'warn'
        };
        
      case 'STORAGE_ERROR':
        return {
          ...baseStrategy,
          notifyUser: count >= 2,
          logLevel: 'error',
          customAction: 'show_storage_error'
        };
        
      case 'TIMEOUT_ERROR':
        return {
          ...baseStrategy,
          retry: count < 2,
          notifyUser: false,
          logLevel: 'warn'
        };
        
      case 'IMAGE_PROCESSING_ERROR':
        return {
          ...baseStrategy,
          retry: count < 3,
          notifyUser: count >= 2,
          logLevel: 'warn'
        };
        
      case 'VALIDATION_ERROR':
        return {
          ...baseStrategy,
          notifyUser: true,
          logLevel: 'warn',
          customAction: 'show_validation_error'
        };
        
      default:
        return {
          ...baseStrategy,
          notifyUser: count >= threshold,
          escalate: count >= threshold * 2
        };
    }
  }

  async executeStrategy(strategy, error, context) {
    this.logWithLevel(strategy.logLevel, error, context);
    
    if (strategy.customAction) {
      await this.executeCustomAction(strategy.customAction, error, context);
    }
    
    if (strategy.escalate) {
      await this.escalateError(error, context);
    }
  }

  async executeCustomAction(action, error, context) {
    switch (action) {
      case 'show_rate_limit_message':
        await this.showRateLimitMessage();
        break;
        
      case 'show_auth_error':
        await this.showAuthError();
        break;
        
      case 'show_storage_error':
        await this.showStorageError();
        break;
        
      case 'show_validation_error':
        await this.showValidationError(error);
        break;
        
      default:
        console.warn('ErrorHandler: Unknown custom action:', action);
    }
  }

  async showRateLimitMessage() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: 'warning',
            title: 'Rate Limit Reached',
            message: 'You\'ve reached maximum number of requests. Please try again later.',
            duration: 5000
          }
        });
      }
    } catch (error) {
      console.error('ErrorHandler: Failed to show rate limit message:', error);
    }
  }

  async showAuthError() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: 'error',
            title: 'Authentication Error',
            message: 'Please check your API key configuration.',
            duration: 8000
          }
        });
      }
    } catch (error) {
      console.error('ErrorHandler: Failed to show auth error:', error);
    }
  }

  async showStorageError() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: 'error',
            title: 'Storage Error',
            message: 'There was an issue accessing storage. Please check extension permissions.',
            duration: 6000
          }
        });
      }
    } catch (error) {
      console.error('ErrorHandler: Failed to show storage error:', error);
    }
  }

  async showValidationError(error) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: 'warning',
            title: 'Validation Error',
            message: ErrorUtils.getUserFriendlyMessage(error),
            duration: 4000
          }
        });
      }
    } catch (error) {
      console.error('ErrorHandler: Failed to show validation error:', error);
    }
  }

  async notifyUser(error, strategy) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: strategy.logLevel === 'error' ? 'error' : 'warning',
            title: 'Virtual Try-On Error',
            message: ErrorUtils.getUserFriendlyMessage(error),
            duration: 6000
          }
        });
      }
    } catch (notificationError) {
      console.error('ErrorHandler: Failed to notify user:', notificationError);
    }
  }

  async escalateError(error, context) {
    try {
      await AnalyticsStorage.trackEvent('error_escalated', {
        category: this.categorizeError(error),
        message: error.message,
        context: context
      });
      
      console.error('ErrorHandler: ERROR ESCALATED:', {
        error: error.message,
        stack: error.stack,
        context,
        timestamp: new Date().toISOString()
      });
      
    } catch (escalationError) {
      console.error('ErrorHandler: Failed to escalate error:', escalationError);
    }
  }

  logWithLevel(level, error, context) {
    const logData = {
      timestamp: new Date().toISOString(),
      level,
      message: error.message,
      stack: error.stack,
      context
    };
    
    switch (level) {
      case 'error':
        console.error('ErrorHandler:', logData);
        break;
      case 'warn':
        console.warn('ErrorHandler:', logData);
        break;
      case 'info':
        console.info('ErrorHandler:', logData);
        break;
      default:
        console.log('ErrorHandler:', logData);
    }
  }

  cleanup() {
    this.errorCounts.clear();
    this.errorHistory = [];
    console.log('ErrorHandler: Cleaned up');
  }
}

// Main Background Service Worker Class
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

  async initialize() {
    try {
      await this.loadConfiguration();
      await this.geminiAPI.initialize();
      this.setupMessageListeners();
      this.setupAlarms();
      this.initialized = true;
      console.log('Virtual Try-On Background: Initialized successfully');
      
    } catch (error) {
      console.error('Virtual Try-On Background: Initialization failed:', error);
      this.errorHandler.handleError(error, { context: 'background.initialize' });
    }
  }

  async loadConfiguration() {
    try {
      const [settings, persona] = await Promise.all([
        SettingsStorage.getSettings(),
        PersonaStorage.getPersona()
      ]);
      
      this.settings = settings;
      this.persona = persona;
      
      this.rateLimiter.updateSettings(settings.rateLimit);
      
    } catch (error) {
      console.error('Virtual Try-On Background: Failed to load configuration:', error);
      throw error;
    }
  }

  setupMessageListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep the message channel open for async response
    });
  }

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

  async handleGenerateTryOnImage(payload) {
    try {
      const { clothingImage, personaImage, imageHash } = payload;
      
      if (!clothingImage || !personaImage) {
        throw new Error('Missing required image data');
      }
      
      if (!await this.rateLimiter.canMakeRequest()) {
        throw new Error(ERROR_MESSAGES.RATE_LIMIT);
      }
      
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
      
      const generatedImage = await this.geminiAPI.generateTryOnImage(
        personaImage,
        clothingImage
      );
      
      await this.cacheManager.cacheImage(imageHash, {
        generatedImage,
        originalUrl: clothingImage,
        generatedAt: Date.now()
      });
      
      await this.rateLimiter.recordRequest();
      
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

  async handleGetCacheStats() {
    try {
      const stats = await this.cacheManager.getStats();
      return { success: true, stats };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async handleClearCache() {
    try {
      await this.cacheManager.clearCache();
      await AnalyticsStorage.trackEvent('cache_cleared', { source: 'background' });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async handleGetSettings() {
    try {
      const settings = await SettingsStorage.getSettings();
      return { success: true, settings };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async handleUpdateSettings(newSettings) {
    try {
      const success = await SettingsStorage.saveSettings(newSettings);
      if (success) {
        this.settings = { ...this.settings, ...newSettings };
        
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

  async handleGetPersona() {
    try {
      const persona = await PersonaStorage.getPersona();
      return { success: true, persona };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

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

  async handleGetAnalytics() {
    try {
      const analytics = await AnalyticsStorage.getAnalytics();
      return { success: true, analytics };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async handleTrackEvent(payload) {
    try {
      const { event, data } = payload;
      const success = await AnalyticsStorage.trackEvent(event, data);
      return { success };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  setupAlarms() {
    if (!chrome.alarms) {
      console.warn('Virtual Try-On Background: chrome.alarms API not available');
      return;
    }
    
    chrome.alarms.create('cacheCleanup', {
      delayInMinutes: 60 * 24,
      periodInMinutes: 60 * 24
    });
    
    chrome.alarms.create('rateLimitReset', {
      delayInMinutes: 60 * 24,
      periodInMinutes: 60 * 24
    });
    
    chrome.alarms.onAlarm.addListener((alarm) => {
      this.handleAlarm(alarm);
    });
  }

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

  async handleInstallation(details) {
    try {
      if (details.reason === 'install') {
        await AnalyticsStorage.trackEvent('extension_installed', {
          version: chrome.runtime.getManifest().version,
          timestamp: Date.now()
        });
        
        await SettingsStorage.saveSettings({
          enabled: true,
          autoGenerate: true,
          supportedSites: ['shopify.com', 'myshopify.com']
        });
        
      } else if (details.reason === 'update') {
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

chrome.runtime.onInstalled.addListener(async (details) => {
  if (!backgroundService) {
    backgroundService = new VirtualTryOnBackground();
  }
  
  await backgroundService.handleInstallation(details);
  await backgroundService.initialize();
});

chrome.runtime.onStartup.addListener(async () => {
  if (!backgroundService) {
    backgroundService = new VirtualTryOnBackground();
  }
  
  await backgroundService.initialize();
});

chrome.runtime.onSuspend.addListener(() => {
  if (backgroundService) {
    backgroundService.cleanup();
  }
});