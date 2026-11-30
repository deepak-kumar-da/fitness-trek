import streamlit as st

st.title("Progress")
st.caption("Understand your habits over time.")

period = st.segmented_control("Time period", ["Week", "Month", "3 months"], default="Week")
a,b,c = st.columns(3)
a.metric("Weight change", "—")
b.metric("Workouts", "—")
c.metric("Average calories", "—")

st.info("Your charts will appear after you record data. FitnessTrek will never fill your progress reports with invented measurements.")
st.subheader("Planned insights")
st.write("- Weight and goal progress")
st.write("- Calorie and macro trends")
st.write("- Hydration consistency")
st.write("- Workout frequency and strength records")
st.write("- Fasting history")
st.caption("Reports and exports will be available without subscription paywalls.")
