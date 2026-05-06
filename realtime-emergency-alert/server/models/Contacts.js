// Emergency Contacts Manager
class ContactManager {
    constructor() {
        this.contacts = [];
        this.loadContactsFromEnv();
    }

    loadContactsFromEnv() {
        try {
            if (process.env.EMERGENCY_CONTACTS) {
                this.contacts = JSON.parse(process.env.EMERGENCY_CONTACTS);
                console.log(`📞 Loaded ${this.contacts.length} emergency contacts`);
            } else {
                // Default contacts for testing
                this.contacts = [
                    { name: "Test Contact", email: "test@example.com", phone: "+911234567890" }
                ];
                console.log('📞 Using default test contact');
            }
        } catch (error) {
            console.error('Error loading contacts:', error);
            this.contacts = [];
        }
    }

    // Get all contacts
    getAllContacts() {
        return this.contacts;
    }

    // Add new contact
    addContact(name, email, phone) {
        const newContact = { name, email, phone };
        this.contacts.push(newContact);
        return newContact;
    }

    // Remove contact
    removeContact(index) {
        if (index >= 0 && index < this.contacts.length) {
            return this.contacts.splice(index, 1)[0];
        }
        return null;
    }

    // Update contact
    updateContact(index, name, email, phone) {
        if (index >= 0 && index < this.contacts.length) {
            this.contacts[index] = { name, email, phone };
            return this.contacts[index];
        }
        return null;
    }

    // Get contacts as arrays for notifications
    getContactEmails() {
        return this.contacts.map(contact => contact.email).filter(email => email && email !== '');
    }

    getContactPhones() {
        return this.contacts.map(contact => contact.phone).filter(phone => phone && phone !== '');
    }
}

module.exports = new ContactManager();