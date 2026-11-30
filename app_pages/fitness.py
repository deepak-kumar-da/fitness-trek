import streamlit as st

st.title("Fitness & workouts")
st.caption("Strength training, cardio and your workout history.")

strength, cardio = st.tabs(["Strength training", "Cardio"])
with strength:
    st.subheader("Build a workout")
    with st.form("strength_preview"):
        exercise = st.text_input("Exercise", placeholder="e.g. Dumbbell bench press")
        muscle = st.selectbox("Muscle group", ["Chest", "Back", "Shoulders", "Arms", "Legs", "Core", "Full body"])
        sets = st.number_input("Sets", min_value=1, max_value=20, value=3)
        reps = st.number_input("Reps per set", min_value=1, max_value=100, value=10)
        weight = st.number_input("Weight (kg)", min_value=0.0, value=0.0, step=2.5)
        st.form_submit_button("Add exercise", disabled=True)
with cardio:
    st.subheader("Log cardio")
    with st.form("cardio_preview"):
        activity = st.selectbox("Activity", ["Walking", "Running", "Cycling", "Elliptical", "Swimming", "Other"])
        duration = st.number_input("Duration (minutes)", min_value=1, value=20)
        distance = st.number_input("Distance (km)", min_value=0.0, value=0.0, step=0.5)
        intensity = st.select_slider("Intensity", ["Easy", "Moderate", "Hard"])
        st.form_submit_button("Save activity", disabled=True)

st.info("Workout persistence, exercise library, rest timers, personal records and progressive-overload charts will be implemented in the fitness phase. Calorie burn will be shown as an estimate.")
