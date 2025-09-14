// AI Image Generator - Main JavaScript

// DOM Elements
const elements = {
    // Mode buttons
    text2imgBtn: document.getElementById('text2img-btn'),
    img2imgBtn: document.getElementById('img2img-btn'),
    inpaintBtn: document.getElementById('inpaint-btn'),
    
    // Input elements
    promptInput: document.getElementById('prompt'),
    negativePromptInput: document.getElementById('negative-prompt'),
    imageUploadContainer: document.getElementById('image-upload-container'),
    imageUpload: document.getElementById('image-upload'),
    previewContainer: document.getElementById('preview-container'),
    imagePreview: document.getElementById('image-preview'),
    uploadPrompt: document.getElementById('upload-prompt'),
    
    // Inpainting elements
    inpaintContainer: document.getElementById('inpaint-container'),
    inpaintCanvas: document.getElementById('inpaint-canvas'),
    maskCanvas: document.getElementById('mask-canvas'),
    brushBtn: document.getElementById('brush-btn'),
    eraserBtn: document.getElementById('eraser-btn'),
    clearMaskBtn: document.getElementById('clear-mask-btn'),
    
    // Settings
    widthSlider: document.getElementById('width'),
    heightSlider: document.getElementById('height'),
    stepsSlider: document.getElementById('steps'),
    guidanceSlider: document.getElementById('guidance'),
    strengthContainer: document.getElementById('strength-container'),
    strengthSlider: document.getElementById('strength'),
    seedInput: document.getElementById('seed'),
    randomSeedBtn: document.getElementById('random-seed'),
    
    // Value displays
    widthValue: document.getElementById('width-value'),
    heightValue: document.getElementById('height-value'),
    stepsValue: document.getElementById('steps-value'),
    guidanceValue: document.getElementById('guidance-value'),
    strengthValue: document.getElementById('strength-value'),
    
    // Generate button
    generateBtn: document.getElementById('generate-btn'),
    generateText: document.getElementById('generate-text'),
    generatingText: document.getElementById('generating-text'),
    
    // Result elements
    resultContainer: document.getElementById('result-container'),
    initialMessage: document.getElementById('initial-message'),
    resultImage: document.getElementById('result-image'),
    errorMessage: document.getElementById('error-message'),
    imageActions: document.getElementById('image-actions'),
    downloadBtn: document.getElementById('download-btn'),
    useAsInputBtn: document.getElementById('use-as-input-btn'),
    viewInfoBtn: document.getElementById('view-info-btn'),
    imageMetadata: document.getElementById('image-metadata'),
    metadataContent: document.getElementById('metadata-content'),
    
    // Gallery
    gallery: document.getElementById('gallery')
};

// State
const state = {
    currentMode: 'text2img',
    currentImage: null,
    currentMetadata: null,
    isGenerating: false,
    inpaintingContext: null,
    maskContext: null,
    isPainting: false,
    lastX: 0,
    lastY: 0,
    brushSize: 20,
    brushColor: '#ffffff', // White for the mask
    isEraser: false
};

// Initialize the application
function init() {
    // Set up event listeners
    setupModeButtons();
    setupSliders();
    setupImageUpload();
    setupInpaintingCanvas();
    setupGenerateButton();
    setupImageActions();
    setupRandomSeed();
    
    // Load gallery
    loadGallery();
}

// Set up mode buttons
function setupModeButtons() {
    elements.text2imgBtn.addEventListener('click', () => setMode('text2img'));
    elements.img2imgBtn.addEventListener('click', () => setMode('img2img'));
    elements.inpaintBtn.addEventListener('click', () => setMode('inpaint'));
}

