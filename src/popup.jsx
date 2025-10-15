import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import PersonaSetup from './components/PersonaSetup/PersonaSetup.jsx';
import Settings from './components/Settings/Settings.jsx';
import UsageStats from './components/UsageStats/UsageStats.jsx';
import { PersonaStorage, SettingsStorage, AnalyticsStorage } from './utils/storage.js';
import { ANALYTICS_EVENTS } from './utils/constants.js';
import './styles/popup.css';

const Popup = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [personaExists, setPersonaExists] = useState(false);
  const [extensionEnabled, setExtensionEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializePopup();
  }, []);

  const initializePopup = async () => {
    try {
      // Check if persona exists
      const hasPersona = await PersonaStorage.hasValidPersona();
      setPersonaExists(hasPersona);

      // Get extension settings
      const settings = await SettingsStorage.getSettings();
      setExtensionEnabled(settings.enabled);

      // Track popup open event
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.EXTENSION_TOGGLE, {
        action: 'popup_open',
        hasPersona,
        enabled: settings.enabled
      });
    } catch (error) {
      console.error('Error initializing popup:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    AnalyticsStorage.trackEvent('tab_change', { tab });
  };

  const toggleExtension = async () => {
    const newEnabled = !extensionEnabled;
    setExtensionEnabled(newEnabled);
    
    try {
      await SettingsStorage.updateSetting('enabled', newEnabled);
      await AnalyticsStorage.trackEvent(ANALYTICS_EVENTS.EXTENSION_TOGGLE, {
        action: 'toggle',
        enabled: newEnabled
      });
    } catch (error) {
      console.error('Error toggling extension:', error);
      // Revert on error
      setExtensionEnabled(!newEnabled);
    }
  };

  if (loading) {
    return (
      <div className="popup-loading">
        <div className="loading-spinner"></div>
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <div className="popup-container">
      <header className="popup-header">
        <div className="header-content">
          <h1 className="popup-title">
            <span className="logo">👔</span>
            Virtual Try-On
          </h1>
          <div className="header-controls">
            <button
              className={`toggle-switch ${extensionEnabled ? 'enabled' : 'disabled'}`}
              onClick={toggleExtension}
              title={extensionEnabled ? 'Disable extension' : 'Enable extension'}
            >
              <span className="toggle-slider"></span>
            </button>
          </div>
        </div>
        <div className="status-indicator">
          <span className={`status ${extensionEnabled ? 'active' : 'inactive'}`}>
            {extensionEnabled ? 'Active' : 'Inactive'}
          </span>
        </div>
      </header>
      
      <nav className="popup-nav">
        <button
          className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => handleTabChange('home')}
        >
          <span className="nav-icon">🏠</span>
          <span className="nav-label">Home</span>
        </button>
        <button
          className={`nav-tab ${activeTab === 'persona' ? 'active' : ''}`}
          onClick={() => handleTabChange('persona')}
        >
          <span className="nav-icon">👤</span>
          <span className="nav-label">Persona</span>
          {!personaExists && <span className="nav-badge">!</span>}
        </button>
        <button
          className={`nav-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => handleTabChange('settings')}
        >
          <span className="nav-icon">⚙️</span>
          <span className="nav-label">Settings</span>
        </button>
      </nav>
      
      <main className="popup-content">
        {activeTab === 'home' && (
          <UsageStats 
            personaExists={personaExists}
            extensionEnabled={extensionEnabled}
          />
        )}
        {activeTab === 'persona' && (
          <PersonaSetup 
            onPersonaUpdate={() => setPersonaExists(true)}
          />
        )}
        {activeTab === 'settings' && (
          <Settings 
            extensionEnabled={extensionEnabled}
            onSettingsChange={(settings) => setExtensionEnabled(settings.enabled)}
          />
        )}
      </main>
      
      <footer className="popup-footer">
        <div className="footer-links">
          <a 
            href="#" 
            onClick={(e) => {
              e.preventDefault();
              chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
            }}
          >
            Advanced Settings
          </a>
        </div>
        <div className="footer-info">
          <span className="version">v1.0.0</span>
        </div>
      </footer>
    </div>
  );
};

// Initialize React app
const container = document.getElementById('popup-root');
const root = createRoot(container);
root.render(<Popup />);

export default Popup;