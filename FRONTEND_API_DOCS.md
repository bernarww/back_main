# 🚀 API Documentation для Frontend

Полная документация по всем API эндпоинтам для фронтенда moniq.sh. Основана на реальном коде бэкенда.

## 📋 Структура ответов

Все API ответы имеют стандартный формат:

```json
{
  "success": true/false,
  "data": {
    // Данные ответа
  }
}
```

## 🔐 Аутентификация

Используется JWT токен в HttpOnly cookies. Токен устанавливается автоматически после OAuth авторизации.

---

## 📊 Роуты для фронтенда

### 🔑 Авторизация `/api/auth`

#### OAuth с Google
- **GET** `/api/auth/google` - Начало авторизации
- **GET** `/api/auth/google/callback` - Callback после авторизации

#### OAuth с GitHub  
- **GET** `/api/auth/github` - Начало авторизации
- **GET** `/api/auth/github/callback` - Callback после авторизации

#### Управление сессией
- **GET** `/api/auth/profile` - Получение профиля пользователя ✅ **Требует авторизации**
- **POST** `/api/auth/logout` - Выход из системы
- **POST** `/api/auth/refresh` - Обновление JWT токена ✅ **Требует авторизации**

---

### 🖥️ Серверы `/api/servers`

#### Получение списка серверов
- **GET** `/api/servers/list` ✅ **Требует авторизации**

**Параметры:** Нет

**Что возвращает:**
- Только активные серверы (статус != `uninstalled`)
- Включает динамически добавляемое поле `region` (через freeipapi.com)
- Сортировка по дате создания (новые первыми)
- **Важно:** Поля `cpu_cores`, `total_memory`, `total_storage` могут быть `null` для серверов, зарегистрированных до добавления этих полей

**Пример запроса:**
```javascript
const response = await fetch('/api/servers/list', {
  credentials: 'include'
});
```

**Пример ответа:**
```json
{
  "success": true,
  "data": {
    "servers": [
      {
        "_id": "68aa1daba0a48e920b8bdd1f",
        "hostname": "honley-mac.local",
        "platform": "darwin",
        "architecture": "arm64",
        "type": "install",
        "ip": "46.42.238.222",
        "timestamp": "2025-08-23T19:59:39.437Z",
        "status": "active",
        "region": "Germany", // Добавляется динамически через freeipapi.com
        "isServer": true,
        "serverToken": "0d3eb18d463a948f8d0cba6e239b1c9f11806b9f6a46c19f588027527c969ab5",
        "osType": "macOS",
        "cpu_cores": 8,
        "total_memory": 8,
        "total_storage": 460,
        "createdAt": "2025-08-23T19:59:39.437Z",
        "updatedAt": "2025-08-23T19:59:39.442Z"
      }
    ],
    "total": 1
  }
}
```

**Новые поля характеристик сервера:**
- `cpu_cores` - количество ядер CPU (число, ≥ 0)
- `total_memory` - общий объем памяти в GB (число, ≥ 0)
- `total_storage` - общий объем хранилища в GB (число, ≥ 0)
- `osType` - тип операционной системы

**Возможные значения полей:**
- `platform`: `"linux"`, `"darwin"`, `"windows"`
- `architecture`: `"amd64"`, `"arm64"`
- `type`: `"install"`, `"update"`
- `status`: `"active"`, `"uninstalled"`, `"inactive"`

**Логика работы:**
- Серверы могут быть созданы как новые (`isServer: true` с самого начала)
- Или преобразованы из простых скачиваний CLI (`isServer: false → true`)
- При преобразовании сохраняется оригинальный IP и timestamp скачивания

---

### 📈 Аналитика `/api/data`

**⚠️ Важно:** Пути изменены для обхода AdBlock:
- `/alerts` → `/notifications` 
- `/events` → `/activity`

#### 🆕 Объединенная аналитика (рекомендуется)
- **GET** `/api/data/analytics` ✅ **Требует авторизации**

**Описание:** Получает объединенную аналитику - алерты и события в одном запросе, отсортированные по времени. Это основной роут для фронтенда, так как CLI отправляет данные каждую минуту.