// Set the current generation mode
function setMode(mode) {
    state.currentMode = mode;
    
    // Reset UI
    elements.text2imgBtn.classList.remove('active-mode', 'bg-purple-600', 'text-white');
    elements.text2imgBtn.classList.add('bg-gray-200', 'text-gray-700');
    
    elements.img2imgBtn.classList.remove('active-mode', 'bg-purple-600', 'text-white');
    elements.img2imgBtn.classList.add('bg-gray-200', 'text-gray-700');
    
    elements.inpaintBtn.classList.remove('active-mode', 'bg-purple-600', 'text-white');
    elements.inpaintBtn.classList.add('bg-gray-200', 'text-gray-700');
    
    elements.imageUploadContainer.classList.add('hidden');
    elements.inpaintContainer.classList.add('hidden');
    elements.strengthContainer.classList.add('hidden');
    
    // Set active mode
    switch (mode) {
        case 'text2img':
            elements.text2imgBtn.classList.remove('bg-gray-200', 'text-gray-700');
            elements.text2imgBtn.classList.add('active-mode', 'bg-purple-600', 'text-white');
            break;
            
        case 'img2img':
            elements.img2imgBtn.classList.remove('bg-gray-200', 'text-gray-700');
            elements.img2imgBtn.classList.add('active-mode', 'bg-purple-600', 'text-white');
            elements.imageUploadContainer.classList.remove('hidden');
            elements.strengthContainer.classList.remove('hidden');
            break;
            
        case 'inpaint':
            elements.inpaintBtn.classList.remove('bg-gray-200', 'text-gray-700');
            elements.inpaintBtn.classList.add('active-mode', 'bg-purple-600', 'text-white');
            elements.imageUploadContainer.classList.remove('hidden');
            elements.inpaintContainer.classList.remove('hidden');
            break;
    }
}

// Set up sliders and their value displays
function setupSliders() {
    // Width slider
    elements.widthSlider.addEventListener('input', () => {
        const value = elements.widthSlider.value;
        elements.widthValue.textContent = value;
    });
    
    // Height slider
    elements.heightSlider.addEventListener('input', () => {
        const value = elements.heightSlider.value;
        elements.heightValue.textContent = value;
    });
    
    // Steps slider
    elements.stepsSlider.addEventListener('input', () => {
        const value = elements.stepsSlider.value;
        elements.stepsValue.textContent = value;
    });
    
    // Guidance slider
    elements.guidanceSlider.addEventListener('input', () => {
        const value = elements.guidanceSlider.value;
        elements.guidanceValue.textContent = value;
    });
    
    // Strength slider (for img2img)
    elements.strengthSlider.addEventListener('input', () => {
        const value = elements.strengthSlider.value;
        elements.strengthValue.textContent = value;
    });
}

// Set up image upload functionality
function setupImageUpload() {
    elements.imageUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                elements.imagePreview.src = e.target.result;
                elements.previewContainer.classList.remove('hidden');
                elements.uploadPrompt.textContent = file.name;
                
                // If in inpaint mode, load the image to the canvas
                if (state.currentMode === 'inpaint') {
                    loadImageToCanvas(e.target.result);
                }
            };
            reader.readAsDataURL(file);
        }
    });
}

// Set up inpainting canvas
function setupInpaintingCanvas() {
    const inpaintCanvas = elements.inpaintCanvas;
    const maskCanvas = elements.maskCanvas;
    
    // Set up contexts
    state.inpaintingContext = inpaintCanvas.getContext('2d');
    state.maskContext = maskCanvas.getContext('2d');
    
    // Clear mask button
    elements.clearMaskBtn.addEventListener('click', () => {
        state.maskContext.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    });
    
    // Brush button
    elements.brushBtn.addEventListener('click', () => {
        state.isEraser = false;
        elements.brushBtn.classList.remove('bg-gray-200', 'text-gray-700');
        elements.brushBtn.classList.add('bg-purple-600', 'text-white');
        elements.eraserBtn.classList.remove('bg-purple-600', 'text-white');
        elements.eraserBtn.classList.add('bg-gray-200', 'text-gray-700');
    });
    
    // Eraser button
    elements.eraserBtn.addEventListener('click', () => {
        state.isEraser = true;
        elements.eraserBtn.classList.remove('bg-gray-200', 'text-gray-700');
        elements.eraserBtn.classList.add('bg-purple-600', 'text-white');
        elements.brushBtn.classList.remove('bg-purple-600', 'text-white');
        elements.brushBtn.classList.add('bg-gray-200', 'text-gray-700');
    });
    
    // Mouse events for drawing
    maskCanvas.addEventListener('mousedown', startPainting);
    maskCanvas.addEventListener('mouseup', stopPainting);
    maskCanvas.addEventListener('mousemove', paint);
    maskCanvas.addEventListener('mouseleave', stopPainting);
    
    // Touch events for mobile
    maskCanvas.addEventListener('touchstart', handleTouchStart);
    maskCanvas.addEventListener('touchend', handleTouchEnd);
    maskCanvas.addEventListener('touchmove', handleTouchMove);
}

