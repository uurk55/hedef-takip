// get-sha1.js - Debug keystore'dan SHA-1 parmak izini al
const fs = require('fs');
const crypto = require('crypto');
const forge = require('node-forge');

const KEYSTORE_PATH = './android/app/debug.keystore';
const KEYSTORE_PASSWORD = 'android';
const KEY_ALIAS = 'androiddebugkey';

try {
  // Keystore dosyasını oku
  const keystoreBuffer = fs.readFileSync(KEYSTORE_PATH);
  
  // PKCS12 olarak parse et (JKS formatı için farklı yaklaşım gerekiyor)
  // Debug keystore genellikle JKS formatında, onu binary olarak okuyup SHA-1 hesaplayacağız
  
  // Alternatif: Keystore'u ASN1 olarak parse etmeye çalış
  const p12Asn1 = forge.asn1.fromDer(keystoreBuffer.toString('binary'));
  const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, KEYSTORE_PASSWORD);
  
  // Sertifikayı bul
  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag });
  const cert = certBags[forge.pki.oids.certBag][0].cert;
  
  // Sertifikayı DER formatına çevir
  const certDer = forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes();
  
  // SHA-1 hash hesapla
  const md = forge.md.sha1.create();
  md.update(certDer);
  const sha1 = md.digest().toHex().toUpperCase();
  
  // Formatla (XX:XX:XX:XX şeklinde)
  const formatted = sha1.match(/.{2}/g).join(':');
  
  console.log('\n========================================');
  console.log('DEBUG KEYSTORE SHA-1 PARMAK İZİ');
  console.log('========================================');
  console.log('\nSHA-1:', formatted);
  console.log('\n========================================');
  console.log('Bu kodu Google Cloud Console\'a yapıştır!');
  console.log('========================================\n');
  
} catch (error) {
  // JKS formatı için alternatif yöntem
  console.log('\nKeystore JKS formatında, alternatif yöntem deneniyor...\n');
  
  try {
    const keystoreBuffer = fs.readFileSync(KEYSTORE_PATH);
    
    // JKS magic number kontrolü
    const magic = keystoreBuffer.slice(0, 4).toString('hex');
    if (magic === 'feedfeed') {
      console.log('JKS formatı tespit edildi.');
      console.log('\nNe yazık ki JKS formatını doğrudan Node.js ile okumak zor.');
      console.log('\nAlternatif çözüm için aşağıdaki komutu dene:\n');
      console.log('----------------------------------------');
      console.log('PowerShell\'de Java\'nın keytool\'unu bul ve çalıştır:');
      console.log('');
      console.log('$env:JAVA_HOME\\bin\\keytool -list -v -keystore android\\app\\debug.keystore -alias androiddebugkey -storepass android');
      console.log('');
      console.log('VEYA Android Studio\'nun keytool\'unu kullan:');
      console.log('');
      console.log('& "C:\\Program Files\\Android\\Android Studio\\jbr\\bin\\keytool" -list -v -keystore android\\app\\debug.keystore -alias androiddebugkey -storepass android');
      console.log('----------------------------------------');
      
      // Expo Go için varsayılan SHA-1
      console.log('\n\nEXPO GO KULLANIYORSAN BU SHA-1\'İ KULLAN:');
      console.log('========================================');
      console.log('SHA-1: 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25');
      console.log('========================================\n');
    }
  } catch (e) {
    console.error('Hata:', e.message);
  }
}
