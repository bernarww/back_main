const yup = require('yup');
const AlertAnalytics = require('../models/alert-analytics.model');
const ServiceAnalytics = require('../models/service-analytics.model');
const User = require('../models/user.model');
const DownloadStats = require('../models/download-stats.model');
const alertAnalyticsSchema = require('../schemas/alert-analytics.schema');
const serviceAnalyticsSchema = require('../schemas/service-analytics.schema');
const { getClientIP } = require('../helpers/ip-normalizer');

// Утилитарная функция для нормализации параметров пагинации
const normalizePaginationParams = (limit, offset) => {
    // Обрабатываем случаи когда параметры могут быть undefined, null, или строкой
    // ВАЖНО: parseInt("0") возвращает 0, но 0 является falsy значением в JS
    const limitNum = limit !== undefined && limit !== null ? parseInt(limit, 10) : 20; // Уменьшили с 100 до 20
    const offsetNum = offset !== undefined && offset !== null ? parseInt(offset, 10) : 0;
    
    // Валидация: limit должен быть > 0, offset должен быть >= 0 (макс лимит 100 для безопасности)
    const validLimit = limitNum > 0 && limitNum <= 100 ? limitNum : 20;
    const validOffset = offsetNum >= 0 ? offsetNum : 0;
    
    console.log('🔧 Pagination normalization:', {
        originalLimit: limit,
        originalOffset: offset,
        limitNum,
        offsetNum,
        validLimit,
        validOffset
    });
    
    return { limitNum: validLimit, offsetNum: validOffset };
};

/**
 * Создает запись об алерте
 */