// Load image to inpainting canvas
function loadImageToCanvas(imageSrc) {
    const img = new Image();
    img.onload = () => {
        // Resize canvas to match image aspect ratio
        const aspectRatio = img.width / img.height;
        const canvasWidth = elements.inpaintCanvas.width;
        const canvasHeight = canvasWidth / aspectRatio;
        
        elements.inpaintCanvas.height = canvasHeight;
        elements.maskCanvas.height = canvasHeight;
        
        // Draw image on canvas
        state.inpaintingContext.clearRect(0, 0, canvasWidth, canvasHeight);
        state.inpaintingContext.drawImage(img, 0, 0, canvasWidth, canvasHeight);
        
        // Clear mask
        state.maskContext.clearRect(0, 0, canvasWidth, canvasHeight);
    };
    img.src = imageSrc;
}

// Start painting on mask canvas
function startPainting(e) {
    state.isPainting = true;
    const rect = elements.maskCanvas.getBoundingClientRect();
    state.lastX = e.clientX - rect.left;
    state.lastY = e.clientY - rect.top;
}

// Handle touch start for mobile
function handleTouchStart(e) {
    e.preventDefault();
    if (e.touches.length === 1) {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousedown', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        elements.maskCanvas.dispatchEvent(mouseEvent);
    }
}

// Handle touch end for mobile
function handleTouchEnd(e) {
    e.preventDefault();
    const mouseEvent = new MouseEvent('mouseup', {});
    elements.maskCanvas.dispatchEvent(mouseEvent);
}

// Handle touch move for mobile
function handleTouchMove(e) {
    e.preventDefault();
    if (e.touches.length === 1) {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        elements.maskCanvas.dispatchEvent(mouseEvent);
    }
}

// Paint on mask canvas
function paint(e) {
    if (!state.isPainting) return;
    
    const rect = elements.maskCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    state.maskContext.lineWidth = state.brushSize;
    state.maskContext.lineCap = 'round';
    state.maskContext.strokeStyle = state.isEraser ? 'rgba(0,0,0,0)' : state.brushColor;
    state.maskContext.globalCompositeOperation = state.isEraser ? 'destination-out' : 'source-over';
    
    state.maskContext.beginPath();
    state.maskContext.moveTo(state.lastX, state.lastY);
    state.maskContext.lineTo(x, y);
    state.maskContext.stroke();
    
    state.lastX = x;
    state.lastY = y;
}

// Stop painting
function stopPainting() {
    state.isPainting = false;
}

// Set up generate button
function setupGenerateButton() {
    elements.generateBtn.addEventListener('click', generateImage);
}