**Параметры query:**
- `limit` (опционально) - количество записей на страницу (по умолчанию 100)
- `offset` (опционально) - смещение для пагинации (по умолчанию 0)
- `start_date` (опционально) - начальная дата в Unix timestamp
- `end_date` (опционально) - конечная дата в Unix timestamp  
- `server_token` (опционально) - фильтр по конкретному серверу

**Что возвращает:**
- `analytics` - массив объединенных записей
- `_type: 'alert'` - для алертов (превышение лимитов)
- `_type: 'service'` - для событий (обычный мониторинг)
- Все записи отсортированы по времени (новые первыми)
- Полная пагинация

**Пример запроса:**
```javascript
const response = await fetch('/api/data/analytics?limit=50&offset=0', {
  credentials: 'include'
});
```

**Пример ответа:**
```json
{
  "success": true,
  "data": {
    "analytics": [
      {
        "_type": "alert",
        "alert_type": "threshold_exceeded",
        "event_type": "threshold_exceeded",
        "service_name": "System Alert",
        "service_status": "alert",
        "timestamp": 1705754096,
        "metrics": { "cpu_usage": 95, "memory_usage": 87 },
        "thresholds": { "cpu_threshold": 90, "memory_threshold": 85 },
        "alerts": ["CPU usage exceeded threshold: 95% > 90%"]
      },
      {
        "_type": "service", 
        "event_type": "system_monitoring",
        "alert_type": "system_monitoring",
        "service_name": "nginx",
        "service_status": "running",
        "timestamp": 1705754036,
        "metrics": { "cpu_usage": 45, "memory_usage": 62 },
        "thresholds": null,
        "alerts": null
      }
    ],
    "pagination": {
      "total": 150,
      "page": 1,
      "limit": 50,
      "pages": 3,
      "hasNext": true,
      "hasPrev": false,
      "offset": 0
    }
  }
}
```

#### Получение уведомлений (алертов)
- **GET** `/api/data/notifications` ✅ **Требует авторизации**

**Параметры query:**
- `limit` (number) - Количество записей (по умолчанию 100)
- `offset` (number) - Смещение для пагинации (по умолчанию 0)
- `start_date` (Unix timestamp) - Начальная дата фильтра
- `end_date` (Unix timestamp) - Конечная дата фильтра  
- `alert_type` (string) - Тип алерта (`threshold_exceeded`, `service_down`, `disk_full`, `memory_full`)
- `server_token` (string) - Фильтр по конкретному серверу

**Пример запроса:**
```javascript
const params = new URLSearchParams({
  limit: 20,
  offset: 0,
  alert_type: 'threshold_exceeded',
  server_token: 'abc123'
});

const response = await fetch(`/api/data/notifications?${params}`, {
  credentials: 'include'
});
```

