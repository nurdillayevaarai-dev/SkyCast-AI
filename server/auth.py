import secrets
from datetime import datetime
from typing import Optional, Dict, Any
from werkzeug.security import generate_password_hash, check_password_hash
from server.db import fetch_one, execute

def create_user(email: str, password: str, name: str = "", avatar_url: str = "") -> int:
    now = datetime.utcnow().isoformat()
    password_hash = generate_password_hash(password)
    return execute(
        "INSERT INTO users (email, password_hash, name, avatar_url, created_at) VALUES (?, ?, ?, ?, ?)",
        (email, password_hash, name, avatar_url, now),
    )

def verify_user(email: str, password: str) -> Optional[Dict[str, Any]]:
    u = fetch_one("SELECT * FROM users WHERE email = ?", (email,))
    if not u:
        return None
    if not check_password_hash(u["password_hash"], password):
        return None
    return u

def new_session(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.utcnow().isoformat()
    execute("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, user_id, now))
    return token

def get_user_by_token(token: str) -> Optional[Dict[str, Any]]:
    s = fetch_one("SELECT user_id FROM sessions WHERE token = ?", (token,))
    if not s:
        return None
    return fetch_one("SELECT id, email, name, avatar_url, created_at FROM users WHERE id = ?", (s["user_id"],))

def revoke_token(token: str) -> None:
    execute("DELETE FROM sessions WHERE token = ?", (token,))

def change_password(user_id: int, old_password: str, new_password: str) -> bool:
    u = fetch_one("SELECT * FROM users WHERE id = ?", (user_id,))
    if not u or not check_password_hash(u["password_hash"], old_password):
        return False
    execute("UPDATE users SET password_hash = ? WHERE id = ?", (generate_password_hash(new_password), user_id))
    return True
