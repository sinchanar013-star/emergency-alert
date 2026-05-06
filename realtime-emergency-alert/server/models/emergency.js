class Emergency {
    constructor(id, data) {
        this.id = id;
        this.title = data.title;
        this.description = data.description;
        this.severity = data.severity;
        this.location = data.location;
        this.latitude = data.latitude || null;
        this.longitude = data.longitude || null;
        this.timestamp = new Date();
        this.status = 'active';
        this.acknowledgedBy = [];
    }

    resolve() {
        this.status = 'resolved';
        this.resolvedAt = new Date();
    }

    acknowledge(userId) {
        if (!this.acknowledgedBy.includes(userId)) {
            this.acknowledgedBy.push(userId);
        }
    }
}

// In-memory storage (replace with database in production)
const emergencies = new Map();
let emergencyId = 1;

module.exports = { Emergency, emergencies, getNextId: () => emergencyId++ };