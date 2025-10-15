/**
 * Rate limiter for API requests
 */
export class RateLimiter {
  constructor() {
    this.requestsPerMinute = 60;
    this.requestsPerDay = 1000;
    this.requests = [];
    this.dailyResetTime = null;
    this.initialized = false;
  }

  /**
   * Initialize rate limiter
   * @param {Object} settings - Rate limit settings
   */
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

  /**
   * Update rate limit settings
   * @param {Object} settings - New rate limit settings
   */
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

  /**
   * Load persisted rate limit data
   */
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
      
      // Check if daily reset is needed
      if (this.needsDailyReset()) {
        await this.resetDaily();
      }
      
    } catch (error) {
      console.error('RateLimiter: Failed to load persisted data:', error);
    }
  }

  /**
   * Persist rate limit data
   */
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

  /**
   * Check if a request can be made
   * @returns {Promise<boolean>} - Whether request is allowed
   */
  async canMakeRequest() {
    try {
      // Clean up old requests
      this.cleanupOldRequests();
      
      // Check minute limit
      const recentRequests = this.getRequestsInLastMinute();
      if (recentRequests.length >= this.requestsPerMinute) {
        return false;
      }
      
      // Check daily limit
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

  /**
   * Record a request
   * @returns {Promise<boolean>} - Success status
   */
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

  /**
   * Get requests in the last minute
   * @returns {Array} - Requests in last minute
   */
  getRequestsInLastMinute() {
    const oneMinuteAgo = Date.now() - 60000;
    return this.requests.filter(request => 
      request.timestamp > oneMinuteAgo
    );
  }

  /**
   * Get requests today
   * @returns {Array} - Requests made today
   */
  getRequestsToday() {
    if (!this.dailyResetTime) {
      return this.requests;
    }
    
    return this.requests.filter(request => 
      request.timestamp > this.dailyResetTime
    );
  }

  /**
   * Clean up old requests
   */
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

  /**
   * Check if daily reset is needed
   * @returns {boolean} - Whether reset is needed
   */
  needsDailyReset() {
    if (!this.dailyResetTime) {
      return true;
    }
    
    const now = Date.now();
    const lastReset = this.dailyResetTime;
    const oneDay = 24 * 60 * 60 * 1000;
    
    return (now - lastReset) >= oneDay;
  }

  /**
   * Reset daily counters
   */
  async resetDaily() {
    try {
      this.dailyResetTime = Date.now();
      await this.persistData();
      
      console.log('RateLimiter: Daily reset completed');
      
    } catch (error) {
      console.error('RateLimiter: Failed to reset daily counters:', error);
    }
  }

  /**
   * Schedule daily reset
   */
  scheduleDailyReset() {
    // Schedule reset at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    
    setTimeout(() => {
      this.resetDaily();
      this.scheduleDailyReset(); // Schedule next day
    }, msUntilMidnight);
  }

  /**
   * Generate unique request ID
   * @returns {string} - Request ID
   */
  generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if request is valid
   * @param {Object} request - Request to validate
   * @returns {boolean} - Whether request is valid
   */
  isValidRequest(request) {
    return request && 
           typeof request.timestamp === 'number' && 
           request.timestamp > 0 &&
           typeof request.id === 'string';
  }

  /**
   * Get rate limit status
   * @returns {Object} - Current rate limit status
   */
  getStatus() {
    const requestsInLastMinute = this.getRequestsInLastMinute();
    const requestsToday = this.getRequestsToday();
    
    return {
      requestsPerMinute: this.requestsPerMinute,
      requestsPerDay: this.requestsPerDay,
      currentRequestsInMinute: requestsInLastMinute.length,
      currentRequestsToday: requestsToday.length,
      canMakeRequest: requestsInLastMinute.length < this.requestsPerMinute && 
                       requestsToday.length < this.requestsPerDay,
      minuteResetIn: this.getTimeUntilMinuteReset(),
      dailyResetIn: this.getTimeUntilDailyReset(),
      nextResetTime: this.getNextResetTime()
    };
  }

  /**
   * Get time until minute reset
   * @returns {number} - Milliseconds until next minute reset
   */
  getTimeUntilMinuteReset() {
    if (this.requests.length === 0) {
      return 0;
    }
    
    const oldestRequestInMinute = Math.min(...this.getRequestsInLastMinute().map(r => r.timestamp));
    const oneMinute = 60000;
    const elapsed = Date.now() - oldestRequestInMinute;
    
    return Math.max(0, oneMinute - elapsed);
  }

  /**
   * Get time until daily reset
   * @returns {number} - Milliseconds until daily reset
   */
  getTimeUntilDailyReset() {
    if (!this.dailyResetTime) {
      return 0;
    }
    
    const oneDay = 24 * 60 * 60 * 1000;
    const elapsed = Date.now() - this.dailyResetTime;
    
    return Math.max(0, oneDay - elapsed);
  }

  /**
   * Get next reset time
   * @returns {Date} - Next reset time
   */
  getNextResetTime() {
    const minuteResetIn = this.getTimeUntilMinuteReset();
    const dailyResetIn = this.getTimeUntilDailyReset();
    
    if (minuteResetIn > 0 && minuteResetIn < dailyResetIn) {
      return new Date(Date.now() + minuteResetIn);
    } else {
      return new Date(Date.now() + dailyResetIn);
    }
  }

  /**
   * Get rate limit statistics
   * @returns {Object} - Rate limit statistics
   */
  getStatistics() {
    const requestsInLastMinute = this.getRequestsInLastMinute();
    const requestsToday = this.getRequestsToday();
    const requestsInLastHour = this.requests.filter(request => 
      request.timestamp > (Date.now() - 3600000)
    );
    
    return {
      totalRequests: this.requests.length,
      requestsInLastMinute: requestsInLastMinute.length,
      requestsInLastHour: requestsInLastHour.length,
      requestsToday: requestsToday.length,
      averageRequestsPerMinute: this.calculateAverageRequestsPerMinute(),
      peakRequestsPerMinute: this.calculatePeakRequestsPerMinute(),
      rateLimitUtilization: {
        minute: (requestsInLastMinute.length / this.requestsPerMinute) * 100,
        day: (requestsToday.length / this.requestsPerDay) * 100
      }
    };
  }

  /**
   * Calculate average requests per minute
   * @returns {number} - Average requests per minute
   */
  calculateAverageRequestsPerMinute() {
    if (this.requests.length === 0) {
      return 0;
    }
    
    const timeSpan = Date.now() - this.requests[0].timestamp;
    const minutes = timeSpan / 60000;
    
    return minutes > 0 ? this.requests.length / minutes : 0;
  }

  /**
   * Calculate peak requests per minute
   * @returns {number} - Peak requests per minute
   */
  calculatePeakRequestsPerMinute() {
    const minuteBuckets = new Map();
    
    this.requests.forEach(request => {
      const minuteKey = Math.floor(request.timestamp / 60000);
      const count = minuteBuckets.get(minuteKey) || 0;
      minuteBuckets.set(minuteKey, count + 1);
    });
    
    let peak = 0;
    minuteBuckets.forEach(count => {
      if (count > peak) {
        peak = count;
      }
    });
    
    return peak;
  }

  /**
   * Reset all rate limit data
   */
  async reset() {
    try {
      this.requests = [];
      this.dailyResetTime = Date.now();
      await this.persistData();
      
      console.log('RateLimiter: Reset completed');
      
    } catch (error) {
      console.error('RateLimiter: Failed to reset:', error);
    }
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.requests = [];
    this.dailyResetTime = null;
    this.initialized = false;
    console.log('RateLimiter: Cleaned up');
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RateLimiter;
}