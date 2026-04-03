/** * AEVITH NOVA-CORE // OMNI-SPEC PRO v25.0
 * Forensic rPPG & Identity Engine
 */

// 1. GLOBAL STATE
let signalBuffer = [];
const BUFFER_LIMIT = 128;
let currentLandmarks = null;
let faceDetected = false;

// 2. DOM ELEMENTS
const video = document.getElementById('rawStream');
const bloodCanvas = document.getElementById('bloodFlowCanvas');
const bCtx = bloodCanvas.getContext('2d', { willReadFrequently: true });
const startBtn = document.getElementById('start-btn');
const enrollBtn = document.getElementById('enroll-btn');

// 3. FFT FREQUENCY EXTRACTION (Scientific Heart Rate)
function extractFFTPulse(buffer) {
    if (buffer.length < BUFFER_LIMIT) return 0;
    const mean = buffer.reduce((a, b) => a + b) / buffer.length;
    const centered = buffer.map(v => v - mean);
    let maxAmp = 0, dominantFreq = 0;

    // Scan Human Pulse Range (45 - 180 BPM)
    for (let freq = 0.75; freq <= 3.0; freq += 0.05) {
        let r = 0, i = 0;
        for (let j = 0; j < centered.length; j++) {
            const angle = (2 * Math.PI * freq * j) / 30; // 30 FPS
            r += centered[j] * Math.cos(angle);
            i += centered[j] * Math.sin(angle);
        }
        const amp = Math.sqrt(r*r + i*i);
        if (amp > maxAmp) { maxAmp = amp; dominantFreq = freq; }
    }
    return (dominantFreq * 60).toFixed(1);
}

// 4. IDENTITY ENROLLMENT
enrollBtn.onclick = async () => {
    if (!faceDetected || !currentLandmarks) return alert("FACE_NOT_ACQUIRED");
    const embedding = currentLandmarks.map(p => [p.x, p.y, p.z]).flat();

    try {
        const res = await fetch('http://localhost:3000/api/enroll', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ name: "TANYA_P", embedding })
        });
        const data = await res.json();
        if(data.success) alert("IDENTITY_ENROLLED_TO_FORENSIC_DB");
    } catch (e) { alert("SERVER_OFFLINE: Start server.js first"); }
};

// 5. ENGINE INITIALIZATION
startBtn.onclick = async () => {
    startBtn.innerText = "CALIBRATING_SENSORS...";

    try {
        const faceMesh = new FaceMesh({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
        });

        faceMesh.setOptions({
            maxNumFaces: 1,
            refineLandmarks: true,
            minDetectionConfidence: 0.8
        });

        faceMesh.onResults(onResults);

        const camera = new Camera(video, {
            onFrame: async () => { await faceMesh.send({ image: video }); },
            width: 640, height: 480
        });

        await camera.start();
        startBtn.innerText = "ENGINE_PRO_LIVE";
    } catch (err) {
        console.error(err);
        startBtn.innerText = "ERROR_RETRY";
    }
};

// 6. FORENSIC PROCESSING LOOP
function onResults(results) {
    bloodCanvas.width = bloodCanvas.clientWidth;
    bloodCanvas.height = bloodCanvas.clientHeight;
    bCtx.save();
    bCtx.clearRect(0, 0, bloodCanvas.width, bloodCanvas.height);
    bCtx.drawImage(results.image, 0, 0, bloodCanvas.width, bloodCanvas.height);

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
        faceDetected = true;
        currentLandmarks = results.multiFaceLandmarks[0];

        const forehead = currentLandmarks[10];
        const x = forehead.x * bloodCanvas.width;
        const y = forehead.y * bloodCanvas.height;

        // Sample Green Channel from forehead
        const pixels = bCtx.getImageData(x-20, y-20, 40, 40).data;
        let gSum = 0, moire = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            gSum += pixels[i + 1];
            if (pixels[i] > 240 && pixels[i+1] > 240) moire++;
        }

        const rawVal = gSum / (pixels.length / 4);
        signalBuffer.push(rawVal);
        if(signalBuffer.length > BUFFER_LIMIT) signalBuffer.shift();

        // Calculations
        const bpm = extractFFTPulse(signalBuffer);
        const mean = signalBuffer.reduce((a, b) => a + b) / signalBuffer.length;
        const variance = Math.sqrt(signalBuffer.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / signalBuffer.length);

        // Security Risk Scoring
        let risk = (moire > 300) ? 98.2 : (variance < 0.04 ? 94.5 : 0.0);

        // Update Dashboard
        document.getElementById('pulse-val').innerText = `${bpm} BPM`;
        document.getElementById('anomaly-val').innerText = `${risk.toFixed(2)}%`;
        document.getElementById('status-text').innerText = risk > 45 ? "CRITICAL_THREAT" : "SECURED";

        if (risk > 45) document.body.classList.add('threat-active');
        else document.body.classList.remove('threat-active');

        drawHUD(x, y, risk > 45);
    } else {
        faceDetected = false;
        document.getElementById('status-text').innerText = "TARGET_LOST";
    }
    bCtx.restore();
}

function drawHUD(x, y, isThreat) {
    const color = isThreat ? "#ff004c" : "#00f2ff";
    bCtx.strokeStyle = color;
    bCtx.lineWidth = 3;
    bCtx.strokeRect(x - 30, y - 30, 60, 60);

    // Waveform Drawer (Oscilloscope)
    bCtx.beginPath();
    bCtx.strokeStyle = "rgba(0, 242, 255, 0.5)";
    for (let i = 0; i < signalBuffer.length; i++) {
        const lx = (i / BUFFER_LIMIT) * bloodCanvas.width;
        const ly = (bloodCanvas.height - 50) - (signalBuffer[i] % 50);
        if (i === 0) bCtx.moveTo(lx, ly); else bCtx.lineTo(lx, ly);
    }
    bCtx.stroke();
}