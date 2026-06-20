import sqlite3
import time
from datetime import datetime, date

# Example: IT Department Printer Problem

print("=" * 80)
print("📝 HOW TO LOG A NEW PROBLEM (EXAMPLE: PRINTER SETUP)")
print("=" * 80)

# Connect to database
conn = sqlite3.connect("shine_bank_unified.db")
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Problem Details
task_id = f"TSK-{int(time.time())}"  # Auto-generated task ID
title = "Printer Setup - Branch Office"
description = "HP Printer Model M505 not connecting to network. Need driver installation and configuration."
assignee_id = "EMP005"  # Kiran Thapa (IT Operations)
category = "IT Operations"
priority = "High"  # or "Medium" or "Low"
due_date = "2026-06-22"
date_created = datetime.now().strftime("%Y-%m-%d")
status = "Pending"

print(f"\n✏️  PROBLEM DETAILS:")
print(f"   Task ID: {task_id}")
print(f"   Title: {title}")
print(f"   Description: {description}")
print(f"   Assigned to: IT Staff (EMP005)")
print(f"   Category: {category}")
print(f"   Priority: {priority}")
print(f"   Due Date: {due_date}")
print(f"   Status: {status}")

# Insert into database
try:
    cursor.execute("""
        INSERT INTO tasks 
        (id, title, description, assignee_id, category, priority, due_date, status, time_spent, date_created)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    """, (task_id, title, description, assignee_id, category, priority, due_date, status, date_created))
    
    conn.commit()
    print(f"\n✅ PROBLEM LOGGED SUCCESSFULLY!")
    print(f"   Task ID: {task_id}")
    
except Exception as e:
    print(f"\n❌ ERROR: {str(e)}")
    conn.rollback()

# Show all IT problems
print(f"\n" + "=" * 80)
print("🔧 ALL IT DEPARTMENT PROBLEMS NOW:")
print("=" * 80 + "\n")

cursor.execute("""
    SELECT t.id, t.title, t.priority, t.status, u.name
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.category = 'IT Operations'
    ORDER BY t.date_created DESC
""")

it_tasks = cursor.fetchall()

for i, task in enumerate(it_tasks, 1):
    status_icon = "✅" if task['status'] == "Completed" else "⏳" if task['status'] == "Pending" else "🔄"
    priority_icon = "🔴" if task['priority'] == "High" else "🟡"
    print(f"{i}. [{task['id']}] {status_icon} {priority_icon}")
    print(f"   {task['title']}")
    print(f"   Assigned: {task['name'] or 'Unassigned'}")
    print()

conn.close()

print("=" * 80)
