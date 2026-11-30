import streamlit as st
from supabase import Client, create_client


def get_supabase_client() -> Client:
    """Return a Supabase client isolated to the current Streamlit session.

    Configure Streamlit secrets as:
        [supabase]
        url = "https://YOUR_PROJECT.supabase.co"
        anon_key = "YOUR_SUPABASE_ANON_KEY"

    Do not cache this client globally: its Auth session is user-specific.
    Never put the service-role key in the Streamlit app.
    """
    if "_ft_supabase_client" in st.session_state:
        return st.session_state["_ft_supabase_client"]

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

    client = create_client(url, anon_key)
    st.session_state["_ft_supabase_client"] = client
    return client
