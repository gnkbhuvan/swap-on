import { STORAGE_KEYS, DEFAULT_SETTINGS } from './constants.js';

/**
 * Chrome Storage utility functions
 */
export class StorageManager {
  /**
   * Get data from Chrome storage
   * @param {string|Array} keys - Storage key(s) to retrieve
   * @returns {Promise<Object>} - Retrieved data
   */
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

  /**
   * Set data in Chrome storage
   * @param {Object} data - Data to store
   * @returns {Promise<void>}
   */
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

  /**
   * Remove data from Chrome storage
   * @param {string|Array} keys - Storage key(s) to remove
   * @returns {Promise<void>}
   */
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

  /**
   * Clear all data from Chrome storage
   * @returns {Promise<void>}
   */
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

  /**
   * Get storage usage information
   * @returns {Promise<Object>} - Storage usage details
   */
  static async getUsage() {
    return new Promise((resolve, reject) => {
      chrome.storage.local.getBytesInUse(null, (bytesInUse) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve({
            bytesInUse,
            quotaBytes: chrome.storage.local.QUOTA_BYTES,
            percentageUsed: (bytesInUse / chrome.storage.local.QUOTA_BYTES) * 100
          });
        }
      });
    });
  }
}

/**
 * Persona storage operations
 */
export class PersonaStorage {
  /**
   * Get user persona from storage
   * @returns {Promise<Object|null>} - User persona data or null
   */
  static async getPersona() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.USER_PERSONA);
      return result[STORAGE_KEYS.USER_PERSONA] || null;
    } catch (error) {
      console.error('Error getting persona:', error);
      return null;
    }
  }

  /**
   * Save user persona to storage
   * @param {Object} persona - Persona data to save
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Remove user persona from storage
   * @returns {Promise<boolean>} - Success status
   */
  static async removePersona() {
    try {
      await StorageManager.remove(STORAGE_KEYS.USER_PERSONA);
      return true;
    } catch (error) {
      console.error('Error removing persona:', error);
      return false;
    }
  }

  /**
   * Check if persona exists and is valid
   * @returns {Promise<boolean>} - Persona validity status
   */
  static async hasValidPersona() {
    try {
      const persona = await this.getPersona();
      return !!(persona && persona.imageBase64 && persona.imageHash);
    } catch (error) {
      console.error('Error checking persona validity:', error);
      return false;
    }
  }
}

/**
 * Settings storage operations
 */
export class SettingsStorage {
  /**
   * Get settings from storage
   * @returns {Promise<Object>} - Settings data
   */
  static async getSettings() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.SETTINGS);
      return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] };
    } catch (error) {
      console.error('Error getting settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Save settings to storage
   * @param {Object} settings - Settings data to save
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Update specific setting
   * @param {string} key - Setting key
   * @param {*} value - Setting value
   * @returns {Promise<boolean>} - Success status
   */
  static async updateSetting(key, value) {
    try {
      const settings = await this.getSettings();
      settings[key] = value;
      return await this.saveSettings(settings);
    } catch (error) {
      console.error('Error updating setting:', error);
      return false;
    }
  }
}

/**
 * Image cache storage operations
 */
export class ImageCacheStorage {
  /**
   * Get cached image
   * @param {string} imageHash - Image hash key
   * @returns {Promise<Object|null>} - Cached image data or null
   */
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

  /**
   * Cache an image
   * @param {string} imageHash - Image hash key
   * @param {Object} imageData - Image data to cache
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Remove cached image
   * @param {string} imageHash - Image hash key
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Clear all cached images
   * @returns {Promise<boolean>} - Success status
   */
  static async clearCache() {
    try {
      await StorageManager.remove(STORAGE_KEYS.IMAGE_CACHE);
      return true;
    } catch (error) {
      console.error('Error clearing cache:', error);
      return false;
    }
  }

  /**
   * Get cache size and statistics
   * @returns {Promise<Object>} - Cache statistics
   */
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

/**
 * Analytics storage operations
 */
export class AnalyticsStorage {
  /**
   * Track an analytics event
   * @param {string} event - Event name
   * @param {Object} data - Event data
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Get analytics data
   * @returns {Promise<Object>} - Analytics data
   */
  static async getAnalytics() {
    try {
      const result = await StorageManager.get(STORAGE_KEYS.ANALYTICS);
      return result[STORAGE_KEYS.ANALYTICS] || { events: [] };
    } catch (error) {
      console.error('Error getting analytics:', error);
      return { events: [] };
    }
  }

  /**
   * Clear analytics data
   * @returns {Promise<boolean>} - Success status
   */
  static async clearAnalytics() {
    try {
      await StorageManager.remove(STORAGE_KEYS.ANALYTICS);
      return true;
    } catch (error) {
      console.error('Error clearing analytics:', error);
      return false;
    }
  }
}