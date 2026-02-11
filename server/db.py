import sqlite3
from pathlib import Path
from typing import Optional, Any, Dict, List, Tuple

DB_PATH = Path(__file__).resolve().parent.parent / "app.db"

def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db() -> None:
    with get_conn() as conn:
        cur = conn.cursor()

        cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL DEFAULT '',
            avatar_url TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS user_settings (
            user_id INTEGER PRIMARY KEY,
            default_city TEXT NOT NULL DEFAULT 'Moscow',
            units_temp TEXT NOT NULL DEFAULT 'c',
            units_wind TEXT NOT NULL DEFAULT 'mps',
            units_precip TEXT NOT NULL DEFAULT 'mm',
            theme TEXT NOT NULL DEFAULT 'light',
            language TEXT NOT NULL DEFAULT 'en',
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)
        # Ensure new feature preference columns exist (add-on columns safe on upgrades)
        cur.execute("PRAGMA table_info(user_settings)")
        cols = {r[1] for r in cur.fetchall()}
        # Desired additional columns for new features
        extra_cols = {
            'enable_sun_times': "INTEGER NOT NULL DEFAULT 1",
            'enable_uv': "INTEGER NOT NULL DEFAULT 1",
            'enable_aqi': "INTEGER NOT NULL DEFAULT 1",
            'enable_severe_alerts': "INTEGER NOT NULL DEFAULT 0",
            'compare_city': "TEXT NOT NULL DEFAULT ''",
            'thermal_velocity_enabled': "INTEGER NOT NULL DEFAULT 0",
            'thermal_velocity_param': "REAL NOT NULL DEFAULT 0"
        }
        for col, spec in extra_cols.items():
            if col not in cols:
                try:
                    cur.execute(f"ALTER TABLE user_settings ADD COLUMN {col} {spec}")
                except Exception:
                    # best-effort: if alter fails, ignore to keep startup resilient
                    pass

        cur.execute("""
        CREATE TABLE IF NOT EXISTS assistant_preferences (
            user_id INTEGER PRIMARY KEY,
            verbosity TEXT NOT NULL DEFAULT 'short',
            goals TEXT NOT NULL DEFAULT 'general',
            risk_tolerance TEXT NOT NULL DEFAULT 'medium',
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS saved_locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            label TEXT NOT NULL DEFAULT '',
            city TEXT NOT NULL,
            lat REAL,
            lon REAL,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            label TEXT NOT NULL DEFAULT '',
            city TEXT NOT NULL DEFAULT '',
            lat REAL,
            lon REAL,
            rule_type TEXT NOT NULL,
            threshold REAL,
            is_enabled INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS weather_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            timestamp TEXT NOT NULL,
            city TEXT NOT NULL,
            temperature REAL,
            description TEXT NOT NULL DEFAULT '',
            humidity REAL,
            wind_speed REAL,
            precip REAL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

        conn.commit()

def ensure_demo_user() -> int:
    """Create a default demo user so the app works even without login UI."""
    from datetime import datetime
    from werkzeug.security import generate_password_hash

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("SELECT id FROM users WHERE email = ?", ("demo@local",))
        row = cur.fetchone()
        if row:
            return int(row["id"])

        now = datetime.utcnow().isoformat()
        cur.execute(
            "INSERT INTO users (email, password_hash, name, avatar_url, created_at) VALUES (?, ?, ?, ?, ?)",
            ("demo@local", generate_password_hash("demo1234"), "Demo User", "", now),
        )
        user_id = cur.lastrowid

        cur.execute("INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)", (user_id,))
        cur.execute("INSERT OR IGNORE INTO assistant_preferences (user_id) VALUES (?)", (user_id,))
        conn.commit()
        return int(user_id)

def fetch_one(query: str, params: Tuple[Any, ...] = ()) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        cur = conn.execute(query, params)
        row = cur.fetchone()
        return dict(row) if row else None

def fetch_all(query: str, params: Tuple[Any, ...] = ()) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        cur = conn.execute(query, params)
        return [dict(r) for r in cur.fetchall()]

def execute(query: str, params: Tuple[Any, ...] = ()) -> int:
    with get_conn() as conn:
        cur = conn.execute(query, params)
        conn.commit()
        return cur.lastrowid
