# Project Structure & Dependencies

## Complete Directory Structure

```
virtual-try-on-extension/
├── public/
│   ├── popup.html
│   ├── options.html
│   ├── icons/
│   │   ├── icon16.png
│   │   ├── icon48.png
│   │   └── icon128.png
│   └── images/
│       ├── logo.svg
│       └── placeholder.png
├── src/
│   ├── components/
│   │   ├── Popup/
│   │   │   ├── Popup.jsx
│   │   │   ├── Popup.css
│   │   │   └── index.js
│   │   ├── PersonaSetup/
│   │   │   ├── PersonaSetup.jsx
│   │   │   ├── PersonaSetup.css
│   │   │   └── index.js
│   │   ├── Settings/
│   │   │   ├── Settings.jsx
│   │   │   ├── Settings.css
│   │   │   └── index.js
│   │   ├── UsageStats/
│   │   │   ├── UsageStats.jsx
│   │   │   ├── UsageStats.css
│   │   │   └── index.js
│   │   └── common/
│   │       ├── Button/
│   │       ├── Input/
│   │       ├── Modal/
│   │       └── Loading/
│   ├── content/
│   │   ├── contentScript.js
│   │   ├── contentStyles.css
│   │   ├── imageDetector.js
│   │   ├── domManipulator.js
│   │   ├── viewportObserver.js
│   │   └── index.js
│   ├── background/
│   │   ├── background.js
│   │   ├── geminiAPI.js
│   │   ├── cacheManager.js
│   │   ├── rateLimiter.js
│   │   ├── errorHandler.js
│   │   └── index.js
│   ├── utils/
│   │   ├── storage.js
│   │   ├── constants.js
│   │   ├── helpers.js
│   │   ├── imageUtils.js
│   │   ├── validation.js
│   │   └── analytics.js
│   ├── hooks/
│   │   ├── useStorage.js
│   │   ├── useDebounce.js
│   │   └── useViewport.js
│   ├── styles/
│   │   ├── globals.css
│   │   ├── variables.css
│   │   └── animations.css
│   ├── popup.jsx
│   ├── options.jsx
│   └── App.js
├── tests/
│   ├── __mocks__/
│   ├── components/
│   ├── content/
│   ├── background/
│   └── utils/
├── docs/
│   ├── user-guide.md
│   ├── developer-guide.md
│   ├── api-reference.md
│   └── troubleshooting.md
├── scripts/
│   ├── build.js
│   ├── dev.js
│   └── test.js
├── .env.example
├── .gitignore
├── README.md
├── package.json
├── webpack.config.js
├── babel.config.js
└── manifest.json
```

## Package.json Configuration

```json
{
  "name": "virtual-try-on-extension",
  "version": "1.0.0",
  "description": "AI-powered virtual clothing try-on Chrome extension",
  "main": "src/background/background.js",
  "scripts": {
    "dev": "webpack --mode development --watch",
    "build": "webpack --mode production",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/**/*.{js,jsx}",
    "lint:fix": "eslint src/**/*.{js,jsx} --fix",
    "clean": "rimraf build",
    "package": "npm run clean && npm run build && zip -r build.zip build/",
    "start": "webpack-dev-server --mode development --open"
  },
  "keywords": [
    "chrome-extension",
    "virtual-try-on",
    "ai",
    "fashion",
    "ecommerce",
    "gemini"
  ],
  "author": "Your Name",
  "license": "MIT",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "prop-types": "^15.8.1"
  },
  "devDependencies": {
    "@babel/core": "^7.22.0",
    "@babel/preset-env": "^7.22.0",
    "@babel/preset-react": "^7.22.0",
    "@testing-library/jest-dom": "^5.16.5",
    "@testing-library/react": "^13.4.0",
    "@testing-library/user-event": "^14.4.3",
    "babel-loader": "^9.1.0",
    "copy-webpack-plugin": "^11.0.0",
    "css-loader": "^6.8.0",
    "eslint": "^8.42.0",
    "eslint-plugin-react": "^7.32.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "html-webpack-plugin": "^5.5.0",
    "jest": "^29.5.0",
    "jest-environment-jsdom": "^29.5.0",
    "rimraf": "^5.0.0",
    "style-loader": "^3.3.0",
    "webpack": "^5.88.0",
    "webpack-cli": "^5.1.0",
    "webpack-dev-server": "^4.15.0"
  },
  "browserslist": {
    "production": [
      ">0.2%",
      "not dead",
      "not op_mini all"
    ],
    "development": [
      "last 1 chrome version",
      "last 1 firefox version",
      "last 1 safari version"
    ]
  }
}
```

