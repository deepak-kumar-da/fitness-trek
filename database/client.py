import streamlit as st
from supabase import Client, create_client


@st.cache_resource(show_spinner=False)
def get_supabase_client() -> Client:
    """Create a cached Supabase client using only the public anon key.

    Configure Streamlit secrets as:
        [supabase]
        url = "https://YOUR_PROJECT.supabase.co"
        anon_key = "YOUR_SUPABASE_ANON_KEY"

    Never put the service-role key in the Streamlit app.
    """
    try:
        config = st.secrets["supabase"]
        url = str(config["url"]).strip()
        anon_key = str(config["anon_key"]).strip()
    except Exception as exc:
        raise RuntimeError(
            "Supabase is not configured. Add [supabase] url and anon_key "
            "to Streamlit app secrets."
        ) from exc

    if not url or not anon_key:
        raise RuntimeError("Supabase URL or anon key is empty.")

    return create_client(url, anon_key)
