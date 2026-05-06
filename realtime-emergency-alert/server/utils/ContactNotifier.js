const nodemailer = require('nodemailer');
const contactManager = require('../models/Contacts');
require('dotenv').config();

let emailTransporter;

// Initialize email transporter
function initEmailTransporter() {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        emailTransporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
        console.log('📧 Email service ready for contact alerts');
    } else {
        console.log('⚠️ Email not configured - alerts will be logged to console');
    }
}

// Send emergency email to all contacts
async function sendAlertToContacts(emergency, userLocation = null) {
    const contacts = contactManager.getAllContacts();
    
    if (contacts.length === 0) {
        console.log('⚠️ No emergency contacts configured');
        return { success: false, message: 'No contacts configured' };
    }
    
    console.log(`📧 Sending emergency alerts to ${contacts.length} contacts...`);
    
    const results = {
        total: contacts.length,
        emails: { sent: 0, failed: 0 },
        sms: { sent: 0, failed: 0 },
        contacts: []
    };
    
    // Create emergency message
    const severityColors = {
        critical: '#f44336',
        high: '#ff9800',
        medium: '#ffc107',
        low: '#4caf50'
    };
    
    const googleMapsLink = userLocation ? 
        `https://www.google.com/maps?q=${userLocation.lat},${userLocation.lng}` :
        (emergency.latitude && emergency.longitude ? 
            `https://www.google.com/maps?q=${emergency.latitude},${emergency.longitude}` : 
            null);
    
    const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; background: #f9f9f9; }
                .header { background: ${severityColors[emergency.severity]}; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; }
                .alert-box { border-left: 4px solid ${severityColors[emergency.severity]}; background: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
                .info { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .button { background: ${severityColors[emergency.severity]}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🚨 EMERGENCY ALERT</h1>
                    <h2>⚠️ ${emergency.severity.toUpperCase()} - ${emergency.title}</h2>
                </div>
                <div class="content">
                    <div class="alert-box">
                        <h3>📢 Message from ${emergency.sender || 'Emergency Alert System'}:</h3>
                        <p><strong>${emergency.description}</strong></p>
                        <p><strong>📍 Location:</strong> ${emergency.location}</p>
                        <p><strong>🕒 Time:</strong> ${new Date(emergency.timestamp).toLocaleString()}</p>
                        ${googleMapsLink ? `<p><a href="${googleMapsLink}" class="button">📍 View on Google Maps</a></p>` : ''}
                    </div>
                    
                    <div class="info">
                        <h3>⚠️ What You Can Do:</h3>
                        <ul>
                            <li>✓ Try to contact the person immediately</li>
                            <li>✓ Share this alert with others who can help</li>
                            <li>✓ Head to the location if safe and nearby</li>
                            <li>✓ Keep checking for updates</li>
                        </ul>
                    </div>
                    
                    <div class="alert-box">
                        <h3>📞 Suggested Actions:</h3>
                        <p>1️⃣ Call or message the person directly</p>
                        <p>2️⃣ Check their last seen location</p>
                        <p>3️⃣ Coordinate with other emergency contacts</p>
                        <p>4️⃣ Contact local authorities if needed</p>
                    </div>
                </div>
                <div class="footer">
                    <p>This is an automated alert from Emergency Contact System</p>
                    <p>You received this because you are listed as an emergency contact</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const emailText = `
🚨 EMERGENCY ALERT - ${emergency.severity.toUpperCase()}

From: ${emergency.sender || 'Emergency Contact'}
Message: ${emergency.description}
Location: ${emergency.location}
Time: ${new Date(emergency.timestamp).toLocaleString()}
${googleMapsLink ? `Map: ${googleMapsLink}` : ''}

What you can do:
- Try to contact the person immediately
- Head to the location if safe
- Coordinate with other emergency contacts
    `;
    
    // Send to each contact
    for (const contact of contacts) {
        const contactResult = { name: contact.name, email: contact.email, phone: contact.phone };
        
        // Send Email
        if (contact.email && contact.email !== '' && emailTransporter) {
            try {
                await emailTransporter.sendMail({
                    from: `"Emergency Alert" <${process.env.EMAIL_USER || 'emergency@alert.com'}>`,
                    to: contact.email,
                    subject: `🚨 EMERGENCY: ${emergency.title} - Please check immediately`,
                    html: emailHtml,
                    text: emailText
                });
                results.emails.sent++;
                contactResult.emailSent = true;
                console.log(`📧 Alert sent to ${contact.name} (${contact.email})`);
            } catch (error) {
                results.emails.failed++;
                contactResult.emailError = error.message;
                console.error(`❌ Failed to email ${contact.name}:`, error.message);
            }
        }
        
        // Send SMS (if Twilio configured)
        if (contact.phone && contact.phone !== '' && process.env.TWILIO_PHONE_NUMBER) {
            try {
                const twilio = require('twilio');
                const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
                
                const smsBody = `🚨 EMERGENCY: ${emergency.title}. ${emergency.description} Location: ${emergency.location} Time: ${new Date(emergency.timestamp).toLocaleTimeString()}. Please check immediately!`;
                
                await client.messages.create({
                    body: smsBody,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: contact.phone
                });
                results.sms.sent++;
                contactResult.smsSent = true;
                console.log(`📱 SMS sent to ${contact.name} (${contact.phone})`);
            } catch (error) {
                results.sms.failed++;
                contactResult.smsError = error.message;
                console.error(`❌ Failed to SMS ${contact.name}:`, error.message);
            }
        } else if (contact.phone && contact.phone !== '') {
            // Simulate SMS
            console.log(`📱 [SIMULATED] SMS to ${contact.name} (${contact.phone}): ${emergency.title}`);
            results.sms.sent++;
            contactResult.smsSimulated = true;
        }
        
        results.contacts.push(contactResult);
    }
    
    return results;
}

// Send alert to specific contact only
async function sendAlertToContact(contactIndex, emergency) {
    const contacts = contactManager.getAllContacts();
    if (contactIndex >= contacts.length) {
        return { success: false, message: 'Contact not found' };
    }
    
    const contact = contacts[contactIndex];
    const results = await sendAlertToContacts(emergency);
    
    return {
        success: true,
        contact: contact.name,
        results: results
    };
}

// Update user's location and send alert with map link
async function sendLocationAlert(emergency, latitude, longitude) {
    const userLocation = { lat: latitude, lng: longitude };
    return await sendAlertToContacts(emergency, userLocation);
}

module.exports = { 
    sendAlertToContacts, 
    sendAlertToContact,
    sendLocationAlert,
    initEmailTransporter 
};