// ============================================
// 🏥 MEDICARE AI - ULTIMATE JAVASCRIPT
// ============================================

const BACKEND_URL = "https://medicare-ai-backend-v1fb.onrender.com/";
let currentLanguage = "en-IN";
let chatSessionId = "session_" + Date.now();
let userLocation = null;

// ============================================
// 🌟 INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    createParticles();
    animateCounter();
    checkOnlineStatus();
    loadTheme();
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(err => console.log('SW fail:', err));
    }
});

// ============================================
// 📑 SECTION NAVIGATION
// ============================================
function showSection(sectionName) {
    document.querySelectorAll('section[id$="-section"]').forEach(s => {
        s.classList.remove('section-active');
        s.classList.add('section-hidden');
    });
    
    const section = document.getElementById(sectionName + '-section');
    if (section) {
        section.classList.remove('section-hidden');
        section.classList.add('section-active');
    }
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event?.target?.classList.add('active');
    
    if (sectionName === 'history') loadHistory();
    if (sectionName === 'dashboard') loadDashboard();
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================
// ✨ PARTICLES
// ============================================
function createParticles() {
    const container = document.getElementById('particles');
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 20 + 10) + 's';
        particle.style.animationDelay = Math.random() * 5 + 's';
        particle.style.opacity = Math.random() * 0.5 + 0.1;
        container.appendChild(particle);
    }
}

// ============================================
// 📊 COUNTER
// ============================================
function animateCounter() {
    const counter = document.getElementById('liveCount');
    if (!counter) return;
    let current = 12000;
    const target = 12847;
    const interval = setInterval(() => {
        current += 10;
        if (current >= target) {
            current = target;
            clearInterval(interval);
            setInterval(() => {
                current += 1;
                counter.textContent = current.toLocaleString();
            }, 5000);
        }
        counter.textContent = current.toLocaleString();
    }, 30);
}

// ============================================
// 🌐 ONLINE STATUS
// ============================================
function checkOnlineStatus() {
    const indicator = document.getElementById('offlineIndicator');
    function update() {
        if (!navigator.onLine) {
            indicator.style.display = 'flex';
            showToast('Offline mode active', 'error');
        } else {
            indicator.style.display = 'none';
        }
    }
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
}

// ============================================
// 🌙 THEME TOGGLE
// ============================================
function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    showToast(isLight ? '☀️ Light mode' : '🌙 Dark mode', 'success');
}

function loadTheme() {
    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-theme');
    }
}

// ============================================
// 🎤 SPEECH TO TEXT
// ============================================
let recognition = null;
let isListening = false;

function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast('Voice not supported', 'error'); return; }
    if (isListening) { recognition.stop(); return; }

    recognition = new SR();
    recognition.lang = document.getElementById("language").value;
    recognition.continuous = false;
    recognition.interimResults = true;

    const btn = document.getElementById("voiceBtn");
    const status = document.getElementById("listeningStatus");
    const text = document.getElementById("symptomText");

    recognition.onstart = () => {
        isListening = true;
        btn.classList.add("listening");
        btn.querySelector('.voice-main').textContent = 'Listening...';
        status.textContent = "🎤 Speak now";
    };

    recognition.onresult = (e) => {
        let final = "", interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) final += e.results[i][0].transcript;
            else interim += e.results[i][0].transcript;
        }
        if (final) {
            text.value += final + " ";
            showToast('Voice captured!', 'success');
        }
        status.textContent = interim || "🎤 Listening...";
    };

    recognition.onend = () => {
        isListening = false;
        btn.classList.remove("listening");
        btn.querySelector('.voice-main').textContent = 'Tap to Speak';
        status.textContent = "";
    };

    recognition.onerror = (e) => {
        isListening = false;
        btn.classList.remove("listening");
        btn.querySelector('.voice-main').textContent = 'Tap to Speak';
        showToast(`Error: ${e.error}`, 'error');
    };

    recognition.start();
}

// ============================================
// 🔍 CHECK SYMPTOMS
// ============================================
let lastDiagnosis = null;