**Пример ответа:**
```json
{
  "success": true,
  "data": {
    "alerts": [
      {
        "_id": "68a4a0d079816f25e6c939a7",
        "user_token": "68924a4ce9c0911d1870758c",
        "server_token": "fb1f07c28fdeaec1dd9ff4bcdd378acd26b428a7a9a2a009e5b6953c731fb8c6",
        "alert_type": "threshold_exceeded",
        "timestamp": 1755728330,
        "server_info": {
          "hostname": "server-01",
          "os_type": "linux",
          "moniq_version": "0.1.8"
        },
        "metrics": {
          "cpu_usage": 85.5,
          "memory_usage": 92.3,
          "disk_usage": 78.1,
          "https_requests": 150,
          "iops": 1200,
          "io_wait": 15.2
        },
        "thresholds": {
          "cpu_threshold": 80,
          "memory_threshold": 90,
          "disk_threshold": 85
        },
        "alerts": ["CPU usage exceeded threshold"],
        "process_analytics": {
          "top_cpu_processes": [
            {
              "pid": 1234,
              "name": "node",
              "cpu_usage": 45.2,
              "memory_usage": 12.5,
              "memory_kb": 256000,
              "command": "node app.js",
              "user": "root",
              "status": "R",
              "start_time": 1755728000,
              "threads": 8,
              "virtual_mem": 512000,
              "resident_mem": 256000,
              "tty": "pts/0",
              "cpu": 2,
              "priority": 0,
              "nice": 0
            }
          ],
          "top_memory_processes": [
            {
              "pid": 5678,
              "name": "mysql",
              "cpu_usage": 15.1,
              "memory_usage": 35.8,
              "memory_kb": 1024000,
              "command": "mysqld",
              "user": "mysql",
              "status": "S",
              "start_time": 1755720000,
              "threads": 32,
              "virtual_mem": 2048000,
              "resident_mem": 1024000,
              "tty": "?",
              "cpu": 1,
              "priority": 0,
              "nice": 0
            }
          ],
          "process_summary": {
            "total_processes": 156,
            "running_processes": 23,
            "sleeping_processes": 130,
            "zombie_processes": 3
          }
        },
        "createdAt": "2025-01-20T12:34:56.789Z",
        "updatedAt": "2025-01-20T12:34:56.789Z"
      }
    ],
    "pagination": {
      "total": 45,
      "page": 1,
      "limit": 20,
      "pages": 3,
      "hasNext": true,
      "hasPrev": false,
      "offset": 0
    },
    "filters": {
      "start_date": null,
      "end_date": null,
      "alert_type": "threshold_exceeded",
      "server_token": "abc123"
    }
  }
}
```

#### Получение активности (событий сервисов)
- **GET** `/api/data/activity` ✅ **Требует авторизации**

**Параметры query:**
- `limit` (number) - Количество записей (по умолчанию 100)
- `offset` (number) - Смещение для пагинации (по умолчанию 0)
- `start_date` (Unix timestamp) - Начальная дата фильтра
- `end_date` (Unix timestamp) - Конечная дата фильтра
- `event_type` (string) - Тип события
- `server_token` (string) - Фильтр по серверу
- `service_name` (string) - Фильтр по названию сервиса

**Типы событий:**
- `service_start` - Сервис запущен
- `service_stop` - Сервис остановлен  
- `service_restart` - Сервис перезапущен
- `service_error` - Ошибка сервиса
- `system_monitoring` - Мониторинг системы (периодические проверки)

**Пример запроса:**
```javascript
const params = new URLSearchParams({
  limit: 50,
  offset: 0,
  event_type: 'system_monitoring',
  server_token: 'abc123'
});

const response = await fetch(`/api/data/activity?${params}`, {
  credentials: 'include'
});
```

