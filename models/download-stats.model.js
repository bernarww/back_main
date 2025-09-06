const mongoose = require('mongoose');

const downloadStatsSchema = new mongoose.Schema({
    // Основные поля для статистики
    platform: { type: String, required: true },
    architecture: { type: String, required: true },
    type: { type: String, required: true },
    ip: { type: String, required: true },
    timestamp: { type: Date, required: true },
    userAgent: { type: String, required: true },
    
    // Поля для серверов (опциональные)
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', sparse: true },
    hostname: { type: String, sparse: true },
    osType: { type: String, sparse: true },
    serverToken: { type: String, sparse: true, unique: true },
    isServer: { type: Boolean, default: false },
    
    // Характеристики сервера (опциональные)
    cpu_cores: { type: Number, min: 0, sparse: true },
    total_memory: { type: Number, min: 0, sparse: true }, // в GB
    total_storage: { type: Number, min: 0, sparse: true }, // в GB
    
    // Поля для uninstall статуса (опциональные)
    uninstallTime: { type: Date, sparse: true },
    status: { 
        type: String, 
        enum: ['active', 'uninstalled', 'inactive'], 
        default: 'active',
        sparse: true 
    }
}, {
    timestamps: true
});

const DownloadStats = mongoose.model('DownloadStats', downloadStatsSchema);

module.exports = DownloadStats;