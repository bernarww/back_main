const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: false,
        lowercase: true,
        trim: true,
        default: undefined
    },
    avatar: {
        type: String
    },
    // GitHub OAuth
    githubId: {
        type: String,
        unique: true,
        sparse: true
    },
    githubUsername: String,
    // Google OAuth
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    // Статус аккаунта
    isActive: {
        type: Boolean,
        default: true
    },
    // Время последнего входа
    lastLogin: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Метод для получения публичных данных пользователя
userSchema.methods.toPublicJSON = function() {
    return {
        id: this._id,
        email: this.email,
        name: this.name,
        avatar: this.avatar,
        lastLogin: this.lastLogin,
        createdAt: this.createdAt
    };
};

const User = mongoose.model('User', userSchema);

module.exports = User; 