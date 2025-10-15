import React, { useState, useEffect, useRef } from 'react';
import { PersonaStorage, AnalyticsStorage } from '../../utils/storage.js';
import { ImageUtils, ErrorUtils } from '../../utils/helpers.js';
import { IMAGE_REQUIREMENTS, SUCCESS_MESSAGES, ERROR_MESSAGES } from '../../utils/constants.js';
import './PersonaSetup.css';

const PersonaSetup = ({ onPersonaUpdate }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [existingPersona, setExistingPersona] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadExistingPersona();
  }, []);

  const loadExistingPersona = async () => {
    try {
      const persona = await PersonaStorage.getPersona();
      if (persona) {
        setExistingPersona(persona);
        setPreviewUrl(`data:image/jpeg;base64,${persona.imageBase64}`);
      }
    } catch (error) {
      console.error('Error loading persona:', error);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const validateFile = (file) => {
    const validation = ImageUtils.validateImageFile(file);
    if (!validation.isValid) {
      showMessage('error', validation.errors.join(', '));
      return false;
    }
    return true;
  };

  const validateImageDimensions = async (file) => {
    try {
      const dimensions = await ImageUtils.getImageDimensions(file);
      const validation = ImageUtils.validateImageDimensions(dimensions.width, dimensions.height);
      
      if (!validation.isValid) {
        showMessage('error', validation.errors.join(', '));
        return false;
      }
      
      return true;
    } catch (error) {
      showMessage('error', 'Failed to validate image dimensions');
      return false;
    }
  };

  const processImage = async (file) => {
    try {
      // Validate file
      if (!validateFile(file)) return;
      
      // Validate dimensions
      if (!(await validateImageDimensions(file))) return;

      // Compress image if needed
      let processedFile = file;
      if (file.size > IMAGE_REQUIREMENTS.MAX_FILE_SIZE * 0.8) {
        processedFile = await ImageUtils.compressImage(file);
      }

      // Convert to base64
      const base64Data = await ImageUtils.fileToBase64(processedFile);
      const base64Image = ImageUtils.extractBase64(base64Data);
      
      // Generate hash
      const imageHash = ImageUtils.generateImageHash(base64Image);
      
      // Save persona
      const personaData = {
        imageBase64: base64Image,
        imageHash,
        uploadDate: Date.now(),
        fileName: file.name,
        fileSize: processedFile.size,
        isActive: true
      };

      const success = await PersonaStorage.savePersona(personaData);
      
      if (success) {
        setExistingPersona(personaData);
        showMessage('success', SUCCESS_MESSAGES.PERSONA_SAVED);
        
        // Track analytics
        await AnalyticsStorage.trackEvent('persona_upload', {
          fileSize: processedFile.size,
          imageHash
        });
        
        // Notify parent component
        if (onPersonaUpdate) {
          onPersonaUpdate();
        }
      } else {
        showMessage('error', ERROR_MESSAGES.STORAGE_ERROR);
      }
      
    } catch (error) {
      ErrorUtils.logError(error, { context: 'PersonaSetup.processImage' });
      showMessage('error', ErrorUtils.getUserFriendlyMessage(error));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    
    setSelectedFile(file);
    setIsProcessing(true);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
    };
    reader.readAsDataURL(file);
    
    // Process image
    processImage(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const removePersona = async () => {
    if (confirm('Are you sure you want to remove your persona? You will need to upload a new photo to continue using virtual try-on.')) {
      try {
        const success = await PersonaStorage.removePersona();
        if (success) {
          setExistingPersona(null);
          setPreviewUrl('');
          setSelectedFile(null);
          showMessage('success', 'Persona removed successfully');
          
          if (onPersonaUpdate) {
            onPersonaUpdate();
          }
        } else {
          showMessage('error', ERROR_MESSAGES.STORAGE_ERROR);
        }
      } catch (error) {
        ErrorUtils.logError(error, { context: 'PersonaSetup.removePersona' });
        showMessage('error', ErrorUtils.getUserFriendlyMessage(error));
      }
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="persona-setup">
      <div className="persona-header">
        <h2>👤 Your Virtual Persona</h2>
        <p>Upload a clear photo of yourself to generate virtual try-ons</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message message-${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Image Upload Area */}
      <div className="image-upload-section">
        <div 
          className={`upload-area ${dragActive ? 'drag-active' : ''} ${previewUrl ? 'has-preview' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={openFileDialog}
        >
          {previewUrl ? (
            <div className="image-preview">
              <img src={previewUrl} alt="Persona preview" />
              <div className="preview-overlay">
                <button 
                  className="change-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openFileDialog();
                  }}
                >
                  📷 Change Photo
                </button>
              </div>
            </div>
          ) : (
            <div className="upload-placeholder">
              <div className="upload-icon">📷</div>
              <h3>Upload Your Photo</h3>
              <p>Click to browse or drag and drop</p>
              <button className="upload-button">
                Select Image
              </button>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleInputChange}
            style={{ display: 'none' }}
          />
        </div>

        {/* Processing Overlay */}
        {isProcessing && (
          <div className="processing-overlay">
            <div className="processing-spinner"></div>
            <p>Processing your photo...</p>
          </div>
        )}
      </div>

      {/* Persona Info */}
      {existingPersona && (
        <div className="persona-info">
          <h3>Persona Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Upload Date:</label>
              <span>{new Date(existingPersona.uploadDate).toLocaleDateString()}</span>
            </div>
            <div className="info-item">
              <label>File Size:</label>
              <span>{(existingPersona.fileSize / 1024).toFixed(1)} KB</span>
            </div>
            <div className="info-item">
              <label>Status:</label>
              <span className="status-active">Active</span>
            </div>
          </div>
          
          <div className="persona-actions">
            <button 
              className="button button-secondary"
              onClick={openFileDialog}
            >
              🔄 Update Persona
            </button>
            <button 
              className="button button-danger"
              onClick={removePersona}
            >
              🗑️ Remove Persona
            </button>
          </div>
        </div>
      )}

      {/* Guidelines */}
      <div className="guidelines">
        <h3>📋 Photo Guidelines</h3>
        <div className="guidelines-grid">
          <div className="guideline-item">
            <span className="guideline-icon">✅</span>
            <div>
              <strong>Clear & Well-lit</strong>
              <p>Use a photo with good lighting and clear visibility</p>
            </div>
          </div>
          <div className="guideline-item">
            <span className="guideline-icon">👔</span>
            <div>
              <strong>Full or Upper Body</strong>
              <p>Show your full body or at least upper body clearly</p>
            </div>
          </div>
          <div className="guideline-item">
            <span className="guideline-icon">🎨</span>
            <div>
              <strong>Simple Background</strong>
              <p>Plain backgrounds work best for AI processing</p>
            </div>
          </div>
          <div className="guideline-item">
            <span className="guideline-icon">📏</span>
            <div>
              <strong>High Resolution</strong>
              <p>Minimum {IMAGE_REQUIREMENTS.MIN_WIDTH}x{IMAGE_REQUIREMENTS.MIN_HEIGHT}px recommended</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="tips">
        <h3>💡 Pro Tips</h3>
        <ul>
          <li>Natural poses work better than staged photos</li>
          <li>Avoid busy patterns or complex backgrounds</li>
          <li>Front-facing photos provide the best results</li>
          <li>Recent photos give more accurate try-ons</li>
        </ul>
      </div>
    </div>
  );
};

export default PersonaSetup;