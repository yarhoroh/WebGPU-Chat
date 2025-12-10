# WebGPU Chat

Run AI models locally in your browser with GPU acceleration. No server required.

![WebGPU](https://img.shields.io/badge/WebGPU-Accelerated-00d9ff)
![Electron](https://img.shields.io/badge/Electron-33+-47848F)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **100% Local** - All AI processing happens on your device
- **GPU Accelerated** - Uses WebGPU for fast inference
- **Multiple Models** - Pre-configured chat models to choose from
- **Conversation Memory** - Models remember context within a chat session
- **Auto-caching** - Models are cached locally after first download

## Available Models

| Model | Size | Best For |
|-------|------|----------|
| TinyLlama 1.1B | ~600MB | Casual conversation, quick responses |
| Phi-3 Mini 4K | ~2GB | Complex reasoning, coding, math |

## Requirements

- **Browser**: Chrome 113+ or Edge 113+ (WebGPU support required)
- **GPU**: Any modern GPU with Vulkan support
- **RAM**: 4GB+ recommended (depends on model size)

## Quick Start (Browser)

1. Open `index.html` in Chrome or Edge
2. Select a model from the dropdown
3. Click "Load Model" (first load downloads the model)
4. Start chatting!

## Run as Desktop App (Electron)

```bash
# Install dependencies
npm install

# Run the app
npm start
```

## Build Executable

```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

Built files will be in the `dist/` folder.

## Generation Settings

Expand "Generation Settings" to customize:

- **Temperature** (0.1-1.5) - Higher = more creative, lower = more focused
- **Max Tokens** (64-1024) - Maximum response length
- **Top-P** (0.1-1.0) - Nucleus sampling threshold

## How It Works

This app uses [Transformers.js](https://huggingface.co/docs/transformers.js) to run Hugging Face models directly in the browser. WebGPU provides hardware acceleration for fast inference.

Models are quantized to 4-bit (q4) for smaller size and faster loading while maintaining good quality.

## Troubleshooting

**"WebGPU not available"**
- Use Chrome 113+ or Edge 113+
- Make sure hardware acceleration is enabled in browser settings
- Update your GPU drivers

**Model loading fails**
- Try TinyLlama first (smaller and faster)
- Check your internet connection (models download from Hugging Face)
- Click "Clear Cache" and try again

**Slow responses**
- TinyLlama is faster than Phi-3
- Reduce "Max Tokens" in settings
- Close other GPU-intensive applications

## Tech Stack

- [Transformers.js](https://huggingface.co/docs/transformers.js) - ML models in browser
- [WebGPU](https://www.w3.org/TR/webgpu/) - GPU acceleration API
- [Electron](https://www.electronjs.org/) - Desktop app wrapper

## License

MIT
