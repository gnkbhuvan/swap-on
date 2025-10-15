// API Configuration
export const GEMINI_API_CONFIG = {
  baseURL: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'models/gemini-2.5-flash-image',
  maxRetries: 3,
  timeout: 30000
};

// Storage Keys
export const STORAGE_KEYS = {
  USER_PERSONA: 'userPersona',
  SETTINGS: 'settings',
  IMAGE_CACHE: 'imageCache',
  API_USAGE: 'apiUsage',
  ANALYTICS: 'analytics'
};

// Default Settings
export const DEFAULT_SETTINGS = {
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

// Shopify Selectors for Product Images
export const SHOPIFY_SELECTORS = [
  '.product-single__photo img',
  '.product__media img',
  '[data-product-image] img',
  '.product-gallery__image img',
  '.product-photo img',
  '.product-image img',
  '.product-media img',
  '.product-featured-image img'
];

// Clothing Keywords for Classification
export const CLOTHING_KEYWORDS = [
  'shirt', 'dress', 'pants', 'jacket', 'coat', 'blouse',
  'skirt', 'shorts', 'top', 'sweater', 'hoodie', 'jeans',
  't-shirt', 'blazer', 'cardigan', 'vest', 'pullover',
  'leggings', 'trousers', 'suit', 'gown', 'kimono'
];

// Image Quality Requirements
export const IMAGE_REQUIREMENTS = {
  MIN_WIDTH: 500,
  MIN_HEIGHT: 500,
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  SUPPORTED_FORMATS: ['image/jpeg', 'image/png', 'image/webp']
};

// Cache Configuration
export const CACHE_CONFIG = {
  MAX_SIZE: 50,
  MAX_AGE: 30 * 24 * 60 * 60 * 1000, // 30 days
  EVICTION_POLICY: 'LRU'
};

// UI Constants
export const UI_CONSTANTS = {
  POPUP_WIDTH: 380,
  POPUP_HEIGHT: 500,
  LOADING_TIMEOUT: 10000,
  ANIMATION_DURATION: 300
};

// Error Messages
export const ERROR_MESSAGES = {
  NO_PERSONA: 'Please set up your persona first',
  API_ERROR: 'Failed to generate try-on image',
  NETWORK_ERROR: 'Network connection failed',
  INVALID_IMAGE: 'Invalid image format',
  RATE_LIMIT: 'API rate limit exceeded',
  STORAGE_ERROR: 'Storage access denied',
  PERMISSION_DENIED: 'Extension permissions required'
};

// Success Messages
export const SUCCESS_MESSAGES = {
  PERSONA_SAVED: 'Persona saved successfully',
  IMAGE_GENERATED: 'Try-on image generated',
  CACHE_CLEARED: 'Cache cleared successfully',
  SETTINGS_SAVED: 'Settings saved successfully'
};

// Analytics Events
export const ANALYTICS_EVENTS = {
  PERSONA_UPLOAD: 'persona_upload',
  IMAGE_GENERATION: 'image_generation',
  CACHE_HIT: 'cache_hit',
  CACHE_MISS: 'cache_miss',
  EXTENSION_TOGGLE: 'extension_toggle',
  SETTINGS_CHANGE: 'settings_change'
};

// Development Flags
export const DEV_FLAGS = {
  DEBUG_MODE: false, // Set to true for development debugging
  MOCK_API: false,
  SKIP_CACHE: false
};