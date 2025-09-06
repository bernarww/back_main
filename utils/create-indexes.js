const mongoose = require('mongoose');
const DownloadStats = require('../models/download-stats.model');
const AlertAnalytics = require('../models/alert-analytics.model');
const ServiceAnalytics = require('../models/service-analytics.model');

const createIndexes = async () => {
    try {
        console.log('🔧 Creating MongoDB indexes...');
        
        // DownloadStats indexes
        const downloadStatsCollection = DownloadStats.collection;
        await downloadStatsCollection.createIndex({ serverToken: 1 }, { unique: true, sparse: true });
        await downloadStatsCollection.createIndex({ userId: 1, isServer: 1 });
        await downloadStatsCollection.createIndex({ userId: 1, hostname: 1 }, { unique: true, sparse: true });
        await downloadStatsCollection.createIndex({ timestamp: -1 });
        await downloadStatsCollection.createIndex({ platform: 1, architecture: 1 });
        await downloadStatsCollection.createIndex({ ip: 1 }); // Non-unique index on IP
        
        // AlertAnalytics indexes - оптимизированные для быстрых запросов
        const alertAnalyticsCollection = AlertAnalytics.collection;
        // Основной составной индекс для пагинации (самый важный)
        await alertAnalyticsCollection.createIndex({ user_token: 1, timestamp: -1 }, { background: true });
        // Составной индекс для фильтрации по серверу + сортировка
        await alertAnalyticsCollection.createIndex({ user_token: 1, server_token: 1, timestamp: -1 }, { background: true });
        // Составной индекс для фильтрации по типу алерта + сортировка
        await alertAnalyticsCollection.createIndex({ user_token: 1, alert_type: 1, timestamp: -1 }, { background: true });
        // Индекс только по timestamp для быстрой очистки старых записей
        await alertAnalyticsCollection.createIndex({ timestamp: 1 }, { background: true });
        // Специальный индекс для aggregation $unionWith (для getUnifiedAnalytics)
        await alertAnalyticsCollection.createIndex({ user_token: 1, timestamp: -1, _id: 1 }, { background: true });
        // Удаляем индексы process_analytics - они замедляют вставки
        
        // ServiceAnalytics indexes - оптимизированные для быстрых запросов
        const serviceAnalyticsCollection = ServiceAnalytics.collection;
        // Основной составной индекс для пагинации (самый важный)
        await serviceAnalyticsCollection.createIndex({ user_token: 1, timestamp: -1 }, { background: true });
        // Составной индекс для фильтрации по серверу + сортировка
        await serviceAnalyticsCollection.createIndex({ user_token: 1, server_token: 1, timestamp: -1 }, { background: true });
        // Составной индекс для фильтрации по типу события + сортировка
        await serviceAnalyticsCollection.createIndex({ user_token: 1, event_type: 1, timestamp: -1 }, { background: true });
        // Составной индекс для фильтрации по имени сервиса + сортировка
        await serviceAnalyticsCollection.createIndex({ user_token: 1, service_name: 1, timestamp: -1 }, { background: true });
        // Индекс только по timestamp для быстрой очистки старых записей
        await serviceAnalyticsCollection.createIndex({ timestamp: 1 }, { background: true });
        // Специальный индекс для aggregation $unionWith (для getUnifiedAnalytics)
        await serviceAnalyticsCollection.createIndex({ user_token: 1, timestamp: -1, _id: 1 }, { background: true });
        // Удаляем индексы process_analytics - они замедляют вставки
        
        console.log('✅ All indexes created successfully!');
    } catch (error) {
        console.error('❌ Error creating indexes:', error);
    }
};

module.exports = { createIndexes }; 