# PWA OAuth Backend - Инструкции по развертыванию

## 🚀 Обзор изменений

Backend обновлен для поддержки Progressive Web App (PWA) с custom URL schemes. Теперь система поддерживает как веб-приложения, так и мобильные приложения Capacitor.

## 📋 Что было обновлено

### 1. OAuth провайдеры
- ✅ Поддержка `moniqapp://callback` в GitHub OAuth
- ✅ Поддержка `moniqapp://callback` в Google OAuth
- ✅ Поддержка `pwa.moniq.sh` в redirect URIs
- ✅ Валидация redirect URIs

### 2. Callback endpoints
- ✅ Автоматическое определение типа приложения
- ✅ Редирект с данными пользователя для мобильных приложений
- ✅ Стандартные JSON ответы для веб-приложений

### 3. Безопасность
- ✅ Улучшенный state параметр с информацией о redirect_uri
- ✅ Rate limiting для OAuth endpoints
- ✅ Валидация всех входных данных

## 🔧 Установка и настройка

### 1. Обновление зависимостей

```bash
npm install
```

### 2. Переменные окружения

Убедитесь, что в `.env` файле установлены:

```env
# OAuth GitHub
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# OAuth Google
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

# Сессии
SESSION_SECRET=your_session_secret

# MongoDB
MONGO_URI=your_mongodb_uri

# API URL
API_URL=https://api.moniq.sh/api
```

### 3. Настройка OAuth провайдеров

#### GitHub
1. Перейдите в [GitHub Developer Settings](https://github.com/settings/developers)
2. Добавьте в **Authorization callback URL**: `https://api.moniq.sh/api/auth/github/callback`

#### Google
1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. В **Authorized redirect URIs** добавьте: `https://api.moniq.sh/api/auth/google/callback`

## 🧪 Тестирование

### 1. Запуск сервера

```bash
npm start
```

### 2. Тест веб-приложения

```bash
# Тест GitHub OAuth
curl "http://localhost:3000/api/auth/github?redirect_uri=https://dash.moniq.sh/auth/callback"

# Тест Google OAuth  
curl "http://localhost:3000/api/auth/google?redirect_uri=https://dash.moniq.sh/auth/callback"

# Тест PWA OAuth
curl "http://localhost:3000/api/auth/github?redirect_uri=https://pwa.moniq.sh/auth/callback"
curl "http://localhost:3000/api/auth/google?redirect_uri=https://pwa.moniq.sh/auth/callback"
```

### 3. Тест мобильного приложения

```bash
# Тест GitHub OAuth для PWA
curl "http://localhost:3000/api/auth/github?redirect_uri=moniqapp://callback"

# Тест Google OAuth для PWA
curl "http://localhost:3000/api/auth/google?redirect_uri=moniqapp://callback"
```

### 4. Тест callback endpoint

```bash
# Тест для веб-приложения
curl -X POST http://localhost:3000/api/auth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "code": "test_code",
    "state": "test_state",
    "provider": "github",
    "redirect_uri": "https://dash.moniq.sh/auth/callback"
  }'

# Тест для мобильного приложения
curl -X POST http://localhost:3000/api/auth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "code": "test_code", 
    "state": "test_state",
    "provider": "github",
    "redirect_uri": "moniqapp://callback"
  }'
```

## 📱 Интеграция с фронтендом

### 1. Веб-приложение

```javascript
// Инициация OAuth
const authUrl = `https://api.moniq.sh/api/auth/github?redirect_uri=${encodeURIComponent('https://dash.moniq.sh/auth/callback')}`;
window.location.href = authUrl;

// Обработка callback
const urlParams = new URLSearchParams(window.location.search);
const userData = urlParams.get('user');
if (userData) {
    const user = JSON.parse(decodeURIComponent(userData));
    console.log('User authenticated:', user);
}
```

### 2. Мобильное приложение (Capacitor)

```typescript
// Инициация OAuth
const authUrl = `https://api.moniq.sh/api/auth/github?redirect_uri=${encodeURIComponent('moniqapp://callback')}`;
await Browser.open({ url: authUrl });

// Обработка deep link
App.addListener('appUrlOpen', (data) => {
    const url = new URL(data.url);
    if (url.protocol === 'moniqapp:') {
        const userData = url.searchParams.get('user');
        if (userData) {
            const user = JSON.parse(decodeURIComponent(userData));
            console.log('User authenticated:', user);
        }
    }
});
```

## 🔒 Безопасность

### 1. Rate Limiting

- **OAuth авторизация**: 10 попыток в 15 минут
- **OAuth callback**: 20 попыток в 15 минут
- **Админский вход**: 5 попыток в 15 минут

### 2. Валидация

- Все redirect URIs проверяются на соответствие разрешенным схемам
- State параметр содержит timestamp и nonce для защиты от replay атак
- Все входные данные валидируются через Yup схемы

### 3. Логирование

Все OAuth операции логируются:
- Успешные авторизации
- Ошибки аутентификации  
- Превышения rate limit
- Попытки использования неразрешенных redirect URIs

## 🚨 Troubleshooting

### 1. Ошибка "Invalid redirect URI"

**Причина**: redirect_uri не добавлен в настройки OAuth провайдера или не соответствует разрешенным схемам.

**Решение**: 
- Проверьте настройки GitHub App и Google OAuth
- Убедитесь, что URI начинается с разрешенной схемы

### 2. Ошибка "Invalid state parameter"

**Причина**: Проблемы с сессиями или неверный state параметр.

**Решение**:
- Проверьте SESSION_SECRET в .env
- Убедитесь, что сессии работают корректно

### 3. Белый экран в мобильном приложении

**Причина**: Неправильная настройка deep linking в Capacitor.

**Решение**:
- Проверьте capacitor.config.ts
- Убедитесь, что custom URL scheme зарегистрирован в Android/iOS

## 📊 Мониторинг

### 1. Логи

```bash
# Просмотр логов OAuth операций
tail -f logs/oauth.log

# Просмотр превышений rate limit
grep "rate limit exceeded" logs/oauth.log
```

### 2. Метрики

Отслеживайте:
- Количество OAuth попыток по провайдерам
- Успешность авторизаций
- Распределение по типам приложений (web vs native)
- Время отклика OAuth endpoints

## 🔄 Обновления

### 1. Добавление новых OAuth провайдеров

1. Создайте новую стратегию в `config/passport.js`
2. Добавьте соответствующие endpoints в `routes/auth.routes.js`
3. Обновите схемы валидации в `schemas/auth.schema.js`

### 2. Изменение разрешенных redirect URIs

Обновите функцию `validateRedirectUri` в `config/passport.js`:

```javascript
const allowedSchemes = [
    'http://localhost',
    'https://dash.moniq.sh', 
    'https://moniq.sh',
    'moniqapp://callback',
    'your-new-scheme://callback' // Добавьте новую схему
];
```

## 📞 Поддержка

При возникновении проблем:

1. Проверьте логи сервера
2. Убедитесь, что все переменные окружения установлены
3. Проверьте настройки OAuth провайдеров
4. Протестируйте endpoints с помощью curl

## 🎯 Следующие шаги

1. **Тестирование**: Протестируйте все OAuth flow
2. **Мониторинг**: Настройте мониторинг OAuth операций
3. **Документация**: Обновите API документацию
4. **Фронтенд**: Интегрируйте с PWA фронтендом
