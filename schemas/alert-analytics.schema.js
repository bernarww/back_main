const yup = require('yup');

const alertAnalyticsSchema = yup.object({
    user_token: yup.string().required('User token is required'),
    server_token: yup.string().required('Server token is required'),
    alert_type: yup.string()
        .oneOf(['threshold_exceeded', 'service_down', 'disk_full', 'memory_full'], 'Invalid alert type')
        .required('Alert type is required'),
    timestamp: yup.number()
        .integer('Timestamp must be an integer')
        .positive('Timestamp must be positive')
        .required('Timestamp is required'),
    server_info: yup.object({
        hostname: yup.string().required('Hostname is required'),
        os_type: yup.string().required('OS type is required'),
        moniq_version: yup.string().required('Moniq version is required')
    }).required('Server info is required'),
    metrics: yup.object({
        cpu_usage: yup.number()
            .min(0, 'CPU usage must be >= 0')
            .max(100, 'CPU usage must be <= 100')
            .required('CPU usage is required'),
        memory_usage: yup.number()
            .min(0, 'Memory usage must be >= 0')
            .max(100, 'Memory usage must be <= 100')
            .required('Memory usage is required'),
        disk_usage: yup.number()
            .min(0, 'Disk usage must be >= 0')
            .max(100, 'Disk usage must be <= 100')
            .required('Disk usage is required'),
        https_requests: yup.number()
            .min(0, 'HTTPS requests must be >= 0')
            .required('HTTPS requests is required'),
        iops: yup.number()
            .min(0, 'IOPS must be >= 0')
            .required('IOPS is required'),
        io_wait: yup.number()
            .min(0, 'IO wait must be >= 0')
            .max(100, 'IO wait must be <= 100')
            .required('IO wait is required')
    }).required('Metrics are required'),
    thresholds: yup.object({
        cpu_threshold: yup.number()
            .min(0, 'CPU threshold must be >= 0')
            .max(100, 'CPU threshold must be <= 100')
            .required('CPU threshold is required'),
        memory_threshold: yup.number()
            .min(0, 'Memory threshold must be >= 0')
            .max(100, 'Memory threshold must be <= 100')
            .required('Memory threshold is required'),
        disk_threshold: yup.number()
            .min(0, 'Disk threshold must be >= 0')
            .max(100, 'Disk threshold must be <= 100')
            .required('Disk threshold is required')
    }).required('Thresholds are required'),
    alerts: yup.array()
        .of(yup.string().required('Alert message is required'))
        .min(1, 'At least one alert is required')
        .required('Alerts are required'),
    // Аналитика процессов (опциональное поле)
    process_analytics: yup.object({
        // Топ процессы по CPU
        top_cpu_processes: yup.array().of(yup.object({
            pid: yup.number().integer().positive().optional(),
            name: yup.string().optional(),
            cpu_usage: yup.number().min(0).max(100).optional(),
            memory_usage: yup.number().min(0).max(100).optional(),
            memory_kb: yup.number().min(0).optional(),
            command: yup.string().optional(),
            user: yup.string().optional(),
            status: yup.string().optional(),
            start_time: yup.number().integer().positive().optional(),
            threads: yup.number().integer().min(0).optional(),
            virtual_mem: yup.number().min(0).optional(),
            resident_mem: yup.number().min(0).optional(),
            tty: yup.string().optional(),
            cpu: yup.number().integer().min(0).optional(),
            priority: yup.number().integer().min(-20).max(139).optional(),
            nice: yup.number().integer().min(-20).max(139).optional()
        })).optional(),
        // Топ процессы по памяти
        top_memory_processes: yup.array().of(yup.object({
            pid: yup.number().integer().positive().optional(),
            name: yup.string().optional(),
            cpu_usage: yup.number().min(0).max(100).optional(),
            memory_usage: yup.number().min(0).max(100).optional(),
            memory_kb: yup.number().min(0).optional(),
            command: yup.string().optional(),
            user: yup.string().optional(),
            status: yup.string().optional(),
            start_time: yup.number().integer().positive().optional(),
            threads: yup.number().integer().min(0).optional(),
            virtual_mem: yup.number().min(0).optional(),
            resident_mem: yup.number().min(0).optional(),
            tty: yup.string().optional(),
            cpu: yup.number().integer().min(0).optional(),
            priority: yup.number().integer().min(-20).max(139).optional(),
            nice: yup.number().integer().min(-20).max(139).optional()
        })).optional(),
        // Сводка по процессам
        process_summary: yup.object({
            total_processes: yup.number().integer().min(0).optional(),
            running_processes: yup.number().integer().min(0).optional(),
            sleeping_processes: yup.number().integer().min(0).optional(),
            zombie_processes: yup.number().integer().min(0).optional()
        }).optional()
    }).optional()
}).strict();

module.exports = alertAnalyticsSchema; 