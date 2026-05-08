const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting packaging process for PressMote Receiver...');

// 1. Ensure the presentation folder is inside the server folder so pkg can bundle it easily
const sourcePresentation = path.join(__dirname, '../presentation');
const targetPresentation = path.join(__dirname, 'presentation');

if (fs.existsSync(sourcePresentation)) {
    console.log('📂 Moving presentation folder into server directory for packaging...');
    // We rename/move it
    try {
        if (fs.existsSync(targetPresentation)) {
            fs.rmSync(targetPresentation, { recursive: true, force: true });
        }
        fs.cpSync(sourcePresentation, targetPresentation, { recursive: true });
        console.log('✅ Presentation folder copied successfully.');
    } catch (e) {
        console.error('⚠️ Could not copy presentation folder:', e.message);
    }
}

// 2. Install pkg locally if not installed
console.log('📦 Installing "pkg" module to create the .exe (this might take a minute)...');
execSync('npm install -g pkg', { stdio: 'inherit' });

// 3. Build the .exe
console.log('⚙️ Building PressMote-Receiver.exe...');
try {
    execSync('pkg index.js --targets node18-win-x64 --output "PressMote-Receiver.exe" --public', { stdio: 'inherit' });
    console.log('\n🎉 SUCCESS! You can find "PressMote-Receiver.exe" in the server folder!');
    console.log('💡 You can now double click this file anytime to start the server. No terminal needed!');
} catch (e) {
    console.error('❌ Build failed:', e.message);
}
