import { GEMINI_API_CONFIG } from '../utils/constants.js';
import { ErrorUtils } from '../utils/helpers.js';

/**
 * Google Gemini API integration for image generation
 */
export class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = GEMINI_API_CONFIG.baseURL;
    this.model = GEMINI_API_CONFIG.model;
    this.maxRetries = GEMINI_API_CONFIG.maxRetries;
    this.timeout = GEMINI_API_CONFIG.timeout;
    this.initialized = false;
  }

  /**
   * Initialize the API client
   */
  async initialize() {
    try {
      // Get API key from environment variable
      this.apiKey = process.env.GEMINI_API_KEY;
      
      if (!this.apiKey) {
        throw new Error('Gemini API key not configured. Please set GEMINI_API_KEY environment variable.');
      }
      
      this.initialized = true;
      console.log('GeminiAPI: Initialized successfully');
      
    } catch (error) {
      console.error('GeminiAPI: Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Generate virtual try-on image
   * @param {string} personaImage - Base64 encoded persona image
   * @param {string} clothingImage - Base64 encoded clothing image
   * @returns {Promise<string>} - Base64 encoded generated image
   */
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
        
        // Don't retry on certain errors
        if (this.isNonRetryableError(error)) {
          break;
        }
        
        // Wait before retry (exponential backoff)
        if (attempt < this.maxRetries) {
          await this.delay(Math.pow(2, attempt) * 1000);
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Build request body for Gemini API
   * @param {string} personaImage - Base64 encoded persona image
   * @param {string} clothingImage - Base64 encoded clothing image
   * @returns {Object} - Request body
   */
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

  /**
   * Make API request to Gemini
   * @param {Object} requestBody - Request body
   * @returns {Promise<Object>} - API response
   */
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

  /**
   * Process API response
   * @param {Object} response - API response
   * @returns {string} - Base64 encoded generated image
   */
  processResponse(response) {
    // Check for API errors
    if (response.error) {
      throw new APIError(
        response.error.message || 'API error occurred',
        response.error.code,
        response.error
      );
    }
    
    // Check for candidates
    if (!response.candidates || response.candidates.length === 0) {
      throw new Error('No generation candidates returned');
    }
    
    const candidate = response.candidates[0];
    
    // Check for content in candidate
    if (!candidate.content || !candidate.content.parts) {
      throw new Error('No content in generation candidate');
    }
    
    // Find image part
    const imagePart = candidate.content.parts.find(part => 
      part.inline_data && part.inline_data.mime_type.startsWith('image/')
    );
    
    if (!imagePart) {
      throw new Error('No image in generation response');
    }
    
    // Check for finish reason
    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
      console.warn('GeminiAPI: Generation did not complete normally:', candidate.finishReason);
    }
    
    return imagePart.inline_data.data;
  }

  /**
   * Check if error is non-retryable
   * @param {Error} error - Error to check
   * @returns {boolean} - Whether error is non-retryable
   */
  isNonRetryableError(error) {
    if (error instanceof APIError) {
      // Don't retry on authentication errors
      if (error.status === 401 || error.status === 403) {
        return true;
      }
      
      // Don't retry on invalid request errors
      if (error.status === 400) {
        return true;
      }
      
      // Don't retry on quota exceeded
      if (error.status === 429) {
        return true;
      }
    }
    
    // Don't retry on network errors that indicate permanent issues
    if (error.message.includes('Failed to fetch')) {
      return true;
    }
    
    return false;
  }

  /**
   * Delay for retry
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Update API key
   * @param {string} newApiKey - New API key
   */
  async updateApiKey(newApiKey) {
    try {
      await chrome.storage.local.set({ geminiApiKey: newApiKey });
      this.apiKey = newApiKey;
      console.log('GeminiAPI: API key updated');
    } catch (error) {
      console.error('GeminiAPI: Failed to update API key:', error);
      throw error;
    }
  }

  /**
   * Test API key validity
   * @param {string} apiKey - API key to test
   * @returns {Promise<boolean>} - Whether API key is valid
   */
  async testApiKey(apiKey) {
    try {
      const testURL = `${this.baseURL}/${this.model}:generateContent?key=${apiKey}`;
      
      const response = await fetch(testURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: "Test"
            }]
          }],
          generationConfig: {
            maxOutputTokens: 10
          }
        })
      });
      
      return response.ok;
      
    } catch (error) {
      console.error('GeminiAPI: API key test failed:', error);
      return false;
    }
  }

  /**
   * Get API usage information
   * @returns {Promise<Object>} - Usage information
   */
  async getUsageInfo() {
    try {
      const url = `${this.baseURL}/models?key=${this.apiKey}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to get usage info: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
      
    } catch (error) {
      console.error('GeminiAPI: Failed to get usage info:', error);
      throw error;
    }
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.apiKey = null;
    this.initialized = false;
    console.log('GeminiAPI: Cleaned up');
  }
}

/**
 * Custom API error class
 */
class APIError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GeminiAPI, APIError };
}