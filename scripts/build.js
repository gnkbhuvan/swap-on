#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Build script for Virtual Try-On Chrome Extension
 */
class ExtensionBuilder {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.buildDir = path.join(this.projectRoot, 'build');
    this.distDir = path.join(this.projectRoot, 'dist');
  }

  /**
   * Main build process
   */
  async build() {
    console.log('🚀 Starting Virtual Try-On Extension build...\n');

    try {
      // Clean previous builds
      await this.cleanBuild();
      
      // Create build directory
      await this.createBuildDir();
      
      // Run webpack build
      await this.runWebpackBuild();
      
      // Copy additional assets
      await this.copyAssets();
      
      // Generate manifest
      await this.generateManifest();
      
      // Validate build
      await this.validateBuild();
      
      // Create distribution package
      await this.createDistPackage();
      
      console.log('\n✅ Build completed successfully!');
      console.log(`📦 Build output: ${this.buildDir}`);
      console.log(`📦 Distribution package: ${this.distDir}`);
      
    } catch (error) {
      console.error('\n❌ Build failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Clean previous build artifacts
   */
  async cleanBuild() {
    console.log('🧹 Cleaning previous builds...');
    
    const dirsToClean = [this.buildDir, this.distDir];
    
    for (const dir of dirsToClean) {
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
        console.log(`  ✓ Removed ${dir}`);
      }
    }
  }

  /**
   * Create build directory structure
   */
  async createBuildDir() {
    console.log('📁 Creating build directory...');
    
    const dirs = [
      this.buildDir,
      path.join(this.buildDir, 'icons'),
      path.join(this.buildDir, 'images'),
      path.join(this.buildDir, 'fonts')
    ];
    
    for (const dir of dirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    console.log('  ✓ Build directory created');
  }

  /**
   * Run webpack build
   */
  async runWebpackBuild() {
    console.log('🔨 Running webpack build...');
    
    try {
      execSync('npm run build:webpack', {
        stdio: 'inherit',
        cwd: this.projectRoot
      });
      console.log('  ✓ Webpack build completed');
      
      // Inject API key into background-bundled.js
      await this.injectApiKey();
      
    } catch (error) {
      throw new Error('Webpack build failed');
    }
  }

  /**
   * Inject API key into bundled background script
   */
  async injectApiKey() {
    console.log('🔑 Injecting API key...');
    
    // Load .env file
    require('dotenv').config();
    
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not found in environment variables. Please set it in .env file.');
    }
    
    const backgroundPath = path.join(this.buildDir, 'background.js');
    
    if (!fs.existsSync(backgroundPath)) {
      console.warn('  ⚠️  background.js not found, skipping API key injection');
      return;
    }
    
    try {
      let content = fs.readFileSync(backgroundPath, 'utf8');
      
      // Replace placeholder with actual API key
      content = content.replace(/__GEMINI_API_KEY__/g, apiKey);
      
      // Verify replacement was successful
      if (content.includes('__GEMINI_API_KEY__')) {
        throw new Error('Failed to inject API key - placeholder still present');
      }
      
      fs.writeFileSync(backgroundPath, content);
      console.log('  ✓ API key injected successfully');
      
    } catch (error) {
      throw new Error(`Failed to inject API key: ${error.message}`);
    }
  }

  /**
   * Copy additional assets
   */
  async copyAssets() {
    console.log('📋 Copying additional assets...');
    
    const assets = [
      { from: 'public/icons', to: 'icons' },
      { from: 'manifest.json', to: 'manifest.json' }
    ];
    
    for (const asset of assets) {
      const sourcePath = path.join(this.projectRoot, asset.from);
      const targetPath = path.join(this.buildDir, asset.to);
      
      if (fs.existsSync(sourcePath)) {
        if (fs.statSync(sourcePath).isDirectory()) {
          this.copyDirectory(sourcePath, targetPath);
        } else {
          fs.copyFileSync(sourcePath, targetPath);
        }
        console.log(`  ✓ Copied ${asset.from}`);
      } else {
        console.warn(`  ⚠️  Asset not found: ${asset.from}`);
      }
    }
  }

  /**
   * Copy directory recursively
   */
  copyDirectory(source, target) {
    if (!fs.existsSync(target)) {
      fs.mkdirSync(target, { recursive: true });
    }
    
    const files = fs.readdirSync(source);
    
    for (const file of files) {
      const sourcePath = path.join(source, file);
      const targetPath = path.join(target, file);
      
      if (fs.statSync(sourcePath).isDirectory()) {
        this.copyDirectory(sourcePath, targetPath);
      } else {
        fs.copyFileSync(sourcePath, targetPath);
      }
    }
  }

  /**
   * Generate optimized manifest
   */
  async generateManifest() {
    console.log('📄 Generating optimized manifest...');
    
    const manifestPath = path.join(this.buildDir, 'manifest.json');
    const packagePath = path.join(this.projectRoot, 'package.json');
    
    if (!fs.existsSync(manifestPath)) {
      throw new Error('manifest.json not found in build directory');
    }
    
    // Read and update manifest
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Update version from package.json
    manifest.version = packageJson.version;
    
    // Note: build_time and build_environment are not valid manifest keys
    // They have been removed to prevent Chrome warnings
    
    // Write updated manifest
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    
    console.log('  ✓ Manifest generated and optimized');
  }

  /**
   * Validate build output
   */
  async validateBuild() {
    console.log('🔍 Validating build output...');
    
    const requiredFiles = [
      'manifest.json',
      'popup.html',
      'options.html',
      'popup.js',
      'options.js',
      'contentScript.js',
      'background.js'
    ];
    
    const missingFiles = [];
    
    for (const file of requiredFiles) {
      const filePath = path.join(this.buildDir, file);
      if (!fs.existsSync(filePath)) {
        missingFiles.push(file);
      }
    }
    
    if (missingFiles.length > 0) {
      throw new Error(`Missing required files: ${missingFiles.join(', ')}`);
    }
    
    // Validate manifest syntax
    try {
      const manifestPath = path.join(this.buildDir, 'manifest.json');
      JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      throw new Error('Invalid manifest.json syntax');
    }
    
    console.log('  ✓ Build validation passed');
  }

  /**
   * Create distribution package
   */
  async createDistPackage() {
    console.log('📦 Creating distribution package...');
    
    // Create dist directory
    fs.mkdirSync(this.distDir, { recursive: true });
    
    // Create ZIP package
    const zipPath = path.join(this.distDir, `virtual-try-on-extension-v${this.getVersion()}.zip`);
    
    try {
      execSync(`cd "${this.buildDir}" && zip -r "../dist/${path.basename(zipPath)}" .`, {
        stdio: 'inherit'
      });
      console.log(`  ✓ Created ZIP package: ${zipPath}`);
    } catch (error) {
      throw new Error('Failed to create ZIP package');
    }
    
    // Generate build info
    await this.generateBuildInfo();
  }

  /**
   * Get version from package.json
   */
  getVersion() {
    const packagePath = path.join(this.projectRoot, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    return packageJson.version;
  }

  /**
   * Generate build information
   */
  async generateBuildInfo() {
    const buildInfo = {
      version: this.getVersion(),
      buildTime: new Date().toISOString(),
      nodeVersion: process.version,
      platform: process.platform,
      files: this.getBuildFiles(),
      size: this.getBuildSize()
    };
    
    const buildInfoPath = path.join(this.distDir, 'build-info.json');
    fs.writeFileSync(buildInfoPath, JSON.stringify(buildInfo, null, 2));
    
    console.log('  ✓ Build info generated');
  }

  /**
   * Get list of build files
   */
  getBuildFiles() {
    const files = [];
    
    const scanDirectory = (dir, relativePath = '') => {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        const relativeItemPath = path.join(relativePath, item);
        
        if (fs.statSync(itemPath).isDirectory()) {
          scanDirectory(itemPath, relativeItemPath);
        } else {
          files.push(relativeItemPath);
        }
      }
    };
    
    scanDirectory(this.buildDir);
    return files;
  }

  /**
   * Get total build size
   */
  getBuildSize() {
    let totalSize = 0;
    
    const calculateSize = (dir) => {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const itemPath = path.join(dir, item);
        
        if (fs.statSync(itemPath).isDirectory()) {
          calculateSize(itemPath);
        } else {
          totalSize += fs.statSync(itemPath).size;
        }
      }
    };
    
    calculateSize(this.buildDir);
    return totalSize;
  }
}

// Run build if called directly
if (require.main === module) {
  const builder = new ExtensionBuilder();
  builder.build().catch(error => {
    console.error('Build failed:', error);
    process.exit(1);
  });
}

module.exports = ExtensionBuilder;