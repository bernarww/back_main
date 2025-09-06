const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Создание транспорта для отправки email через ваш домен
const createTransporter = () => {
    return nodemailer.createTransporter({
        host: 'smtp.gmail.com', // Используем Gmail SMTP
        port: 587,
        secure: false, // true для 465, false для других портов
        auth: {
            user: process.env.EMAIL_USER, // Ваш Gmail
            pass: process.env.EMAIL_PASSWORD // App Password
        },
        tls: {
            rejectUnauthorized: false
        }
    });
};

// Генерация верификационного токена
const generateVerificationToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Отправка верификационного email с вашего домена
const sendVerificationEmail = async (email, token, name) => {
    try {
        const transporter = createTransporter();
        
        const verificationUrl = `${process.env.API_URL || 'https://api.moniq.sh/api'}/auth/verify-email?token=${token}`;
        
        const mailOptions = {
            from: `"MoniqSH Team" <noreply@moniq.sh>`, // Отправляем с вашего домена
            to: email,
            subject: 'Подтвердите ваш email - MoniqSH',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #333; margin: 0;">MoniqSH</h1>
                        <p style="color: #666; margin: 5px 0;">CLI Backend API</p>
                    </div>
                    
                    <h2 style="color: #333;">Добро пожаловать в MoniqSH!</h2>
                    <p>Привет, ${name}!</p>
                    <p>Для завершения регистрации подтвердите ваш email адрес.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${verificationUrl}" 
                           style="background-color: #007bff; color: white; padding: 12px 24px; 
                                  text-decoration: none; border-radius: 5px; display: inline-block;
                                  font-weight: bold;">
                            Подтвердить Email
                        </a>
                    </div>
                    
                    <p>Или скопируйте эту ссылку в браузер:</p>
                    <p style="word-break: break-all; color: #666; background: #f8f9fa; 
                              padding: 10px; border-radius: 5px; font-family: monospace;">
                        ${verificationUrl}
                    </p>
                    
                    <p>Ссылка действительна в течение 24 часов.</p>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                    
                    <p style="color: #666; font-size: 12px;">
                        Если вы не регистрировались в MoniqSH, проигнорируйте это письмо.
                    </p>
                    
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; 
                               border-top: 1px solid #eee;">
                        <p style="color: #999; font-size: 11px;">
                            © 2024 MoniqSH. Все права защищены.
                        </p>
                    </div>
                </div>
            `
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log('Verification email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending verification email:', error);
        return false;
    }
};

// Отправка кода для входа с вашего домена
const sendLoginCode = async (email, code, name) => {
    try {
        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"MoniqSH Security" <security@moniq.sh>`, // Отправляем с security@moniq.sh
            to: email,
            subject: 'Код для входа - MoniqSH',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #333; margin: 0;">MoniqSH</h1>
                        <p style="color: #666; margin: 5px 0;">CLI Backend API</p>
                    </div>
                    
                    <h2 style="color: #333;">Код для входа в MoniqSH</h2>
                    <p>Привет, ${name}!</p>
                    <p>Ваш код для входа:</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 10px; 
                                   font-size: 24px; font-weight: bold; letter-spacing: 5px; 
                                   color: #333; border: 2px dashed #007bff; font-family: monospace;">
                            ${code}
                        </div>
                    </div>
                    
                    <p>Код действителен в течение 10 минут.</p>
                    <p style="color: #dc3545; font-weight: bold;">
                        ⚠️ Никогда не делитесь этим кодом с другими!
                    </p>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                    
                    <p style="color: #666; font-size: 12px;">
                        Если вы не запрашивали код для входа, проигнорируйте это письмо.
                    </p>
                    
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; 
                               border-top: 1px solid #eee;">
                        <p style="color: #999; font-size: 11px;">
                            © 2024 MoniqSH. Все права защищены.
                        </p>
                    </div>
                </div>
            `
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log('Login code email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending login code email:', error);
        return false;
    }
};

// Отправка уведомления о новой версии CLI
const sendVersionNotification = async (email, version, changelog, name) => {
    try {
        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"MoniqSH Updates" <updates@moniq.sh>`, // Отправляем с updates@moniq.sh
            to: email,
            subject: `Новая версия MoniqSH CLI - ${version}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #333; margin: 0;">MoniqSH</h1>
                        <p style="color: #666; margin: 5px 0;">CLI Backend API</p>
                    </div>
                    
                    <h2 style="color: #333;">Доступна новая версия!</h2>
                    <p>Привет, ${name}!</p>
                    <p>Вышла новая версия MoniqSH CLI: <strong>${version}</strong></p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 10px; 
                               border-left: 4px solid #007bff; margin: 20px 0;">
                        <h3 style="color: #333; margin-top: 0;">Что нового:</h3>
                        <p style="color: #666; line-height: 1.6;">${changelog}</p>
                    </div>
                    
                    <p>Обновите CLI командой:</p>
                    <div style="background-color: #333; color: white; padding: 15px; 
                               border-radius: 5px; font-family: monospace; margin: 10px 0;">
                        curl -sSL https://api.moniq.sh/install.sh | bash
                    </div>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                    
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; 
                               border-top: 1px solid #eee;">
                        <p style="color: #999; font-size: 11px;">
                            © 2024 MoniqSH. Все права защищены.
                        </p>
                    </div>
                </div>
            `
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log('Version notification email sent:', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending version notification email:', error);
        return false;
    }
};

module.exports = {
    sendVerificationEmail,
    sendLoginCode,
    sendVersionNotification,
    generateVerificationToken
}; 