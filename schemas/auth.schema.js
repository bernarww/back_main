const yup = require('yup');

const registerSchema = yup.object({
    email: yup.string()
        .email('Invalid email format')
        .required('Email is required'),
    password: yup.string()
        .min(6, 'Password must be at least 6 characters')
        .required('Password is required'),
    name: yup.string()
        .min(2, 'Name must be at least 2 characters')
        .required('Name is required')
}).strict();

const loginSchema = yup.object({
    email: yup.string()
        .email('Invalid email format')
        .required('Email is required'),
    password: yup.string()
        .required('Password is required')
}).strict();

// Схема для OAuth callback
const oauthCallbackSchema = yup.object({
    code: yup.string()
        .required('Authorization code is required'),
    state: yup.string()
        .required('State parameter is required'),
    provider: yup.string()
        .oneOf(['github', 'google'], 'Invalid OAuth provider')
        .required('Provider is required'),
    redirect_uri: yup.string()
        .test('valid-redirect-uri', 'Invalid redirect URI', function(value) {
            if (!value) return true; // Опциональное поле
            
            const allowedSchemes = [
                'http://localhost',
                'https://dash.moniq.sh',
                'https://moniq.sh',
                'https://pwa.moniq.sh',      // Добавляем поддержку pwa.moniq.sh
                'moniqapp://'                // Разрешаем любые moniqapp:// схемы
            ];
            
            return allowedSchemes.some(scheme => 
                value.startsWith(scheme)
            );
        })
}).strict();

module.exports = {
    registerSchema,
    loginSchema,
    oauthCallbackSchema
};