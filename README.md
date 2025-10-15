# Virtual Try-On Chrome Extension

An AI-powered Chrome extension that enables users to virtually try on clothing items from e-commerce websites by generating personalized images using Google's Gemini 2.5 Flash Image model.

## 🚀 Project Overview

### Problem Statement
Online shoppers struggle to visualize how clothing items will look on them when browsing e-commerce sites, leading to uncertainty in purchase decisions and higher return rates.

### Solution
A Chrome extension that intercepts clothing images on Shopify-based stores and replaces them with AI-generated images showing the user wearing those clothes, using their pre-configured persona and Google's Gemini 2.5 Flash image generation model.

### Key Features
- **Persona Setup**: Upload and configure your personal image for virtual try-ons
- **Automatic Detection**: Identifies clothing items on supported e-commerce sites
- **AI-Powered Generation**: Uses Gemini 2.5 Flash for realistic image generation
- **Smart Caching**: Locally caches generated images for performance
- **Seamless Integration**: Works directly in the browser without disrupting shopping experience

## 📋 Architecture Documents

This project includes comprehensive architectural documentation:

1. **[Architecture Plan](./architecture-plan.md)** - Detailed technical architecture and system design
2. **[System Architecture](./system-architecture.md)** - Visual diagrams and data flow
3. **[Technical Specifications](./technical-specifications.md)** - Implementation details and code examples
4. **[Development Roadmap](./development-roadmap.md)** - Phased implementation plan with milestones
5. **[Project Structure](./project-structure.md)** - Complete directory structure and dependencies

## 🏗️ Technical Architecture

### Frontend Components
- **React-based UI** for popup, options, and settings
- **Content Scripts** for DOM manipulation and image detection
- **Background Service Worker** for API calls and caching
- **Chrome Storage API** for local data persistence

### Backend Integration
- **Direct API calls** to Google Gemini 2.5 Flash Image model
- **Base64 image encoding** for persona and clothing images
- **Rate limiting** and quota management
- **Error handling** and retry logic

### Image Processing Pipeline
1. Content script scans page for product images
2. Classify images to identify clothing items
3. Extract image URLs and metadata
4. Send to background script for processing
5. Generate try-on images using Gemini API
6. Cache results locally
7. Replace/overlay original images

## 🛠️ Technology Stack

### Frontend
- **React 18** - Component-based UI framework
- **Webpack 5** - Module bundler and build tool
- **Babel** - JavaScript transpilation
- **CSS3** - Styling with animations and transitions

### Chrome Extension
- **Manifest V3** - Latest Chrome extension standards
- **Content Scripts** - DOM manipulation and injection
- **Background Service Worker** - API calls and background processing
- **Chrome Storage API** - Local data persistence

### AI/ML Integration
- **Google Gemini 2.5 Flash Image** - Image generation model
- **REST API** - Direct integration with Google AI services
- **Base64 encoding** - Image data transmission

### Development Tools
- **ESLint** - Code quality and linting
- **Jest** - Unit testing framework
- **Chrome DevTools** - Extension debugging

## 📦 Installation & Setup

### Prerequisites
- Node.js 16+ and npm
- Google Chrome browser
- Google Gemini API key

### Development Setup
```bash
# Clone the repository
git clone <repository-url>
cd virtual-try-on-extension

# Install dependencies
npm install

# Configure API key
# Copy the example environment file
cp .env.example .env

# Edit .env and add your Gemini API key
# GEMINI_API_KEY=your_actual_api_key_here

# Build the extension
npm run build

# Or start development server with watch mode
npm run dev
```

### Loading Extension in Chrome
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `build` directory
5. Test the extension on target Shopify stores

## 🎯 Supported Platforms

### Primary Focus
- **Shopify-based stores** with consistent image structures
- Common selectors: `.product-single__photo`, `.product__media img`, `[data-product-image]`

### Target Sites
- Major fashion retailers on Shopify
- Custom Shopify stores with standard product galleries
- Stores with clear product image hierarchies

## 🔧 Configuration

### Persona Setup
1. Click the extension icon in Chrome toolbar
2. Navigate to "Persona" tab
3. Upload a clear, well-lit photo of yourself
4. Follow the photo guidelines for best results

### Settings
- Enable/disable extension on specific sites
- Configure cache settings
- Set image quality preferences
- Manage API usage limits

## 📊 Performance Metrics

### Target Benchmarks
- **Image generation success rate**: >95%
- **Average generation time**: <5 seconds
- **Cache hit rate**: >70%
- **Extension load time**: <200ms

### Optimization Strategies
- Lazy loading for viewport images
- LRU cache eviction policy
- Request deduplication
- Progressive image loading

## 🔒 Security & Privacy

### Data Protection
- Persona images stored locally only
- No third-party data sharing
- Secure API key storage
- Content Security Policy compliance

### Permissions
- Minimal required permissions
- Host permissions for target sites
- Active tab access for content script injection

## 🚀 Development Phases

### Phase 1: Foundation (Weeks 1-2)
- Project setup and basic UI
- Persona storage system
- Chrome extension infrastructure

### Phase 2: Core Features (Weeks 3-4)
- Image detection and API integration
- Basic image generation pipeline
- Simple caching mechanism

### Phase 3: Optimization (Weeks 5-6)
- Performance improvements
- Advanced caching strategies
- Enhanced user experience

### Phase 4: Polish & Launch (Weeks 7-8)
- Analytics and monitoring
- Documentation and testing
- Deployment preparation

## 📈 Future Enhancements

### Phase 2 Features
- Support for additional e-commerce platforms
- Multiple persona profiles
- AR integration for real-time preview
- Social sharing capabilities

### Phase 3 Features
- Mobile browser support
- Advanced image customization
- Style recommendations
- Size prediction algorithms

## 🤝 Contributing

### Development Guidelines
- Follow ESLint configuration
- Write unit tests for new features
- Update documentation for API changes
- Use semantic versioning for releases

### Code Review Process
- Create feature branches from main
- Submit pull requests for review
- Ensure all tests pass
- Update documentation as needed

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

### Documentation
- [User Guide](./docs/user-guide.md)
- [Developer Documentation](./docs/developer-guide.md)
- [API Reference](./docs/api-reference.md)
- [Troubleshooting](./docs/troubleshooting.md)

### Contact
- Create an issue for bug reports
- Start a discussion for feature requests
- Check existing documentation before asking questions

## 🙏 Acknowledgments

- Google AI for the Gemini 2.5 Flash Image model
- Shopify for consistent e-commerce platform structure
- Chrome Extension documentation and community
- React and open-source contributors

---

**Note**: This is an architectural planning document. The actual implementation will follow the detailed specifications and roadmap outlined in the accompanying documents.