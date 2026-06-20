import urllib.request
import json

# Test the email sending API
url = "http://localhost:5000/api/users/send-email"

payload = {
    "recipient_ids": "all",
    "subject": "✅ Test Email - Shine Bank Email System",
    "body": """Dear Bank Staff,

This is a test email from the newly implemented Shine Bank email notification system.

All emails sent through this system are logged in the database for audit purposes.

Test Details:
- Recipient: All Active Staff Members
- Date: 2026-06-20
- System: Shine Bank Unified Core Banking System

Best regards,
Shine Bank Administration"""
}

try:
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
    
    with urllib.request.urlopen(req) as response:
        response_data = json.loads(response.read().decode('utf-8'))
        print(f"Status Code: {response.status}")
        print(f"Response: {json.dumps(response_data, indent=2)}")
        
        if response.status == 200:
            print("\n✅ EMAIL TEST SUCCESSFUL!")
            print(f"✓ Emails sent to: {response_data.get('sent_count')} staff member(s)")
            if response_data.get('failed_count'):
                print(f"⚠ Failed: {response_data.get('failed_count')}")
except Exception as e:
    print(f"❌ Error: {str(e)}")
