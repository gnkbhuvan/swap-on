import { SHOPIFY_SELECTORS, CLOTHING_KEYWORDS } from '../utils/constants.js';
import { ImageUtils, UrlUtils } from '../utils/helpers.js';

/**
 * Image detection class for finding clothing items on e-commerce pages
 */
export class ImageDetector {
  constructor() {
    this.selectors = SHOPIFY_SELECTORS;
    this.clothingKeywords = CLOTHING_KEYWORDS;
    this.processedUrls = new Set();
  }

  /**
   * Detect clothing images on the current page
   * @returns {Promise<Array>} - Array of clothing image data
   */
  async detectClothingImages() {
    try {
      const productImages = this.findProductImages();
      const clothingImages = await this.filterClothingImages(productImages);
      
      // Remove duplicates and add metadata
      const uniqueImages = this.deduplicateImages(clothingImages);
      
      return uniqueImages.map(img => ({
        ...img,
        hash: this.generateImageHash(img.src),
        detected: Date.now()
      }));
    } catch (error) {
      console.error('ImageDetector: Failed to detect clothing images:', error);
      return [];
    }
  }

  /**
   * Find product images using selectors
   * @returns {Array} - Array of potential product images
   */
  findProductImages() {
    const images = [];
    
    this.selectors.forEach(selector => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          if (this.isValidProductImage(element)) {
            images.push({
              element,
              src: this.getImageSrc(element),
              alt: element.alt || '',
              title: element.title || '',
              width: element.naturalWidth,
              height: element.naturalHeight,
              parent: element.parentElement,
              selector: selector
            });
          }
        });
      } catch (error) {
        console.warn(`ImageDetector: Failed to process selector ${selector}:`, error);
      }
    });
    
    return images;
  }

  /**
   * Get image source, handling lazy loading
   * @param {HTMLElement} element - Image element
   * @returns {string} - Image source URL
   */
  getImageSrc(element) {
    // Check for lazy loading attributes
    const lazySrc = element.dataset.src || 
                   element.dataset.lazySrc || 
                   element.dataset.original ||
                   element.getAttribute('data-src');
    
    if (lazySrc) {
      return lazySrc;
    }
    
    // Check for background images
    const computedStyle = window.getComputedStyle(element);
    const bgImage = computedStyle.backgroundImage;
    
    if (bgImage && bgImage !== 'none') {
      const match = bgImage.match(/url\(['"]?([^'"]+)['"]?\)/);
      if (match && match[1]) {
        return match[1];
      }
    }
    
    return element.src || '';
  }

  /**
   * Validate if image is a product image
   * @param {HTMLElement} element - Image element
   * @returns {boolean} - Whether it's a valid product image
   */
  isValidProductImage(element) {
    const src = this.getImageSrc(element);
    
    // Skip if no source
    if (!src) {
      return false;
    }
    
    // Skip if already processed
    if (this.processedUrls.has(src)) {
      return false;
    }
    
    // Skip if too small (likely thumbnails or icons)
    if (element.naturalWidth < 200 || element.naturalHeight < 200) {
      return false;
    }
    
    // Skip if URL indicates non-product image
    if (this.isNonProductImage(src)) {
      return false;
    }
    
    // Skip if element or parent has exclusion classes
    if (this.hasExclusionClasses(element)) {
      return false;
    }
    
    // Mark as processed
    this.processedUrls.add(src);
    
    return true;
  }

  /**
   * Check if image URL indicates non-product image
   * @param {string} src - Image source URL
   * @returns {boolean} - Whether it's a non-product image
   */
  isNonProductImage(src) {
    const lowerSrc = src.toLowerCase();
    
    // Skip logos, icons, and small images
    const excludePatterns = [
      'logo', 'icon', 'favicon', 'sprite', 'badge',
      'banner', 'header', 'footer', 'background',
      'thumbnail', 'thumb', 'small', 'mini'
    ];
    
    return excludePatterns.some(pattern => lowerSrc.includes(pattern));
  }

  /**
   * Check if element or parent has exclusion classes
   * @param {HTMLElement} element - Image element
   * @returns {boolean} - Whether it has exclusion classes
   */
  hasExclusionClasses(element) {
    const excludeClasses = [
      'logo', 'icon', 'badge', 'banner', 'sprite',
      'thumbnail', 'avatar', 'profile', 'background'
    ];
    
    let currentElement = element;
    let depth = 0;
    const maxDepth = 5; // Check up to 5 levels up
    
    while (currentElement && depth < maxDepth) {
      const className = currentElement.className || '';
      
      if (excludeClasses.some(excludeClass => 
        className.toLowerCase().includes(excludeClass)
      )) {
        return true;
      }
      
      currentElement = currentElement.parentElement;
      depth++;
    }
    
    return false;
  }

  /**
   * Filter images to find clothing items
   * @param {Array} images - Array of product images
   * @returns {Promise<Array>} - Filtered clothing images
   */
  async filterClothingImages(images) {
    const clothingImages = [];
    
    for (const image of images) {
      if (await this.isClothingImage(image)) {
        clothingImages.push(image);
      }
    }
    
    return clothingImages;
  }

  /**
   * Check if image is likely clothing
   * @param {Object} image - Image data
   * @returns {Promise<boolean>} - Whether it's clothing
   */
  async isClothingImage(image) {
    // Method 1: Text-based classification
    const textScore = this.getTextBasedScore(image);
    
    // Method 2: Context-based classification
    const contextScore = this.getContextBasedScore(image);
    
    // Method 3: URL-based classification
    const urlScore = this.getUrlBasedScore(image);
    
    // Combine scores with weights
    const totalScore = (textScore * 0.4) + (contextScore * 0.4) + (urlScore * 0.2);
    
    return totalScore > 0.5; // Threshold for clothing detection
  }

  /**
   * Get text-based classification score
   * @param {Object} image - Image data
   * @returns {number} - Score between 0 and 1
   */
  getTextBasedScore(image) {
    const text = `${image.alt} ${image.title}`.toLowerCase();
    
    // Check for clothing keywords
    const keywordMatches = this.clothingKeywords.filter(keyword => 
      text.includes(keyword)
    );
    
    if (keywordMatches.length === 0) {
      return 0.1; // Low base score
    }
    
    // Higher score for more specific keywords
    const specificKeywords = ['dress', 'shirt', 'pants', 'jacket', 'blouse'];
    const hasSpecificKeyword = specificKeywords.some(keyword => 
      text.includes(keyword)
    );
    
    return hasSpecificKeyword ? 0.9 : 0.6;
  }

  /**
   * Get context-based classification score
   * @param {Object} image - Image data
   * @returns {number} - Score between 0 and 1
   */
  getContextBasedScore(image) {
    let score = 0.2; // Base score
    
    // Check parent elements for product context
    let currentElement = image.element.parentElement;
    let depth = 0;
    const maxDepth = 3;
    
    while (currentElement && depth < maxDepth) {
      const className = currentElement.className || '';
      const id = currentElement.id || '';
      const tagName = currentElement.tagName.toLowerCase();
      
      // Product-related classes and IDs
      const productIndicators = [
        'product', 'item', 'gallery', 'media', 'photo',
        'image', 'picture', 'variant', 'style'
      ];
      
      const hasProductIndicator = productIndicators.some(indicator => 
        className.toLowerCase().includes(indicator) ||
        id.toLowerCase().includes(indicator) ||
        tagName.includes(indicator)
      );
      
      if (hasProductIndicator) {
        score += 0.3;
      }
      
      // Check for price context (strong indicator of product)
      const hasPriceContext = className.includes('price') ||
                           id.includes('price') ||
                           currentElement.textContent?.includes('$');
      
      if (hasPriceContext) {
        score += 0.2;
      }
      
      currentElement = currentElement.parentElement;
      depth++;
    }
    
    return Math.min(score, 1.0);
  }

  /**
   * Get URL-based classification score
   * @param {Object} image - Image data
   * @returns {number} - Score between 0 and 1
   */
  getUrlBasedScore(image) {
    const url = image.src.toLowerCase();
    const filename = UrlUtils.getImageFilename(url).toLowerCase();
    
    let score = 0.1; // Base score
    
    // Check for clothing-related keywords in URL
    const urlKeywords = ['shirt', 'dress', 'pants', 'jacket', 'clothing'];
    const hasUrlKeyword = urlKeywords.some(keyword => 
      url.includes(keyword) || filename.includes(keyword)
    );
    
    if (hasUrlKeyword) {
      score += 0.4;
    }
    
    // Check for product image patterns
    const productPatterns = [
      '/products/', '/product/', '/item/', '/p/',
      'product-', 'variant-', 'style-'
    ];
    
    const hasProductPattern = productPatterns.some(pattern => 
      url.includes(pattern)
    );
    
    if (hasProductPattern) {
      score += 0.3;
    }
    
    // Check for image size indicators
    const sizePatterns = ['large', 'xl', 'big', 'full', 'original'];
    const hasSizePattern = sizePatterns.some(pattern => 
      url.includes(pattern) || filename.includes(pattern)
    );
    
    if (hasSizePattern) {
      score += 0.2;
    }
    
    return Math.min(score, 1.0);
  }

  /**
   * Remove duplicate images
   * @param {Array} images - Array of images
   * @returns {Array} - Deduplicated images
   */
  deduplicateImages(images) {
    const seen = new Set();
    const unique = [];
    
    for (const image of images) {
      const key = image.src;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(image);
      }
    }
    
    return unique;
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
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Get image metadata for analysis
   * @param {HTMLElement} element - Image element
   * @returns {Object} - Image metadata
   */
  getImageMetadata(element) {
    return {
      src: this.getImageSrc(element),
      alt: element.alt || '',
      title: element.title || '',
      width: element.naturalWidth,
      height: element.naturalHeight,
      aspectRatio: element.naturalWidth / element.naturalHeight,
      className: element.className || '',
      parentClassName: element.parentElement?.className || '',
      id: element.id || ''
    };
  }

  /**
   * Reset processed URLs cache
   */
  resetCache() {
    this.processedUrls.clear();
  }
}