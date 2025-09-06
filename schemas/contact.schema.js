const yup = require('yup');

/**
 * Схема валидации для contact form
 */
const contactSchema = yup.object().shape({
    first_name: yup
        .string()
        .trim()
        .required('First name is required')
        .min(1, 'First name cannot be empty')
        .max(255, 'First name must be less than 255 characters')
        .matches(/^[a-zA-Z\s\-']+$/, 'First name can only contain letters, spaces, hyphens, and apostrophes'),

    last_name: yup
        .string()
        .trim()
        .required('Last name is required')
        .min(1, 'Last name cannot be empty')
        .max(255, 'Last name must be less than 255 characters')
        .matches(/^[a-zA-Z\s\-']+$/, 'Last name can only contain letters, spaces, hyphens, and apostrophes'),

    email: yup
        .string()
        .trim()
        .required('Email is required')
        .email('Please provide a valid email address')
        .max(255, 'Email must be less than 255 characters')
        .lowercase(),

    company: yup
        .string()
        .trim()
        .nullable()
        .max(255, 'Company name must be less than 255 characters'),

    interested_plan: yup
        .string()
        .required('Please select an interested plan')
        .oneOf(['Free', 'Starter', 'Professional', 'Enterprise'], 'Invalid plan selection'),

    message: yup
        .string()
        .trim()
        .required('Message is required')
        .min(1, 'Message cannot be empty')
        .max(2000, 'Message must be less than 2000 characters'),

    turnstile_token: yup
        .string()
        .required('Security verification is required')
        .min(1, 'Security verification token cannot be empty')
});

module.exports = {
    contactSchema
};
