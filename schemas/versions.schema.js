const yup = require('yup');

const versionSchema = yup.object({
    version: yup.string()
        .required('Version is required')
        .matches(/^[0-9]+\.[0-9]+\.[0-9]+$/, 'Version must be in format X.Y.Z (e.g., 1.0.1)'),
    
    changelog: yup.string()
        .required('Changelog is required')
        .min(1, 'Changelog cannot be empty')
        .max(1000, 'Changelog too long')
}).strict();

module.exports = versionSchema; 