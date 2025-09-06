const passport = require('passport');
const crypto = require('crypto');
const User = require('../models/user.model');
const { generateToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { validateRedirectUri } = require('../config/passport');
const { oauthCallbackSchema } = require('../schemas/auth.schema');

// Генерация безопасного state параметра с информацией о redirect_uri
const generateSecureState = (redirectUri) => {
    const stateData = {
        redirect_uri: redirectUri,
        timestamp: Date.now(),
        nonce: crypto.randomBytes(16).toString('hex')
    };
    
    return Buffer.from(JSON.stringify(stateData)).toString('base64');
};

// Парсинг state параметра
const parseState = (state) => {
    try {
        const decoded = Buffer.from(state, 'base64').toString();
        return JSON.parse(decoded);
    } catch (error) {
        console.error('Failed to parse state parameter:', error);
        return null;
    }
};

const githubAuth = (req, res, next) => {
    const redirectUri = req.query.redirect_uri || 'https://dash.moniq.sh/auth/callback';
    
    // Валидируем redirect_uri
    if (!validateRedirectUri(redirectUri)) {
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid redirect URI'
            }
        });
    }
    
    // Генерируем безопасный state с информацией о redirect_uri
    const state = generateSecureState(redirectUri);
    
    // Сохраняем state в сессии
    req.session = req.session || {};
    req.session.oauthState = state;
    
    passport.authenticate('github', { 
        scope: ['user:email'],
        state: state
    })(req, res, next);
};

const githubCallback = (req, res) => {
    console.log('GitHub callback received:', req.query);
    
    // Проверяем наличие state параметра
    if (!req.query.state) {
        console.error('Missing state parameter in GitHub callback');
        return res.status(400).json({
            success: false,
            data: {
                message: 'Missing state parameter'
            }
        });
    }
    
    // Парсим state для получения redirect_uri
    const stateData = parseState(req.query.state);
    if (!stateData || !stateData.redirect_uri) {
        console.error('Invalid state data in GitHub callback');
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid state data'
            }
        });
    }
    
    // Валидируем redirect_uri из state
    if (!validateRedirectUri(stateData.redirect_uri)) {
        console.error('Invalid redirect URI in state:', stateData.redirect_uri);
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid redirect URI in state'
            }
        });
    }
    
    const redirectUri = stateData.redirect_uri;
    const isNativeApp = redirectUri.startsWith('moniqapp://');
    
    // Проверяем timestamp (state не старше 15 минут)
    const stateAge = Date.now() - stateData.timestamp;
    if (stateAge > 15 * 60 * 1000) { // 15 минут
        console.error('State parameter expired:', stateAge);
        return res.status(400).json({
            success: false,
            data: {
                message: 'State parameter expired'
            }
        });
    }
    
    passport.authenticate('github', { session: false }, (err, user) => {
        if (err) {
            console.error('GitHub authentication error:', err);
            
            if (isNativeApp) {
                const errorUrl = `${redirectUri}?error=${encodeURIComponent(err.message)}`;
                return res.redirect(errorUrl);
            }
            
            return res.status(500).json({
                success: false,
                data: {
                    message: 'GitHub authentication error',
                    error: err.message
                }
            });
        }

        if (!user) {
            if (isNativeApp) {
                const errorUrl = `${redirectUri}?error=${encodeURIComponent('GitHub authentication failed')}`;
                return res.redirect(errorUrl);
            }
            
            return res.status(401).json({
                success: false,
                data: {
                    message: 'GitHub authentication failed'
                }
            });
        }

        const token = generateToken({ userId: user._id });
        
        // Для веб-приложений устанавливаем cookie, для мобильных - нет
        if (!isNativeApp) {
            setAuthCookie(res, token);
        }
        
        if (isNativeApp) {
            // Для мобильных приложений - редирект с данными пользователя в URL
            const userData = encodeURIComponent(JSON.stringify({
                id: user._id,
                email: user.email,
                name: user.name,
                avatar: user.avatar,
                provider: 'github',
                token: token  // Токен уже включен
            }));
            
            const redirectUrl = `${redirectUri}?user=${userData}`;
            res.redirect(redirectUrl);
        } else {
            // Для веб-приложений - стандартный редирект
            const redirectUrl = `${redirectUri}?user=${encodeURIComponent(JSON.stringify(user.toPublicJSON()))}`;
            res.redirect(redirectUrl);
        }
    })(req, res);
};

// Google OAuth
const googleAuth = (req, res, next) => {
    const redirectUri = req.query.redirect_uri || 'https://dash.moniq.sh/auth/callback';
    
    // Валидируем redirect_uri
    if (!validateRedirectUri(redirectUri)) {
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid redirect URI'
            }
        });
    }
    
    // Генерируем безопасный state с информацией о redirect_uri
    const state = generateSecureState(redirectUri);
    
    // Сохраняем state в сессии
    req.session = req.session || {};
    req.session.oauthState = state;
    
    passport.authenticate('google', { 
        scope: ['profile', 'email'],
        state: state
    })(req, res, next);
};

