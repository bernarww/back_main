const jwt = require('jsonwebtoken');

const generateAdminToken = (adminId) => {
    return jwt.sign(
        { adminId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

const verifyAdminToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

const extractAdminTokenFromHeader = (authHeader) => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.substring(7);
};

const setAdminAuthCookie = (res, token) => {
    const cookieOptions = {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    };

    if (process.env.NODE_ENV === 'production') {
        cookieOptions.domain = '.moniq.sh';
        cookieOptions.secure = true;
    }

    res.cookie('admin_auth_token', token, cookieOptions);
};

const clearAdminAuthCookie = (res) => {
    const cookieOptions = {};
    
    if (process.env.NODE_ENV === 'production') {
        cookieOptions.domain = '.moniq.sh';
    }
    
    res.clearCookie('admin_auth_token', cookieOptions);
};

module.exports = {
    generateAdminToken,
    verifyAdminToken,
    extractAdminTokenFromHeader,
    setAdminAuthCookie,
    clearAdminAuthCookie
}; 