// Generate image based on current mode
async function generateImage() {
    if (state.isGenerating) return;
    
    // Validate inputs
    if (!elements.promptInput.value.trim()) {
        showError('Please enter a prompt');
        return;
    }
    
    if ((state.currentMode === 'img2img' || state.currentMode === 'inpaint') && 
        !elements.imageUpload.files[0]) {
        showError('Please upload an image');
        return;
    }
    
    // Set generating state
    state.isGenerating = true;
    elements.generateText.classList.add('hidden');
    elements.generatingText.classList.remove('hidden');
    elements.errorMessage.classList.add('hidden');
    
    try {
        let response;
        
        // Prepare form data
        const formData = new FormData();
        
        // Common parameters
        const params = {
            prompt: elements.promptInput.value.trim(),
            negative_prompt: elements.negativePromptInput.value.trim(),
            width: parseInt(elements.widthSlider.value),
            height: parseInt(elements.heightSlider.value),
            steps: parseInt(elements.stepsSlider.value),
            guidance_scale: parseFloat(elements.guidanceSlider.value),
            seed: elements.seedInput.value === '-1' ? -1 : parseInt(elements.seedInput.value)
        };
        
        switch (state.currentMode) {
            case 'text2img':
                response = await fetch('/generate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(params)
                });
                break;
                
            case 'img2img':
                // Add image and strength
                formData.append('image', elements.imageUpload.files[0]);
                formData.append('strength', elements.strengthSlider.value);
                
                // Add other parameters
                Object.keys(params).forEach(key => {
                    formData.append(key, params[key]);
                });
                
                response = await fetch('/img2img', {
                    method: 'POST',
                    body: formData
                });
                break;
                
            case 'inpaint':
                // Get the mask from canvas
                const maskDataUrl = elements.maskCanvas.toDataURL('image/png');
                const maskBlob = await (await fetch(maskDataUrl)).blob();
                
                // Add image and mask
                formData.append('image', elements.imageUpload.files[0]);
                formData.append('mask', new File([maskBlob], 'mask.png', { type: 'image/png' }));
                
                // Add other parameters
                Object.keys(params).forEach(key => {
                    formData.append(key, params[key]);
                });
                
                response = await fetch('/inpaint', {
                    method: 'POST',
                    body: formData
                });
                break;
        }
        
        const result = await response.json();
        
        if (result.error) {
            showError(result.error);
        } else {
            displayResult(result);
        }
    } catch (error) {
        showError('An error occurred: ' + error.message);
    } finally {
        // Reset generating state
        state.isGenerating = false;
        elements.generateText.classList.remove('hidden');
        elements.generatingText.classList.add('hidden');
    }
}

// Display error message
function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.remove('hidden');
    elements.initialMessage.classList.add('hidden');
    elements.resultImage.classList.add('hidden');
    elements.imageActions.classList.add('hidden');
    elements.imageMetadata.classList.add('hidden');
}

// Display generated image result
function displayResult(result) {
    // Hide error and initial message
    elements.errorMessage.classList.add('hidden');
    elements.initialMessage.classList.add('hidden');
    
    // Show image and actions
    elements.resultImage.src = result.image;
    elements.resultImage.classList.remove('hidden');
    elements.imageActions.classList.remove('hidden');
    
    // Store current image and metadata
    state.currentImage = result.image;
    state.currentMetadata = result.metadata;
    
    // Update seed input with the used seed
    elements.seedInput.value = result.metadata.seed;
    
    // Add to gallery
    addToGallery(result);
}

