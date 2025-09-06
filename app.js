require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const globalApiLimiter = require('./middlewares/global-api-limiter');

console.log('🔧 Environment:', {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    ORIGINS: process.env.ORIGINS
});

const { passport } = require('./config/passport');
const { createIndexes } = require('./utils/create-indexes');
const { initializeCronJobs, stopCronJobs } = require('./utils/cron-scheduler');

const api = require('./routes');

const app = express();


const PORT = process.env.PORT;
const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI).then(async () => {
    console.log('Connected to MongoDB');
    await createIndexes();
    
    // Инициализируем cron jobs после подключения к БД
    const cronJobs = initializeCronJobs();
    
    // Graceful shutdown для cron jobs
    process.on('SIGTERM', () => {
        console.log('SIGTERM received, stopping cron jobs...');
        stopCronJobs(cronJobs);
        process.exit(0);
    });
    
    process.on('SIGINT', () => {
        console.log('SIGINT received, stopping cron jobs...');
        stopCronJobs(cronJobs);
        process.exit(0);
    });
    
}).catch((error) => {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
});

app.use(morgan('dev'));

// Настройка trust proxy для безопасного rate limiting
app.set('trust proxy', 1); // Доверяем только первому прокси (CLI)

// Сжатие ответов для ускорения передачи данных
app.use(compression({
    filter: (req, res) => {
        if (req.headers['x-no-compression']) {
            return false;
        }
        return compression.filter(req, res);
    },
    level: 6, // Баланс между скоростью и степенью сжатия
    threshold: 1024 // Сжимать только ответы больше 1KB
}));

app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Настройка сессий для OAuth state
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 15 * 60 * 1000 // 15 минут для OAuth state
    }
}));

const corsOptions = {
    origin: function (origin, callback) {
        if (process.env.NODE_ENV === 'development') {
            const allowedOrigins = [
                'http://localhost:3000',
                'http://localhost:5173', 
                'http://localhost:5174',
                'https://dash.moniq.sh',
                'https://pwa.moniq.sh',      // Добавляем поддержку pwa.moniq.sh
                "https://982deaa152b5.ngrok-free.app"
            ];
            
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        } else {
            const allowedOrigins = process.env.ORIGINS ? process.env.ORIGINS.split(',') : ['https://dash.moniq.sh', 'https://pwa.moniq.sh'];  // Добавляем pwa.moniq.sh
            
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type', 
        'Authorization',           // Добавляем Authorization для Bearer токенов
        'X-Requested-With',
        'X-User-Token',        // Добавляем для фронта
        'X-Server-Token',      // Добавляем для фронта
        'X-Platform',          // Добавляем для CLI
        'X-Version'            // Добавляем для CLI
    ],
    credentials: true,
    maxAge: 86400              // Кэшируем preflight на 24 часа
};

app.use(cors(corsOptions));

app.use(express.urlencoded({ extended: true }));

app.use(passport.initialize());

// Применяем глобальный rate limiter ко всем API
app.use('/api', globalApiLimiter);

app.use('/api', api);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        data: {
            message: 'Route not found',
            path: req.originalUrl,
            method: req.method
        }
    });
});

app.use((err, req, res, next) => {
    console.error('Global error:', err);
    res.status(500).json({
        success: false,
        data: {
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});