const mongoose = require('mongoose');

const versionsSchema = new mongoose.Schema({
    version: { 
        type: String, 
        required: true, 
        unique: true 
    },
    release_date: { 
        type: Date, 
        required: true, 
        default: Date.now 
    },
    changelog: { 
        type: String, 
        required: true 
    },
    is_active: { 
        type: Boolean, 
        required: true, 
        default: true 
    }
});

const Versions = mongoose.model('Versions', versionsSchema);

module.exports = Versions; 