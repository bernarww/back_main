# Настройка OAuth провайдеров для PWA

## Обзор

Для поддержки Progressive Web App (PWA) с custom URL schemes необходимо обновить настройки OAuth провайдеров.

## GitHub OAuth

### 1. GitHub App Settings

1. Перейдите в [GitHub Developer Settings](https://github.com/settings/developers)
2. Выберите ваше GitHub App
3. В разделе **Authorization callback URL** добавьте:
   ```
   https://api.moniq.sh/api/auth/github/callback
   ```

### 2. Разрешенные redirect URIs

В настройках GitHub App добавьте следующие redirect URIs:

```
https://dash.moniq.sh/auth/callback
https://moniq.sh/auth/callback
https://pwa.moniq.sh/auth/callback
moniqapp://callback
moniqapp://auth/callback
```

### 3. Scopes

Убедитесь, что приложение запрашивает следующие scopes:
- `user:email` - для получения email пользователя

## Google OAuth

### 1. Google Cloud Console

1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. Выберите ваш проект
3. Перейдите в **APIs & Services** > **Credentials**
4. Найдите ваш OAuth 2.0 Client ID

### 2. Authorized redirect URIs

Добавьте следующие redirect URIs:

```
https://api.moniq.sh/api/auth/google/callback
https://dash.moniq.sh/auth/callback
https://moniq.sh/auth/callback
https://pwa.moniq.sh/auth/callback
moniqapp://callback
moniqapp://auth/callback
```

### 3. Scopes

Убедитесь, что приложение запрашивает следующие scopes:
- `profile` - для получения профиля пользователя
- `email` - для получения email пользователя

## Capacitor Configuration

### 1. capacitor.config.ts

```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moniq.app',
  appName: 'Moniq',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    // Настройка для deep linking
    App: {
      urlOpen: {
        scheme: 'moniqapp'
      }
    }
  }
};

export default config;
```

### 2. Android Manifest

В `android/app/src/main/AndroidManifest.xml` добавьте:

```xml
<activity>
  <intent-filter>
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="moniqapp" />
  </intent-filter>
</activity>
```

### 3. iOS Info.plist

В `ios/App/App/Info.plist` добавьте:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>moniqapp</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>moniqapp</string>
    </array>
  </dict>
</array>
```

## Тестирование

### 1. Тест для веб-приложения

```bash
curl -X POST https://api.moniq.sh/api/auth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "code": "test_code",
    "state": "web_state",
    "provider": "github",
    "redirect_uri": "https://dash.moniq.sh/auth/callback"
  }'
```

### 2. Тест для мобильного приложения

```bash
curl -X POST https://api.moniq.sh/api/auth/callback \
  -H "Content-Type: application/json" \
  -d '{
    "code": "test_code",
    "state": "mobile_state",
    "provider": "github",
    "redirect_uri": "moniqapp://callback"
  }'
```

### 3. Тест OAuth flow

1. Откройте в браузере: `https://api.moniq.sh/api/auth/github?redirect_uri=moniqapp://callback`
2. Авторизуйтесь через GitHub
3. Должен произойти редирект на `moniqapp://callback?user=...`

## Безопасность

### 1. State параметр

- State параметр теперь содержит зашифрованную информацию о redirect_uri
- Включает timestamp и nonce для защиты от replay атак
- Валидируется на сервере

### 2. Rate Limiting

- OAuth авторизация: 10 попыток в 15 минут
- OAuth callback: 20 попыток в 15 минут
- Логирование всех превышений лимита

### 3. Валидация redirect URIs

- Строгая проверка разрешенных схем
- Поддержка localhost для разработки
- Поддержка custom URL schemes для PWA

## Troubleshooting

### 1. Ошибка "Invalid redirect URI"

- Проверьте, что redirect_uri добавлен в настройки OAuth провайдера
- Убедитесь, что URI соответствует разрешенным схемам

### 2. Ошибка "Invalid state parameter"

- Проверьте настройки сессий
- Убедитесь, что SESSION_SECRET установлен

### 3. Белый экран в мобильном приложении

- Проверьте настройки deep linking в Capacitor
- Убедитесь, что custom URL scheme зарегистрирован

## Мониторинг

### 1. Логи

Все OAuth операции логируются:
- Успешные авторизации
- Ошибки аутентификации
- Превышения rate limit

### 2. Метрики

Отслеживайте:
- Количество OAuth попыток
- Успешность авторизаций
- Типы приложений (web vs native)
