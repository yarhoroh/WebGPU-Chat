// AI Model Playground - WebGPU Only
// Chat models with GPU acceleration

import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2';

// --- Configuration ---
env.allowRemoteModels = true;
env.useBrowserCache = true;

// --- WebGPU Chat Models Only ---
const MODELS = {
    'Xenova/TinyLlama-1.1B-Chat-v1.0': {
        name: 'TinyLlama 1.1B',
        size: '~600MB',
        description: 'Compact Llama model. Fast inference.',
        useCase: 'Casual conversation, quick responses'
    },
    'Xenova/Phi-3-mini-4k-instruct': {
        name: 'Phi-3 Mini 4K',
        size: '~2GB',
        description: 'Microsoft Phi-3. Best for complex reasoning, coding, math.',
        useCase: 'Complex conversations, code generation, reasoning tasks'
    }
};

// --- State ---
let currentModel = null;
let currentPipeline = null;
let isLoading = false;
let webGPUSupported = false;

// Chat history for context
let chatHistory = [
    { role: 'system', content: 'You are a helpful AI assistant.' }
];

// LocalStorage key for cached model info
const CACHE_KEY = 'webgpu-chat-last-model';

// --- DOM Elements ---
const elements = {
    gpuIndicator: document.getElementById('gpu-indicator'),
    gpuStatusText: document.getElementById('gpu-status-text'),
    modelSelect: document.getElementById('model-select'),
    modelInfo: document.getElementById('model-info'),
    loadModelBtn: document.getElementById('load-model-btn'),
    clearCacheBtn: document.getElementById('clear-cache-btn'),
    clearChatBtn: document.getElementById('clear-chat-btn'),
    progressContainer: document.getElementById('progress-container'),
    progressBar: document.getElementById('progress-bar'),
    progressText: document.getElementById('progress-text'),
    settingTemperature: document.getElementById('setting-temperature'),
    settingMaxTokens: document.getElementById('setting-max-tokens'),
    settingTopP: document.getElementById('setting-top-p'),
    chatHistoryEl: document.getElementById('chat-history'),
    chatInput: document.getElementById('chat-input'),
    chatSendBtn: document.getElementById('chat-send-btn')
};

// --- Utility Functions ---

async function checkWebGPU() {
    if (!navigator.gpu) {
        elements.gpuIndicator.classList.add('not-supported');
        elements.gpuStatusText.textContent = 'WebGPU not available';
        webGPUSupported = false;
        showError('WebGPU is required but not available in your browser. Try Chrome 113+ or Edge 113+.');
        return;
    }

    try {
        const adapter = await navigator.gpu.requestAdapter();
        if (adapter) {
            const device = await adapter.requestDevice();
            if (device) {
                elements.gpuIndicator.classList.add('supported');
                elements.gpuStatusText.textContent = 'WebGPU ready';
                webGPUSupported = true;
                return;
            }
        }
    } catch (e) {
        console.warn('WebGPU check failed:', e);
    }

    elements.gpuIndicator.classList.add('not-supported');
    elements.gpuStatusText.textContent = 'WebGPU unavailable';
    webGPUSupported = false;
    showError('WebGPU initialization failed. GPU acceleration not available.');
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `⚠️ ${message}`;
    errorDiv.style.cssText = 'background:#ff4444; color:white; padding:1rem; border-radius:8px; margin:1rem 0; text-align:center;';
    document.querySelector('.model-selection').prepend(errorDiv);
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Track progress across multiple files
const downloadProgress = {
    files: {},
    reset() {
        this.files = {};
    },
    update(filename, loaded, total) {
        this.files[filename] = { loaded, total };
    },
    getTotal() {
        let totalLoaded = 0;
        let totalSize = 0;
        for (const file of Object.values(this.files)) {
            totalLoaded += file.loaded || 0;
            totalSize += file.total || 0;
        }
        return { loaded: totalLoaded, total: totalSize };
    }
};

function updateProgress(progress) {
    elements.progressContainer.classList.add('visible');

    if (progress.status === 'initiate') {
        const filename = progress.file || progress.name || 'model';
        elements.progressText.textContent = `Loading: ${filename}...`;
        downloadProgress.update(filename, 0, 0);
    } else if (progress.status === 'download' || progress.status === 'progress') {
        const filename = progress.file || progress.name || 'file';

        if (progress.loaded && progress.total) {
            downloadProgress.update(filename, progress.loaded, progress.total);
        }

        const totals = downloadProgress.getTotal();

        if (totals.total > 0) {
            const percent = Math.round((totals.loaded / totals.total) * 100);
            elements.progressBar.style.width = `${percent}%`;
            elements.progressText.textContent = `Downloading: ${formatBytes(totals.loaded)} / ${formatBytes(totals.total)} (${percent}%)`;
        } else if (progress.progress) {
            const percent = Math.round(progress.progress);
            elements.progressBar.style.width = `${percent}%`;
            elements.progressText.textContent = `Loading ${filename}: ${percent}%`;
        }
    } else if (progress.status === 'done') {
        const filename = progress.file || progress.name || 'file';
        const fileInfo = downloadProgress.files[filename];
        if (fileInfo && fileInfo.total) {
            downloadProgress.update(filename, fileInfo.total, fileInfo.total);
        }

        const totals = downloadProgress.getTotal();
        if (totals.total > 0) {
            const percent = Math.round((totals.loaded / totals.total) * 100);
            elements.progressBar.style.width = `${percent}%`;
            elements.progressText.textContent = `Downloaded: ${formatBytes(totals.loaded)} / ${formatBytes(totals.total)} (${percent}%)`;
        }
    } else if (progress.status === 'ready') {
        elements.progressBar.style.width = '100%';
        elements.progressText.textContent = 'Model ready!';
        setTimeout(() => {
            elements.progressContainer.classList.remove('visible');
        }, 1000);
    }
}

function populateModelSelect() {
    elements.modelSelect.innerHTML = '';

    Object.entries(MODELS).forEach(([id, model]) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = `${model.name} (${model.size})`;
        elements.modelSelect.appendChild(option);
    });

    updateModelInfo();
}

