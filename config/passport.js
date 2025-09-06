const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/user.model');
const mongoose = require('mongoose');

// Функция валидации redirect URI
const validateRedirectUri = (redirectUri) => {
    if (!redirectUri) return false;
    
    const allowedSchemes = [
        'http://localhost',
        'https://dash.moniq.sh',
        'https://moniq.sh',
        'https://pwa.moniq.sh',
        'moniqapp://',
        'moniqsh:'
    ];
    
    return allowedSchemes.some(scheme => 
        redirectUri.startsWith(scheme)
    );
};

// Функция валидации email
const validateEmail = (email) => {
    if (!email) return null;
    
    // Проверяем формат email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return null;
    
    // Проверяем что email не слишком длинный
    if (email.length > 254) return null;
    
    return email.toLowerCase().trim();
};

// GitHub OAuth Strategy
passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: `${process.env.API_URL || 'https://api.moniq.sh/api'}/auth/github/callback`
}, async (accessToken, refreshToken, profile, done) => {
    try {
        console.log('GitHub profile received:', {
            id: profile.id,
            username: profile.username,
            displayName: profile.displayName,
            emails: profile.emails,
            photos: profile.photos
        });
        
        // Ищем пользователя по GitHub ID
        let user = await User.findOne({ githubId: profile.id });

        if (!user) {
            // Валидируем email
            const email = validateEmail(profile.emails?.[0]?.value);
            
            // Проверяем есть ли пользователь с таким email
            if (email) {
                const existingUserWithEmail = await User.findOne({ email });
                if (existingUserWithEmail) {
                    // Связываем существующий аккаунт с GitHub
                    existingUserWithEmail.githubId = profile.id;
                    existingUserWithEmail.githubUsername = profile.username;
                    // Обновляем данные если нужно
                    if (!existingUserWithEmail.name) {
                        existingUserWithEmail.name = profile.displayName || profile.username;
                    }
                    if (!existingUserWithEmail.avatar) {
                        existingUserWithEmail.avatar = profile.photos?.[0]?.value;
                    }
                    existingUserWithEmail.lastLogin = new Date();
                    await existingUserWithEmail.save();
                    return done(null, existingUserWithEmail);
                }
            }

            // Создаем нового пользователя
            user = new User({
                githubId: profile.id,
                githubUsername: profile.username,
                name: profile.displayName || profile.username,
                avatar: profile.photos?.[0]?.value
            });
            
            // Добавляем email только если он есть
            if (email) {
                user.email = email;
            }
            
            await user.save();
        } else {
            // Обновляем время последнего входа
            user.lastLogin = new Date();
            await user.save();
        }

        return done(null, user);
    } catch (error) {
        return done(error, null);
    }
}));

// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${process.env.API_URL || 'https://api.moniq.sh/api'}/auth/google/callback`
}, async (accessToken, refreshToken, profile, done) => {
    try {
        // Ищем пользователя по Google ID
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
            // Валидируем email
            const email = validateEmail(profile.emails?.[0]?.value);
            
            // Проверяем есть ли пользователь с таким email
            if (email) {
                const existingUserWithEmail = await User.findOne({ email });
                if (existingUserWithEmail) {
                    // Связываем существующий аккаунт с Google
                    existingUserWithEmail.googleId = profile.id;
                    // Обновляем данные если нужно
                    if (!existingUserWithEmail.name) {
                        existingUserWithEmail.name = profile.displayName;
                    }
                    if (!existingUserWithEmail.avatar) {
                        existingUserWithEmail.avatar = profile.photos?.[0]?.value;
                    }
                    existingUserWithEmail.lastLogin = new Date();
                    await existingUserWithEmail.save();
                    return done(null, existingUserWithEmail);
                }
            }

            // Создаем нового пользователя
            user = new User({
                googleId: profile.id,
                name: profile.displayName,
                avatar: profile.photos?.[0]?.value
            });
            
            // Добавляем email только если он есть
            if (email) {
                user.email = email;
            }
            
            await user.save();
        } else {
            // Обновляем время последнего входа
            user.lastLogin = new Date();
            await user.save();
        }

        return done(null, user);
    } catch (error) {
        return done(error, null);
    }
}));

// Сериализация пользователя для сессии (если нужно)
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        // Проверяем валидность ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return done(new Error('Invalid user ID format'), null);
        }
        
        const user = await User.findById(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

module.exports = {
    passport,
    validateRedirectUri
}; 