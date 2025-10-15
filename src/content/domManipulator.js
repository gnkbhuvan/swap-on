import { ImageUtils } from '../utils/helpers.js';

/**
 * DOM manipulation class for handling virtual try-on UI elements
 */
export class DOMManipulator {
  constructor() {
    this.loadingIndicators = new Map();
    this.tryOnButtons = new Map();
    this.generatedImages = new Map();
    this.errorIndicators = new Map();
    this.comparisonControls = new Map();
  }

  /**
   * Show loading indicator for an image
   * @param {HTMLElement} originalImage - Original image element
   * @returns {HTMLElement} - Loading indicator element
   */
  showLoadingIndicator(originalImage) {
    const imageHash = this.generateImageHash(originalImage.src);
    
    // Remove existing indicator if present
    this.removeLoadingIndicator(imageHash);
    
    const indicator = document.createElement('div');
    indicator.className = 'virtual-tryon-loading';
    indicator.innerHTML = `
      <div class="loading-spinner"></div>
      <div class="loading-text">Generating virtual try-on...</div>
      <div class="loading-progress">
        <div class="progress-bar">
          <div class="progress-fill"></div>
        </div>
      </div>
    `;
    
    // Position over the original image
    this.positionOverlay(originalImage, indicator);
    
    // Add to document
    document.body.appendChild(indicator);
    this.loadingIndicators.set(imageHash, indicator);
    
    // Animate progress bar
    this.animateProgressBar(indicator);
    
    return indicator;
  }

  /**
   * Remove loading indicator
   * @param {string} imageHash - Image hash
   */
  removeLoadingIndicator(imageHash) {
    const indicator = this.loadingIndicators.get(imageHash);
    if (indicator && indicator.parentNode) {
      indicator.parentNode.removeChild(indicator);
      this.loadingIndicators.delete(imageHash);
    }
  }