**Пример ответа:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "_id": "68a4a0d079816f25e6c939a8",
        "user_token": "68924a4ce9c0911d1870758c",
        "server_token": "fb1f07c28fdeaec1dd9ff4bcdd378acd26b428a7a9a2a009e5b6953c731fb8c6",
        "event_type": "system_monitoring",
        "timestamp": 1755730719,
        "server_info": {
          "hostname": "server-01",
          "os_type": "linux",
          "moniq_version": "0.2.6"
        },
        "metrics": {
          "cpu_usage": 32.89,
          "memory_usage": 68.03,
          "disk_usage": 2.98,
          "https_requests": 45,
          "iops": 850,
          "io_wait": 5.2
        },
        "service_name": "moniq",
        "service_status": "running",
        "service_pid": 15721,
        "service_uptime": 3600,
        "error_message": null,
        "process_analytics": {
          "top_cpu_processes": [
            {
              "pid": 15721,
              "name": "node",
              "cpu_usage": 15.2,
              "memory_usage": 8.5,
              "status": "S",
              "priority": 0
            }
          ],
          "process_summary": {
            "total_processes": 234,
            "running_processes": 45,
            "sleeping_processes": 185,
            "zombie_processes": 4
          }
        },
        "createdAt": "2025-01-20T12:34:56.789Z",
        "updatedAt": "2025-01-20T12:34:56.789Z"
      }
    ],
    "pagination": {
      "total": 67,
      "page": 1,
      "limit": 50,
      "pages": 2,
      "hasNext": true,
      "hasPrev": false,
      "offset": 0
    },
    "filters": {
      "start_date": null,
      "end_date": null,
      "event_type": "system_monitoring",
      "server_token": "abc123",
      "service_name": null
    }
  }
}
```

---

### 📥 Версии `/api/versions`

#### Проверка обновлений
- **GET** `/api/versions/check` ⚡ **Публичный эндпоинт**

**Параметры:** Нет

**Пример запроса:**
```javascript
const response = await fetch('/api/versions/check');
```

**Пример ответа:**
```json
{
  "latest_version": "0.2.7",
  "changelog": "Bug fixes and performance improvements"
}
```

**Если версий нет:**
```json
{
  "latest_version": null,
  "changelog": null
}
```

---

## 🚫 CLI-Only роуты (НЕ для фронтенда)

Эти роуты предназначены только для CLI и имеют специальную валидацию headers:

### 📊 Отправка аналитики (только CLI)
- **POST** `/api/data/alerts` - Отправка алертов от CLI
- **POST** `/api/data/events` - Отправка событий от CLI

### 🖥️ Управление серверами (только CLI)
- **POST** `/api/servers/uninstall` - Уведомление об удалении сервера
- **POST** `/api/servers/change-owner` - Смена владельца сервера

### 📥 Загрузки (только CLI)
- **POST** `/api/downloads/install` - Регистрация скачивания/сервера

---

## 🎨 Примеры Vue.js компонентов

### Компонент списка серверов

```vue
<template>
  <div class="servers-container">
    <h2 class="text-2xl font-bold mb-6">Ваши серверы</h2>
    
    <div v-if="loading" class="loading">
      Загрузка серверов...
    </div>
    
    <div v-else-if="servers.length === 0" class="empty-state">
      У вас пока нет зарегистрированных серверов
    </div>
    
    <div v-else class="servers-grid">
      <div 
        v-for="server in servers" 
        :key="server._id" 
        class="server-card"
      >
        <div class="server-header">
          <h3 class="server-name">{{ server.hostname }}</h3>
          <span :class="`status-badge status-${server.status}`">
            {{ server.status }}
          </span>
        </div>
        
        <div class="server-details">
          <div class="detail-row">
            <span class="label">Платформа:</span>
            <span class="value">{{ server.platform }} {{ server.architecture }}</span>
          </div>
          <div class="detail-row">
            <span class="label">IP:</span>
            <span class="value">{{ server.ip }}</span>
          </div>
          <div class="detail-row">
            <span class="label">Регион:</span>
            <span class="value">{{ server.region }}</span>
          </div>
          <div class="detail-row">
            <span class="label">Создан:</span>
            <span class="value">{{ formatDate(server.createdAt) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ServersList',
  data() {
    return {
      servers: [],
      loading: false,
      error: null
    }
  },
  async mounted() {
    await this.fetchServers()
  },
  methods: {
    async fetchServers() {
      this.loading = true
      try {
        const response = await fetch('/api/servers/list', {
          credentials: 'include'
        })
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        
        const data = await response.json()
        
        if (data.success) {
          this.servers = data.data.servers
        } else {
          throw new Error(data.data?.message || 'Ошибка получения данных')
        }
      } catch (error) {
        console.error('Ошибка получения серверов:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    
    formatDate(dateString) {
      return new Date(dateString).toLocaleDateString('ru-RU', {
        year: 'numeric',
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }
  }
}
</script>

<style scoped>
.servers-container {
  @apply max-w-6xl mx-auto p-6;
}

.loading, .empty-state {
  @apply text-center py-12 text-gray-500;
}

.servers-grid {
  @apply grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6;
}

.server-card {
  @apply bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow;
}

.server-header {
  @apply flex justify-between items-center mb-4;
}

.server-name {
  @apply text-xl font-semibold text-gray-900;
}

.status-badge {
  @apply px-3 py-1 rounded-full text-sm font-medium;
}

.status-active {
  @apply bg-green-100 text-green-800;
}

.status-inactive {
  @apply bg-gray-100 text-gray-800;
}

.server-details {
  @apply space-y-2;
}

.detail-row {
  @apply flex justify-between;
}

.label {
  @apply text-gray-600 font-medium;
}

.value {
  @apply text-gray-900;
}
</style>
```

### Компонент аналитики алертов

```vue
<template>
  <div class="analytics-container">
    <h2 class="text-2xl font-bold mb-6">Уведомления системы</h2>
    
    <!-- Фильтры -->
    <div class="filters-panel">
      <div class="filters-row">
        <select v-model="filters.server_token" @change="applyFilters" class="filter-select">
          <option value="">Все серверы</option>
          <option v-for="server in servers" :key="server._id" :value="server.serverToken">
            {{ server.hostname }}
          </option>
        </select>
        
        <select v-model="filters.alert_type" @change="applyFilters" class="filter-select">
          <option value="">Все типы</option>
          <option value="threshold_exceeded">Превышение лимита</option>
          <option value="service_down">Сервис недоступен</option>
          <option value="disk_full">Диск заполнен</option>
          <option value="memory_full">Память заполнена</option>
        </select>
        
        <input 
          v-model="filters.start_date" 
          @change="applyFilters"
          type="date" 
          class="filter-input"
          placeholder="Начальная дата"
        >
        
        <input 
          v-model="filters.end_date" 
          @change="applyFilters"
          type="date" 
          class="filter-input"
          placeholder="Конечная дата"
        >
      </div>
    </div>
    
    <!-- Список алертов -->
    <div v-if="loading" class="loading">
      Загрузка уведомлений...
    </div>
    
    <div v-else-if="alerts.length === 0" class="empty-state">
      Уведомления не найдены
    </div>
    
    <div v-else class="alerts-list">
      <div v-for="alert in alerts" :key="alert._id" class="alert-card">
        <div class="alert-header">
          <span :class="`alert-type alert-${alert.alert_type}`">
            {{ getAlertTypeLabel(alert.alert_type) }}
          </span>
          <span class="alert-time">
            {{ formatTimestamp(alert.timestamp) }}
          </span>
        </div>
        
        <div class="alert-server">
          <strong>Сервер:</strong> {{ alert.server_info.hostname }} ({{ alert.server_info.os_type }})
        </div>
        
        <div class="alert-metrics">
          <div class="metric">
            <span class="metric-label">CPU:</span>
            <span class="metric-value" :class="{ 'metric-danger': alert.metrics.cpu_usage > alert.thresholds.cpu_threshold }">
              {{ alert.metrics.cpu_usage }}%
            </span>
          </div>
          <div class="metric">
            <span class="metric-label">Память:</span>
            <span class="metric-value" :class="{ 'metric-danger': alert.metrics.memory_usage > alert.thresholds.memory_threshold }">
              {{ alert.metrics.memory_usage }}%
            </span>
          </div>
          <div class="metric">
            <span class="metric-label">Диск:</span>
            <span class="metric-value" :class="{ 'metric-danger': alert.metrics.disk_usage > alert.thresholds.disk_threshold }">
              {{ alert.metrics.disk_usage }}%
            </span>
          </div>
        </div>
        
        <div class="alert-messages">
          <div v-for="(message, index) in alert.alerts" :key="index" class="alert-message">
            {{ message }}
          </div>
        </div>
        
        <!-- Детальная аналитика процессов -->
        <div v-if="alert.process_analytics" class="process-analytics">
          <h4 class="section-title">Топ процессы по CPU</h4>
          <div class="processes-list">
            <div 
              v-for="process in alert.process_analytics.top_cpu_processes.slice(0, 3)" 
              :key="process.pid"
              class="process-item"
            >
              <span class="process-name">{{ process.name }} ({{ process.pid }})</span>
              <span class="process-usage">{{ process.cpu_usage }}%</span>
            </div>
          </div>
          
          <div class="process-summary">
            <span>Всего процессов: {{ alert.process_analytics.process_summary.total_processes }}</span>
            <span>Активных: {{ alert.process_analytics.process_summary.running_processes }}</span>
            <span>Спящих: {{ alert.process_analytics.process_summary.sleeping_processes }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Пагинация -->
    <div v-if="pagination.pages > 1" class="pagination">
      <button 
        @click="changePage(pagination.page - 1)"
        :disabled="!pagination.hasPrev"
        class="pagination-btn"
      >
        Назад
      </button>
      
      <span class="pagination-info">
        Страница {{ pagination.page }} из {{ pagination.pages }} ({{ pagination.total }} записей)
      </span>
      
      <button 
        @click="changePage(pagination.page + 1)"
        :disabled="!pagination.hasNext"
        class="pagination-btn"
      >
        Вперед
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AlertsAnalytics',
  data() {
    return {
      alerts: [],
      servers: [],
      loading: false,
      pagination: {
        total: 0,
        page: 1,
        limit: 20,
        pages: 0,
        hasNext: false,
        hasPrev: false,
        offset: 0
      },
      filters: {
        server_token: '',
        alert_type: '',
        start_date: '',
        end_date: ''
      }
    }
  },
  async mounted() {
    await this.fetchServers()
    await this.fetchAlerts()
  },
  methods: {
    async fetchServers() {
      try {
        const response = await fetch('/api/servers/list', {
          credentials: 'include'
        })
        const data = await response.json()
        if (data.success) {
          this.servers = data.data.servers
        }
      } catch (error) {
        console.error('Ошибка получения серверов:', error)
      }
    },
    
    async fetchAlerts() {
      this.loading = true
      try {
        const params = new URLSearchParams({
          limit: this.pagination.limit,
          offset: this.pagination.offset
        })
        
        // Добавляем фильтры
        Object.entries(this.filters).forEach(([key, value]) => {
          if (value) {
            if (key === 'start_date' || key === 'end_date') {
              // Конвертируем дату в Unix timestamp
              params.append(key, Math.floor(new Date(value).getTime() / 1000))
            } else {
              params.append(key, value)
            }
          }
        })
        
        const response = await fetch(`/api/data/notifications?${params}`, {
          credentials: 'include'
        })
        
        const data = await response.json()
        
        if (data.success) {
          this.alerts = data.data.alerts
          this.pagination = data.data.pagination
        }
      } catch (error) {
        console.error('Ошибка получения алертов:', error)
      } finally {
        this.loading = false
      }
    },
    
    applyFilters() {
      this.pagination.page = 1
      this.pagination.offset = 0
      this.fetchAlerts()
    },
    
    changePage(newPage) {
      if (newPage >= 1 && newPage <= this.pagination.pages) {
        this.pagination.page = newPage
        this.pagination.offset = (newPage - 1) * this.pagination.limit
        this.fetchAlerts()
      }
    },
    
    formatTimestamp(timestamp) {
      return new Date(timestamp * 1000).toLocaleString('ru-RU')
    },
    
    getAlertTypeLabel(type) {
      const labels = {
        'threshold_exceeded': 'Превышение лимита',
        'service_down': 'Сервис недоступен',
        'disk_full': 'Диск заполнен',
        'memory_full': 'Память заполнена'
      }
      return labels[type] || type
    }
  }
}
</script>

<style scoped>
.analytics-container {
  @apply max-w-6xl mx-auto p-6;
}

.filters-panel {
  @apply mb-6 p-4 bg-gray-50 rounded-lg;
}

.filters-row {
  @apply grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4;
}

.filter-select, .filter-input {
  @apply px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent;
}

.loading, .empty-state {
  @apply text-center py-12 text-gray-500;
}

.alerts-list {
  @apply space-y-4;
}

.alert-card {
  @apply bg-white rounded-lg shadow-md p-6 border border-gray-200;
}

.alert-header {
  @apply flex justify-between items-center mb-4;
}

.alert-type {
  @apply px-3 py-1 rounded-full text-sm font-medium;
}

.alert-threshold_exceeded {
  @apply bg-yellow-100 text-yellow-800;
}

.alert-service_down {
  @apply bg-red-100 text-red-800;
}

.alert-disk_full {
  @apply bg-orange-100 text-orange-800;
}

.alert-memory_full {
  @apply bg-purple-100 text-purple-800;
}

.alert-time {
  @apply text-sm text-gray-500;
}

.alert-server {
  @apply mb-4 text-gray-700;
}

.alert-metrics {
  @apply grid grid-cols-3 gap-4 mb-4;
}

.metric {
  @apply flex flex-col text-center p-3 bg-gray-50 rounded;
}

.metric-label {
  @apply text-sm text-gray-600;
}

.metric-value {
  @apply text-lg font-semibold text-gray-900;
}

.metric-danger {
  @apply text-red-600;
}

.alert-messages {
  @apply mb-4;
}

.alert-message {
  @apply p-2 bg-red-50 text-red-800 rounded text-sm mb-2;
}

.process-analytics {
  @apply border-t pt-4;
}

.section-title {
  @apply text-sm font-medium text-gray-700 mb-2;
}

.processes-list {
  @apply space-y-2 mb-3;
}

.process-item {
  @apply flex justify-between items-center p-2 bg-gray-50 rounded;
}

.process-name {
  @apply text-sm text-gray-700;
}

.process-usage {
  @apply text-sm font-medium text-blue-600;
}

.process-summary {
  @apply flex gap-4 text-xs text-gray-600;
}

.pagination {
  @apply flex justify-center items-center gap-4 mt-8;
}

.pagination-btn {
  @apply px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed;
}

.pagination-info {
  @apply text-gray-600;
}
</style>
```

---

## 🔧 Обработка ошибок

### HTTP статус коды:
- **200** - Успешный GET запрос
- **201** - Успешный POST запрос (создание данных)
- **400** - Ошибка валидации данных
- **401** - Не авторизован (нет токена или истек)
- **403** - Доступ запрещен
- **404** - Ресурс не найден
- **500** - Внутренняя ошибка сервера

### Примеры ошибок:

**Ошибка валидации:**
```json
{
  "success": false,
  "data": {
    "message": "Validation failed",
    "error": "Server token is required"
  }
}
```

**Ошибка авторизации:**
```json
{
  "success": false,
  "data": {
    "message": "Unauthorized"
  }
}
```

---

## 🚀 Рекомендации по реализации

### 1. Авторизация
```javascript
// Проверка авторизации перед каждым запросом
const checkAuth = async () => {
  try {
    const response = await fetch('/api/auth/profile', {
      credentials: 'include'
    })
    return response.ok
  } catch {
    return false
  }
}
```

### 2. Обработка ошибок
```javascript
const apiCall = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      credentials: 'include',
      ...options
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      throw new Error(data.data?.message || `HTTP ${response.status}`)
    }
    
    return data
  } catch (error) {
    console.error('API Error:', error)
    throw error
  }
}
```

### 3. Пагинация
```javascript
// Функция для построения URL с пагинацией
const buildPaginationUrl = (baseUrl, page, limit, filters = {}) => {
  const params = new URLSearchParams({
    limit,
    offset: (page - 1) * limit
  })
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.append(key, value)
  })
  
  return `${baseUrl}?${params}`
}
```

### 4. Кэширование
```javascript
// Простое кэширование для списка серверов
const serversCache = {
  data: null,
  timestamp: null,
  ttl: 5 * 60 * 1000, // 5 минут
  
  get() {
    if (this.data && Date.now() - this.timestamp < this.ttl) {
      return this.data
    }
    return null
  },
  
  set(data) {
    this.data = data
    this.timestamp = Date.now()
  }
}
```

---

## 📱 Мобильная адаптация

Все компоненты используют Tailwind CSS responsive классы:

- `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` - адаптивная сетка
- `flex-col md:flex-row` - изменение направления flex
- `text-sm md:text-base` - адаптивные размеры текста
- `p-4 md:p-6` - адаптивные отступы

---

Эта документация основана на реальном коде и покрывает все доступные API эндпоинты для фронтенда! 🎉
