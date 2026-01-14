// generate-icons.js
// Logo'dan tüm gerekli ikonları oluşturur
// Kullanım: node generate-icons.js

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SOURCE = './assets/logo.png';
const ASSETS_DIR = './assets';

// Expo için gerekli boyutlar
const ICONS = [
  { name: 'icon.png', size: 1024 },           // Ana ikon (1024x1024)
  { name: 'adaptive-icon.png', size: 1024 },  // Android adaptive icon (1024x1024)
  { name: 'favicon.png', size: 48 },          // Web favicon (48x48)
  { name: 'splash-icon.png', size: 512 },     // Splash ekranı ikonu (512x512)
  { name: 'motivation.png', size: 400 },      // Motivasyon görseli (400x400)
];

async function generateIcons() {
  // Logo dosyası var mı kontrol et
  if (!fs.existsSync(SOURCE)) {
    console.error('❌ logo.png bulunamadı! Lütfen proje ana dizinine logo.png ekleyin.');
    process.exit(1);
  }

  console.log('🎨 İkonlar oluşturuluyor...\n');

  for (const icon of ICONS) {
    const outputPath = path.join(ASSETS_DIR, icon.name);
    
    try {
      await sharp(SOURCE)
        .resize(icon.size, icon.size, {
          fit: 'contain',
          background: { r: 10, g: 10, b: 10, alpha: 1 } // #0a0a0a - dark background
        })
        .png()
        .toFile(outputPath);
      
      console.log(`✅ ${icon.name} (${icon.size}x${icon.size})`);
    } catch (err) {
      console.error(`❌ ${icon.name} oluşturulamadı:`, err.message);
    }
  }

  console.log('\n🎉 Tamamlandı! assets klasörünü kontrol et.');
}

generateIcons();
