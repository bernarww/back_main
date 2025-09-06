const { CronJob } = require('cron');
const AlertAnalytics = require('../models/alert-analytics.model');
const ServiceAnalytics = require('../models/service-analytics.model');

/**
 * Минимальная очистка метрик старше 1 дня
 */
const runMinimalCleanup = async () => {
    try {
        const oneDayAgo = Math.floor(Date.now() / 1000) - (24 * 60 * 60);
        
        const [alertResult, serviceResult] = await Promise.all([
            AlertAnalytics.deleteMany({ timestamp: { $lt: oneDayAgo } }),
            ServiceAnalytics.deleteMany({ timestamp: { $lt: oneDayAgo } })
        ]);
        
        const totalDeleted = alertResult.deletedCount + serviceResult.deletedCount;
        
        if (totalDeleted > 0) {
            console.log(`🧹 Deleted ${totalDeleted} old metrics (${alertResult.deletedCount} alerts, ${serviceResult.deletedCount} services)`);
        }
        
        return totalDeleted;
    } catch (error) {
        console.error('❌ Cleanup error:', error);
        return 0;
    }
};

/**
 * Инициализация минимального cron job
 */
const initializeCronJobs = () => {
    console.log('⏰ Starting minimal metrics cleanup cron...');
    
    // Запускаем очистку сразу при старте
    console.log('🧹 Running initial cleanup on startup...');
    runMinimalCleanup().catch(error => {
        console.error('❌ Initial cleanup error:', error);
    });
    
    // Cron job для очистки метрик каждый час
    const cleanupJob = new CronJob(
        '0 0 * * * *', // Каждый час
        runMinimalCleanup,
        null,
        true,
        'Europe/Moscow'
    );
    
    console.log('✅ Cleanup cron initialized (hourly)');
    
    return { cleanupJob };
};

/**
 * Остановка cron job
 */
const stopCronJobs = (jobs) => {
    if (jobs.cleanupJob) {
        jobs.cleanupJob.stop();
    }
};

module.exports = {
    initializeCronJobs,
    stopCronJobs,
    runMinimalCleanup // Экспортируем для тестирования
};
