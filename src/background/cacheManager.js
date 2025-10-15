import { CACHE_CONFIG } from '../utils/constants.js';
import { ImageCacheStorage } from '../utils/storage.js';

/**
 * Cache manager for handling generated images
 */
export class CacheManager {
  constructor() {
    this.maxSize = CACHE_CONFIG.MAX_SIZE;
    this.maxAge = CACHE_CONFIG.MAX_AGE;
    this.evictionPolicy = CACHE_CONFIG.EVICTION_POLICY;
    this.cache = new Map();
    this.initialized = false;
  }

  /**
   * Initialize cache manager
   */
  async initialize() {
    try {
      // Load existing cache from storage
      await this.loadCacheFromStorage();
      this.initialized = true;
      console.log('CacheManager: Initialized with', this.cache.size, 'items');
      
      // Schedule cleanup
      this.scheduleCleanup();
      
    } catch (error) {
      console.error('CacheManager: Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Load cache from storage
   */
  async loadCacheFromStorage() {
    try {
      const result = await ImageCacheStorage.getCacheStats();
      // This is a simplified approach - in production, we'd load the actual cache
      console.log('CacheManager: Loaded cache stats:', result);
    } catch (error) {
      console.error('CacheManager: Failed to load cache from storage:', error);
    }
  }

  /**
   * Get cached image
   * @param {string} imageHash - Image hash key
   * @returns {Promise<Object|null>} - Cached image data or null
   */
  async getCachedImage(imageHash) {
    try {
      const cachedItem = await ImageCacheStorage.getCachedImage(imageHash);
      
      if (!cachedItem) {
        return null;
      }
      
      // Check if cache is expired
      if (this.isExpired(cachedItem)) {
        await this.removeCachedImage(imageHash);
        return null;
      }
      
      // Update access statistics
      cachedItem.accessCount = (cachedItem.accessCount || 0) + 1;
      cachedItem.lastAccessed = Date.now();
      
      await ImageCacheStorage.cacheImage(imageHash, cachedItem);
      
      return cachedItem;
      
    } catch (error) {
      console.error('CacheManager: Failed to get cached image:', error);
      return null;
    }
  }

  /**
   * Cache an image
   * @param {string} imageHash - Image hash key
   * @param {Object} imageData - Image data to cache
   * @returns {Promise<boolean>} - Success status
   */
  async cacheImage(imageHash, imageData) {
    try {
      // Check cache size limit
      if (this.cache.size >= this.maxSize) {
        await this.evictLeastRecentlyUsed();
      }
      
      // Add timestamp and metadata
      const cacheItem = {
        ...imageData,
        cachedAt: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now()
      };
      
      // Store in memory cache
      this.cache.set(imageHash, cacheItem);
      
      // Store in persistent storage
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

  /**
   * Remove cached image
   * @param {string} imageHash - Image hash key
   * @returns {Promise<boolean>} - Success status
   */
  async removeCachedImage(imageHash) {
    try {
      // Remove from memory cache
      this.cache.delete(imageHash);
      
      // Remove from persistent storage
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

  /**
   * Clear all cached images
   * @returns {Promise<boolean>} - Success status
   */
  async clearCache() {
    try {
      // Clear memory cache
      this.cache.clear();
      
      // Clear persistent storage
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

  /**
   * Check if cache item is expired
   * @param {Object} cacheItem - Cache item to check
   * @returns {boolean} - Whether item is expired
   */
  isExpired(cacheItem) {
    if (!cacheItem.cachedAt) {
      return false;
    }
    
    const age = Date.now() - cacheItem.cachedAt;
    return age > this.maxAge;
  }

  /**
   * Evict least recently used items
   */
  async evictLeastRecentlyUsed() {
    try {
      const itemsToEvict = Math.ceil(this.maxSize * 0.1); // Evict 10% of cache
      
      // Sort by last accessed time
      const sortedItems = Array.from(this.cache.entries())
        .sort(([, a], [, b]) => (a.lastAccessed || a.cachedAt) - (b.lastAccessed || b.cachedAt))
        .slice(0, itemsToEvict);
      
      // Remove items
      for (const [imageHash] of sortedItems) {
        await this.removeCachedImage(imageHash);
      }
      
      console.log(`CacheManager: Evicted ${itemsToEvict} items from cache`);
      
    } catch (error) {
      console.error('CacheManager: Failed to evict items:', error);
    }
  }

  /**
   * Get cache statistics
   * @returns {Promise<Object>} - Cache statistics
   */
  async getStats() {
    try {
      const storageStats = await ImageCacheStorage.getCacheStats();
      
      // Calculate additional statistics
      let totalAccessCount = 0;
      let oldestItem = null;
      let newestItem = null;
      
      this.cache.forEach((item) => {
        totalAccessCount += item.accessCount || 0;
        
        if (!oldestItem || item.cachedAt < oldestItem.cachedAt) {
          oldestItem = item;
        }
        
        if (!newestItem || item.cachedAt > newestItem.cachedAt) {
          newestItem = item;
        }
      });
      
      return {
        ...storageStats,
        memorySize: this.cache.size,
        totalAccessCount,
        averageAccessCount: this.cache.size > 0 ? totalAccessCount / this.cache.size : 0,
        oldestItem: oldestItem ? {
          cachedAt: oldestItem.cachedAt,
          age: Date.now() - oldestItem.cachedAt
        } : null,
        newestItem: newestItem ? {
          cachedAt: newestItem.cachedAt,
          age: Date.now() - newestItem.cachedAt
        } : null,
        hitRate: this.calculateHitRate(),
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

  /**
   * Calculate cache hit rate
   * @returns {number} - Hit rate percentage
   */
  calculateHitRate() {
    // This would be tracked over time in a real implementation
    // For now, return a placeholder
    return 0;
  }

  /**
   * Calculate cache efficiency
   * @returns {number} - Efficiency percentage
   */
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

  /**
   * Schedule periodic cleanup
   */
  scheduleCleanup() {
    // Schedule cleanup every hour
    setInterval(async () => {
      await this.cleanup();
    }, 60 * 60 * 1000); // 1 hour
  }

  /**
   * Clean up expired items
   */
  async cleanup() {
    try {
      const expiredItems = [];
      
      this.cache.forEach((item, hash) => {
        if (this.isExpired(item)) {
          expiredItems.push(hash);
        }
      });
      
      // Remove expired items
      for (const hash of expiredItems) {
        await this.removeCachedImage(hash);
      }
      
      if (expiredItems.length > 0) {
        console.log(`CacheManager: Cleaned up ${expiredItems.length} expired items`);
      }
      
    } catch (error) {
      console.error('CacheManager: Cleanup failed:', error);
    }
  }

  /**
   * Optimize cache by removing low-value items
   */
  async optimize() {
    try {
      const itemsToAnalyze = Array.from(this.cache.entries());
      
      // Score items based on access frequency and recency
      const scoredItems = itemsToAnalyze.map(([hash, item]) => {
        const age = Date.now() - item.cachedAt;
        const daysSinceAccess = (Date.now() - (item.lastAccessed || item.cachedAt)) / (1000 * 60 * 60 * 24);
        
        // Calculate score (higher is better)
        const accessScore = (item.accessCount || 0) / Math.max(daysSinceAccess, 1);
        const recencyScore = Math.max(0, 1 - (age / this.maxAge));
        const sizeScore = item.generatedImage ? Math.min(1, 100000 / item.generatedImage.length) : 0;
        
        const totalScore = (accessScore * 0.5) + (recencyScore * 0.3) + (sizeScore * 0.2);
        
        return [hash, item, totalScore];
      });
      
      // Sort by score (lowest first)
      scoredItems.sort(([, , a], [, , b]) => a - b);
      
      // Remove lowest scoring items if cache is full
      if (this.cache.size >= this.maxSize) {
        const itemsToRemove = Math.ceil(this.maxSize * 0.2); // Remove 20% lowest scoring
        
        for (let i = 0; i < itemsToRemove && i < scoredItems.length; i++) {
          const [hash] = scoredItems[i];
          await this.removeCachedImage(hash);
        }
        
        console.log(`CacheManager: Optimized cache, removed ${itemsToRemove} low-value items`);
      }
      
    } catch (error) {
      console.error('CacheManager: Optimization failed:', error);
    }
  }

  /**
   * Export cache data for backup
   * @returns {Promise<Object>} - Exported cache data
   */
  async exportCache() {
    try {
      const exportData = {
        version: '1.0',
        exportedAt: Date.now(),
        items: Array.from(this.cache.entries()).map(([hash, item]) => ({
          hash,
          ...item
        }))
      };
      
      return exportData;
      
    } catch (error) {
      console.error('CacheManager: Export failed:', error);
      throw error;
    }
  }

  /**
   * Import cache data
   * @param {Object} importData - Cache data to import
   * @returns {Promise<boolean>} - Success status
   */
  async importCache(importData) {
    try {
      if (!importData || !importData.items) {
        throw new Error('Invalid import data');
      }
      
      let importedCount = 0;
      
      for (const item of importData.items) {
        if (item.hash && item.generatedImage) {
          const success = await this.cacheImage(item.hash, item);
          if (success) {
            importedCount++;
          }
        }
      }
      
      console.log(`CacheManager: Imported ${importedCount} cache items`);
      return true;
      
    } catch (error) {
      console.error('CacheManager: Import failed:', error);
      return false;
    }
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.cache.clear();
    this.initialized = false;
    console.log('CacheManager: Cleaned up');
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheManager;
}