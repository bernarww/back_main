const yup = require('yup');
const crypto = require('crypto');
const DownloadStats = require('../models/download-stats.model');
const User = require('../models/user.model');
const downloadStatsSchema = require('../schemas/download-stats.schema');
const { detectAbuse } = require('../helpers/abuse-detector');
const { getClientIP } = require('../helpers/ip-normalizer');
const { MongoServerError } = require('mongoose');

/**
 * Создает запись о скачивании CLI
 */
const createDownloadStat = async (req, res) => {
    try {
        console.log('🚀 === DOWNLOAD REQUEST START ===');
        console.log('📥 Download request received:', {
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            platform: req.headers['x-platform'],
            version: req.headers['x-version'],
            body: req.body
        });
        
        // Детально логируем body для отладки
        console.log('🔍 Raw request body:', JSON.stringify(req.body, null, 2));
        
        console.log('🔍 Step 1: Validating request body with Yup schema...');
        let validatedData;
        try {
            validatedData = await downloadStatsSchema.validate(req.body);
            console.log('✅ Step 1: Request body validation passed');
            console.log('🔍 Validated data:', JSON.stringify(validatedData, null, 2));
        } catch (validationError) {
            console.log('❌ Step 1: Validation failed:', validationError.message);
            console.log('❌ Validation errors:', validationError.errors);
            throw validationError;
        }
        
        const userAgent = req.headers['user-agent'];
        const platform = req.headers['x-platform'];
        const version = req.headers['x-version'];

        console.log('🔍 Step 2: Validating headers:', {
            userAgent,
            platform,
            version
        });

        // Проверяем что заголовки существуют
        if (!userAgent || !platform || !version) {
            console.log('❌ Step 2: Missing required headers:', {
                userAgentExists: !!userAgent,
                platformExists: !!platform,
                versionExists: !!version
            });
            return res.status(403).json({ 
                success: false, 
                data: {
                    message: 'Missing required headers'
                }
            });
        }

        // Проверяем формат User-Agent (должен начинаться с Moniq-CLI/)
        if (!userAgent.startsWith('Moniq-CLI/')) {
            console.log('❌ Step 2: Invalid User-Agent format:', {
                userAgent,
                expectedFormat: 'Moniq-CLI/X.X.X'
            });
            return res.status(403).json({ 
                success: false, 
                data: {
                    message: 'Invalid User-Agent format'
                }
            });
        }

        // Извлекаем версию из User-Agent
        const cliVersion = userAgent.replace('Moniq-CLI/', '');
        console.log('✅ Step 2: Headers validation passed:', {
            cliVersion,
            platform,
            version
        });

        console.log('🔍 Step 3: Validating timestamp...');
        const requestTime = parseInt(validatedData.timestamp);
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

        console.log('🔍 Step 4: Getting client IP and checking abuse...');
        const clientIP = getClientIP(req);
        console.log('🌐 Client IP:', clientIP);
        
        // 2. Если есть user_token и server_info - регистрируем сервер или привязываем к существующему скачиванию
        const { user_token, server_info } = req.body;
        
        console.log('🔍 Request type detection:', {
            hasUserToken: !!user_token,
            hasServerInfo: !!server_info,
            isServerRequest: !!(user_token && server_info)
        });
        
        // Логируем новые поля характеристик сервера
        if (user_token && server_info) {
            console.log('🖥️ Server specs received:', {
                cpu_cores: validatedData.cpu_cores,
                total_memory: validatedData.total_memory,
                total_storage: validatedData.total_storage
            });
        }
        
        // Если это сервер - пропускаем abuse detection
        if (user_token && server_info) {
            console.log('✅ Step 4: Server registration detected, skipping abuse detection');
        } else {
            console.log('🔍 Step 4: Simple download detected, checking abuse detection...');
            // Если это простое скачивание - проверяем abuse detection
            const abuseDetected = await detectAbuse(clientIP);
            console.log('🚨 Abuse detection result:', abuseDetected);
            
            if (abuseDetected) {
                console.log('❌ Step 4: Suspicious activity detected for IP:', clientIP);
                return res.status(403).json({ 
                    success: false, 
                    data: {
                        message: 'Suspicious activity detected'
                    }
                });
            }
            console.log('✅ Step 4: Abuse detection passed');
        }
        
        if (user_token && server_info) {
            console.log('🚀 Step 5: Processing server registration...');
            try {
                console.log('🔍 Step 5a: Validating user token...');
                // Проверяем что пользователь существует
                const user = await User.findById(user_token);
                
                if (user) {
                    console.log('✅ Step 5a: User found:', {
                        userId: user._id,
                        userEmail: user.email
                    });
                    
                    console.log('🔍 Step 5b: Checking for existing record with same IP...');
                    // Проверяем есть ли уже запись с этим IP (для привязки скачанного CLI к серверу)
                    const existingRecord = await DownloadStats.findOne({ 
                        ip: clientIP
                    });
                    
                    if (existingRecord) {
                        console.log('📝 Step 5b: Existing record found, updating for server attachment:', {
                            recordId: existingRecord._id,
                            isServer: existingRecord.isServer,
                            hasUserId: !!existingRecord.userId,
                            status: existingRecord.status,
                            hasServerToken: !!existingRecord.serverToken,
                            message: existingRecord.userId ? 'Converting existing server' : 'Converting CLI download to server'
                        });
                        
                        // Определяем какой serverToken использовать
                        let serverToken;
                        if (existingRecord.serverToken) {
                            // Если у записи уже есть serverToken - используем существующий
                            serverToken = existingRecord.serverToken;
                            console.log('🔑 Step 5b: Using existing server token:', serverToken);
                        } else {
                            // Если serverToken нет - генерируем новый
                            serverToken = crypto.randomBytes(32).toString('hex');
                            console.log('🔑 Step 5b: Generated new server token:', serverToken);
                        }
                        
                        // Обновляем все поля сервера
                        existingRecord.platform = validatedData.platform;
                        existingRecord.architecture = validatedData.architecture;
                        existingRecord.type = validatedData.type;
                        existingRecord.ip = clientIP;
                        existingRecord.timestamp = new Date();
                        existingRecord.userAgent = userAgent;
                        existingRecord.userId = user._id; // Привязываем к пользователю
                        existingRecord.hostname = server_info.hostname; // Добавляем hostname
                        existingRecord.osType = server_info.os_type;
                        existingRecord.serverToken = serverToken;
                        existingRecord.isServer = true;
                        existingRecord.status = 'active'; // Сбрасываем статус на active
                        existingRecord.uninstallTime = undefined; // Убираем время uninstall
                        // Обновляем характеристики сервера
                        existingRecord.cpu_cores = validatedData.cpu_cores;
                        existingRecord.total_memory = validatedData.total_memory;
                        existingRecord.total_storage = validatedData.total_storage;
                        
                        console.log('💾 Step 5b: Saving updated record with new specs:', {
                            cpu_cores: existingRecord.cpu_cores,
                            total_memory: existingRecord.total_memory,
                            total_storage: existingRecord.total_storage
                        });
                        await existingRecord.save();
                        console.log('✅ Step 5b: Record updated successfully');
                        
                        // Проверяем что реально сохранилось в базе
                        console.log('🔍 Step 5b: Updated record specs:', {
                            cpu_cores: existingRecord.cpu_cores,
                            total_memory: existingRecord.total_memory,
                            total_storage: existingRecord.total_storage
                        });
                        
                        return res.status(200).json({
                            success: true,
                            data: {
                                id: existingRecord._id,
                                platform: existingRecord.platform,
                                architecture: existingRecord.architecture,
                                type: existingRecord.type,
                                server_token: serverToken,
                                message: existingRecord.userId ? 'Server reactivated with existing token' : 'CLI download converted to server'
                            }
                        });
                    } else {
                        console.log('🆕 Step 5b: No existing record, creating new server...');
                        // Если записи с userId + hostname нет - создаем новую запись сервера
                        const serverToken = crypto.randomBytes(32).toString('hex');
                        console.log('🔑 Step 5b: Generated new server token:', serverToken);
                        
                        const serverStat = new DownloadStats({
                            platform: validatedData.platform,
                            architecture: validatedData.architecture,
                            type: validatedData.type,
                            ip: clientIP,
                            timestamp: new Date(),
                            userAgent,
                            userId: user._id,
                            hostname: server_info.hostname,
                            osType: server_info.os_type,
                            serverToken: serverToken,
                            isServer: true,
                            status: 'active',
                            // Характеристики сервера
                            cpu_cores: validatedData.cpu_cores,
                            total_memory: validatedData.total_memory,
                            total_storage: validatedData.total_storage
                        });
                        
                        console.log('💾 Step 5b: Saving new server record with specs:', {
                            cpu_cores: serverStat.cpu_cores,
                            total_memory: serverStat.total_memory,
                            total_storage: serverStat.total_storage
                        });
                        await serverStat.save();
                        console.log('✅ Step 5b: New server record created successfully');
                        
                        // Проверяем что реально сохранилось в базе
                        console.log('🔍 Step 5b: Saved server record specs:', {
                            cpu_cores: serverStat.cpu_cores,
                            total_memory: serverStat.total_memory,
                            total_storage: serverStat.total_storage
                        });
                        
                        return res.status(201).json({
                            success: true,
                            data: {
                                id: serverStat._id,
                                platform: serverStat.platform,
                                architecture: serverStat.architecture,
                                type: serverStat.type,
                                server_token: serverToken
                            }
                        });
                    }
                } else {
                    console.log('❌ Step 5a: User not found');
                }
            } catch (error) {
                console.error('❌ Step 5: Server registration error:', error);
                // Продолжаем с обычной статистикой
            }
        } else {
            console.log('📊 Step 5: No server info, processing as simple download...');
        }

        // 3. Обычная статистика (только если нет user_token и server_info)
        console.log('📊 Step 6: Processing simple download statistics...');
        
        // Проверяем что IP не используется в активных записях
        const existingRecord = await DownloadStats.findOne({ ip: clientIP });
        if (existingRecord) {
            console.log('❌ Step 6: IP already used for download');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'IP address already used for download'
                }
            });
        }
        
        console.log('🆕 Step 6: Creating new download record...');
        const downloadStat = new DownloadStats({
            platform: validatedData.platform,
            architecture: validatedData.architecture,
            type: validatedData.type,
            ip: clientIP,
            timestamp: new Date(),
            userAgent
        });

        console.log('💾 Step 6: Saving download record...');
        await downloadStat.save();
        console.log('✅ Step 6: Download record created successfully');
        
        console.log('🎉 === DOWNLOAD REQUEST COMPLETED SUCCESSFULLY ===');
        res.status(201).json({ 
            success: true, 
            data: {
                id: downloadStat._id,
                platform: downloadStat.platform,
                architecture: downloadStat.architecture,
                type: downloadStat.type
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
        if (error.message.includes('duplicate key error')) {
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Duplicate IP detected'
                }
            });
        }
        
        console.error('Download stats error:', error);
        res.status(500).json({ 
            success: false, 
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Получает статистику скачиваний
 */
const getDownloadStats = async (req, res) => {
    try {
        const stats = await DownloadStats.find()
            .sort({ timestamp: -1 })
            .limit(100);
        
        res.status(200).json({
            success: true,
            data: {
                stats,
                total: stats.length
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ 
            success: false, 
            data: {
                message: 'Internal server error'
            }
        });
    }
};

module.exports = {
    createDownloadStat,
    getDownloadStats
}; 