function updateModelInfo() {
    const modelId = elements.modelSelect.value;
    const model = MODELS[modelId];

    if (!model) return;

    elements.modelInfo.querySelector('.name').textContent = model.name;
    elements.modelInfo.querySelector('.description').innerHTML = `
        <strong>Best for:</strong> ${model.useCase}<br>
        <span style="color:#888;">${model.description}</span>
    `;
    elements.modelInfo.querySelector('.meta').innerHTML = `
        <span>Size: ${model.size}</span>
        <span>WebGPU + q4 quantization</span>
    `;

    // Check if this model is already loaded
    if (currentModel === modelId && currentPipeline) {
        elements.loadModelBtn.innerHTML = 'Model Loaded ✓';
        elements.loadModelBtn.disabled = true;
        elements.chatInput.disabled = false;
        elements.chatSendBtn.disabled = false;
    } else {
        elements.loadModelBtn.innerHTML = 'Load Model';
        elements.loadModelBtn.disabled = !webGPUSupported;
        // Disable chat if different model selected
        if (currentModel !== modelId) {
            elements.chatInput.disabled = true;
            elements.chatSendBtn.disabled = true;
        }
    }
}

function addChatMessage(role, content) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}`;

    const labelDiv = document.createElement('div');
    labelDiv.className = 'message-label';
    labelDiv.textContent = role === 'user' ? 'You' : 'AI';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;

    msgDiv.appendChild(labelDiv);
    msgDiv.appendChild(contentDiv);
    elements.chatHistoryEl.appendChild(msgDiv);
    elements.chatHistoryEl.scrollTop = elements.chatHistoryEl.scrollHeight;

    return contentDiv;
}

// --- Core Functions ---

async function loadModel() {
    if (!webGPUSupported) {
        alert('WebGPU is required but not available.');
        return;
    }

    const modelId = elements.modelSelect.value;
    const model = MODELS[modelId];

    if (!model) return;

    isLoading = true;
    elements.loadModelBtn.disabled = true;
    elements.loadModelBtn.innerHTML = '<span class="spinner"></span>Loading...';
    elements.progressBar.style.width = '0%';
    elements.chatInput.disabled = true;
    elements.chatSendBtn.disabled = true;

    downloadProgress.reset();

    try {
        console.log('Loading model with WebGPU:', modelId);

        currentPipeline = await pipeline('text-generation', modelId, {
            progress_callback: updateProgress,
            device: 'webgpu',
            dtype: 'q4'
        });

        currentModel = modelId;

        // Save to localStorage for auto-load on next visit
        localStorage.setItem(CACHE_KEY, modelId);

        elements.loadModelBtn.innerHTML = 'Model Loaded ✓';
        elements.loadModelBtn.disabled = true;
        elements.chatInput.disabled = false;
        elements.chatSendBtn.disabled = false;

    } catch (err) {
        console.error('Model loading error:', err);
        elements.loadModelBtn.innerHTML = 'Error - Retry';
        elements.loadModelBtn.disabled = false;
        elements.progressText.textContent = `Error: ${err.message}`;

        // Show helpful error
        if (err.message.includes('Aborted')) {
            elements.progressText.textContent = 'WebGPU error. Try a smaller model or refresh the page.';
        }
    }

    isLoading = false;
}

async function clearCache() {
    try {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
            if (name.includes('transformers')) {
                await caches.delete(name);
            }
        }
        // Clear saved model info
        localStorage.removeItem(CACHE_KEY);
        alert('Cache cleared! Reload the page.');
    } catch (err) {
        console.error('Clear cache error:', err);
        alert('Error clearing cache: ' + err.message);
    }
}

function clearChat() {
    // Reset chat history
    chatHistory = [
        { role: 'system', content: 'You are a helpful AI assistant.' }
    ];
    // Clear UI
    elements.chatHistoryEl.innerHTML = '';
}

async function handleChat() {
    if (!currentPipeline || isLoading) return;

    const input = elements.chatInput.value.trim();
    if (!input) return;

    elements.chatInput.value = '';
    elements.chatSendBtn.disabled = true;

    // Add user message to history
    chatHistory.push({ role: 'user', content: input });
    addChatMessage('user', input);
    const responseEl = addChatMessage('assistant', 'Thinking...');

    try {
        const settings = {
            max_new_tokens: parseInt(elements.settingMaxTokens.value) || 256,
            temperature: parseFloat(elements.settingTemperature.value) || 0.7,
            top_p: parseFloat(elements.settingTopP.value) || 0.9,
            do_sample: true
        };

        let result;
        let response = '';

        // Check if model supports chat format
        if (currentModel.includes('Phi') || currentModel.includes('Qwen') ||
            currentModel.includes('Llama') || currentModel.includes('gemma') ||
            currentModel.includes('zephyr') || currentModel.includes('TinyLlama') ||
            currentModel.includes('SmolLM')) {
            // Chat format - send full history for context
            result = await currentPipeline(chatHistory, settings);
        } else {
            // Completion format - no history support
            result = await currentPipeline(input, settings);
        }

        // Extract response
        if (result && result[0]) {
            if (Array.isArray(result[0].generated_text)) {
                const last = result[0].generated_text[result[0].generated_text.length - 1];
                response = last.content || last;
            } else if (typeof result[0].generated_text === 'string') {
                response = result[0].generated_text;
                if (response.startsWith(input)) {
                    response = response.slice(input.length).trim();
                }
            }
        }

        response = response || 'No response generated.';
        responseEl.textContent = response;

        // Add assistant response to history
        chatHistory.push({ role: 'assistant', content: response });

    } catch (err) {
        console.error('Chat error:', err);
        responseEl.textContent = `Error: ${err.message}`;
        // Remove failed user message from history
        chatHistory.pop();
    }

    elements.chatSendBtn.disabled = false;
}

// --- Event Listeners ---

elements.modelSelect.addEventListener('change', updateModelInfo);
elements.loadModelBtn.addEventListener('click', loadModel);
elements.clearCacheBtn.addEventListener('click', clearCache);
elements.clearChatBtn.addEventListener('click', clearChat);
elements.chatSendBtn.addEventListener('click', handleChat);
elements.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleChat();
    }
});

// --- Initialize ---

(async () => {
    await checkWebGPU();
    populateModelSelect();

    // Auto-load last used model from cache
    if (webGPUSupported) {
        const lastModel = localStorage.getItem(CACHE_KEY);
        if (lastModel && MODELS[lastModel]) {
            elements.modelSelect.value = lastModel;
            updateModelInfo();
            // Auto-load the model (it will load from cache quickly)
            loadModel();
        }
    }
})();
