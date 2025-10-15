#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Generate placeholder icons for the extension
 */
function generateIcons() {
  const iconsDir = path.join(__dirname, '..', 'public', 'icons');
  
  // Ensure icons directory exists
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }
  
  // Simple SVG icon template
  const svgTemplate = `<svg xmlns="http://www.w3.org/2000/svg" width="SIZE" height="SIZE" viewBox="0 0 SIZE SIZE">
  <rect width="SIZE" height="SIZE" fill="#4285f4"/>
  <text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="white" font-family="Arial" font-size="FONTSIZE">VT</text>
</svg>`;
  
  // Generate different sizes
  const sizes = [
    { size: 16, fontsize: 8 },
    { size: 48, fontsize: 20 },
    { size: 128, fontsize: 48 }
  ];
  
  sizes.forEach(({ size, fontsize }) => {
    const svg = svgTemplate
      .replace(/SIZE/g, size)
      .replace(/FONTSIZE/g, fontsize);
    
    const filename = `icon${size}.svg`;
    const filepath = path.join(iconsDir, filename);
    
    fs.writeFileSync(filepath, svg);
    console.log(`Created ${filename}`);
  });
  
  console.log('\n✅ Placeholder SVG icons created successfully!');
  console.log('Note: Chrome extensions can use SVG icons directly in Manifest V3.');
}

// Run if called directly
if (require.main === module) {
  generateIcons();
}

module.exports = { generateIcons };