import urllib.request
import json

# ============================================
# SEND EMAIL TO SPECIFIC ROLES/DEPARTMENTS
# ============================================

def send_email_by_role(role=None, department=None, subject="", body=""):
    """Send email to staff by role or department"""
    url = "http://localhost:5000/api/users/send-email-by-role"
    
    payload = {
        "role": role,
        "department": department,
        "subject": subject,
        "body": body
    }
    
    try:
        data = json.dumps(payload).encode('utf-8')
        req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
        
        with urllib.request.urlopen(req) as response:
            response_data = json.loads(response.read().decode('utf-8'))
            return response_data
    except Exception as e:
        return {"success": False, "error": str(e)}

# ============================================
# EMAIL 1: TO ALL SUPERVISORS
# ============================================
print("=" * 80)
print("📧 SENDING EMAIL TO SUPERVISORS")
print("=" * 80)

result1 = send_email_by_role(
    role="Supervisor",
    subject="🔔 System Maintenance Alert - Banking System",
    body="""Dear Supervisor,

Please be informed that the Shine Bank unified banking system has been successfully configured with an automated email notification system.

Email Features:
✓ All staff communications are logged in the database
✓ Emails can be sent to all staff or specific departments
✓ Real-time status tracking and audit trails
✓ Secure and encrypted communication channels

Next Steps:
- Review dashboard for email logs
- Configure department-specific notifications
- Set up email alerts for important transactions

Best regards,
System Administrator

---
Shine Bank Unified Core Banking System
Date: 2026-06-20
"""
)

print(f"Status: {'✅ SUCCESS' if result1.get('success') else '❌ FAILED'}")
print(f"Emails sent: {result1.get('sent_count', 0)}")
if result1.get('failed_recipients'):
    print(f"Failed: {result1.get('failed_recipients')}")
print()

# ============================================
# EMAIL 2: TO IT OPERATIONS HEAD
# ============================================
print("=" * 80)
print("📧 SENDING EMAIL TO IT OPERATIONS HEAD")
print("=" * 80)

result2 = send_email_by_role(
    department="IT Operations",
    subject="⚙️ Email System Implementation Complete",
    body="""Dear IT Operations Team,

The email notification system has been successfully implemented and tested.

System Details:
- Email API: /api/users/send-email
- Role-based routing: /api/users/send-email-by-role
- Database logging: email_logs table
- Status tracking: Test-Logged (test mode) / Sent (production)

Configuration Status:
✓ Database schema updated with email field
✓ Flask API endpoints operational
✓ Email logging functional
✓ Ready for production deployment

Action Items:
1. Monitor email logs for any issues
2. Configure real Gmail credentials when ready
3. Set up automated email backups
4. Document email sending procedures

Current Mode: TEST (no actual SMTP)
To enable real emails: Update SENDER_EMAIL, SENDER_PASSWORD, TEST_MODE = False

For support or questions, please contact the System Administrator.

Best regards,
Core Banking System Team

---
Shine Bank Unified Core Banking System
Date: 2026-06-20
"""
)

print(f"Status: {'✅ SUCCESS' if result2.get('success') else '❌ FAILED'}")
print(f"Emails sent: {result2.get('sent_count', 0)}")
if result2.get('failed_recipients'):
    print(f"Failed: {result2.get('failed_recipients')}")
print()

# ============================================
# SUMMARY
# ============================================
print("=" * 80)
print("📊 EMAIL DISPATCH SUMMARY")
print("=" * 80)
total_sent = result1.get('sent_count', 0) + result2.get('sent_count', 0)
print(f"Total emails sent: {total_sent}")
print(f"✅ Supervisors: {result1.get('sent_count', 0)}")
print(f"✅ IT Operations: {result2.get('sent_count', 0)}")
print("=" * 80)
