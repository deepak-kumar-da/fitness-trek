import streamlit as st

from database.auth import sign_in, sign_up


st.set_page_config(page_title="FitnessTrek · Welcome", page_icon="💪", layout="centered")

st.markdown(
    """
    <style>
    .block-container {max-width: 620px; padding-top: 3rem;}
    .ft-welcome {
        padding: 1.5rem; border-radius: 20px;
        background: linear-gradient(115deg,#f1edff,#edf5ff);
        border: 1px solid #e5e8f5; margin-bottom: 1.3rem;
    }
    .ft-welcome h1 {color:#282b49; margin:0 0 .35rem 0;}
    .ft-welcome p {color:#69718a; margin:0;}
    </style>
    """,
    unsafe_allow_html=True,
)

st.markdown(
    """
    <div class="ft-welcome">
      <h1>💪 FitnessTrek</h1>
      <p>Your meals, workouts and healthy habits — all in one place.</p>
    </div>
    """,
    unsafe_allow_html=True,
)

sign_in_tab, sign_up_tab = st.tabs(["Log in", "Create account"])

with sign_in_tab:
    st.subheader("Welcome back")
    with st.form("ft_login_form"):
        email = st.text_input("Email", placeholder="you@example.com")
        password = st.text_input("Password", type="password")
        submitted = st.form_submit_button("Log in", type="primary", use_container_width=True)
    if submitted:
        try:
            sign_in(email, password)
            st.success("You're signed in.")
            st.rerun()
        except Exception as exc:
            st.error("Unable to log in. Check your email and password, then try again.")
            st.caption(str(exc))

with sign_up_tab:
    st.subheader("Create your account")
    with st.form("ft_signup_form"):
        display_name = st.text_input("Your name", placeholder="What should we call you?")
        new_email = st.text_input("Email address", placeholder="you@example.com")
        new_password = st.text_input("Create password", type="password", help="Use at least 8 characters.")
        confirm_password = st.text_input("Confirm password", type="password")
        create_account = st.form_submit_button("Create account", type="primary", use_container_width=True)
    if create_account:
        if new_password != confirm_password:
            st.error("The passwords do not match.")
        else:
            try:
                response = sign_up(new_email, new_password, display_name)
                if getattr(response, "session", None):
                    st.success("Account created. You're signed in!")
                    st.rerun()
                else:
                    st.success(
                        "Account created. Check your email for the confirmation link, "
                        "then return here to log in."
                    )
            except Exception as exc:
                st.error("Unable to create your account.")
                st.caption(str(exc))

st.caption("Your account data is protected by Supabase authentication and database access policies.")
