import { IMAGE_REQUIREMENTS } from './constants.js';

/**
 * Image utility functions
 */
export class ImageUtils {
  /**
   * Convert file to base64 string
   * @param {File} file - Image file
   * @returns {Promise<string>} - Base64 string
   */
  static async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Extract base64 data from data URL
   * @param {string} dataUrl - Data URL
   * @returns {string} - Base64 string
   */
  static extractBase64(dataUrl) {
    const base64Index = dataUrl.indexOf('base64,');
    if (base64Index === -1) {
      throw new Error('Invalid data URL format');
    }
    return dataUrl.substring(base64Index + 7);
  }

  /**
   * Validate image file
   * @param {File} file - Image file to validate
   * @returns {Object} - Validation result
   */
  static validateImageFile(file) {
    const errors = [];

    // Check file type
    if (!IMAGE_REQUIREMENTS.SUPPORTED_FORMATS.includes(file.type)) {
      errors.push(`Unsupported file type: ${file.type}`);
    }

    // Check file size
    if (file.size > IMAGE_REQUIREMENTS.MAX_FILE_SIZE) {
      errors.push(`File too large: ${file.size} bytes (max: ${IMAGE_REQUIREMENTS.MAX_FILE_SIZE})`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get image dimensions
   * @param {File} file - Image file
   * @returns {Promise<Object>} - Image dimensions
   */
  static async getImageDimensions(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        });
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Validate image dimensions
   * @param {number} width - Image width
   * @param {number} height - Image height
   * @returns {Object} - Validation result
   */
  static validateImageDimensions(width, height) {
    const errors = [];

    if (width < IMAGE_REQUIREMENTS.MIN_WIDTH) {
      errors.push(`Image too small: ${width}px wide (min: ${IMAGE_REQUIREMENTS.MIN_WIDTH}px)`);
    }

    if (height < IMAGE_REQUIREMENTS.MIN_HEIGHT) {
      errors.push(`Image too small: ${height}px tall (min: ${IMAGE_REQUIREMENTS.MIN_HEIGHT}px)`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate hash from image data
   * @param {string} imageData - Base64 image data
   * @returns {string} - Hash string
   */
  static generateImageHash(imageData) {
    let hash = 0;
    for (let i = 0; i < imageData.length; i++) {
      const char = imageData.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Compress image if needed
   * @param {File} file - Image file
   * @param {number} maxWidth - Maximum width
   * @param {number} maxHeight - Maximum height
   * @param {number} quality - Image quality (0-1)
   * @returns {Promise<File>} - Compressed image file
   */
  static async compressImage(file, maxWidth = 1024, maxHeight = 1024, quality = 0.8) {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob((blob) => {
          resolve(new File([blob], file.name, {
            type: file.type,
            lastModified: Date.now()
          }));
        }, file.type, quality);
      };

      img.src = URL.createObjectURL(file);
    });
  }
}

/**
 * String utility functions
 */
export class StringUtils {
  /**
   * Truncate string to specified length
   * @param {string} str - String to truncate
   * @param {number} maxLength - Maximum length
   * @param {string} suffix - Suffix to add if truncated
   * @returns {string} - Truncated string
   */
  static truncate(str, maxLength, suffix = '...') {
    if (str.length <= maxLength) {
      return str;
    }
    return str.substring(0, maxLength - suffix.length) + suffix;
  }

  /**
   * Capitalize first letter of string
   * @param {string} str - String to capitalize
   * @returns {string} - Capitalized string
   */
  static capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Convert string to title case
   * @param {string} str - String to convert
   * @returns {string} - Title case string
   */
  static toTitleCase(str) {
    return str.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
  }

  /**
   * Generate random string
   * @param {number} length - String length
   * @returns {string} - Random string
   */
  static random(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

/**
 * Date utility functions
 */
export class DateUtils {
  /**
   * Format date to readable string
   * @param {Date|number} date - Date to format
   * @returns {string} - Formatted date string
   */
  static formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Get relative time string
   * @param {Date|number} date - Date to compare
   * @returns {string} - Relative time string
   */
  static getRelativeTime(date) {
    const now = Date.now();
    const then = new Date(date).getTime();
    const diff = now - then;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  }

  /**
   * Check if date is within specified days
   * @param {Date|number} date - Date to check
   * @param {number} days - Number of days
   * @returns {boolean} - Whether date is within range
   */
  static isWithinDays(date, days) {
    const then = new Date(date).getTime();
    const now = Date.now();
    const diff = now - then;
    const dayDiff = diff / (1000 * 60 * 60 * 24);
    return dayDiff <= days;
  }
}

/**
 * URL utility functions
 */
export class UrlUtils {
  /**
   * Get domain from URL
   * @param {string} url - URL to parse
   * @returns {string} - Domain
   */
  static getDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch (error) {
      return '';
    }
  }

  /**
   * Check if URL matches any of the given domains
   * @param {string} url - URL to check
   * @param {Array} domains - Array of domains to match
   * @returns {boolean} - Whether URL matches any domain
   */
  static matchesDomain(url, domains) {
    const domain = this.getDomain(url);
    return domains.some(d => domain.includes(d));
  }

  /**
   * Extract image filename from URL
   * @param {string} url - Image URL
   * @returns {string} - Filename
   */
  static getImageFilename(url) {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      return pathname.split('/').pop() || 'image';
    } catch (error) {
      return 'image';
    }
  }
}

/**
 * Error utility functions
 */
export class ErrorUtils {
  /**
   * Get user-friendly error message
   * @param {Error} error - Error object
   * @returns {string} - User-friendly message
   */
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

  /**
   * Log error with context
   * @param {Error} error - Error object
   * @param {Object} context - Error context
   */
  static logError(error, context = {}) {
    console.error('Extension Error:', error.message, {
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Debounce utility function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle utility function
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} - Throttled function
 */
export function throttle(func, limit) {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Sleep utility function
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise} - Promise that resolves after specified time
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}