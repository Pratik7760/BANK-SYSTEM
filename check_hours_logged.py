import sqlite3
import json
from datetime import datetime, date

# Connect to database
conn = sqlite3.connect("shine_bank_unified.db")
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

today = date.today().strftime("%Y-%m-%d")

print("=" * 80)
print("📊 HOURS LOGGED STATISTICS")
print("=" * 80)

# 1. Total hours logged TODAY
cursor.execute("""
    SELECT SUM(duration) as total_seconds 
    FROM work_logs 
    WHERE log_date = ?
""", (today,))
result = cursor.fetchone()
today_seconds = result[0] if result[0] else 0
today_hours = round(today_seconds / 3600.0, 1)

print(f"\n📅 TODAY'S HOURS ({today})")
print(f"   ⏱️  Total Hours: {today_hours} hours")
print(f"   📈 Total Seconds: {today_seconds} seconds")

# 2. Hours logged by each staff today
cursor.execute("""
    SELECT u.name, u.id, COUNT(*) as log_count, SUM(wl.duration) as total_duration
    FROM work_logs wl
    JOIN users u ON wl.employee_id = u.id
    WHERE wl.log_date = ?
    GROUP BY wl.employee_id
    ORDER BY total_duration DESC
""", (today,))

staff_hours = cursor.fetchall()

print(f"\n📋 HOURS BY STAFF MEMBER (TODAY):")
if staff_hours:
    for row in staff_hours:
        hours = round(row[3] / 3600.0, 1) if row[3] else 0
        print(f"   • {row[0]} ({row[1]}): {hours} hours ({row[2]} logs)")
else:
    print("   ⚠️  No hours logged today")

# 3. Total hours logged (all time)
cursor.execute("SELECT SUM(duration) FROM work_logs")
result = cursor.fetchone()
all_time_seconds = result[0] if result[0] else 0
all_time_hours = round(all_time_seconds / 3600.0, 1)

print(f"\n📊 ALL TIME STATISTICS")
print(f"   ⏱️  Total Hours (All Time): {all_time_hours} hours")
print(f"   📅 Records: {cursor.execute('SELECT COUNT(*) FROM work_logs').fetchone()[0]}")

# 4. Hours by day (last 7 days)
cursor.execute("""
    SELECT log_date, SUM(duration) as total_duration
    FROM work_logs
    WHERE log_date >= date('now', '-7 days')
    GROUP BY log_date
    ORDER BY log_date DESC
""")

daily_hours = cursor.fetchall()

print(f"\n📈 LAST 7 DAYS")
for row in daily_hours:
    hours = round(row[1] / 3600.0, 1) if row[1] else 0
    print(f"   {row[0]}: {hours} hours")

# 5. Top performers (by total hours logged)
cursor.execute("""
    SELECT u.name, u.id, SUM(wl.duration) as total_duration
    FROM work_logs wl
    JOIN users u ON wl.employee_id = u.id
    GROUP BY wl.employee_id
    ORDER BY total_duration DESC
    LIMIT 5
""")

top_performers = cursor.fetchall()

print(f"\n🏆 TOP PERFORMERS (ALL TIME)")
for i, row in enumerate(top_performers, 1):
    hours = round(row[2] / 3600.0, 1) if row[2] else 0
    print(f"   {i}. {row[0]} ({row[1]}): {hours} hours")

# 6. Active timers right now
cursor.execute("""
    SELECT u.name, at.task_id, at.start_time
    FROM active_timers at
    JOIN users u ON at.employee_id = u.id
    WHERE at.is_running = 1
""")

running_timers = cursor.fetchall()

print(f"\n⏳ CURRENTLY RUNNING TIMERS")
if running_timers:
    for row in running_timers:
        print(f"   • {row[0]}: Task {row[1]} (started: {row[2]})")
else:
    print("   ✅ No active timers")

conn.close()

print("\n" + "=" * 80)
