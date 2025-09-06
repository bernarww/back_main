const mongoose = require('mongoose');

const serviceAnalyticsSchema = new mongoose.Schema({
    // Аутентификация (как в download-stats)
    user_token: { type: String, required: true },
    server_token: { type: String, required: true },
    
    // Основные данные
    event_type: { 
        type: String, 
        required: true,
        enum: ['service_start', 'service_stop', 'service_restart', 'system_monitoring']
    },
    timestamp: { type: Number, required: true },
    
    // Информация о сервере (как в download-stats)
    server_info: {
        hostname: { type: String, required: true },
        os_type: { type: String, required: true },
        moniq_version: { type: String, required: true }
    },
    
    // Метрики
    metrics: {
        cpu_usage: { type: Number, required: true },
        memory_usage: { type: Number, required: true },
        disk_usage: { type: Number, required: true },
        https_requests: { type: Number, required: true },
        iops: { type: Number, required: true },
        io_wait: { type: Number, required: true }
    },
    
    // Информация о сервисе
    service_name: { type: String, required: true },
    service_status: { 
        type: String, 
        required: true,
        enum: ['running', 'stopped', 'failed', 'starting', 'stopping']
    },
    
    // Дополнительная информация
    service_pid: { type: Number },
    service_uptime: { type: Number },
    error_message: { type: String },
    
    // Аналитика процессов (опциональное поле)
    process_analytics: {
        // Топ процессы по CPU
        top_cpu_processes: [{
            pid: { type: Number },
            name: { type: String },
            cpu_usage: { type: Number },
            memory_usage: { type: Number },
            memory_kb: { type: Number },
            command: { type: String },
            user: { type: String },
            status: { type: String },
            start_time: { type: Number },
            threads: { type: Number },
            virtual_mem: { type: Number },
            resident_mem: { type: Number },
            tty: { type: String },
            cpu: { type: Number },
            priority: { type: Number, min: -20, max: 139 }, // Поддерживает macOS и Linux
            nice: { type: Number, min: -20, max: 139 } // Поддерживает macOS и Linux
        }],
        // Топ процессы по памяти
        top_memory_processes: [{
            pid: { type: Number },
            name: { type: String },
            cpu_usage: { type: Number },
            memory_usage: { type: Number },
            memory_kb: { type: Number },
            command: { type: String },
            user: { type: String },
            status: { type: String },
            start_time: { type: Number },
            threads: { type: Number },
            virtual_mem: { type: Number },
            resident_mem: { type: Number },
            tty: { type: String },
            cpu: { type: Number },
            priority: { type: Number, min: -20, max: 139 }, // Поддерживает macOS и Linux
            nice: { type: Number, min: -20, max: 139 } // Поддерживает macOS и Linux
        }],
        // Сводка по процессам
        process_summary: {
            total_processes: { type: Number },
            running_processes: { type: Number },
            sleeping_processes: { type: Number },
            zombie_processes: { type: Number }
        }
    }
}, {
    timestamps: true
});

// Индексы для оптимизации запросов (как в других моделях)
serviceAnalyticsSchema.index({ user_token: 1, timestamp: -1 });
serviceAnalyticsSchema.index({ server_token: 1, timestamp: -1 });
serviceAnalyticsSchema.index({ event_type: 1, timestamp: -1 });
serviceAnalyticsSchema.index({ service_name: 1, timestamp: -1 });

const ServiceAnalytics = mongoose.model('ServiceAnalytics', serviceAnalyticsSchema);

module.exports = ServiceAnalytics; 