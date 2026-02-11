# 📊 База данных SkyCast

## Где хранятся данные?

Все данные пользователей хранятся в файле **`app.db`** (SQLite база данных) в корневой папке проекта.

## Структура таблиц

### 👤 `users` (Зарегистрированные пользователи)
```
- id: уникальный ID пользователя
- email: адрес электронной почты (уникальный)
- password_hash: хешированный пароль
- name: имя пользователя
- avatar_url: URL аватара (опционально)
- created_at: дата регистрации
```

**Пример:**
```
id=1, email="user@example.com", name="Арай", created_at="2026-02-11"
```

---

### ⚙️ `user_settings` (Настройки пользователя)
```
- user_id: ID пользователя
- default_city: город по умолчанию (например, "Astana")
- units_temp: единицы температуры ("c" или "f")
- units_wind: единицы ветра ("mps" или "kmh")
- units_precip: единицы осадков ("mm" или "inch")
- theme: тема оформления ("light" или "dark")
- language: язык ("en" или "ru")
```

**Применение:** Когда вы нажимаете "Save settings" в Account разделе, эти значения сохраняются здесь и применяются на Dashboard.

---

### 🌍 `saved_locations` (Сохраненные города)
```
- id: уникальный ID города
- user_id: какому пользователю принадлежит
- label: метка города (например, "Home", "Work", "Астана")
- city: название города (например, "Astana")
- lat: широта координаты
- lon: долгота координаты
- sort_order: порядок сортировки
- created_at: когда добавлен
```

**Применение:** 
- Сохраняете город в Account → "Saved cities"
- На Dashboard видите в левой панели
- Нажимаете ⭐ чтобы добавить в Favorites

---

### 🔔 `alerts` (Правила уведомлений о погоде)
```
- id: уникальный ID алерта
- user_id: какому пользователю принадлежит
- label: название алерта (например, "Сильный ветер")
- city: город для мониторинга (опционально)
- lat: широта
- lon: долгота
- rule_type: тип правила
  * "wind_gt" - ветер больше чем
  * "temp_lt" - температура меньше чем
  * "temp_gt" - температура больше чем
  * "precip_gt" - осадки больше чем
  * "risk_high" -高риск погодного события
- threshold: числовое значение (например, 15 для 15 м/с)
- is_enabled: включен ли алерт (1 или 0)
- created_at: когда создан
```

**Применение:**
```
Пример: Получить алерт если ветер > 15 м/с в городе Астана
  - rule_type: "wind_gt"
  - city: "Astana"
  - threshold: 15
  - is_enabled: 1
```

---

### 📝 `search_history` (История поисков)
```
- id: ID записи
- user_id: какому пользователю принадлежит
- city: название города
- temp: температура в момент поиска
- desc: описание погоды (например, "облачно")
- humidity: влажность
- wind_speed: скорость ветра
- timestamp: когда был поиск
```

---

## 🔑 Как работает синхронизация?

### 1️⃣ **При входе (Login)**
```
Браузер → Flask API → SQLite
- Проверить email и пароль в таблице users
- Если верно → вернуть JWT token
- Сохранить token в localStorage браузера
```

### 2️⃣ **При сохранении настроек (Save settings)**
```
Account Tab → "Save settings" → Flask API → SQLite
- Отправить новые настройки на backend
- Backend обновляет строку в user_settings
- Frontend перезагружает погоду для нового города
- Все остается сохраненным даже после закрытия браузера
```

### 3️⃣ **При добавлении города (Add city)**
```
Account Tab → Saved cities → Add → Flask API → SQLite
- Отправить название города
- Backend получает координаты от OpenWeather API
- Сохраняет в таблице saved_locations
- Frontend отображает в списке
```

### 4️⃣ **При клике на город в Dashboard**
```
Dashboard → ⭐ на городе → Favorites добавляет в localStorage
- Избранные города хранятся локально в браузере
- Появляются в левой панели "Favorites"
- После перезагрузки остаются (localStorage сохраняет)
```

---

## 📲 LocalStorage (Браузер)

Помимо БД, некоторые данные хранятся в localStorage браузера:

```javascript
skycast_token        // JWT токен автоматически добавляется в запросы
skycast_userId       // ID текущего пользователя
skycast_email        // Email текущего пользователя
skycast_theme        // light или dark тема
skycast_history      // История поиска городов
skycast_favorites    // Список избранных городов
```

**Различие:**
- **localStorage** = быстрый доступ, локальный, теряется при очистке кэша
- **SQLite (app.db)** = постоянное хранилище, общее для всех сессий, синхронизируется между браузерами

---

## 🚀 Как открыть БД?

### Вариант 1: Через Python
```bash
python -c "import sqlite3; db = sqlite3.connect('app.db'); print(db.execute('SELECT * FROM users').fetchall())"
```

### Вариант 2: Через DB Browser for SQLite
- Скачайте [DB Browser for SQLite](https://sqlitebrowser.org/)
- Откройте файл `app.db`
- Смотрите и редактируйте таблицы

### Вариант 3: Через Flask CLI
```bash
python
>>> from server.db import init_db
>>> db = init_db()
>>> users = db.execute("SELECT * FROM users").fetchall()
>>> for user in users: print(user)
```

---

## ✅ Проверка синхронизации настроек

1. Откройте **Account** 
2. Измените:
   - Default city на "London"
   - Theme на "dark"
   - Temperature units на "°F"
3. Нажмите **Save settings**
4. Перейдите на **Dashboard** 
5. Должны увидеть:
   - Погоду для London (новый город)
   - Тёмный фон (dark theme)
   - Температуру в °F

Если этого не произошло - значит настройки не синхронизировались. Проверьте консоль браузера (F12) на ошибки.
