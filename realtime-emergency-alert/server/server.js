// Add after other imports
const contactManager = require('./models/Contacts');
const { sendAlertToContacts, initEmailTransporter } = require('./utils/contactNotifier');

// Initialize email service
initEmailTransporter();

// ============ CONTACT MANAGEMENT ROUTES ============

// Get all contacts
app.get('/api/contacts', (req, res) => {
    res.json(contactManager.getAllContacts());
});

// Add new contact
app.post('/api/contacts', (req, res) => {
    const { name, email, phone } = req.body;
    if (!name || !email || !phone) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    const newContact = contactManager.addContact(name, email, phone);
    res.json(newContact);
});

// Delete contact
app.delete('/api/contacts/:index', (req, res) => {
    const index = parseInt(req.params.index);
    const deleted = contactManager.removeContact(index);
    if (deleted) {
        res.json({ success: true, deleted });
    } else {
        res.status(404).json({ error: 'Contact not found' });
    }
});

// Update contact
app.put('/api/contacts/:index', (req, res) => {
    const index = parseInt(req.params.index);
    const { name, email, phone } = req.body;
    const updated = contactManager.updateContact(index, name, email, phone);
    if (updated) {
        res.json({ success: true, updated });
    } else {
        res.status(404).json({ error: 'Contact not found' });
    }
});

// Test sending alert to all contacts
app.post('/api/test/alert-contacts', async (req, res) => {
    const testEmergency = {
        id: 999,
        title: 'TEST ALERT - This is a drill',
        description: 'This is a test message to verify your emergency alert system is working correctly. No action needed.',
        severity: 'medium',
        location: 'System Test',
        timestamp: new Date(),
        sender: 'Emergency Alert System Test'
    };
    
    const results = await sendAlertToContacts(testEmergency);
    res.json({ success: true, results });
});

// Send custom alert to contacts (from admin)
app.post('/api/send-to-contacts', async (req, res) => {
    const { title, description, severity, location, latitude, longitude } = req.body;
    
    const emergency = {
        id: Date.now(),
        title,
        description,
        severity: severity || 'high',
        location,
        latitude: latitude || null,
        longitude: longitude || null,
        timestamp: new Date(),
        sender: req.body.sender || 'Emergency Contact'
    };
    
    const results = await sendAlertToContacts(emergency);
    res.json({ success: true, results });
});