const DownloadStats = require('../models/download-stats.model');
const User = require('../models/user.model');
const yup = require('yup');
const serverUninstallSchema = require('../schemas/server-uninstall.schema');

/**
 * Смена владельца сервера
 */
const changeServerOwner = async (req, res) => {
    try {
        const { old_user_token, new_user_token, server_token } = req.body;
        
        // Валидация входных данных
        if (!old_user_token || !new_user_token || !server_token) {
            return res.status(400).json({
                success: false,
                data: {
                    message: 'Missing required parameters'
                }
            });
        }
        
        // 1. Проверяем что оба пользователя существуют
        const oldUser = await User.findById(old_user_token);
        const newUser = await User.findById(new_user_token);
        
        if (!oldUser || !newUser) {
            return res.status(400).json({
                success: false,
                data: {
                    message: 'Invalid user token'
                }
            });
        }
        
        // 2. Находим сервер
        const server = await DownloadStats.findOne({
            serverToken: server_token,
            userId: oldUser._id,
            isServer: true
        });
        
        if (!server) {
            return res.status(404).json({
                success: false,
                data: {
                    message: 'Server not found or not owned by user'
                }
            });
        }
        
        // 3. Перепривязываем к новому пользователю
        await DownloadStats.updateOne(
            { _id: server._id },
            { 
                $set: { 
                    userId: newUser._id,
                    updatedAt: new Date()
                }
            }
        );
        
        // 4. Возвращаем успешный ответ
        res.json({
            success: true,
            data: {
                message: 'Server ownership transferred successfully',
                new_user_id: newUser._id.toString()
            }
        });
        
    } catch (error) {
        console.error('Server ownership transfer error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Получение списка серверов пользователя
 */
const getUserServers = async (req, res) => {
    try {
        const servers = await DownloadStats.find({
            userId: req.user._id,
            isServer: true,
            status: { $ne: 'uninstalled' } // Исключаем удаленные серверы
        }).sort({ createdAt: -1 });

        const getRegion = async (ip) => {
            try {
                const response = await fetch(`https://freeipapi.com/api/json/${ip}`);
                const data = await response.json();
                return data.countryName || 'Unknown';
            } catch (error) {
                console.error(`Error getting region for IP ${ip}:`, error);
                return 'Unknown';
            }
        }
        
        // Создаем массив серверов с регионами
        const serversWithRegions = await Promise.all(
            servers.map(async server => {
                const serverObj = server.toObject();
                const region = await getRegion(serverObj.ip);
                return {
                    ...serverObj,
                    region: region
                };
            })
        );
        
        res.json({
            success: true,
            data: {
                servers: serversWithRegions,
                total: serversWithRegions.length
            }
        });

        console.log('Servers with regions:', serversWithRegions);
    } catch (error) {
        console.error('Get user servers error:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

/**
 * Обрабатывает уведомление об удалении сервера от CLI
 */
const handleServerUninstall = async (req, res) => {
    try {
        console.log('🗑️ === SERVER UNINSTALL REQUEST START ===');
        console.log('📥 Uninstall request received:', {
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            platform: req.headers['x-platform'],
            version: req.headers['x-version'],
            body: req.body
        });

        console.log('🔍 Step 1: Validating uninstall request with Yup schema...');
        const validatedData = await serverUninstallSchema.validate(req.body);
        console.log('✅ Step 1: Uninstall validation passed');

        console.log('🔍 Step 2: Validating headers...');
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

        console.log('🔍 Step 4: Validating user token...');
        const user = await User.findById(validatedData.auth_token);
        
        if (!user) {
            console.log('❌ Step 4: User not found');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Invalid auth token'
                }
            });
        }
        
        console.log('✅ Step 4: User found:', {
            userId: user._id,
            userEmail: user.email
        });

        console.log('🔍 Step 5: Validating server token and ownership...');
        const server = await DownloadStats.findOne({
            serverToken: validatedData.server_token,
            userId: user._id,
            isServer: true
        });

        if (!server) {
            console.log('❌ Step 5: Server not found or not owned by user');
            return res.status(404).json({ 
                success: false, 
                data: {
                    message: 'Server not found or not owned by user'
                }
            });
        }
        
        console.log('✅ Step 5: Server found and ownership verified:', {
            serverId: server._id,
            hostname: server.hostname,
            platform: server.platform
        });

        console.log('🚀 Step 6: Processing server uninstall...');
        
        // Обновляем статус сервера
        server.isServer = false;
        server.uninstallTime = new Date();
        server.status = 'uninstalled';
        
        console.log('💾 Step 6: Saving uninstall status...');
        await server.save();
        console.log('✅ Step 6: Server uninstall status saved successfully');

        console.log('🎉 === SERVER UNINSTALL REQUEST COMPLETED SUCCESSFULLY ===');
        
        res.status(200).json({
            success: true,
            message: 'Server uninstall notification received',
            data: {
                server_id: server._id,
                uninstall_time: server.uninstallTime.toISOString()
            }
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            console.log('❌ Validation error:', error.errors[0]);
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid request data',
                message: error.errors[0]
            });
        }
        
        console.error('Server uninstall error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Internal server error',
            message: 'Failed to process uninstall notification'
        });
    }
};

/**
 * Обрабатывает удаление сервера от фронтенда
 */
const handleServerDelete = async (req, res) => {
    try {
        console.log('🗑️ === FRONTEND SERVER DELETE REQUEST START ===');
        console.log('📥 Delete request received:', {
            ip: req.ip,
            userId: req.user._id,
            userEmail: req.user.email,
            body: req.body
        });

        console.log('🔍 Step 1: Validating delete request...');
        const { server_token } = req.body;
        
        if (!server_token) {
            console.log('❌ Step 1: Missing server_token');
            return res.status(400).json({ 
                success: false, 
                data: {
                    message: 'Missing server_token'
                }
            });
        }
        
        console.log('✅ Step 1: Delete validation passed');

        console.log('🔍 Step 2: Validating server token and ownership...');
        const server = await DownloadStats.findOne({
            serverToken: server_token,
            userId: req.user._id,
            isServer: true
        });

        if (!server) {
            console.log('❌ Step 2: Server not found or not owned by user');
            return res.status(404).json({ 
                success: false, 
                data: {
                    message: 'Server not found or not owned by user'
                }
            });
        }
        
        console.log('✅ Step 2: Server found and ownership verified:', {
            serverId: server._id,
            hostname: server.hostname,
            platform: server.platform
        });

        console.log('🚀 Step 3: Processing server delete...');
        
        // Обновляем статус сервера (то же самое что и в CLI uninstall)
        server.isServer = false;
        server.uninstallTime = new Date();
        server.status = 'uninstalled';
        
        console.log('💾 Step 3: Saving delete status...');
        await server.save();
        console.log('✅ Step 3: Server delete status saved successfully');

        console.log('🎉 === FRONTEND SERVER DELETE REQUEST COMPLETED SUCCESSFULLY ===');
        
        res.status(200).json({
            success: true,
            message: 'Server deleted successfully',
            data: {
                server_id: server._id,
                uninstall_time: server.uninstallTime.toISOString()
            }
        });
    } catch (error) {
        console.error('Frontend server delete error:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Internal server error',
            message: 'Failed to delete server'
        });
    }
};

module.exports = {
    changeServerOwner,
    getUserServers,
    handleServerUninstall,
    handleServerDelete
}; 