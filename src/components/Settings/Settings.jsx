import React, { useState, useEffect } from 'react';
import { SettingsStorage, ImageCacheStorage, AnalyticsStorage } from '../../utils/storage.js';
import { DEFAULT_SETTINGS, SUCCESS_MESSAGES, ERROR_MESSAGES } from '../../utils/constants.js';
import { ErrorUtils } from '../../utils/helpers.js';
import './Settings.css';

const Settings = ({ extensionEnabled, onSettingsChange }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [cacheStats, setCacheStats] = useState({ count: 0, totalSize: 0 });
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    loadSettings();
    loadCacheStats();
    loadApiKey();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await SettingsStorage.getSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Error loading settings:', error);
      showMessage('error', ERROR_MESSAGES.STORAGE_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const loadCacheStats = async () => {
    try {
      const stats = await ImageCacheStorage.getCacheStats();
      setCacheStats(stats);
    } catch (error) {
      console.error('Error loading cache stats:', error);
    }
  };

  const loadApiKey = async () => {
    try {
      const result = await chrome.storage.local.get(['geminiApiKey']);
      setApiKey(result.geminiApiKey || '');
    } catch (error) {
      console.error('Error loading API key:', error);
    }
  };

  const saveApiKey = async (newApiKey) => {
    try {
      await chrome.storage.local.set({ geminiApiKey: newApiKey });
      setApiKey(newApiKey);
      showMessage('success', 'API key saved successfully!');
      
      // Track analytics
      await AnalyticsStorage.trackEvent('api_key_saved', { hasKey: !!newApiKey });
    } catch (error) {
      ErrorUtils.logError(error, { context: 'Settings.saveApiKey' });
      showMessage('error', 'Failed to save API key');
    }
  };

  const testApiKey = async (keyToTest) => {
    try {
      const testURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${keyToTest}`;
      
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
      
      if (response.ok) {
        showMessage('success', 'API key is valid!');
        return true;
      } else {
        showMessage('error', 'Invalid API key');
        return false;
      }
    } catch (error) {
      console.error('API key test failed:', error);
      showMessage('error', 'API key test failed');
      return false;
    }
  };

  const handleApiKeyChange = async (newApiKey) => {
    setApiKey(newApiKey);
  };

  const handleApiKeySave = async () => {
    if (!apiKey.trim()) {
      showMessage('error', 'Please enter a valid API key');
      return;
    }
    
    await saveApiKey(apiKey.trim());
  };

  const handleApiKeyTest = async () => {
    if (!apiKey.trim()) {
      showMessage('error', 'Please enter an API key to test');
      return;
    }
    
    setSaving(true);
    await testApiKey(apiKey.trim());
    setSaving(false);
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleSettingChange = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    try {
      setSaving(true);
      const success = await SettingsStorage.updateSetting(key, value);
      
      if (success) {
        showMessage('success', SUCCESS_MESSAGES.SETTINGS_SAVED);
        
        // Notify parent component if extension enabled status changed
        if (key === 'enabled' && onSettingsChange) {
          onSettingsChange(newSettings);
        }
        
        // Track analytics
        await AnalyticsStorage.trackEvent('settings_change', { key, value });
      } else {
        showMessage('error', ERROR_MESSAGES.STORAGE_ERROR);
        // Revert on error
        setSettings(settings);
      }
    } catch (error) {
      ErrorUtils.logError(error, { context: 'Settings.handleSettingChange', key, value });
      showMessage('error', ErrorUtils.getUserFriendlyMessage(error));
      // Revert on error
      setSettings(settings);
    } finally {
      setSaving(false);
    }
  };

  const clearCache = async () => {
    if (confirm('Are you sure you want to clear all cached images? This will increase API usage.')) {
      try {
        const success = await ImageCacheStorage.clearCache();
        if (success) {
          showMessage('success', 'Cache cleared successfully!');
          await loadCacheStats();
        } else {
          showMessage('error', 'Failed to clear cache');
        }
      } catch (error) {
        ErrorUtils.logError(error, { context: 'Settings.clearCache' });
        showMessage('error', ErrorUtils.getUserFriendlyMessage(error));
      }
    }
  };

  const resetSettings = async () => {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      try {
        const success = await SettingsStorage.saveSettings(DEFAULT_SETTINGS);
        if (success) {
          setSettings(DEFAULT_SETTINGS);
          showMessage('success', 'Settings reset successfully!');
          
          if (onSettingsChange) {
            onSettingsChange(DEFAULT_SETTINGS);
          }
        } else {
          showMessage('error', 'Failed to reset settings');
        }
      } catch (error) {
        ErrorUtils.logError(error, { context: 'Settings.resetSettings' });
        showMessage('error', ErrorUtils.getUserFriendlyMessage(error));
      }
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="settings-loading">
        <div className="loading-spinner"></div>
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="settings">
      <div className="settings-header">
        <h2>⚙️ Settings</h2>
        <p>Configure your virtual try-on experience</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message message-${message.type}`}>
          {message.text}
        </div>
      )}

      {/* General Settings */}
      <div className="settings-section">
        <h3>General</h3>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Enable Extension</label>
            <p className="setting-description">Turn virtual try-on on or off</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(e) => handleSettingChange('enabled', e.target.checked)}
                disabled={saving}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Auto-Generate</label>
            <p className="setting-description">Automatically generate try-on images</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.autoGenerate}
                onChange={(e) => handleSettingChange('autoGenerate', e.target.checked)}
                disabled={saving || !settings.enabled}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Supported Sites */}
      <div className="settings-section">
        <h3>Supported Sites</h3>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Shopify Stores</label>
            <p className="setting-description">Enable on Shopify-based stores</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.supportedSites.includes('shopify.com')}
                onChange={(e) => {
                  const newSites = e.target.checked
                    ? [...settings.supportedSites, 'shopify.com']
                    : settings.supportedSites.filter(site => site !== 'shopify.com');
                  handleSettingChange('supportedSites', newSites);
                }}
                disabled={saving || !settings.enabled}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Custom Shopify Stores</label>
            <p className="setting-description">Enable on custom Shopify domains</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.supportedSites.includes('myshopify.com')}
                onChange={(e) => {
                  const newSites = e.target.checked
                    ? [...settings.supportedSites, 'myshopify.com']
                    : settings.supportedSites.filter(site => site !== 'myshopify.com');
                  handleSettingChange('supportedSites', newSites);
                }}
                disabled={saving || !settings.enabled}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* API Configuration */}
      <div className="settings-section">
        <h3>API Configuration</h3>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Gemini API Key</label>
            <p className="setting-description">
              Your Google Gemini API key for image generation.
              <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
                Get your API key here
              </a>
            </p>
          </div>
          <div className="setting-control">
            <div className="api-key-input-group">
              <input
                type={showApiKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => handleApiKeyChange(e.target.value)}
                placeholder="Enter your Gemini API key"
                disabled={saving}
                className="text-input api-key-input"
              />
              <button
                type="button"
                className="button button-secondary toggle-visibility"
                onClick={() => setShowApiKey(!showApiKey)}
                title={showApiKey ? "Hide API key" : "Show API key"}
              >
                {showApiKey ? "👁️‍🗨️" : "👁️"}
              </button>
            </div>
            <div className="api-key-actions">
              <button
                className="button button-primary"
                onClick={handleApiKeySave}
                disabled={saving || !apiKey.trim()}
              >
                💾 Save
              </button>
              <button
                className="button button-secondary"
                onClick={handleApiKeyTest}
                disabled={saving || !apiKey.trim()}
              >
                🧪 Test
              </button>
            </div>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">API Status</label>
            <p className="setting-description">Current API configuration status</p>
          </div>
          <div className="setting-control">
            <div className={`api-status ${apiKey ? 'configured' : 'not-configured'}`}>
              <span className="status-indicator"></span>
              <span className="status-text">
                {apiKey ? 'API Key Configured' : 'API Key Required'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cache Settings */}
      <div className="settings-section">
        <h3>Cache & Storage</h3>
        
        <div className="cache-info">
          <div className="cache-stats">
            <div className="stat-item">
              <span className="stat-label">Cached Images:</span>
              <span className="stat-value">{cacheStats.count}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Cache Size:</span>
              <span className="stat-value">{formatBytes(cacheStats.totalSize)}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Max Cache Size:</span>
              <span className="stat-value">{settings.cache.maxSize} images</span>
            </div>
          </div>
          
          <div className="cache-actions">
            <button 
              className="button button-secondary"
              onClick={clearCache}
              disabled={saving || cacheStats.count === 0}
            >
              🗑️ Clear Cache
            </button>
          </div>
        </div>
      </div>

      {/* Rate Limiting */}
      <div className="settings-section">
        <h3>API Usage</h3>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Requests per Minute</label>
            <p className="setting-description">API rate limit (requests/minute)</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="1"
              max="100"
              value={settings.rateLimit.requestsPerMinute}
              onChange={(e) => handleSettingChange('rateLimit', {
                ...settings.rateLimit,
                requestsPerMinute: parseInt(e.target.value) || 1
              })}
              disabled={saving || !settings.enabled}
              className="number-input"
            />
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Daily Limit</label>
            <p className="setting-description">Maximum requests per day</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="1"
              max="10000"
              value={settings.rateLimit.requestsPerDay}
              onChange={(e) => handleSettingChange('rateLimit', {
                ...settings.rateLimit,
                requestsPerDay: parseInt(e.target.value) || 1
              })}
              disabled={saving || !settings.enabled}
              className="number-input"
            />
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="settings-section">
        <h3>Advanced</h3>
        
        <div className="setting-item">
          <div className="setting-info">
            <label className="setting-label">Debug Mode</label>
            <p className="setting-description">Enable debug logging</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.debugMode || false}
                onChange={(e) => handleSettingChange('debugMode', e.target.checked)}
                disabled={saving}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="settings-actions">
        <button 
          className="button button-danger"
          onClick={resetSettings}
          disabled={saving}
        >
          🔄 Reset to Defaults
        </button>
      </div>

      {/* Saving Indicator */}
      {saving && (
        <div className="saving-indicator">
          <div className="saving-spinner"></div>
          <span>Saving settings...</span>
        </div>
      )}
    </div>
  );
};

export default Settings;