const googleCallback = (req, res) => {
    console.log('Google callback received:', req.query);
    
    // Проверяем наличие state параметра
    if (!req.query.state) {
        console.error('Missing state parameter in Google callback');
        return res.status(400).json({
            success: false,
            data: {
                message: 'Missing state parameter'
            }
        });
    }
    
    // Парсим state для получения redirect_uri
    const stateData = parseState(req.query.state);
    if (!stateData || !stateData.redirect_uri) {
        console.error('Invalid state data in Google callback');
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid state data'
            }
        });
    }
    
    // Валидируем redirect_uri из state
    if (!validateRedirectUri(stateData.redirect_uri)) {
        console.error('Invalid redirect URI in state:', stateData.redirect_uri);
        return res.status(400).json({
            success: false,
            data: {
                message: 'Invalid redirect URI in state'
            }
        });
    }
    
    const redirectUri = stateData.redirect_uri;
    const isNativeApp = redirectUri.startsWith('moniqapp://');
    
    // Проверяем timestamp (state не старше 15 минут)
    const stateAge = Date.now() - stateData.timestamp;
    if (stateAge > 15 * 60 * 1000) { // 15 минут
        console.error('State parameter expired:', stateAge);
        return res.status(400).json({
            success: false,
            data: {
                message: 'State parameter expired'
            }
        });
    }
    
    passport.authenticate('google', { session: false }, (err, user) => {
        if (err) {
            console.error('Google authentication error:', err);
            
            if (isNativeApp) {
                const errorUrl = `${redirectUri}?error=${encodeURIComponent(err.message)}`;
                return res.redirect(errorUrl);
            }
            
            return res.status(500).json({
                success: false,
                data: {
                    message: 'Google authentication error',
                    error: err.message
                }
            });
        }

        if (!user) {
            if (isNativeApp) {
                const errorUrl = `${redirectUri}?error=${encodeURIComponent('Google authentication failed')}`;
                return res.redirect(errorUrl);
            }
            
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Google authentication failed'
                }
            });
        }

        const token = generateToken({ userId: user._id });
        
        // Для веб-приложений устанавливаем cookie, для мобильных - нет
        if (!isNativeApp) {
            setAuthCookie(res, token);
        }
        
        if (isNativeApp) {
            // Для мобильных приложений - редирект с данными пользователя в URL
            const userData = encodeURIComponent(JSON.stringify({
                id: user._id,
                email: user.email,
                name: user.name,
                avatar: user.avatar,
                provider: 'google',
                token: token  // Токен уже включен
            }));
            
            const redirectUrl = `${redirectUri}?user=${userData}`;
            res.redirect(redirectUrl);
        } else {
            // Для веб-приложений - стандартный редирект
            const redirectUrl = `${redirectUri}?user=${encodeURIComponent(JSON.stringify(user.toPublicJSON()))}`;
            res.redirect(redirectUrl);
        }
    })(req, res);
};

// Получение профиля текущего пользователя
const getProfile = async (req, res) => {
    try {
        res.json({
            success: true,
            data: {
                message: 'Profile retrieved successfully',
                user: req.user.toPublicJSON()
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

const logout = async (req, res) => {
    try {
        clearAuthCookie(res);
        
        res.json({
            success: true,
            data: {
                message: 'Logged out successfully'
            }
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Logout error'
            }
        });
    }
};

const refreshSession = async (req, res) => {
    try {
        const newToken = generateToken({ userId: req.user._id });
        
        setAuthCookie(res, newToken);
        
        res.json({
            success: true,
            data: {
                message: 'Session refreshed successfully'
            }
        });
    } catch (error) {
        console.error('Refresh session error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Refresh session error'
            }
        });
    }
};

// Обновленный endpoint для обработки OAuth callbacks
const handleOAuthCallback = async (req, res) => {
    try {
        // Валидируем входные данные
        const { code, state, provider, redirect_uri } = await oauthCallbackSchema.validate(req.body);
        
        // Определяем тип приложения
        const isNativeApp = redirect_uri && redirect_uri.startsWith('moniqapp://');
        
        // Здесь должна быть логика обработки OAuth callback
        // Для демонстрации возвращаем успешный ответ
        
        if (isNativeApp) {
            // Для мобильных приложений возвращаем данные в специальном формате
            res.json({
                success: true,
                data: {
                    message: 'OAuth callback processed successfully',
                    app_type: 'native',
                    redirect_uri: redirect_uri
                }
            });
        } else {
            // Для веб-приложений - стандартный ответ
            res.json({
                success: true,
                data: {
                    message: 'OAuth callback processed successfully',
                    app_type: 'web'
                }
            });
        }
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
        
        console.error('OAuth callback error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'OAuth callback error'
            }
        });
    }
};

// Получение токена для PWA (без cookie)
const getToken = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'User not authenticated'
                }
            });
        }

        const token = generateToken({ userId: req.user._id });
        
        res.json({
            success: true,
            data: {
                message: 'Token generated successfully',
                token: token,
                user: req.user.toPublicJSON()
            }
        });
    } catch (error) {
        console.error('Get token error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

module.exports = {
    githubAuth,
    githubCallback,
    googleAuth,
    googleCallback,
    getProfile,
    logout,
    refreshSession,
    handleOAuthCallback,
    getToken
}; 