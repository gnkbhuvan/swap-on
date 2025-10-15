import { AnalyticsStorage } from '../utils/storage.js';
import { ErrorUtils } from '../utils/helpers.js';

/**
 * Error handler for centralized error management
 */
export class ErrorHandler {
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

  /**
   * Handle an error
   * @param {Error} error - Error to handle
   * @param {Object} context - Error context
   */
  async handleError(error, context = {}) {
    try {
      // Categorize error
      const errorCategory = this.categorizeError(error);
      
      // Log error
      console.error('ErrorHandler: Handling error:', { error, context, category: errorCategory });
      
      // Track error statistics
      this.trackError(errorCategory);
      
      // Decide on error handling strategy
      const strategy = this.getErrorStrategy(errorCategory, error);
      
      // Execute strategy
      await this.executeStrategy(strategy, error, context);
      
      // Notify user if needed
      if (strategy.notifyUser) {
        await this.notifyUser(error, strategy);
      }
      
    } catch (handlingError) {
      console.error('ErrorHandler: Failed to handle error:', handlingError);
      // Fallback logging
      console.error('Original error:', error);
    }
  }

  /**
   * Categorize error type
   * @param {Error} error - Error to categorize
   * @returns {string} - Error category
   */
  categorizeError(error) {
    if (!error) {
      return 'UNKNOWN_ERROR';
    }

    const message = error.message || '';
    const name = error.name || '';
    
    // API errors
    if (name === 'APIError' || message.includes('API')) {
      if (message.includes('rate limit') || message.includes('quota')) {
        return 'RATE_LIMIT_ERROR';
      }
      if (message.includes('authentication') || message.includes('unauthorized')) {
        return 'AUTH_ERROR';
      }
      return 'API_ERROR';
    }
    
    // Network errors
    if (name === 'NetworkError' || message.includes('fetch') || 
        message.includes('network') || message.includes('connection')) {
      return 'NETWORK_ERROR';
    }
    
    // Storage errors
    if (message.includes('storage') || message.includes('quota') ||
        message.includes('permission')) {
      return 'STORAGE_ERROR';
    }
    
    // Validation errors
    if (message.includes('validation') || message.includes('invalid') ||
        message.includes('required')) {
      return 'VALIDATION_ERROR';
    }
    
    // Timeout errors
    if (message.includes('timeout') || message.includes('timed out')) {
      return 'TIMEOUT_ERROR';
    }
    
    // Image processing errors
    if (message.includes('image') || message.includes('generation') ||
        message.includes('processing')) {
      return 'IMAGE_PROCESSING_ERROR';
    }
    
    return 'UNKNOWN_ERROR';
  }

  /**
   * Track error statistics
   * @param {string} category - Error category
   */
  trackError(category) {
    const currentCount = this.errorCounts.get(category) || 0;
    this.errorCounts.set(category, currentCount + 1);
    
    // Add to history
    this.errorHistory.push({
      category,
      timestamp: Date.now(),
      count: currentCount + 1
    });
    
    // Trim history if needed
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory = this.errorHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Get error handling strategy
   * @param {string} category - Error category
   * @param {Error} error - Error object
   * @returns {Object} - Error handling strategy
   */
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

  /**
   * Execute error handling strategy
   * @param {Object} strategy - Error handling strategy
   * @param {Error} error - Error object
   * @param {Object} context - Error context
   */
  async executeStrategy(strategy, error, context) {
    // Log error with appropriate level
    this.logWithLevel(strategy.logLevel, error, context);
    
    // Execute custom action if specified
    if (strategy.customAction) {
      await this.executeCustomAction(strategy.customAction, error, context);
    }
    
    // Escalate if needed
    if (strategy.escalate) {
      await this.escalateError(error, context);
    }
  }

  /**
   * Execute custom error action
   * @param {string} action - Action to execute
   * @param {Error} error - Error object
   * @param {Object} context - Error context
   */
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

  /**
   * Show rate limit message
   */
  async showRateLimitMessage() {
    try {
      // Send message to content script to show notification
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SHOW_NOTIFICATION',
          payload: {
            type: 'warning',
            title: 'Rate Limit Reached',
            message: 'You\'ve reached the maximum number of requests. Please try again later.',
            duration: 5000
          }
        });
      }
    } catch (error) {
      console.error('ErrorHandler: Failed to show rate limit message:', error);
    }
  }

  /**
   * Show authentication error
   */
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

  /**
   * Show storage error
   */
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

  /**
   * Show validation error
   * @param {Error} error - Validation error
   */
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

  /**
   * Notify user of error
   * @param {Error} error - Error object
   * @param {Object} strategy - Error handling strategy
   */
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

  /**
   * Escalate error to higher level
   * @param {Error} error - Error to escalate
   * @param {Object} context - Error context
   */
  async escalateError(error, context) {
    try {
      // Track escalation
      await AnalyticsStorage.trackEvent('error_escalated', {
        category: this.categorizeError(error),
        message: error.message,
        context: context
      });
      
      // Log escalation
      console.error('ErrorHandler: ERROR ESCALATED:', {
        error: error.message,
        stack: error.stack,
        context,
        timestamp: new Date().toISOString()
      });
      
      // Could send to external monitoring service here
      // await this.sendToMonitoringService(error, context);
      
    } catch (escalationError) {
      console.error('ErrorHandler: Failed to escalate error:', escalationError);
    }
  }

  /**
   * Log error with specified level
   * @param {string} level - Log level
   * @param {Error} error - Error to log
   * @param {Object} context - Error context
   */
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

  /**
   * Get error statistics
   * @returns {Object} - Error statistics
   */
  getStatistics() {
    const totalErrors = Array.from(this.errorCounts.values())
      .reduce((sum, count) => sum + count, 0);
    
    const mostCommonCategory = Array.from(this.errorCounts.entries())
      .sort(([, a], [, b]) => b - a)[0];
    
    const recentErrors = this.errorHistory.slice(-10);
    
    return {
      totalErrors,
      errorsByCategory: Object.fromEntries(this.errorCounts),
      mostCommonCategory: mostCommonCategory ? mostCommonCategory[0] : null,
      mostCommonCount: mostCommonCategory ? mostCommonCategory[1] : 0,
      recentErrors,
      errorRate: this.calculateErrorRate(),
      topErrorCategories: this.getTopErrorCategories()
    };
  }

  /**
   * Calculate error rate
   * @returns {number} - Errors per hour
   */
  calculateErrorRate() {
    if (this.errorHistory.length === 0) {
      return 0;
    }
    
    const oneHourAgo = Date.now() - 3600000;
    const recentErrors = this.errorHistory.filter(
      error => error.timestamp > oneHourAgo
    );
    
    return recentErrors.length;
  }

  /**
   * Get top error categories
   * @returns {Array} - Top 5 error categories
   */
  getTopErrorCategories() {
    return Array.from(this.errorCounts.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, count]) => ({ category, count }));
  }

  /**
   * Reset error statistics
   */
  reset() {
    this.errorCounts.clear();
    this.errorHistory = [];
    console.log('ErrorHandler: Statistics reset');
  }

  /**
   * Update error thresholds
   * @param {Object} newThresholds - New threshold values
   */
  updateThresholds(newThresholds) {
    this.errorThresholds = { ...this.errorThresholds, ...newThresholds };
    console.log('ErrorHandler: Thresholds updated', this.errorThresholds);
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.errorCounts.clear();
    this.errorHistory = [];
    console.log('ErrorHandler: Cleaned up');
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ErrorHandler;
}