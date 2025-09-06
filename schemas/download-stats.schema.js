const yup = require('yup');

const downloadStatsSchema = yup.object({
    platform: yup.string()
        .required('Platform is required')
        .oneOf(['linux', 'darwin', 'windows'], 'Invalid platform')
        .strict(),
    
    architecture: yup.string()
        .required('Architecture is required')
        .oneOf(['amd64', 'arm64'], 'Invalid architecture')
        .strict(),
    
    type: yup.string()
        .required('Type is required')
        .oneOf(['install', 'update'], 'Invalid type')
        .strict(),
    
    timestamp: yup.string()
        .required('Timestamp is required')
        .matches(/^\d{10,13}$/, 'Timestamp must be Unix timestamp (10-13 digits)')
        .strict(),
    
    // Опциональные поля для серверов (строгая валидация)
    user_token: yup.string()
        .optional()
        .matches(/^[a-f0-9]{24}$/, 'User token must be valid MongoDB ObjectId')
        .strict(),
    
    server_info: yup.object({
        hostname: yup.string()
            .required('Hostname is required')
            .min(1, 'Hostname cannot be empty')
            .max(100, 'Hostname too long')
            .matches(/^[a-zA-Z0-9\-\.]+$/, 'Hostname can only contain letters, numbers, hyphens and dots')
            .strict(),
        
        os_type: yup.string()
            .required('OS type is required')
            .test('os-type', 'OS type must be valid', function(value) {
                if (!value) return false;
                
                // Основные семейства ОС
                const validFamilies = ['linux', 'darwin', 'macOS', 'windows'];
                
                // Популярные дистрибутивы Linux
                const validDistros = [
                    'ubuntu', 'centos', 'debian', 'fedora', 'rhel', 
                    'rocky', 'alma', 'arch', 'gentoo', 'suse', 
                    'opensuse', 'slackware', 'void', 'nixos', 'alpine',
                    'manjaro', 'mint', 'pop', 'elementary', 'zorin',
                    'kali', 'parrot', 'tails', 'trisquel', 'pureos'
                ];
                
                const allValid = [...validFamilies, ...validDistros];
                
                return allValid.some(os => value.toLowerCase().includes(os.toLowerCase()));
            })
            .strict(),
        
        moniq_version: yup.string()
            .required('Moniq version is required')
            .matches(/^\d+\.\d+\.\d+$/, 'Version must be in format X.Y.Z')
            .strict()
    }).optional().strict(),
    
    // Характеристики сервера (опциональные)
    cpu_cores: yup.number()
        .optional()
        .min(0, 'CPU cores cannot be negative')
        .integer('CPU cores must be an integer')
        .strict(),
    
    total_memory: yup.number()
        .optional()
        .min(0, 'Total memory cannot be negative')
        .strict(),
    
    total_storage: yup.number()
        .optional()
        .min(0, 'Total storage cannot be negative')
        .strict()
}).strict().noUnknown(); // Запрещаем неизвестные поля

module.exports = downloadStatsSchema;