const { verifyAdminToken } = require('../utils/admin-jwt');
const Admin = require('../models/admin.model');
const mongoose = require('mongoose');

const authenticateAdmin = async (req, res, next) => {
    try {
        let token = req.cookies.admin_auth_token;

        // Если нет cookie, проверяем Authorization header (для PWA и мобильных приложений)
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Admin access token required'
                }
            });
        }

        const decoded = verifyAdminToken(token);
        
        // Проверяем валидность ObjectId
        if (!mongoose.Types.ObjectId.isValid(decoded.adminId)) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid admin ID format'
                }
            });
        }
        
        const admin = await Admin.findById(decoded.adminId);

        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid or inactive admin account'
                }
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            data: {
                message: 'Invalid admin token'
            }
        });
    }
};

module.exports = {
    authenticateAdmin
}; 