const createAlertAnalytics = async (req, res) => {
    try {
        console.log('🚨 === ALERT ANALYTICS REQUEST START ===');
        console.log('📥 Alert analytics request received:', {
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            platform: req.headers['x-platform'],
            version: req.headers['x-version'],
            body: req.body
        });
        
        console.log('🔍 Step 1: Validating alert analytics with Yup schema...');
        const validatedData = await alertAnalyticsSchema.validate(req.body);
        console.log('✅ Step 1: Alert analytics validation passed');
        
        const userAgent = req.headers['user-agent'];
        const platform = req.headers['x-platform'];
        const version = req.headers['x-version'];

        console.log('🔍 Step 2: Validating headers:', {
            userAgent,
            platform,
            version
        });

        if (userAgent !== 'Moniq-CLI/1.0.0' || !platform || !version) {
            console.log('❌ Step 2: Invalid headers detected');
            return res.status(403).json({ 
                success: false, 
                data: {
                    message: 'Invalid headers'
                }
            });
        }
        
        console.log('✅ Step 2: Headers validation passed');

        console.log('🔍 Step 3: Validating timestamp...');
        const requestTime = parseInt(validatedData.timestamp, 10);
        const currentTime = Math.floor(Date.now() / 1000);
        
        console.log('📅 Timestamp validation:', {
            requestTime,
            currentTime,
            difference: currentTime - requestTime,
            maxAllowed: 300
        });
        
        if (currentTime - requestTime > 300) {
            console.log('❌ Step 3: Request too old');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Request too old'
                }
            });
        }
        
        if (requestTime > currentTime) {
            console.log('❌ Step 3: Timestamp cannot be in the future');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Timestamp cannot be in the future'
                }
            });
        }
        
        console.log('✅ Step 3: Timestamp validation passed');

        console.log('🔍 Step 4: Validating user token...');
        // Проверяем что пользователь существует
        const user = await User.findById(validatedData.user_token);
        if (!user) {
            console.log('❌ Step 4: User not found');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Invalid user token'
                }
            });
        }
        console.log('✅ Step 4: User found:', {
            userId: user._id,
            userEmail: user.email
        });

        console.log('🔍 Step 5: Validating server token and ownership...');
        // Проверяем что сервер существует и принадлежит пользователю
        const server = await DownloadStats.findOne({
            serverToken: validatedData.server_token,
            userId: user._id,
            isServer: true
        });
        
        if (!server) {
            console.log('❌ Step 5: Server not found or not owned by user');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Invalid server token'
                }
            });
        }
        console.log('✅ Step 5: Server found and ownership verified:', {
            serverId: server._id,
            hostname: server.hostname,
            platform: server.platform
        });

        console.log('🚀 Step 6: Creating alert analytics record...');
        // Создаем запись об алерте
        const alertAnalytics = new AlertAnalytics({
            user_token: validatedData.user_token,
            server_token: validatedData.server_token,
            alert_type: validatedData.alert_type,
            timestamp: validatedData.timestamp,
            server_info: validatedData.server_info,
            metrics: validatedData.metrics,
            thresholds: validatedData.thresholds,
            alerts: validatedData.alerts,
            process_analytics: validatedData.process_analytics // ✅ Добавляем process_analytics
        });

        console.log('💾 Step 6: Saving alert analytics record...');
        
        // Дополнительное логирование process_analytics перед сохранением
        if (alertAnalytics.process_analytics) {
            console.log('🔍 Process Analytics Before Save:');
            console.log('   Top CPU Processes Count:', alertAnalytics.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', alertAnalytics.process_analytics.top_memory_processes?.length || 0);
            console.log('   Process Summary:', alertAnalytics.process_analytics.process_summary);
        }
        
        await alertAnalytics.save();
        console.log('✅ Step 6: Alert analytics record saved successfully');
        
        // Проверяем что сохранилось в базе
        const savedRecord = await AlertAnalytics.findById(alertAnalytics._id);
        if (savedRecord.process_analytics) {
            console.log('🔍 Process Analytics After Save:');
            console.log('   Top CPU Processes Count:', savedRecord.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', savedRecord.process_analytics.top_memory_processes?.length || 0);
        }
        
        console.log('🎉 === ALERT ANALYTICS REQUEST COMPLETED SUCCESSFULLY ===');
        res.status(201).json({
            success: true,
            data: {
                message: 'Alert analytics saved',
                alert_id: alertAnalytics._id
            }
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Validation failed',
                    error: error.errors[0]
                }
            });
        }
        
        console.error('Alert analytics error:', error);
        res.status(500).json({ 
            success: false, 
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Создает запись о событии сервиса
 */
const createServiceAnalytics = async (req, res) => {
    try {
        console.log('📊 === SERVICE ANALYTICS REQUEST START ===');
        console.log('📥 Service analytics request received:', {
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            platform: req.headers['x-platform'],
            version: req.headers['x-version'],
            body: req.body
        });
        
        // Детальное логирование process_analytics для отладки
        if (req.body.process_analytics) {
            console.log('🔍 Process Analytics Debug Info:');
            console.log('   Top CPU Processes Count:', req.body.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', req.body.process_analytics.top_memory_processes?.length || 0);
            
            if (req.body.process_analytics.top_cpu_processes && req.body.process_analytics.top_cpu_processes.length > 0) {
                console.log('   First CPU Process Status:', req.body.process_analytics.top_cpu_processes[0].status);
                console.log('   First CPU Process Priority:', req.body.process_analytics.top_cpu_processes[0].priority);
            }
            
            if (req.body.process_analytics.top_memory_processes && req.body.process_analytics.top_memory_processes.length > 0) {
                console.log('   First Memory Process Status:', req.body.process_analytics.top_memory_processes[0].status);
                console.log('   First Memory Process Priority:', req.body.process_analytics.top_memory_processes[0].priority);
            }
            
            // Дополнительное логирование структуры данных
            console.log('🔍 Process Analytics Structure:');
            console.log('   Raw process_analytics:', JSON.stringify(req.body.process_analytics, null, 2));
        }
        
        console.log('🔍 Step 1: Validating service analytics with Yup schema...');
        const validatedData = await serviceAnalyticsSchema.validate(req.body);
        console.log('✅ Step 1: Service analytics validation passed');
        
        // Логируем validatedData для отладки
        console.log('🔍 Validated Data process_analytics:');
        if (validatedData.process_analytics) {
            console.log('   Top CPU Processes Count:', validatedData.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', validatedData.process_analytics.top_memory_processes?.length || 0);
            console.log('   Process Summary:', validatedData.process_analytics.process_summary);
        }
        
        const userAgent = req.headers['user-agent'];
        const platform = req.headers['x-platform'];
        const version = req.headers['x-version'];

        console.log('🔍 Step 2: Validating headers:', {
            userAgent,
            platform,
            version
        });

        if (userAgent !== 'Moniq-CLI/1.0.0' || !platform || !version) {
            console.log('❌ Step 2: Invalid headers detected');
            return res.status(403).json({ 
                success: false, 
                data: {
                    message: 'Invalid headers'
                }
            });
        }
        
        console.log('✅ Step 2: Headers validation passed');

        console.log('🔍 Step 3: Validating timestamp...');
        const requestTime = parseInt(validatedData.timestamp, 10);
        const currentTime = Math.floor(Date.now() / 1000);
        
        console.log('📅 Timestamp validation:', {
            requestTime,
            currentTime,
            difference: currentTime - requestTime,
            maxAllowed: 300
        });
        
        if (currentTime - requestTime > 300) {
            console.log('❌ Step 3: Request too old');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Request too old'
                }
            });
        }
        
        if (requestTime > currentTime) {
            console.log('❌ Step 3: Timestamp cannot be in the future');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Timestamp cannot be in the future'
                }
            });
        }
        
        console.log('✅ Step 3: Timestamp validation passed');

        console.log('🔍 Step 4: Validating user token...');
        // Проверяем что пользователь существует
        const user = await User.findById(validatedData.user_token);
        if (!user) {
            console.log('❌ Step 4: User not found');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Invalid user token'
                }
            });
        }
        console.log('✅ Step 4: User found:', {
            userId: user._id,
            userEmail: user.email
        });

        console.log('🔍 Step 5: Validating server token...');
        // Проверяем что сервер существует и принадлежит пользователю
        const server = await DownloadStats.findOne({
            serverToken: validatedData.server_token,
            userId: user._id,
            isServer: true
        });
        
        if (!server) {
            console.log('❌ Step 5: Server not found or not owned by user');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Invalid server token'
                }
            });
        }
        console.log('✅ Step 5: Server found:', {
            serverId: server._id,
            hostname: server.hostname,
            platform: server.platform
        });

        console.log('🚀 Step 6: Creating service analytics record...');
        // Создаем запись о событии сервиса
        const serviceAnalytics = new ServiceAnalytics({
            user_token: validatedData.user_token,
            server_token: validatedData.server_token,
            event_type: validatedData.event_type,
            timestamp: validatedData.timestamp,
            server_info: validatedData.server_info,
            metrics: validatedData.metrics,
            service_name: validatedData.service_name,
            service_status: validatedData.service_status,
            service_pid: validatedData.service_pid,
            service_uptime: validatedData.service_uptime,
            error_message: validatedData.error_message,
            process_analytics: validatedData.process_analytics // ✅ Добавляем process_analytics
        });

        console.log('💾 Step 6: Saving service analytics record...');
        
        // Дополнительное логирование process_analytics перед сохранением
        if (serviceAnalytics.process_analytics) {
            console.log('🔍 Process Analytics Before Save:');
            console.log('   Top CPU Processes Count:', serviceAnalytics.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', serviceAnalytics.process_analytics.top_memory_processes?.length || 0);
            console.log('   Process Summary:', serviceAnalytics.process_analytics.process_summary);
        }
        
        await serviceAnalytics.save();
        console.log('✅ Step 6: Service analytics record saved successfully');
        
        // Проверяем что сохранилось в базе
        const savedRecord = await ServiceAnalytics.findById(serviceAnalytics._id);
        if (savedRecord.process_analytics) {
            console.log('🔍 Process Analytics After Save:');
            console.log('   Top CPU Processes Count:', savedRecord.process_analytics.top_cpu_processes?.length || 0);
            console.log('   Top Memory Processes Count:', savedRecord.process_analytics.top_memory_processes?.length || 0);
        }
        
        console.log('🎉 === SERVICE ANALYTICS REQUEST COMPLETED SUCCESSFULLY ===');
        res.status(201).json({
            success: true,
            data: {
                message: 'Service event analytics saved',
                event_id: serviceAnalytics._id
            }
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            console.log('❌ Validation error:', error.errors);
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Validation failed',
                    error: error.errors[0]
                }
            });
        }
        
        console.error('❌ Service analytics error:', error);
        res.status(500).json({ 
            success: false, 
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Получает аналитику алертов для пользователя
 */
const getAlertAnalytics = async (req, res) => {
    try {
        // Get alert analytics request
        
        const { 
            limit, 
            offset,
            start_date,      // Фильтр по начальной дате (Unix timestamp)
            end_date,        // Фильтр по конечной дате (Unix timestamp)
            alert_type,      // Фильтр по типу алерта
            server_token,    // Фильтр по конкретному серверу
            include_processes = 'true' // По умолчанию включаем процессы
        } = req.query;
        
        // Нормализуем параметры пагинации
        const { limitNum, offsetNum } = normalizePaginationParams(limit, offset);
        
        console.log('🔍 Normalized pagination parameters:', {
            originalLimit: limit,
            originalOffset: offset,
            normalizedLimit: limitNum,
            normalizedOffset: offsetNum
        });
        
        // 1. Строим фильтр
        const filter = {
            user_token: req.user._id.toString()
        };
        
        // Фильтр по типу алерта
        if (alert_type) {
            filter.alert_type = alert_type;
        }
        
        // Фильтр по серверу
        if (server_token) {
            filter.server_token = server_token;
        }
        
        // Фильтр по времени
        if (start_date || end_date) {
            filter.timestamp = {};
            if (start_date) {
                filter.timestamp.$gte = parseInt(start_date, 10);
            }
            if (end_date) {
                filter.timestamp.$lte = parseInt(end_date, 10);
            }
        }
        
        // 2. Получаем записи с фильтром и пагинацией (БЕЗ count для скорости)
        // Querying alerts with pagination
        
        let query = AlertAnalytics.find(filter)
            .sort({ timestamp: -1 })
            .limit(limitNum)
            .skip(offsetNum)
            .lean() // Используем lean() для быстрых запросов
            .maxTimeMS(10000); // 10 секунд таймаут
            
        // Исключаем process_analytics только если include_processes=false
        if (include_processes === 'false') {
            query = query.select('-process_analytics');
        }
        
        const alerts = await query;
        
        // Alerts retrieved
        
        // 4. Быстрая пагинация БЕЗ подсчета total (для скорости)
        const hasNext = alerts.length === limitNum; // Если получили полный лимит, возможно есть еще
        const hasPrev = offsetNum > 0;
        const page = Math.floor(offsetNum / limitNum) + 1;
        
        // Pagination calculated
        
        res.json({
            success: true,
            data: {
                alerts,
                pagination: {
                    page,
                    limit: limitNum,
                    hasNext,
                    hasPrev,
                    offset: offsetNum,
                    count: alerts.length
                },
                filters: {
                    start_date: start_date ? parseInt(start_date, 10) : null,
                    end_date: end_date ? parseInt(end_date, 10) : null,
                    alert_type: alert_type || null,
                    server_token: server_token || null
                }
            }
        });
    } catch (error) {
        console.error('Get alert analytics error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Получает аналитику событий сервисов для пользователя
 */
const getServiceAnalytics = async (req, res) => {
    try {
        // Get service analytics request
        // Processing query parameters
        
        const { 
            limit, 
            offset,
            start_date,      // Фильтр по начальной дате (Unix timestamp)
            end_date,        // Фильтр по конечной дате (Unix timestamp)
            event_type,      // Фильтр по типу события
            server_token,    // Фильтр по конкретному серверу
            service_name,    // Фильтр по названию сервиса
            include_processes = 'true' // По умолчанию включаем процессы
        } = req.query;
        
        // Нормализуем параметры пагинации
        const { limitNum, offsetNum } = normalizePaginationParams(limit, offset);
        
        // 1. Строим фильтр
        const filter = {
            user_token: req.user._id.toString()
        };
        
        // Фильтр по типу события
        if (event_type) {
            filter.event_type = event_type;
        }
        
        // Фильтр по серверу
        if (server_token) {
            filter.server_token = server_token;
        }
        
        // Фильтр по названию сервиса
        if (service_name) {
            filter.service_name = service_name;
        }
        
        // Фильтр по времени
        if (start_date || end_date) {
            filter.timestamp = {};
            if (start_date) {
                filter.timestamp.$gte = parseInt(start_date, 10);
            }
            if (end_date) {
                filter.timestamp.$lte = parseInt(end_date, 10);
            }
        }
        
        // 2. Получаем записи с фильтром и пагинацией (БЕЗ count для скорости)
        // Querying events with pagination
        
        let query = ServiceAnalytics.find(filter)
            .sort({ timestamp: -1 })
            .limit(limitNum)
            .skip(offsetNum)
            .lean() // Используем lean() для быстрых запросов
            .maxTimeMS(10000); // 10 секунд таймаут
            
        // Исключаем process_analytics только если include_processes=false
        if (include_processes === 'false') {
            query = query.select('-process_analytics');
        }
        
        const events = await query;
        
        // Events retrieved
        
        // 4. Быстрая пагинация БЕЗ подсчета total (для скорости)
        const hasNext = events.length === limitNum; // Если получили полный лимит, возможно есть еще
        const hasPrev = offsetNum > 0;
        const page = Math.floor(offsetNum / limitNum) + 1;
        
        // Events pagination calculated
        
        res.json({
            success: true,
            data: {
                events,
                pagination: {
                    page,
                    limit: limitNum,
                    hasNext,
                    hasPrev,
                    offset: offsetNum,
                    count: events.length
                },
                filters: {
                    start_date: start_date ? parseInt(start_date, 10) : null,
                    end_date: end_date ? parseInt(end_date, 10) : null,
                    event_type: event_type || null,
                    server_token: server_token || null,
                    service_name: service_name || null
                }
            }
        });
    } catch (error) {
        console.error('Get service analytics error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Получает объединенную аналитику (алерты + события) для пользователя
 */
const getUnifiedAnalytics = async (req, res) => {
    try {
        // Unified analytics request
        
        const { 
            limit, 
            offset,
            start_date,      // Фильтр по начальной дате (Unix timestamp)
            end_date,        // Фильтр по конечной дате (Unix timestamp)
            server_token,    // Фильтр по конкретному серверу
            include_processes = 'true' // По умолчанию включаем процессы
        } = req.query;
        
        // Нормализуем параметры пагинации
        const { limitNum, offsetNum } = normalizePaginationParams(limit, offset);
        
        // Request parameters normalized

        // 1. Строим базовый фильтр
        const baseFilter = {
            user_token: req.user._id.toString()
        };
        
        // Фильтр по серверу
        if (server_token) {
            baseFilter.server_token = server_token;
        }
        
        // Фильтр по времени
        if (start_date || end_date) {
            baseFilter.timestamp = {};
            if (start_date) {
                baseFilter.timestamp.$gte = parseInt(start_date, 10);
            }
            if (end_date) {
                baseFilter.timestamp.$lte = parseInt(end_date, 10);
            }
        }

        // Base filter constructed

        // 2. Используем MongoDB aggregation для быстрого объединения с пагинацией
        const aggregationPipeline = [
            // Этап 1: Объединяем alerts и events с помощью $unionWith
            { $match: baseFilter },
            { $addFields: { _type: 'alert', event_type: '$alert_type', service_name: 'System Alert', service_status: 'alert' } },
            { $unionWith: {
                coll: 'serviceanalytics',
                pipeline: [
                    { $match: baseFilter },
                    { $addFields: { _type: 'service', alert_type: '$event_type', thresholds: null, alerts: null } }
                ]
            }},
            // Этап 2: Сортируем по timestamp
            { $sort: { timestamp: -1 } },
            // Этап 3: Применяем пагинацию на уровне базы
            { $skip: offsetNum },
            { $limit: limitNum + 1 } // +1 чтобы проверить hasNext
        ];
        
        // Исключаем process_analytics только если include_processes=false
        if (include_processes === 'false') {
            aggregationPipeline.splice(-2, 0, { $project: { process_analytics: 0 } });
        }

        const results = await AlertAnalytics.aggregate(aggregationPipeline)
            .option({ maxTimeMS: 10000 }); // 10 секунд таймаут

        // Определяем hasNext и обрезаем лишний элемент
        const hasNext = results.length > limitNum;
        const paginatedData = hasNext ? results.slice(0, limitNum) : results;
        const hasPrev = offsetNum > 0;
        const page = Math.floor(offsetNum / limitNum) + 1;

        // Fast unified pagination applied

        res.json({
            success: true,
            data: {
                analytics: paginatedData,
                pagination: {
                    page,
                    limit: limitNum,
                    hasNext,
                    hasPrev,
                    offset: offsetNum,
                    count: paginatedData.length
                },
                filters: {
                    start_date: start_date ? parseInt(start_date, 10) : null,
                    end_date: end_date ? parseInt(end_date, 10) : null,
                    server_token: server_token || null
                }
            }
        });

    } catch (error) {
        console.error('❌ Error in getUnifiedAnalytics:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

module.exports = {
    createAlertAnalytics,
    createServiceAnalytics,
    getAlertAnalytics,
    getServiceAnalytics,
    getUnifiedAnalytics
}; 