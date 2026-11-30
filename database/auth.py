from database.client import get_supabase_client


def sign_up(email: str, password: str, display_name: str = ""):
    """Register a user. Email confirmation behavior follows Supabase settings."""
    email = email.strip().lower()
    if not email or not password:
        raise ValueError("Email and password are required.")
    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    client = get_supabase_client()
    return client.auth.sign_up({
        "email": email,
        "password": password,
        "options": {"data": {"display_name": display_name.strip()}},
    })


def sign_in(email: str, password: str):
    email = email.strip().lower()
    if not email or not password:
        raise ValueError("Email and password are required.")
    return get_supabase_client().auth.sign_in_with_password({
        "email": email,
        "password": password,
    })


def sign_out():
    get_supabase_client().auth.sign_out()


def current_user():
    """Return the authenticated Supabase user, or None."""
    try:
        return get_supabase_client().auth.get_user().user
    except Exception:
        return None
