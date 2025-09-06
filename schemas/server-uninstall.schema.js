const yup = require('yup');

const serverUninstallSchema = yup.object({
    auth_token: yup.string()
        .required('Auth token is required')
        .matches(/^[a-f0-9]{24}$/, 'Auth token must be valid MongoDB ObjectId')
        .strict(),
    
    server_token: yup.string()
        .required('Server token is required')
        .min(1, 'Server token cannot be empty')
        .max(100, 'Server token too long')
        .strict(),
    
    action: yup.string()
        .required('Action is required')
        .oneOf(['uninstall'], 'Action must be "uninstall"')
        .strict(),
    
    timestamp: yup.string()
        .required('Timestamp is required')
        .matches(/^\d{10,13}$/, 'Timestamp must be Unix timestamp (10-13 digits)')
        .strict()
}).strict().noUnknown();

module.exports = serverUninstallSchema;
