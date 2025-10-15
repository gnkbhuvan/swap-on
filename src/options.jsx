import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import Settings from './components/Settings/Settings.jsx';
import { SettingsStorage, AnalyticsStorage } from './utils/storage.js';
import { ANALYTICS_EVENTS } from './utils/constants.js';
import './styles/options.css';

const Options = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await SettingsStorage.getSettings();
      setSettings(loadedSettings);
      
      // Track options page visit
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.EXTENSION_TOGGLE, {
        action: 'options_open',
        settings: loadedSettings
      });
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsChange = async (newSettings) => {
    setSettings(newSettings);
    
    // Track settings change
    await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.SETTINGS_CHANGE, {
      source: 'options',
      changes: Object.keys(newSettings)
    });
  };

  if (loading) {
    return (
      <div className="options-loading">
        <div className="loading-spinner"></div>
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="options-container">
      <header className="options-header">
        <div className="header-content">
          <h1 className="options-title">
            <span className="logo">👔</span>
            Virtual Try-On Settings
          </h1>
          <p className="options-subtitle">
            Advanced configuration and management options
          </p>
        </div>
        <nav className="header-nav">
          <a href="popup.html" className="nav-link">
            ← Back to Extension
          </a>
        </nav>
      </header>

      <main className="options-main">
        <div className="options-content">
          <Settings 
            settings={settings}
            onSettingsChange={handleSettingsChange}
            isOptionsPage={true}
          />
        </div>
      </main>

      <footer className="options-footer">
        <div className="footer-content">
          <div className="footer-links">
            <a 
              href="https://github.com/your-repo/virtual-try-on-extension"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              GitHub Repository
            </a>
            <a 
              href="https://support.example.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              Support & Documentation
            </a>
          </div>
          <div className="footer-info">
            <span className="version">Version {chrome.runtime.getManifest().version}</span>
            <span className="copyright">© 2024 Virtual Try-On</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Initialize React app
const container = document.getElementById('options-root');
const root = createRoot(container);
root.render(<Options />);

export default Options;