// Set up image actions
function setupImageActions() {
    // Download button
    elements.downloadBtn.addEventListener('click', () => {
        if (state.currentImage) {
            const a = document.createElement('a');
            a.href = state.currentImage;
            a.download = `ai-image-${state.currentMetadata.id}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    });
    
    // Use as input button
    elements.useAsInputBtn.addEventListener('click', () => {
        if (state.currentImage) {
            // Convert image URL to blob
            fetch(state.currentImage)
                .then(res => res.blob())
                .then(blob => {
                    // Create a File object
                    const file = new File([blob], `ai-image-${state.currentMetadata.id}.png`, { type: 'image/png' });
                    
                    // Create a FileList-like object
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    
                    // Set the file input
                    elements.imageUpload.files = dataTransfer.files;
                    
                    // Trigger change event
                    const event = new Event('change');
                    elements.imageUpload.dispatchEvent(event);
                    
                    // Switch to img2img mode
                    setMode('img2img');
                });
        }
    });
    
    // View info button
    elements.viewInfoBtn.addEventListener('click', () => {
        if (state.currentMetadata) {
            elements.imageMetadata.classList.toggle('hidden');
            
            if (!elements.imageMetadata.classList.contains('hidden')) {
                // Format metadata
                const metadata = state.currentMetadata;
                const html = `
                    <div class="grid grid-cols-2 gap-2">
                        <div class="font-medium">Prompt:</div>
                        <div>${metadata.prompt}</div>
                        
                        <div class="font-medium">Negative Prompt:</div>
                        <div>${metadata.negative_prompt || 'None'}</div>
                        
                        <div class="font-medium">Dimensions:</div>
                        <div>${metadata.width} × ${metadata.height}</div>
                        
                        <div class="font-medium">Steps:</div>
                        <div>${metadata.steps}</div>
                        
                        <div class="font-medium">Guidance Scale:</div>
                        <div>${metadata.guidance_scale}</div>
                        
                        <div class="font-medium">Seed:</div>
                        <div>${metadata.seed}</div>
                        
                        <div class="font-medium">Generated:</div>
                        <div>${new Date(metadata.timestamp).toLocaleString()}</div>
                    </div>
                `;
                
                elements.metadataContent.innerHTML = html;
            }
        }
    });
}

// Set up random seed button
function setupRandomSeed() {
    elements.randomSeedBtn.addEventListener('click', () => {
        elements.seedInput.value = -1;
    });
}

// Load gallery from history
async function loadGallery() {
    try {
        const response = await fetch('/history');
        const images = await response.json();
        
        if (images.length > 0) {
            // Clear gallery
            elements.gallery.innerHTML = '';
            
            // Add images to gallery
            images.forEach(image => {
                addToGallery({ image: image.image_url, metadata: image });
            });
        }
    } catch (error) {
        console.error('Failed to load gallery:', error);
    }
}

// Add image to gallery
function addToGallery(result) {
    // Create gallery item
    const item = document.createElement('div');
    item.className = 'gallery-item relative rounded-md overflow-hidden shadow-md';
    
    // Create image
    const img = document.createElement('img');
    img.src = result.image;
    img.className = 'w-full h-auto object-cover aspect-square';
    img.alt = result.metadata.prompt.substring(0, 30) + '...';
    
    // Create actions overlay
    const actions = document.createElement('div');
    actions.className = 'gallery-actions absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-2 flex justify-between';
    
    // Use button
    const useBtn = document.createElement('button');
    useBtn.className = 'text-white text-xs bg-purple-600 px-2 py-1 rounded';
    useBtn.textContent = 'Use';
    useBtn.addEventListener('click', () => {
        // Set the current image and metadata
        state.currentImage = result.image;
        state.currentMetadata = result.metadata;
        
        // Display the image in the result container
        displayResult(result);
        
        // Scroll to the result container
        elements.resultContainer.scrollIntoView({ behavior: 'smooth' });
    });
    
    // Info button
    const infoBtn = document.createElement('button');
    infoBtn.className = 'text-white text-xs bg-blue-600 px-2 py-1 rounded';
    infoBtn.textContent = 'Info';
    infoBtn.addEventListener('click', () => {
        // Create a tooltip with metadata
        const tooltip = document.createElement('div');
        tooltip.className = 'absolute bottom-full left-0 right-0 bg-white text-black p-2 rounded shadow-lg text-xs z-20';
        tooltip.innerHTML = `
            <div><strong>Prompt:</strong> ${result.metadata.prompt.substring(0, 50)}${result.metadata.prompt.length > 50 ? '...' : ''}</div>
            <div><strong>Seed:</strong> ${result.metadata.seed}</div>
        `;
        
        // Remove existing tooltips
        const existingTooltip = item.querySelector('.tooltip');
        if (existingTooltip) {
            existingTooltip.remove();
        } else {
            tooltip.classList.add('tooltip');
            item.appendChild(tooltip);
            
            // Close tooltip when clicking elsewhere
            const closeTooltip = (e) => {
                if (!tooltip.contains(e.target) && e.target !== infoBtn) {
                    tooltip.remove();
                    document.removeEventListener('click', closeTooltip);
                }
            };
            
            setTimeout(() => {
                document.addEventListener('click', closeTooltip);
            }, 10);
        }
    });
    
    // Add buttons to actions
    actions.appendChild(useBtn);
    actions.appendChild(infoBtn);
    
    // Add elements to item
    item.appendChild(img);
    item.appendChild(actions);
    
    // Add item to gallery
    elements.gallery.insertBefore(item, elements.gallery.firstChild);
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', init);