  /**
   * Show error indicator for an image
   * @param {HTMLElement} originalImage - Original image element
   * @param {string} error - Error message
   */
  showErrorIndicator(originalImage, error) {
    const imageHash = this.generateImageHash(originalImage.src);
    
    // Remove existing indicator if present
    this.removeErrorIndicator(imageHash);
    
    const indicator = document.createElement('div');
    indicator.className = 'virtual-tryon-error';
    indicator.innerHTML = `
      <div class="error-icon">⚠️</div>
      <div class="error-message">Failed to generate try-on</div>
      <div class="error-details">${this.formatErrorMessage(error)}</div>
      <button class="retry-button">Retry</button>
    `;
    
    // Position over the original image
    this.positionOverlay(originalImage, indicator);
    
    // Add retry functionality
    const retryButton = indicator.querySelector('.retry-button');
    retryButton.addEventListener('click', () => {
      this.removeErrorIndicator(imageHash);
      // Trigger regeneration by dispatching custom event
      originalImage.dispatchEvent(new CustomEvent('retryTryOn', {
        detail: { imageHash, originalImage }
      }));
    });
    
    // Add to document
    document.body.appendChild(indicator);
    this.errorIndicators.set(imageHash, indicator);
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      this.removeErrorIndicator(imageHash);
    }, 5000);
  }

  /**
   * Remove error indicator
   * @param {string} imageHash - Image hash
   */
  removeErrorIndicator(imageHash) {
    const indicator = this.errorIndicators.get(imageHash);
    if (indicator && indicator.parentNode) {
      indicator.parentNode.removeChild(indicator);
      this.errorIndicators.delete(imageHash);
    }
  }

  /**
   * Replace original image with generated try-on image
   * @param {HTMLElement} originalImage - Original image element
   * @param {string} generatedImageBase64 - Base64 encoded generated image
   * @returns {Promise<HTMLElement>} - New image element
   */
  async replaceWithGeneratedImage(originalImage, generatedImageBase64) {
    const imageHash = this.generateImageHash(originalImage.src);
    
    try {
      // Remove loading indicator
      this.removeLoadingIndicator(imageHash);
      
      // Create new image element
      const newImage = originalImage.cloneNode(true);
      newImage.src = `data:image/jpeg;base64,${generatedImageBase64}`;
      newImage.className = `${originalImage.className} virtual-tryon-generated`;
      newImage.setAttribute('data-original-src', originalImage.src);
      newImage.setAttribute('data-generated', 'true');
      
      // Wait for image to load
      await this.waitForImageLoad(newImage);
      
      // Replace original image
      originalImage.parentNode.replaceChild(newImage, originalImage);
      
      // Add comparison controls
      this.addComparisonControls(newImage, originalImage);
      
      // Store reference
      this.generatedImages.set(imageHash, newImage);
      
      // Add hover effect
      this.addHoverEffect(newImage);
      
      return newImage;
    } catch (error) {
      console.error('DOMManipulator: Failed to replace image:', error);
      this.showErrorIndicator(originalImage, 'Failed to display generated image');
      throw error;
    }
  }

  /**
   * Add try-on button to image
   * @param {HTMLElement} originalImage - Original image element
   * @param {HTMLElement} button - Button element
   */
  addButtonToImage(originalImage, button) {
    const imageHash = this.generateImageHash(originalImage.src);
    
    // Remove existing button if present
    this.removeTryOnButton(imageHash);
    
    // Position button near the image
    const rect = originalImage.getBoundingClientRect();
    button.style.position = 'absolute';
    button.style.top = `${rect.top + 10}px`;
    button.style.left = `${rect.right - 80}px`;
    button.style.zIndex = '10000';
    
    // Add to document
    document.body.appendChild(button);
    this.tryOnButtons.set(imageHash, button);
    
    // Update position on scroll/resize
    const updatePosition = () => {
      const newRect = originalImage.getBoundingClientRect();
      if (newRect.width > 0 && newRect.height > 0) {
        button.style.top = `${newRect.top + 10}px`;
        button.style.left = `${newRect.right - 80}px`;
      }
    };
    
    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });
    
    // Store update function for cleanup
    button.updatePosition = updatePosition;
  }

  /**
   * Remove try-on button
   * @param {string} imageHash - Image hash
   */
  removeTryOnButton(imageHash) {
    const button = this.tryOnButtons.get(imageHash);
    if (button) {
      // Remove event listeners
      if (button.updatePosition) {
        window.removeEventListener('scroll', button.updatePosition);
        window.removeEventListener('resize', button.updatePosition);
      }
      
      // Remove from DOM
      if (button.parentNode) {
        button.parentNode.removeChild(button);
      }
      
      this.tryOnButtons.delete(imageHash);
    }
  }

  /**
   * Add comparison controls to generated image
   * @param {HTMLElement} generatedImage - Generated image element
   * @param {HTMLElement} originalImage - Original image element
   */
  addComparisonControls(generatedImage, originalImage) {
    const imageHash = this.generateImageHash(originalImage.src);
    
    // Remove existing controls if present
    this.removeComparisonControls(imageHash);
    
    const controls = document.createElement('div');
    controls.className = 'virtual-tryon-controls';
    controls.innerHTML = `
      <button class="control-btn toggle-btn" title="Toggle original/generated">
        <span>👁️</span>
      </button>
      <button class="control-btn save-btn" title="Save try-on image">
        <span>💾</span>
      </button>
      <button class="control-btn compare-btn" title="Side-by-side comparison">
        <span>🔀</span>
      </button>
    `;
    
    // Position controls
    const rect = generatedImage.getBoundingClientRect();
    controls.style.position = 'absolute';
    controls.style.top = `${rect.top + 10}px`;
    controls.style.right = `${rect.right - rect.left - 10}px`;
    controls.style.zIndex = '10001';
    
    // Add functionality
    const toggleBtn = controls.querySelector('.toggle-btn');
    const saveBtn = controls.querySelector('.save-btn');
    const compareBtn = controls.querySelector('.compare-btn');
    
    // Toggle functionality
    let isShowingOriginal = false;
    toggleBtn.addEventListener('click', () => {
      isShowingOriginal = !isShowingOriginal;
      
      if (isShowingOriginal) {
        generatedImage.style.display = 'none';
        originalImage.style.display = 'block';
        toggleBtn.innerHTML = '<span>👔</span>';
        toggleBtn.title = 'Show generated image';
      } else {
        generatedImage.style.display = 'block';
        originalImage.style.display = 'none';
        toggleBtn.innerHTML = '<span>👁️</span>';
        toggleBtn.title = 'Show original image';
      }
    });
    
    // Save functionality
    saveBtn.addEventListener('click', () => {
      this.saveTryOnImage(generatedImage.src);
    });
    
    // Compare functionality
    compareBtn.addEventListener('click', () => {
      this.showSideBySideComparison(originalImage, generatedImage);
    });
    
    // Add to document
    document.body.appendChild(controls);
    this.comparisonControls.set(imageHash, controls);
    
    // Update position on scroll/resize
    const updatePosition = () => {
      const newRect = generatedImage.getBoundingClientRect();
      if (newRect.width > 0 && newRect.height > 0) {
        controls.style.top = `${newRect.top + 10}px`;
        controls.style.right = `${newRect.right - newRect.left - 10}px`;
      }
    };
    
    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });
    
    // Store update function for cleanup
    controls.updatePosition = updatePosition;
  }

  /**
   * Remove comparison controls
   * @param {string} imageHash - Image hash
   */
  removeComparisonControls(imageHash) {
    const controls = this.comparisonControls.get(imageHash);
    if (controls) {
      // Remove event listeners
      if (controls.updatePosition) {
        window.removeEventListener('scroll', controls.updatePosition);
        window.removeEventListener('resize', controls.updatePosition);
      }
      
      // Remove from DOM
      if (controls.parentNode) {
        controls.parentNode.removeChild(controls);
      }
      
      this.comparisonControls.delete(imageHash);
    }
  }

  /**
   * Position overlay element over image
   * @param {HTMLElement} image - Target image
   * @param {HTMLElement} overlay - Overlay element
   */
  positionOverlay(image, overlay) {
    const rect = image.getBoundingClientRect();
    
    overlay.style.position = 'fixed';
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    overlay.style.zIndex = '10000';
  }

  /**
   * Animate progress bar
   * @param {HTMLElement} indicator - Loading indicator
   */
  animateProgressBar(indicator) {
    const progressFill = indicator.querySelector('.progress-fill');
    let progress = 0;
    
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 90) progress = 90;
      
      progressFill.style.width = `${progress}%`;
      
      if (progress >= 90) {
        clearInterval(interval);
      }
    }, 200);
    
    // Store interval for cleanup
    indicator.progressInterval = interval;
  }

  /**
   * Wait for image to load
   * @param {HTMLImageElement} img - Image element
   * @returns {Promise} - Promise that resolves when image loads
   */
  waitForImageLoad(img) {
    return new Promise((resolve, reject) => {
      if (img.complete) {
        resolve();
        return;
      }
      
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image failed to load'));
    });
  }

  /**
   * Add hover effect to generated image
   * @param {HTMLElement} image - Generated image element
   */
  addHoverEffect(image) {
    image.addEventListener('mouseenter', () => {
      image.style.transform = 'scale(1.02)';
      image.style.transition = 'transform 0.2s ease';
      image.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    });
    
    image.addEventListener('mouseleave', () => {
      image.style.transform = 'scale(1)';
      image.style.boxShadow = 'none';
    });
  }

  /**
   * Save try-on image
   * @param {string} imageSrc - Image source URL
   */
  saveTryOnImage(imageSrc) {
    const link = document.createElement('a');
    link.href = imageSrc;
    link.download = `virtual-tryon-${Date.now()}.jpg`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Show side-by-side comparison
   * @param {HTMLElement} originalImage - Original image
   * @param {HTMLElement} generatedImage - Generated image
   */
  showSideBySideComparison(originalImage, generatedImage) {
    const modal = document.createElement('div');
    modal.className = 'virtual-tryon-comparison-modal';
    modal.innerHTML = `
      <div class="comparison-overlay"></div>
      <div class="comparison-content">
        <div class="comparison-header">
          <h3>Virtual Try-On Comparison</h3>
          <button class="close-btn">&times;</button>
        </div>
        <div class="comparison-images">
          <div class="comparison-side">
            <h4>Original</h4>
            <img src="${originalImage.src}" alt="Original clothing item">
          </div>
          <div class="comparison-side">
            <h4>Virtual Try-On</h4>
            <img src="${generatedImage.src}" alt="Generated try-on">
          </div>
        </div>
      </div>
    `;
    
    // Add to document
    document.body.appendChild(modal);
    
    // Add close functionality
    const closeBtn = modal.querySelector('.close-btn');
    const overlay = modal.querySelector('.comparison-overlay');
    
    const closeModal = () => {
      document.body.removeChild(modal);
    };
    
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);
    
    // Close on Escape key
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        document.removeEventListener('keydown', handleEscape);
      }
    };
    document.addEventListener('keydown', handleEscape);
  }

  /**
   * Format error message for display
   * @param {string} error - Error message
   * @returns {string} - Formatted error message
   */
  formatErrorMessage(error) {
    if (typeof error === 'string') {
      return error.length > 50 ? error.substring(0, 50) + '...' : error;
    }
    return 'An error occurred while generating the try-on image.';
  }

  /**
   * Generate hash for image URL
   * @param {string} url - Image URL
   * @returns {string} - Hash string
   */
  generateImageHash(url) {
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      const char = url.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Remove all virtual try-on elements
   */
  removeAllTryOnElements() {
    // Remove all loading indicators
    this.loadingIndicators.forEach((indicator, hash) => {
      this.removeLoadingIndicator(hash);
    });
    
    // Remove all try-on buttons
    this.tryOnButtons.forEach((button, hash) => {
      this.removeTryOnButton(hash);
    });
    
    // Remove all comparison controls
    this.comparisonControls.forEach((controls, hash) => {
      this.removeComparisonControls(hash);
    });
    
    // Remove all error indicators
    this.errorIndicators.forEach((indicator, hash) => {
      this.removeErrorIndicator(hash);
    });
    
    // Remove all generated images (restore originals)
    this.generatedImages.forEach((generatedImage, hash) => {
      const originalSrc = generatedImage.getAttribute('data-original-src');
      if (originalSrc) {
        generatedImage.src = originalSrc;
        generatedImage.removeAttribute('data-generated');
        generatedImage.classList.remove('virtual-tryon-generated');
      }
    });
    
    // Clear all maps
    this.loadingIndicators.clear();
    this.tryOnButtons.clear();
    this.generatedImages.clear();
    this.errorIndicators.clear();
    this.comparisonControls.clear();
  }
}