// Electron Main Process
const { app, BrowserWindow } = require('electron');
const path = require('path');

// Enable WebGPU flags BEFORE app is ready
app.commandLine.appendSwitch('enable-unsafe-webgpu');
app.commandLine.appendSwitch('enable-features', 'Vulkan');

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        },
        backgroundColor: '#0f0f1a',
        show: false
    });

    // Show window when ready to prevent white flash
    win.once('ready-to-show', () => {
        win.show();
    });

    // Load the app
    win.loadFile('index.html');

    // Open DevTools in development
    if (process.argv.includes('--dev')) {
        win.webContents.openDevTools();
    }
}

// Create window when Electron is ready
app.whenReady().then(createWindow);

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// On macOS, re-create window when dock icon is clicked
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