## Babel Configuration

```javascript
// babel.config.js
module.exports = {
  presets: [
    ['@babel/preset-env', {
      targets: {
        chrome: '88'
      }
    }],
    '@babel/preset-react'
  ],
  plugins: [
    '@babel/plugin-proposal-class-properties'
  ]
};
```

## ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  env: {
    browser: true,
    es2021: true,
    webextensions: true,
    jest: true
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended'
  ],
  parserOptions: {
    ecmaFeatures: {
      jsx: true
    },
    ecmaVersion: 12,
    sourceType: 'module'
  },
  plugins: [
    'react',
    'react-hooks'
  ],
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'warn',
    'no-console': 'warn',
    'no-unused-vars': 'warn'
  },
  settings: {
    react: {
      version: 'detect'
    }
  }
};
```

## Jest Configuration

```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  moduleNameMapping: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy'
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/index.js',
    '!src/**/*.stories.{js,jsx}'
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  }
};
```

## Environment Variables

```bash
# .env.example
GEMINI_API_KEY=your_gemini_api_key_here
EXTENSION_VERSION=1.0.0
DEBUG_MODE=false
ANALYTICS_ENABLED=true
CACHE_SIZE_LIMIT=50
RATE_LIMIT_PER_MINUTE=60
```

## Git Ignore Configuration

```gitignore
# .gitignore
# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Build outputs
build/
dist/
*.zip

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE files
.vscode/
.idea/
*.swp
*.swo

# OS files
.DS_Store
Thumbs.db

# Logs
logs
*.log

# Coverage reports
coverage/

# Temporary files
tmp/
temp/
```

## Chrome Extension Icons

### Icon Requirements
- 16x16px: Favicon
- 48x48px: Extension management page
- 128x128px: Chrome Web Store

### Design Guidelines
- Use transparent background
- Simple, recognizable design
- Works well at different sizes
- Represents virtual try-on concept

## HTML Templates

### Popup HTML Template
```html
<!-- public/popup.html -->
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Virtual Try-On</title>
    <link rel="stylesheet" href="popup.css">
</head>
<body>
    <div id="popup-root"></div>
    <script src="popup.js"></script>
</body>
</html>
```

### Options HTML Template
```html
<!-- public/options.html -->
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Virtual Try-On Settings</title>
    <link rel="stylesheet" href="options.css">
</head>
<body>
    <div id="options-root"></div>
    <script src="options.js"></script>
</body>
</html>
```

## Development Workflow

### 1. Development Setup
```bash
# Clone repository
git clone <repository-url>
cd virtual-try-on-extension

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

### 2. Loading Extension in Chrome
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `build` directory
5. Test the extension on target websites

### 3. Building for Production
```bash
# Build extension
npm run build

# Package for distribution
npm run package
```

### 4. Testing
```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Check code quality
npm run lint
```

## Deployment Checklist

### Pre-Release
- [ ] All tests passing
- [ ] Code review completed
- [ ] Documentation updated
- [ ] Performance benchmarks met
- [ ] Security review completed

### Release
- [ ] Version number updated
- [ ] Changelog updated
- [ ] Build artifacts created
- [ ] Extension packaged
- [ ] Chrome Web Store submission prepared

### Post-Release
- [ ] Monitor performance
- [ ] Collect user feedback
- [ ] Track analytics
- [ ] Plan next iteration

This comprehensive project structure provides a solid foundation for developing the virtual try-on Chrome extension with React, following best practices for maintainability, scalability, and code quality.