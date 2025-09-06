const Admin = require('../models/admin.model');
const { adminLoginSchema } = require('../schemas/admin.schema');
const { generateAdminToken, setAdminAuthCookie, clearAdminAuthCookie } = require('../utils/admin-jwt');

// Вход админа
const loginAdmin = async (req, res) => {
    try {
        const { email, password } = await adminLoginSchema.validate(req.body);

        // Ищем админа по email
        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid email or password'
                }
            });
        }

        // Проверяем активность аккаунта
        if (!admin.isActive) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Admin account is deactivated'
                }
            });
        }

        // Проверяем пароль
        const isPasswordValid = await admin.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid email or password'
                }
            });
        }

        // Генерируем токен
        const token = generateAdminToken(admin._id);

        // Устанавливаем HttpOnly cookie
        setAdminAuthCookie(res, token);

        // Обновляем время последнего входа
        admin.lastLogin = new Date();
        await admin.save();

        return res.status(200).json({
            success: true,
            data: {
                message: 'Admin login successful',
                admin: admin.toPublicJSON()
            }
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                data: {
                    message: 'Validation failed',
                    error: error.message
                }
            });
        }

        return res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

// Получение профиля админа
const getAdminProfile = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            data: {
                message: 'Admin profile retrieved successfully',
                admin: req.admin.toPublicJSON()
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

// Новый эндпоинт для logout админа
const logoutAdmin = async (req, res) => {
    try {
        // Очищаем HttpOnly cookie
        clearAdminAuthCookie(res);
        
        res.json({
            success: true,
            data: {
                message: 'Admin logged out successfully'
            }
        });
    } catch (error) {
        console.error('Admin logout error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Admin logout error'
            }
        });
    }
};

// Новый эндпоинт для обновления сессии админа
const refreshAdminSession = async (req, res) => {
    try {
        // Генерируем новый токен
        const newToken = generateAdminToken(req.admin._id);
        
        // Устанавливаем новый HttpOnly cookie
        setAdminAuthCookie(res, newToken);
        
        res.json({
            success: true,
            data: {
                message: 'Admin session refreshed successfully'
            }
        });
    } catch (error) {
        console.error('Refresh admin session error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Refresh admin session error'
            }
        });
    }
};

module.exports = {
    loginAdmin,
    getAdminProfile,
    logoutAdmin,
    refreshAdminSession
}; 