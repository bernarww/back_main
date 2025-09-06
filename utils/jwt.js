const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const generateToken = (payload) => {    
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN
    });
};

const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        throw new Error('Invalid token');
    }
};

const extractTokenFromHeader = (authHeader) => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.substring(7);
};

const setAuthCookie = (res, token) => {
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

    if (res.req.headers.host === 'api.moniq.sh') {
        cookieOptions.domain = '.moniq.sh';
        cookieOptions.secure = true;
        cookieOptions.sameSite = 'none';
    }

    res.cookie('auth_token', token, cookieOptions);
};

const clearAuthCookie = (res) => {
    const cookieOptions = {
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    };
    
    if (process.env.NODE_ENV === 'production') {
        cookieOptions.domain = '.moniq.sh';
        cookieOptions.secure = true;
    }

    if (res.req.headers.host === 'api.moniq.sh') {
        cookieOptions.domain = '.moniq.sh';
        cookieOptions.secure = true;
        cookieOptions.sameSite = 'none';
    }
    
    res.clearCookie('auth_token', cookieOptions);
};

module.exports = {
    generateToken,
    verifyToken,
    extractTokenFromHeader,
    setAuthCookie,
    clearAuthCookie
}; 