async function checkSymptoms() {
    const symptoms = document.getElementById("symptomText").value.trim();
    const age = document.getElementById("age").value;
    const gender = document.getElementById("gender").value;
    const language = document.getElementById("language").value;
    currentLanguage = language;

    if (!symptoms) { showToast('Enter symptoms', 'error'); return; }
    if (!age) { showToast('Enter age', 'error'); return; }

    document.getElementById("results").style.display = "none";
    document.getElementById("loading").style.display = "block";
    animateLoadingSteps();
    document.getElementById("loading").scrollIntoView({ behavior: 'smooth', block: 'center' });

    try {
        const response = await fetch(`${BACKEND_URL}/api/triage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ symptoms, age: parseInt(age), gender, language })
        });
        const data = await response.json();
        lastDiagnosis = data;
        displayResults(data);
    } catch (error) {
        showToast('Connection error', 'error');
    }

    document.getElementById("loading").style.display = "none";
}

function animateLoadingSteps() {
    const steps = document.querySelectorAll('.step');
    let i = 0;
    steps.forEach(s => s.classList.remove('active'));
    steps[0].classList.add('active');
    const interval = setInterval(() => {
        i++;
        if (i < steps.length) {
            steps.forEach(s => s.classList.remove('active'));
            steps[i].classList.add('active');
        } else clearInterval(interval);
    }, 1000);
}

function displayResults(data) {
    const badge = document.getElementById("severityBadge");
    const emergency = document.getElementById("emergencyBtn");
    const sev = data.severity.toLowerCase();
    
    badge.className = "severity-badge";
    if (sev.includes("critical")) {
        badge.classList.add("severity-critical");
        badge.innerHTML = "🚨 CRITICAL";
        emergency.style.display = "flex";
        showToast('⚠️ Critical detected!', 'error');
    } else if (sev.includes("high")) {
        badge.classList.add("severity-high");
        badge.innerHTML = "⚠️ HIGH";
        emergency.style.display = "flex";
    } else if (sev.includes("medium") || sev.includes("moderate")) {
        badge.classList.add("severity-medium");
        badge.innerHTML = "⚡ MODERATE";
        emergency.style.display = "none";
    } else {
        badge.classList.add("severity-low");
        badge.innerHTML = "✅ LOW";
        emergency.style.display = "none";
    }

    document.getElementById("diagnosis").textContent = data.diagnosis;
    document.getElementById("remedies").textContent = data.remedies;
    document.getElementById("clinicRoute").textContent = data.clinicInfo;

    // Warning signs
    if (data.warningSigns) {
        document.getElementById("warningBlock").style.display = "flex";
        document.getElementById("warningSigns").textContent = data.warningSigns;
    }

    // Prevention
    if (data.preventionTips) {
        document.getElementById("preventionBlock").style.display = "flex";
        document.getElementById("preventionTips").textContent = data.preventionTips;
    }

    // Conditions
    if (data.possibleConditions && data.possibleConditions.length) {
        document.getElementById("conditionsBlock").style.display = "block";
        const list = document.getElementById("conditionsList");
        list.innerHTML = data.possibleConditions.map(c => 
            `<span class="condition-pill">${c}</span>`
        ).join('');
    }

    document.getElementById("results").style.display = "block";
    document.getElementById("results").scrollIntoView({ behavior: 'smooth' });
    showToast('Analysis complete!', 'success');
}

// ============================================
// 🔊 TEXT TO SPEECH
// ============================================
function speakDiagnosis() {
    if (!lastDiagnosis) return;
    
    const text = lastDiagnosis.speakText || lastDiagnosis.diagnosis;
    const btn = document.querySelector('.speak-button');
    
    if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
        btn.classList.remove('speaking');
        btn.textContent = '🔊 Listen to Diagnosis';
        return;
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLanguage;
    utterance.rate = 0.9;
    
    utterance.onstart = () => {
        btn.classList.add('speaking');
        btn.textContent = '⏸️ Stop Speaking';
    };
    
    utterance.onend = () => {
        btn.classList.remove('speaking');
        btn.textContent = '🔊 Listen to Diagnosis';
    };
    
    speechSynthesis.speak(utterance);
}

// ============================================
// 💬 CHAT
// ============================================
async function sendChatMessage() {
    const input = document.getElementById("chatInput");
    const message = input.value.trim();
    if (!message) return;
    
    addChatMessage(message, 'user');
    input.value = '';
    
    addChatMessage('...', 'bot', true);
    
    try {
        const response = await fetch(`${BACKEND_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                sessionId: chatSessionId,
                message: message,
                language: document.getElementById("language").value
            })
        });
        const data = await response.json();
        
        removeTypingIndicator();
        addChatMessage(data.reply, 'bot');
        
        if (data.suggestedQuestions && data.suggestedQuestions.length) {
            // Could add suggested questions as buttons
        }
    } catch (error) {
        removeTypingIndicator();
        addChatMessage('Sorry, I had an issue. Please try again.', 'bot');
    }
}

function addChatMessage(text, role, isTyping = false) {
    const messages = document.getElementById("chatMessages");
    const msg = document.createElement('div');
    msg.className = `chat-message ${role}`;
    if (isTyping) msg.id = 'typingIndicator';
    msg.innerHTML = `
        <div class="msg-avatar">${role === 'bot' ? '🤖' : '👤'}</div>
        <div class="msg-content"><p>${text}</p></div>
    `;
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;
}

