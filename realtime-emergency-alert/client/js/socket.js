const socket = io();

let emergencies = [];
let updateCounter = 0;

// Update emergency count display
function updateStats() {
    const activeCount = document.getElementById('emergency-count');
    const lastUpdate = document.getElementById('last-update');
    
    if (activeCount) {
        activeCount.textContent = emergencies.filter(e => e.status === 'active').length;
    }
    if (lastUpdate) {
        lastUpdate.textContent = new Date().toLocaleTimeString();
    }
}

// Add emergency to DOM
function addEmergencyToDOM(emergency) {
    const feed = document.getElementById('emergency-feed');
    if (!feed) return;
    
    // Remove loading message
    const loading = feed.querySelector('.loading');
    if (loading) loading.remove();
    
    const severityText = {
        'critical': '🔴 CRITICAL',
        'high': '🟠 HIGH',
        'medium': '🟡 MEDIUM',
        'low': '🟢 LOW'
    }[emergency.severity] || emergency.severity;
    
    const emergencyCard = document.createElement('div');
    emergencyCard.className = `emergency-card emergency-${emergency.severity}`;
    emergencyCard.setAttribute('data-id', emergency.id);
    emergencyCard.innerHTML = `
        <div class="emergency-title">
            <span>🚨 ${emergency.title}</span>
            <span style="font-size: 0.8em;">${severityText}</span>
        </div>
        <div class="emergency-description">${emergency.description}</div>
        <div class="emergency-meta">
            <span>📍 ${emergency.location}</span>
            <span>🕒 ${new Date(emergency.timestamp).toLocaleString()}</span>
            ${emergency.status === 'resolved' ? '<span>✅ RESOLVED</span>' : ''}
        </div>
    `;
    
    if (emergency.status === 'resolved') {
        setTimeout(() => {
            emergencyCard.style.opacity = '0.5';
        }, 5000);
    }
    
    feed.insertBefore(emergencyCard, feed.firstChild);
    
    // Limit to last 20 emergencies
    while (feed.children.length > 20) {
        feed.removeChild(feed.lastChild);
    }
}

// Play alert sound
function playAlertSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 880;
        gainNode.gain.value = 0.3;
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 2);
        oscillator.stop(audioContext.currentTime + 2);
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Show browser notification
function showNotification(emergency) {
    if (Notification.permission === 'granted') {
        new Notification('🚨 EMERGENCY ALERT', {
            body: `${emergency.title} - ${emergency.location}`,
            icon: 'https://cdn-icons-png.flaticon.com/512/148/148766.png',
            tag: emergency.id,
            requireInteraction: true
        });
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

// Socket event listeners
socket.on('connect', () => {
    console.log('Connected to server');
    const statusText = document.getElementById('connection-text');
    if (statusText) {
        statusText.textContent = 'Connected';
        statusText.style.color = '#4CAF50';
    }
});

socket.on('disconnect', () => {
    const statusText = document.getElementById('connection-text');
    if (statusText) {
        statusText.textContent = 'Disconnected';
        statusText.style.color = '#f44336';
    }
});

socket.on('initial-emergencies', (initialEmergencies) => {
    emergencies = initialEmergencies;
    const feed = document.getElementById('emergency-feed');
    if (feed) {
        feed.innerHTML = '';
        if (emergencies.length === 0) {
            feed.innerHTML = '<div class="no-data">✅ No active emergencies</div>';
        } else {
            emergencies.forEach(emergency => addEmergencyToDOM(emergency));
        }
    }
    updateStats();
});

socket.on('emergency-alert', (emergency) => {
    emergencies.unshift(emergency);
    addEmergencyToDOM(emergency);
    updateStats();
    playAlertSound();
    showNotification(emergency);
    
    // Screen flash for critical emergencies
    if (emergency.severity === 'critical') {
        document.body.style.backgroundColor = '#ffebee';
        setTimeout(() => {
            document.body.style.backgroundColor = '';
        }, 500);
    }
});

socket.on('emergency-resolved', (resolvedEmergency) => {
    const index = emergencies.findIndex(e => e.id === resolvedEmergency.id);
    if (index !== -1) {
        emergencies[index] = resolvedEmergency;
        const card = document.querySelector(`.emergency-card[data-id="${resolvedEmergency.id}"]`);
        if (card) {
            card.style.opacity = '0.5';
            const metaDiv = card.querySelector('.emergency-meta');
            if (metaDiv && !metaDiv.innerHTML.includes('RESOLVED')) {
                metaDiv.innerHTML += '<span>✅ RESOLVED</span>';
            }
        }
    }
    updateStats();
});

// Request notification permission on load
if (Notification.permission === 'default') {
    Notification.requestPermission();
}