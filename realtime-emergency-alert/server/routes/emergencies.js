const { Emergency, emergencies, getNextId } = require('../models/Emergency');

module.exports = (io) => {
    const router = require('express').Router();

    // Get all emergencies
    router.get('/', (req, res) => {
        const allEmergencies = Array.from(emergencies.values());
        res.json(allEmergencies);
    });

    // Get active emergencies
    router.get('/active', (req, res) => {
        const activeEmergencies = Array.from(emergencies.values())
            .filter(e => e.status === 'active');
        res.json(activeEmergencies);
    });

    // Create new emergency
    router.post('/', (req, res) => {
        const newEmergency = new Emergency(getNextId(), req.body);
        emergencies.set(newEmergency.id, newEmergency);
        
        // Broadcast to all clients via Socket.io
        io.emit('emergency-alert', newEmergency);
        
        res.status(201).json(newEmergency);
    });

    // Resolve emergency
    router.put('/:id/resolve', (req, res) => {
        const emergency = emergencies.get(parseInt(req.params.id));
        if (!emergency) {
            return res.status(404).json({ error: 'Emergency not found' });
        }
        
        emergency.resolve();
        io.emit('emergency-resolved', emergency);
        res.json(emergency);
    });

    // Acknowledge emergency
    router.post('/:id/acknowledge', (req, res) => {
        const emergency = emergencies.get(parseInt(req.params.id));
        if (!emergency) {
            return res.status(404).json({ error: 'Emergency not found' });
        }
        
        emergency.acknowledge(req.body.userId || 'anonymous');
        io.emit('emergency-acknowledged', {
            id: emergency.id,
            acknowledgedCount: emergency.acknowledgedBy.length
        });
        res.json(emergency);
    });

    return router;
};