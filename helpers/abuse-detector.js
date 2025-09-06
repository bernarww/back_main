const DownloadStats = require("../models/download-stats.model");

async function detectAbuse(ip) {
    console.log('🔍 Checking abuse for IP:', ip);
    
    if (!ip || ip === '127.0.0.1' || ip === '::1') {
        console.log('✅ Local IP, no abuse check needed');
        return false;
    }

    try {
        // Проверяем только записи БЕЗ серверов (простые скачивания)
        const existingRecord = await DownloadStats.findOne({ 
            ip: ip, 
            isServer: { $ne: true } // Исключаем серверы
        });
        console.log('📊 Existing download record found:', !!existingRecord);

        if (existingRecord) {
            console.log(`❌ Duplicate IP for download detected: ${ip}, record ID: ${existingRecord._id}`);
            return true; // Abuse только для дублирования скачиваний
        }

        console.log('✅ No abuse detected for IP:', ip);
        return false;
    } catch (error) {
        console.error('❌ Error in detectAbuse:', error);
        return false;
    }
}

module.exports = {
    detectAbuse
}; 