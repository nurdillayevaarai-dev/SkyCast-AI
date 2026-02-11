from flask import Flask, send_from_directory, jsonify, request, Response
from flask_cors import CORS
import pandas as pd
import os
import mimetypes
from datetime import datetime, timedelta
import io
import json
import matplotlib.pyplot as plt

from server.db import init_db, ensure_demo_user, fetch_one, fetch_all, execute
from server.auth import create_user, verify_user, new_session, get_user_by_token, revoke_token, change_password

# Make TS/TSX serve correctly
mimetypes.add_type('application/javascript', '.tsx')
mimetypes.add_type('application/javascript', '.ts')

app = Flask(__name__, static_folder='.')
CORS(app)

LOG_FILE = 'weather_data.csv'

# ---- DB init (SQLite) ----
init_db()
DEMO_USER_ID = ensure_demo_user()

def _auth_user_id() -> int:
    """Optional auth: if Authorization: Bearer <token> exists, use that user, else demo user."""
    auth = request.headers.get("Authorization", "")
    if auth.lower().startswith("bearer "):
        token = auth.split(" ", 1)[1].strip()
        u = get_user_by_token(token)
        if u:
            return int(u["id"])
    return DEMO_USER_ID

def log_to_csv(city, temp, desc):
    data = {
        'timestamp': [datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
        'city': [city],
        'temperature': [temp],
        'description': [desc]
    }
    df = pd.DataFrame(data)
    if not os.path.isfile(LOG_FILE):
        df.to_csv(LOG_FILE, index=False)
    else:
        df.to_csv(LOG_FILE, mode='a', header=False, index=False)

def log_to_db(user_id: int, city: str, temp=None, desc: str = "", humidity=None, wind_speed=None, precip=None):
    execute(
        """INSERT INTO weather_history (user_id, timestamp, city, temperature, description, humidity, wind_speed, precip)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (user_id, datetime.utcnow().isoformat(), city, temp, desc or "", humidity, wind_speed, precip)
    )

# ----------------- Frontend static -----------------

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    full_path = os.path.join(app.static_folder, path)
    if not os.path.exists(full_path):
        if os.path.exists(full_path + '.tsx'):
            path += '.tsx'
        elif os.path.exists(full_path + '.ts'):
            path += '.ts'

    response = send_from_directory('.', path)
    if path.endswith('.tsx') or path.endswith('.ts'):
        response.mimetype = 'application/javascript'
    return response

# ----------------- Auth (minimal but real) -----------------

@app.route('/api/auth/register', methods=['POST'])
def auth_register():
    payload = request.json or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""
    name = payload.get("name") or ""
    avatar_url = payload.get("avatar_url") or ""
    if not email or len(password) < 6:
        return jsonify({"error": "email required and password must be >= 6 chars"}), 400
    try:
        user_id = create_user(email=email, password=password, name=name, avatar_url=avatar_url)
        execute("INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)", (user_id,))
        execute("INSERT OR IGNORE INTO assistant_preferences (user_id) VALUES (?)", (user_id,))
        token = new_session(user_id)
        return jsonify({"token": token, "user_id": user_id})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/auth/login', methods=['POST'])
def auth_login():
    payload = request.json or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""
    u = verify_user(email, password)
    if not u:
        return jsonify({"error": "invalid credentials"}), 401
    token = new_session(int(u["id"]))
    return jsonify({"token": token, "user_id": u["id"]})

@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    auth = request.headers.get("Authorization", "")
    if auth.lower().startswith("bearer "):
        token = auth.split(" ", 1)[1].strip()
        revoke_token(token)
    return jsonify({"status": "ok"})

@app.route('/api/auth/me', methods=['GET'])
def auth_me():
    user_id = _auth_user_id()
    u = fetch_one("SELECT id, email, name, avatar_url, created_at FROM users WHERE id = ?", (user_id,))
    s = fetch_one("SELECT * FROM user_settings WHERE user_id = ?", (user_id,))
    prefs = fetch_one("SELECT * FROM assistant_preferences WHERE user_id = ?", (user_id,))
    return jsonify({"user": u, "settings": s, "assistant_preferences": prefs})

@app.route('/api/auth/change_password', methods=['POST'])
def auth_change_password():
    user_id = _auth_user_id()
    payload = request.json or {}
    old_password = payload.get("old_password") or ""
    new_password = payload.get("new_password") or ""
    if len(new_password) < 6:
        return jsonify({"error": "new_password must be >= 6 chars"}), 400
    ok = change_password(user_id, old_password, new_password)
    if not ok:
        return jsonify({"error": "wrong old password"}), 400
    return jsonify({"status": "changed"})

# ----------------- User settings -----------------

@app.route('/api/user/settings', methods=['GET', 'POST'])
def user_settings():
    user_id = _auth_user_id()
    if request.method == 'GET':
        s = fetch_one("SELECT * FROM user_settings WHERE user_id = ?", (user_id,))
        if not s:
            execute("INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)", (user_id,))
            s = fetch_one("SELECT * FROM user_settings WHERE user_id = ?", (user_id,))
        return jsonify(s)
    payload = request.json or {}
    allowed = {"default_city","units_temp","units_wind","units_precip","theme","language",
               "enable_sun_times","enable_uv","enable_aqi","enable_severe_alerts","compare_city",
               "thermal_velocity_enabled","thermal_velocity_param"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        return jsonify({"error":"no valid fields"}), 400
    # upsert
    existing = fetch_one("SELECT user_id FROM user_settings WHERE user_id = ?", (user_id,))
    if not existing:
        execute(
            "INSERT INTO user_settings (user_id, default_city, units_temp, units_wind, units_precip, theme, language, enable_sun_times, enable_uv, enable_aqi, enable_severe_alerts, compare_city, thermal_velocity_enabled, thermal_velocity_param) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (user_id,
             updates.get("default_city","Moscow"),
             updates.get("units_temp","c"),
             updates.get("units_wind","mps"),
             updates.get("units_precip","mm"),
             updates.get("theme","light"),
             updates.get("language","en"),
             int(bool(updates.get("enable_sun_times", 1))),
             int(bool(updates.get("enable_uv", 1))),
             int(bool(updates.get("enable_aqi", 1))),
             int(bool(updates.get("enable_severe_alerts", 0))),
             updates.get("compare_city", ""),
             int(bool(updates.get("thermal_velocity_enabled", 0))),
             float(updates.get("thermal_velocity_param", 0.0))
            )
        )
    else:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        execute(f"UPDATE user_settings SET {set_clause} WHERE user_id = ?", (*updates.values(), user_id))
    return jsonify({"status":"saved"})

@app.route('/api/user/assistant_prefs', methods=['GET', 'POST'])
def assistant_prefs():
    user_id = _auth_user_id()
    if request.method == 'GET':
        p = fetch_one("SELECT * FROM assistant_preferences WHERE user_id = ?", (user_id,))
        if not p:
            execute("INSERT OR IGNORE INTO assistant_preferences (user_id) VALUES (?)", (user_id,))
            p = fetch_one("SELECT * FROM assistant_preferences WHERE user_id = ?", (user_id,))
        return jsonify(p)
    payload = request.json or {}
    allowed = {"verbosity","goals","risk_tolerance"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        return jsonify({"error":"no valid fields"}), 400
    existing = fetch_one("SELECT user_id FROM assistant_preferences WHERE user_id = ?", (user_id,))
    if not existing:
        execute(
            "INSERT INTO assistant_preferences (user_id, verbosity, goals, risk_tolerance) VALUES (?, ?, ?, ?)",
            (user_id, updates.get("verbosity","short"), updates.get("goals","general"), updates.get("risk_tolerance","medium"))
        )
    else:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        execute(f"UPDATE assistant_preferences SET {set_clause} WHERE user_id = ?", (*updates.values(), user_id))
    return jsonify({"status":"saved"})

# ----------------- Saved locations -----------------

@app.route('/api/user/locations', methods=['GET', 'POST'])
def locations():
    user_id = _auth_user_id()
    if request.method == 'GET':
        rows = fetch_all("SELECT * FROM saved_locations WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC", (user_id,))
        return jsonify(rows)
    payload = request.json or {}
    city = (payload.get("city") or "").strip()
    if not city:
        return jsonify({"error":"city required"}), 400
    label = payload.get("label") or ""
    lat = payload.get("lat")
    lon = payload.get("lon")
    sort_order = int(payload.get("sort_order") or 0)
    created_at = datetime.utcnow().isoformat()
    loc_id = execute(
        "INSERT INTO saved_locations (user_id, label, city, lat, lon, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user_id, label, city, lat, lon, sort_order, created_at)
    )
    return jsonify({"id": loc_id})

@app.route('/api/user/locations/<int:loc_id>', methods=['PUT', 'DELETE'])
def location_one(loc_id: int):
    user_id = _auth_user_id()
    if request.method == 'DELETE':
        execute("DELETE FROM saved_locations WHERE id = ? AND user_id = ?", (loc_id, user_id))
        return jsonify({"status":"deleted"})
    payload = request.json or {}
    allowed = {"label","city","lat","lon","sort_order"}
    updates = {k: payload[k] for k in payload if k in allowed}
    if not updates:
        return jsonify({"error":"no valid fields"}), 400
    set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
    execute(f"UPDATE saved_locations SET {set_clause} WHERE id = ? AND user_id = ?", (*updates.values(), loc_id, user_id))
    return jsonify({"status":"updated"})

# ----------------- Alerts -----------------

@app.route('/api/user/alerts', methods=['GET', 'POST'])
def alerts():
    user_id = _auth_user_id()
    if request.method == 'GET':
        rows = fetch_all("SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC", (user_id,))
        return jsonify(rows)
    payload = request.json or {}
    rule_type = (payload.get("rule_type") or "").strip()
    if rule_type not in {"wind_gt","temp_lt","temp_gt","precip_gt","risk_high"}:
        return jsonify({"error":"rule_type must be one of wind_gt,temp_lt,temp_gt,precip_gt,risk_high"}), 400
    label = payload.get("label") or ""
    city = payload.get("city") or ""
    lat = payload.get("lat")
    lon = payload.get("lon")
    threshold = payload.get("threshold")
    is_enabled = 1 if payload.get("is_enabled", True) else 0
    created_at = datetime.utcnow().isoformat()
    alert_id = execute(
        "INSERT INTO alerts (user_id, label, city, lat, lon, rule_type, threshold, is_enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (user_id, label, city, lat, lon, rule_type, threshold, is_enabled, created_at)
    )
    return jsonify({"id": alert_id})

@app.route('/api/user/alerts/<int:alert_id>', methods=['PUT', 'DELETE'])
def alert_one(alert_id: int):
    user_id = _auth_user_id()
    if request.method == 'DELETE':
        execute("DELETE FROM alerts WHERE id = ? AND user_id = ?", (alert_id, user_id))
        return jsonify({"status":"deleted"})
    payload = request.json or {}
    allowed = {"label","city","lat","lon","rule_type","threshold","is_enabled"}
    updates = {k: payload[k] for k in payload if k in allowed}
    if not updates:
        return jsonify({"error":"no valid fields"}), 400
    # normalize bool
    if "is_enabled" in updates:
        updates["is_enabled"] = 1 if bool(updates["is_enabled"]) else 0
    set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
    execute(f"UPDATE alerts SET {set_clause} WHERE id = ? AND user_id = ?", (*updates.values(), alert_id, user_id))
    return jsonify({"status":"updated"})

# ----------------- Weather history + export + analytics plot -----------------

@app.route('/api/log_search', methods=['POST'])
def log_search():
    data = request.json or {}
    try:
        city = data.get('city') or ''
        temp = data.get('temp')
        desc = data.get('desc') or ''
        humidity = data.get('humidity')
        wind_speed = data.get('wind_speed')
        precip = data.get('precip')
        log_to_csv(city, temp, desc)

        user_id = _auth_user_id()
        log_to_db(user_id, city, temp, desc, humidity, wind_speed, precip)

        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/history/weather', methods=['GET'])
def history_weather():
    user_id = _auth_user_id()
    limit = int(request.args.get("limit", "200"))
    rows = fetch_all(
        "SELECT * FROM weather_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?",
        (user_id, limit)
    )
    return jsonify(rows)

@app.route('/api/history/export_csv', methods=['GET'])
def export_history_csv():
    user_id = _auth_user_id()
    rows = fetch_all("SELECT timestamp, city, temperature, description, humidity, wind_speed, precip FROM weather_history WHERE user_id = ? ORDER BY timestamp DESC", (user_id,))
    df = pd.DataFrame(rows)
    csv_bytes = df.to_csv(index=False).encode("utf-8")
    return Response(
        csv_bytes,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=weather_history.csv"}
    )

@app.route('/api/analytics/summary', methods=['GET'])
def analytics_summary():
    user_id = _auth_user_id()
    days = int(request.args.get("days", "7"))
    since = (datetime.utcnow() - timedelta(days=days)).isoformat()
    rows = fetch_all("SELECT * FROM weather_history WHERE user_id = ? AND timestamp >= ?", (user_id, since))
    if not rows:
        return jsonify({"days": days, "count": 0})
    df = pd.DataFrame(rows)
    out = {
        "days": days,
        "count": int(len(df)),
        "cities": int(df["city"].nunique()),
        "avg_temp": float(df["temperature"].dropna().mean()) if df["temperature"].notna().any() else None,
        "min_temp": float(df["temperature"].dropna().min()) if df["temperature"].notna().any() else None,
        "max_temp": float(df["temperature"].dropna().max()) if df["temperature"].notna().any() else None,
    }
    # most frequent city
    out["top_city"] = str(df["city"].value_counts().idxmax())
    return jsonify(out)

@app.route('/api/analytics/plot/my_week', methods=['GET'])
def analytics_plot_my_week():
    """Matplotlib plot: temperature trend for last 7 days (all cities)."""
    user_id = _auth_user_id()
    since = (datetime.utcnow() - timedelta(days=7)).isoformat()
    rows = fetch_all(
        "SELECT timestamp, city, temperature FROM weather_history WHERE user_id = ? AND timestamp >= ? AND temperature IS NOT NULL ORDER BY timestamp ASC",
        (user_id, since)
    )
    if not rows:
        plt.figure()
        plt.text(0.5, 0.5, "No data yet", ha="center", va="center")
        buf = io.BytesIO()
        plt.savefig(buf, format="png")
        plt.close()
        buf.seek(0)
        return Response(buf.getvalue(), mimetype="image/png")

    df = pd.DataFrame(rows)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    # smooth to daily average
    df["date"] = df["timestamp"].dt.date
    daily = df.groupby("date")["temperature"].mean().reset_index()

    plt.figure()
    plt.plot(daily["date"].astype(str), daily["temperature"])
    plt.title("My week: average temperature")
    plt.xlabel("Date")
    plt.ylabel("Temp")
    plt.xticks(rotation=45, ha="right")
    plt.tight_layout()

    buf = io.BytesIO()
    plt.savefig(buf, format="png")
    plt.close()
    buf.seek(0)
    return Response(buf.getvalue(), mimetype="image/png")

if __name__ == '__main__':
    print("🚀 Сервер запущен на http://127.0.0.1:5000")
    print("👤 Demo user: demo@local / demo1234 (optional)")
    app.run(debug=True, port=5000)
