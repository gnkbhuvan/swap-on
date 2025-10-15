/**
 * Viewport observer for lazy loading of images
 */
export class ViewportObserver {
  constructor() {
    this.observer = null;
    this.callback = null;
    this.observedElements = new Map();
    this.threshold = 0.1; // 10% of element visible
    this.rootMargin = '50px'; // Start loading 50px before element comes into view
  }

  /**
   * Initialize the viewport observer
   * @param {Function} callback - Callback function when element enters viewport
   */
  initialize(callback) {
    this.callback = callback;
    
    // Create Intersection Observer
    this.observer = new IntersectionObserver(
      this.handleIntersection.bind(this),
      {
        threshold: this.threshold,
        rootMargin: this.rootMargin
      }
    );
  }

  /**
   * Observe an element for viewport detection
   * @param {HTMLElement} element - Element to observe
   * @param {Object} data - Additional data to pass to callback
   */
  observe(element, data = {}) {
    if (!this.observer) {
      console.warn('ViewportObserver: Observer not initialized');
      return;
    }

    // Store element data
    this.observedElements.set(element, {
      element,
      data,
      hasEnteredViewport: false,
      observedAt: Date.now()
    });

    // Start observing
    this.observer.observe(element);
  }

  /**
   * Stop observing an element
   * @param {HTMLElement} element - Element to stop observing
   */
  unobserve(element) {
    if (this.observer) {
      this.observer.unobserve(element);
      this.observedElements.delete(element);
    }
  }

  /**
   * Handle intersection events
   * @param {Array} entries - Intersection observer entries
   */
  handleIntersection(entries) {
    entries.forEach(entry => {
      const elementData = this.observedElements.get(entry.target);
      
      if (!elementData) {
        return;
      }

      // Check if element is entering viewport
      if (entry.isIntersecting && !elementData.hasEnteredViewport) {
        elementData.hasEnteredViewport = true;
        
        // Call callback with element data
        if (this.callback) {
          this.callback({
            element: entry.target,
            data: elementData.data,
            intersectionRatio: entry.intersectionRatio,
            boundingClientRect: entry.boundingClientRect,
            intersectionRect: entry.intersectionRect,
            time: entry.time,
            target: entry.target
          });
        }
        
        // Optionally unobserve after first intersection
        // this.unobserve(entry.target);
      }
    });
  }

  /**
   * Observe multiple elements
   * @param {Array} elements - Array of elements to observe
   * @param {Function} dataMapper - Function to map element to data
   */
  observeMultiple(elements, dataMapper = () => ({})) {
    elements.forEach(element => {
      const data = dataMapper(element);
      this.observe(element, data);
    });
  }

  /**
   * Get all observed elements
   * @returns {Map} - Map of observed elements
   */
  getObservedElements() {
    return new Map(this.observedElements);
  }

  /**
   * Get elements that have entered viewport
   * @returns {Array} - Array of elements that have entered viewport
   */
  getElementsInViewport() {
    const inViewport = [];
    
    this.observedElements.forEach((elementData, element) => {
      if (elementData.hasEnteredViewport) {
        inViewport.push({
          element,
          data: elementData.data,
          observedAt: elementData.observedAt
        });
      }
    });
    
    return inViewport;
  }

  /**
   * Check if element is currently in viewport
   * @param {HTMLElement} element - Element to check
   * @returns {boolean} - Whether element is in viewport
   */
  isElementInViewport(element) {
    const elementData = this.observedElements.get(element);
    return elementData ? elementData.hasEnteredViewport : false;
  }

  /**
   * Update observer options
   * @param {Object} options - New observer options
   */
  updateOptions(options) {
    if (this.observer) {
      // Disconnect current observer
      this.observer.disconnect();
      
      // Update options
      if (options.threshold !== undefined) {
        this.threshold = options.threshold;
      }
      if (options.rootMargin !== undefined) {
        this.rootMargin = options.rootMargin;
      }
      
      // Create new observer with updated options
      this.observer = new IntersectionObserver(
        this.handleIntersection.bind(this),
        {
          threshold: this.threshold,
          rootMargin: this.rootMargin
        }
      );
      
      // Re-observe all elements
      this.observedElements.forEach((elementData, element) => {
        this.observer.observe(element);
      });
    }
  }

  /**
   * Disconnect the observer and clean up
   */
  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    this.observedElements.clear();
    this.callback = null;
  }

  /**
   * Get observer statistics
   * @returns {Object} - Observer statistics
   */
  getStats() {
    const total = this.observedElements.size;
    let inViewport = 0;
    let totalObservationTime = 0;
    
    this.observedElements.forEach((elementData) => {
      if (elementData.hasEnteredViewport) {
        inViewport++;
        totalObservationTime += Date.now() - elementData.observedAt;
      }
    });
    
    return {
      totalObserved: total,
      inViewport,
      notInViewport: total - inViewport,
      viewportPercentage: total > 0 ? (inViewport / total) * 100 : 0,
      averageObservationTime: inViewport > 0 ? totalObservationTime / inViewport : 0
    };
  }

  /**
   * Set up performance monitoring
   * @param {Function} performanceCallback - Callback for performance data
   */
  enablePerformanceMonitoring(performanceCallback) {
    this.performanceCallback = performanceCallback;
    
    // Override handleIntersection to collect performance data
    const originalHandleIntersection = this.handleIntersection.bind(this);
    
    this.handleIntersection = (entries) => {
      const startTime = performance.now();
      
      originalHandleIntersection(entries);
      
      const endTime = performance.now();
      const processingTime = endTime - startTime;
      
      if (this.performanceCallback) {
        this.performanceCallback({
          processingTime,
          entriesCount: entries.length,
          timestamp: Date.now()
        });
      }
    };
  }

  /**
   * Create a debounced version of the callback
   * @param {number} delay - Debounce delay in milliseconds
   */
  debounceCallback(delay = 100) {
    if (!this.callback) {
      return;
    }
    
    let timeoutId;
    const originalCallback = this.callback;
    
    this.callback = (data) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        originalCallback(data);
      }, delay);
    };
  }

  /**
   * Create a throttled version of the callback
   * @param {number} limit - Throttle limit in milliseconds
   */
  throttleCallback(limit = 100) {
    if (!this.callback) {
      return;
    }
    
    let inThrottle;
    const originalCallback = this.callback;
    
    this.callback = (data) => {
      if (!inThrottle) {
        originalCallback(data);
        inThrottle = true;
        setTimeout(() => {
          inThrottle = false;
        }, limit);
      }
    };
  }

  /**
   * Add debug logging
   */
  enableDebugLogging() {
    this.debug = true;
    
    const originalHandleIntersection = this.handleIntersection.bind(this);
    
    this.handleIntersection = (entries) => {
      if (this.debug) {
        console.log('ViewportObserver: Intersection entries:', entries);
        
        entries.forEach(entry => {
          const elementData = this.observedElements.get(entry.target);
          console.log(`Element ${entry.target.tagName}:`, {
            isIntersecting: entry.isIntersecting,
            intersectionRatio: entry.intersectionRatio,
            hasEnteredViewport: elementData?.hasEnteredViewport
          });
        });
      }
      
      originalHandleIntersection(entries);
    };
  }

  /**
   * Disable debug logging
   */
  disableDebugLogging() {
    this.debug = false;
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ViewportObserver;
}