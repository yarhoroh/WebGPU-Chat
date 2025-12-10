// Preload script for Electron
// Runs in renderer process but has access to Node.js APIs
const { contextBridge } = require('electron');

// Expose limited APIs to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    // Platform info
    platform: process.platform,
    isElectron: true,

    // App info
    versions: {
        node: process.versions.node,
        chrome: process.versions.chrome,
        electron: process.versions.electron
    }
});

// Log that preload script loaded successfully
console.log('Preload script loaded. Electron version:', process.versions.electron);
