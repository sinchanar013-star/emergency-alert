// Add this import at the top
const { sendAlertToContacts } = require('./contactNotifier');

// Inside the 'new-emergency' handler:
socket.on('new-emergency', async (data) => {
    const { Emergency, getNextId } = require('../models/Emergency');
    const newEmergency = new Emergency(getNextId(), data);
    emergencies.set(newEmergency.id, newEmergency);
    
    io.emit('emergency-alert', newEmergency);
    console.log('🚨 New Emergency:', newEmergency.title);
    
    // Send to emergency contacts (NOT public services)
    try {
        const contactResults = await sendAlertToContacts(newEmergency);
        console.log(`📧📱 Alerts sent to ${contactResults.total} contacts`);
        console.log(`   Emails: ${contactResults.emails.sent} sent, ${contactResults.emails.failed} failed`);
        console.log(`   SMS: ${contactResults.sms.sent} sent, ${contactResults.sms.failed} failed`);
        
        // Emit confirmation back to admin
        socket.emit('contacts-notified', {
            success: true,
            total: contactResults.total,
          emails: contactResults.emails.sent,
            sms: contactResults.sms.sent
        });
    } catch (error) {
        console.error('Failed to notify contacts:', error);
        socket.emit('contacts-notified', { success: false, error: error.message });
    }
});