function removeTypingIndicator() {
    const ind = document.getElementById('typingIndicator');
    if (ind) ind.remove();
}

function chatVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return showToast('Voice not supported', 'error');
    
    const rec = new SR();
    rec.lang = document.getElementById("language").value;
    rec.onresult = (e) => {
        document.getElementById("chatInput").value = e.results[0][0].transcript;
        sendChatMessage();
    };
    rec.start();
    showToast('🎤 Speak now', 'success');
}

// ============================================
// 📸 PHOTO UPLOAD
// ============================================
let uploadedImage = null;

function handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        uploadedImage = e.target.result;
        document.getElementById("previewImg").src = uploadedImage;
        document.getElementById("photoPreview").style.display = "block";
        document.getElementById("uploadArea").style.display = "none";
    };
    reader.readAsDataURL(file);
}

async function analyzePhoto() {
    if (!uploadedImage) return showToast('Upload an image first', 'error');
    
    document.getElementById("photoLoading").style.display = "block";
    document.getElementById("photoResults").style.display = "none";
    
    try {
        const response = await fetch(`${BACKEND_URL}/api/analyze-image`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                image: uploadedImage,
                description: document.getElementById("photoDescription").value,
                language: document.getElementById("language").value
            })
        });
        const data = await response.json();
        
        document.getElementById("photoLoading").style.display = "none";
        document.getElementById("photoResults").style.display = "block";
        
        const sevBadge = document.getElementById("photoSeverity");
        const sev = (data.severity || 'Medium').toLowerCase();
        sevBadge.className = "severity-badge";
        if (sev.includes('critical')) sevBadge.classList.add('severity-critical');
        else if (sev.includes('high')) sevBadge.classList.add('severity-high');
        else if (sev.includes('medium')) sevBadge.classList.add('severity-medium');
        else sevBadge.classList.add('severity-low');
        sevBadge.textContent = data.severity || 'MEDIUM';
        
        document.getElementById("photoCondition").textContent = data.condition || 'N/A';
        document.getElementById("photoDesc").textContent = data.description || 'N/A';
        document.getElementById("photoRecommendations").textContent = data.recommendations || 'N/A';
        document.getElementById("photoUrgency").textContent = data.urgency || 'N/A';
        
        showToast('Image analyzed!', 'success');
    } catch (error) {
        document.getElementById("photoLoading").style.display = "none";
        showToast('Analysis failed', 'error');
    }
}

// ============================================
// 📍 GEOLOCATION
// ============================================
async function findNearbyHospitals() {
    showSection('map');
    showToast('Getting your location...', 'success');
    
    if (!navigator.geolocation) {
        return showToast('Location not supported', 'error');
    }
    
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            
            try {
                const response = await fetch(`${BACKEND_URL}/api/nearby-hospitals`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(userLocation)
                });
                const data = await response.json();
                displayHospitals(data.hospitals);
            } catch (error) {
                showToast('Could not load hospitals', 'error');
            }
        },
        (err) => {
            showToast('Location denied. Showing demo hospitals.', 'error');
            // Show demo data
            displayHospitals([
                { name: "Primary Health Center", type: "PHC", distance: "1.2 km", phone: "108", rating: 4.2, services: ["General OPD"], openNow: true, lat: 0, lng: 0 },
                { name: "District Hospital", type: "District Hospital", distance: "5.5 km", phone: "108", rating: 4.7, services: ["Emergency", "Surgery"], openNow: true, lat: 0, lng: 0 }
            ]);
        }
    );
}

function displayHospitals(hospitals) {
    const list = document.getElementById("hospitalsList");
    list.innerHTML = hospitals.map(h => `
        <div class="hospital-card">
            <div class="hospital-header">
                <div>
                    <div class="hospital-name">${h.name}</div>
                    <span class="hospital-type">${h.type}</span>
                </div>
                <div class="hospital-distance">📍 ${h.distance}</div>
            </div>
            <div class="hospital-info">📞 ${h.phone}</div>
            <div class="hospital-info">⭐ ${h.rating} | ${h.openNow ? '🟢 Open Now' : '🔴 Closed'}</div>
            <div class="hospital-services">
                ${(h.services || []).map(s => `<span class="service-tag">${s}</span>`).join('')}
            </div>
            <div class="hospital-actions">
                <button class="hospital-btn call-btn" onclick="window.location.href='tel:${h.phone}'">📞 Call</button>
                <button class="hospital-btn directions-btn" onclick="getDirections(${h.lat}, ${h.lng})">🗺️ Directions</button>
            </div>
        </div>
    `).join('');
}

function getDirections(lat, lng) {
    if (userLocation) {
        window.open(`https://www.google.com/maps/dir/${userLocation.lat},${userLocation.lng}/${lat},${lng}`, '_blank');
    } else {
        window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
    }
}

