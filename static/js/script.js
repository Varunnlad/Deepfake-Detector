document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const previewContainer = document.getElementById('previewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const terminalContent = document.getElementById('terminalContent');
    const loader = document.getElementById('loader');
    const resultDisplay = document.getElementById('resultDisplay');
    const resultText = document.getElementById('resultText');
    const confidenceFill = document.getElementById('confidenceFill');
    const confidenceText = document.getElementById('confidenceText');

    let selectedFile = null;

    // Terminal Logging
    function log(message, type = 'info') {
        const now = new Date();
        const timeStr = now.toTimeString().split(' ')[0] + '.' + now.getMilliseconds().toString().padStart(3, '0');

        const line = document.createElement('div');
        line.className = 'log-line';

        let typeClass = '';
        if (type === 'success') typeClass = 'log-success';
        else if (type === 'error') typeClass = 'log-error';
        else if (type === 'warn') typeClass = 'log-warn';
        else typeClass = 'log-info';

        line.innerHTML = `<span class="log-prefix">[${timeStr}]</span><span class="${typeClass}">${message}</span>`;
        terminalContent.appendChild(line);
        terminalContent.scrollTop = terminalContent.scrollHeight;
    }

    log('SYSTEM INITIALIZED. AWAITING INPUT...', 'info');

    // Drag and Drop handlers
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });

    function highlight(e) {
        uploadArea.classList.add('dragover');
    }

    function unhighlight(e) {
        uploadArea.classList.remove('dragover');
    }

    uploadArea.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }

    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', function () {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            if (!file.type.startsWith('image/')) {
                log('ERROR: INVALID FILE FORMAT. PLEASE UPLOAD AN IMAGE.', 'error');
                return;
            }

            // Clear previous logs
            terminalContent.innerHTML = '';

            selectedFile = file;
            log(`FILE DETECTED: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);

            // Preview
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = function () {
                imagePreview.src = reader.result;
                uploadArea.querySelector('.upload-content').style.display = 'none';
                previewContainer.style.display = 'flex';
                analyzeBtn.disabled = false;
                log('IMAGE LOADED INTO MEMORY. READY FOR ANALYSIS.', 'success');

                // Hide previous result
                resultDisplay.style.display = 'none';
            }
        }
    }

    analyzeBtn.addEventListener('click', async () => {
        if (!selectedFile) return;

        // UI Reset
        analyzeBtn.disabled = true;
        loader.style.display = 'block';
        resultDisplay.style.display = 'none';

        // Clear previous analysis logs if they exist
        terminalContent.innerHTML = '';

        log('INITIATING DEEP NEURAL NETWORK SCAN...', 'warn');
        log('EXTRACTING FACIAL LANDMARKS...', 'info');

        const formData = new FormData();
        formData.append('image', selectedFile);

        try {
            // Simulate terminal activity during request
            let simTimeout = setTimeout(() => log('ANALYZING PIXEL VECTORS...', 'info'), 500);
            let simTimeout2 = setTimeout(() => log('CHECKING FOR ARTIFACTS...', 'info'), 1000);

            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData
            });

            clearTimeout(simTimeout);
            clearTimeout(simTimeout2);

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Server error');
            }

            log(`ANALYSIS COMPLETE. STATUS: ${data.status.toUpperCase()}`, 'success');

            displayResult(data.result, data.confidence);

        } catch (error) {
            log(`ANALYSIS FAILED: ${error.message}`, 'error');
        } finally {
            analyzeBtn.disabled = false;
            loader.style.display = 'none';
        }
    });

    function displayResult(result, confidence) {
        resultDisplay.style.display = 'block';
        resultText.className = 'result-text'; // Reset
        confidenceFill.className = 'confidence-fill'; // Reset

        // Short animation delay for dramatic effect
        setTimeout(() => {
            if (result === 'FAKE') {
                resultText.textContent = 'SYNTHETIC';
                resultText.classList.add('result-fake');
                confidenceFill.classList.add('fake');
                log('WARNING: HIGH PROBABILITY OF SYNTHETIC GENERATION DETECTED', 'error');
            } else {
                resultText.textContent = 'AUTHENTIC';
                resultText.classList.add('result-real');
                confidenceFill.classList.add('real');
                log('VERIFIED: IMAGE APPEARS TO BE AUTHENTIC', 'success');
            }

            // Limit confidence visual bar to max 100
            let visualConfidence = confidence;
            if (visualConfidence > 100) visualConfidence = 100;

            confidenceFill.style.width = `${visualConfidence}%`;
            confidenceText.textContent = `CONFIDENCE LEVEL: ${confidence.toFixed(2)}%`;
            log(`CONFIDENCE METRIC CALCULATED: ${confidence.toFixed(2)}%`, 'info');
        }, 100);
    }
});
