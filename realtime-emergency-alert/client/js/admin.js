const socket = io();
const emergencyForm = document.getElementById('emergency-form');
let emergencies = [];
let resolvedEmergencies = [];

// Add emergency to admin list
function addEmergencyToList(emergency) {
    const list = document.getElementById('emergency-list');
    if (!list) return;
    
    const noData = list.querySelector('.no-data');
    if (noData) noData.remove();
    
    const severityText = {
        'critical': '🔴 CRITICAL',
        'high': '🟠 HIGH',
        'medium': '🟡 MEDIUM',
        'low': '🟢 LOW'
    }[emergency.severity];
    
    const emergencyItem = document.createElement('div');
    emergencyItem.className = `emergency-item`;
    emergencyItem.style.borderLeftColor = {
        'critical': '#f44336',
        'high': '#ff9800',
        'medium': '#ffc107',
        'low': '#4caf50'
    }[emergency.severity];
    emergencyItem.setAttribute('data-id', emergency.id);
    emergencyItem.innerHTML = `
        <div class="emergency-header">
            <span class="emergency-title-admin">🚨 ${emergency.title}</span>
            <span>${severityText}</span>
        </div>
        <div class="emergency-description">${emergency.description}</div>
        <div class="emergency-meta">
            <span>📍 ${emergency.location}</span>
            <span>🕒 ${new Date(emergency.timestamp).toLocaleString()}</span>
        </div>
        <button class="resolve-btn" onclick="resolveEmergency(${emergency.id})">✅ Mark as Resolved</button>
    `;
    
    list.insertBefore(emergencyItem, list.firstChild);
}

// Add to history
function addToHistory(emergency) {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;
    
    const noData = historyList.querySelector('.no-data');
    if (noData) noData.remove();
    
    const historyItem = document.createElement('div');
    historyItem.className = 'resolved-item';
    historyItem.innerHTML = `
        <div class="emergency-title-admin">${emergency.title}</div>
        <div class="emergency-meta">
            <span>📍 ${emergency.location}</span>
            <span>✅ Resolved at: ${new Date(emergency.resolvedAt).toLocaleString()}</span>
        </div>
    `;
    
    historyList.insertBefore(historyItem, historyList.firstChild);
    
    // Keep only last 20 history items
    while (historyList.children.length > 20) {
        historyList.removeChild(historyList.lastChild);
    }
}

// Remove from active list
function removeFromActiveList(emergencyId) {
    const item = document.querySelector(`.emergency-item[data-id="${emergencyId}"]`);
    if (item) {
        item.remove();
    }
    
    const list = document.getElementById('emergency-list');
    if (list && list.children.length === 0) {
        list.innerHTML = '<p class="no-data">No active emergencies</p>';
    }
}

// Emergency form submission
emergencyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const emergencyData = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        severity: document.getElementById('severity').value,
        location: document.getElementById('location').value,
        latitude: document.getElementById('latitude')?.value || null,
        longitude: document.getElementById('longitude')?.value || null,
        timestamp: new Date()
    };
    
    // Validate required fields
    if (!emergencyData.title || !emergencyData.description || !emergencyData.severity || !emergencyData.location) {
        alert('Please fill all required fields');
        return;
    }
    
    // Send via Socket.io
    socket.emit('new-emergency', emergencyData);
    
    // Also send via REST API
    fetch('/api/emergencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emergencyData)
    }).catch(err => console.error('API error:', err));
    
    // Clear form
    emergencyForm.reset();
    
    // Show confirmation
    const btn = emergencyForm.querySelector('button');
    const originalText = btn.textContent;
    btn.textContent = '✓ ALERT SENT!';
    btn.style.background = '#4CAF50';
    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
    }, 2000);
});

// Socket event handlers
socket.on('initial-emergencies', (initialEmergencies) => {
    emergencies = initialEmergencies;
    emergencies.forEach(emergency => addEmergencyToList(emergency));
});

socket.on('emergency-alert', (emergency) => {
    emergencies.unshift(emergency);
    addEmergencyToList(emergency);
    
    // Play admin alert sound
    const audio = new Audio('data:audio/wav;base64,U3RlYWx0aCBzb3VuZA==');
    audio.play().catch(e => console.log('Audio error:', e));
});

socket.on('emergency-resolved', (emergency) => {
    const index = emergencies.findIndex(e => e.id === emergency.id);
    if (index !== -1) {
        emergencies.splice(index, 1);
        removeFromActiveList(emergency.id);
        addToHistory(emergency);
    }
});

// Global function for resolve button
window.resolveEmergency = function(id) {
    if (confirm('Are you sure you want to mark this emergency as resolved?')) {
        socket.emit('resolve-emergency', id);
        
        // Also call REST API
        fetch(`/api/emergencies/${id}/resolve`, {
            method: 'PUT'
        }).catch(err => console.error('API error:', err));
    }
};

// Real-time clock update
function updateClock() {
    const now = new Date();
    const timeElement = document.querySelector('.stat-value:last-child');
    if (timeElement && window.location.pathname.includes('admin')) {
        // Optional: Add clock to admin panel
    }
}
setInterval(updateClock, 1000);
const emergencyData = {
    title: document.getElementById('title').value,
    description: document.getElementById('description').value,
    severity: document.getElementById('severity').value,
    location: document.getElementById('location').value,
    latitude: document.getElementById('latitude').value || null,
    longitude: document.getElementById('longitude').value || null,
    timestamp: new Date()
};