// ============================================
// 📊 HISTORY
// ============================================
async function loadHistory() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/history`);
        const data = await response.json();
        const list = document.getElementById("historyList");
        
        if (data.history.length === 0) {
            list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px;">No history yet. Start by checking symptoms!</p>';
            return;
        }
        
        list.innerHTML = data.history.map(h => {
            const date = new Date(h.timestamp).toLocaleString();
            const sevClass = `severity-${(h.severity || 'medium').toLowerCase()}`;
            return `
                <div class="history-item">
                    <div class="history-date">📅 ${date}</div>
                    <div class="history-symptom">📝 ${h.symptoms}</div>
                    <div class="history-info">👤 ${h.age}yr, ${h.gender}</div>
                    <span class="severity-badge ${sevClass} history-severity">${h.severity}</span>
                </div>
            `;
        }).join('');
    } catch (error) {
        showToast('Failed to load history', 'error');
    }
}

// ============================================
// 👨‍⚕️ DASHBOARD
// ============================================
async function loadDashboard() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/dashboard`);
        const data = await response.json();
        
        document.getElementById("totalAlerts").textContent = data.stats.totalAlerts;
        document.getElementById("totalPatients").textContent = data.stats.totalPatients;
        document.getElementById("activeAlerts").textContent = data.stats.activeAlerts;
        document.getElementById("resolvedAlerts").textContent = data.stats.resolvedAlerts;
        
        const alertsList = document.getElementById("alertsList");
        if (data.recentAlerts.length === 0) {
            alertsList.innerHTML = '<p style="color:var(--text-muted);">No alerts yet</p>';
        } else {
            alertsList.innerHTML = data.recentAlerts.map(a => `
                <div class="alert-item">
                    <strong>🚨 ${a.alertId}</strong>
                    <p>${a.symptoms}</p>
                    <small>${new Date(a.timestamp).toLocaleString()}</small>
                </div>
            `).join('');
        }
        
        const patientsList = document.getElementById("patientsList");
        if (data.recentPatients.length === 0) {
            patientsList.innerHTML = '<p style="color:var(--text-muted);">No patient records yet</p>';
        } else {
            patientsList.innerHTML = data.recentPatients.map(p => `
                <div class="patient-item">
                    <strong>👤 ${p.age}yr ${p.gender}</strong>
                    <p>${p.symptoms}</p>
                    <small>Severity: ${p.severity} | ${new Date(p.timestamp).toLocaleString()}</small>
                </div>
            `).join('');
        }
    } catch (error) {
        showToast('Failed to load dashboard', 'error');
    }
}

// ============================================
// 📱 QR CODE
// ============================================
function showQRCode() {
    if (!lastDiagnosis) return showToast('No diagnosis to share', 'error');
    
    const data = `MediCare AI Report:\nSeverity: ${lastDiagnosis.severity}\nDiagnosis: ${lastDiagnosis.diagnosis?.substring(0, 100)}`;
    
    document.getElementById("qrModal").style.display = "flex";
    const qrDiv = document.getElementById("qrCode");
    qrDiv.innerHTML = '';
    
    new QRCode(qrDiv, {
        text: data,
        width: 200,
        height: 200
    });
}

function closeQRModal() {
    document.getElementById("qrModal").style.display = "none";
}

// ============================================
// 🆘 EMERGENCY
// ============================================
function callEmergency() {
    document.getElementById("sosModal").style.display = "flex";
}

function closeSOSModal() {
    document.getElementById("sosModal").style.display = "none";
}

async function sendEmergencyAlert() {
    if (!confirm("Send emergency alert to ASHA worker?")) return;
    
    try {
        const response = await fetch(`${BACKEND_URL}/api/alert`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                symptoms: document.getElementById("symptomText").value,
                age: document.getElementById("age").value,
                gender: document.getElementById("gender").value,
                severity: lastDiagnosis?.severity || "High",
                location: userLocation ? `${userLocation.lat},${userLocation.lng}` : "Unknown"
            })
        });
        const data = await response.json();
        showToast(`✅ Alert: ${data.alertId}`, 'success');
        setTimeout(() => alert(`Emergency Alert Sent!\nID: ${data.alertId}\n\nFor immediate help, call 108`), 500);
    } catch {
        showToast('Failed. Call 108 directly!', 'error');
    }
}

// ============================================
// 🔄 RESET
// ============================================
function resetForm() {
    document.getElementById("symptomText").value = "";
    document.getElementById("age").value = "";
    document.getElementById("results").style.display = "none";
    document.querySelector('.app-card').scrollIntoView({ behavior: 'smooth' });
}

// ============================================
// 🍞 TOAST
// ============================================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3000);
}