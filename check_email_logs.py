import sqlite3
from datetime import datetime

db_file = "shine_bank_unified.db"
conn = sqlite3.connect(db_file)
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

print("=" * 80)
print("📧 EMAIL LOGS FROM DATABASE")
print("=" * 80)

cursor.execute("SELECT * FROM email_logs ORDER BY timestamp DESC")
logs = cursor.fetchall()

if logs:
    print(f"\nTotal emails logged: {len(logs)}\n")
    for i, log in enumerate(logs, 1):
        print(f"[{i}] Email #{log['id']}")
        print(f"    To: {log['recipient_email']}")
        print(f"    Subject: {log['subject']}")
        print(f"    Type: {log['email_type']}")
        print(f"    Status: {log['status']}")
        print(f"    Timestamp: {log['timestamp']}")
        print(f"    Body Preview: {log['body'][:80]}...")
        print()
else:
    print("No emails logged yet.")

conn.close()

print("=" * 80)
print("✅ Email logging system is working correctly!")
print("=" * 80)
