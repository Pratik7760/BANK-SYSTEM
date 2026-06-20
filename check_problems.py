import sqlite3
import json
from datetime import datetime, date

# Connect to database
conn = sqlite3.connect("shine_bank_unified.db")
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

print("=" * 80)
print("🔧 PROBLEMS / ISSUES LOG (TASKS)")
print("=" * 80)

# 1. Get all tasks (problems)
cursor.execute("""
    SELECT t.id, t.title, t.description, u.name, t.category, 
           t.priority, t.status, t.due_date
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    ORDER BY t.date_created DESC
""")

all_tasks = cursor.fetchall()

print(f"\n📋 TOTAL PROBLEMS/TASKS: {len(all_tasks)}\n")

for task in all_tasks:
    status_icon = {
        "Pending": "⏳",
        "In Progress": "🔄",
        "Completed": "✅",
        "On Hold": "⏸️",
        "Cancelled": "❌"
    }.get(task['status'], "❓")
    
    priority_icon = {
        "High": "🔴",
        "Medium": "🟡",
        "Low": "🟢"
    }.get(task['priority'], "⭕")
    
    print(f"ID: {task['id']}")
    print(f"  {status_icon} {task['status']} | {priority_icon} {task['priority']}")
    print(f"  Title: {task['title']}")
    print(f"  Assigned to: {task['name'] or 'Unassigned'}")
    print(f"  Category: {task['category']}")
    print(f"  Due Date: {task['due_date']}")
    if task['description']:
        print(f"  Details: {task['description']}")
    print()

# 2. IT Department Problems
print("\n" + "=" * 80)
print("🖨️  IT DEPARTMENT PROBLEMS ONLY")
print("=" * 80 + "\n")

cursor.execute("""
    SELECT t.id, t.title, t.description, u.name, t.priority, t.status, t.due_date
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.category = 'IT Operations' OR t.category = 'IT'
    ORDER BY t.date_created DESC
""")

it_tasks = cursor.fetchall()

if it_tasks:
    for task in it_tasks:
        status_icon = {
            "Pending": "⏳",
            "In Progress": "🔄",
            "Completed": "✅",
            "On Hold": "⏸️"
        }.get(task['status'], "❓")
        
        priority_icon = {
            "High": "🔴",
            "Medium": "🟡",
            "Low": "🟢"
        }.get(task['priority'], "⭕")
        
        print(f"[{task['id']}] {status_icon} {priority_icon}")
        print(f"  Problem: {task['title']}")
        print(f"  Assigned: {task['name'] or 'Unassigned'}")
        print(f"  Priority: {task['priority']}")
        print(f"  Status: {task['status']}")
        print(f"  Due: {task['due_date']}")
        if task['description']:
            print(f"  Details: {task['description']}")
        print()
else:
    print("✅ No IT problems logged yet!")

# 3. Statistics
print("\n" + "=" * 80)
print("📊 STATISTICS")
print("=" * 80 + "\n")

cursor.execute("SELECT COUNT(*) FROM tasks WHERE status = 'Completed'")
completed = cursor.fetchone()[0]

cursor.execute("SELECT COUNT(*) FROM tasks WHERE status = 'Pending'")
pending = cursor.fetchone()[0]

cursor.execute("SELECT COUNT(*) FROM tasks WHERE status = 'In Progress'")
in_progress = cursor.fetchone()[0]

print(f"✅ Completed: {completed}")
print(f"⏳ Pending: {pending}")
print(f"🔄 In Progress: {in_progress}")

conn.close()

print("\n" + "=" * 80)
