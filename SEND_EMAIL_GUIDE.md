# 📧 HOW TO SEND EMAILS TO BANK STAFF

## 🚀 Quick Start (3 Easy Steps)

### Step 1: Login to Dashboard

- **URL:** http://localhost:5000
- **Username:** admin
- **Password:** admin123

### Step 2: Find "Send Email to Staff" Form

Scroll down on the dashboard to find the **"Send Email to Staff"** section with a mail icon 📧

### Step 3: Fill in and Send

1. Select who to send to (All Staff or Specific Staff)
2. Enter Email Subject
3. Write Email Content
4. Click "Send Email" ✉️

---

## 📝 DETAILED STEPS

### **Option 1: Send to ALL Active Staff**

```
1. Recipients: Select "📧 Send to All Active Staff"
2. Subject: "Monthly Safety Briefing"
3. Content: Type your message
4. Click "Send Email"
```

**Result:** Email goes to all 6 staff members at once

---

### **Option 2: Send to SPECIFIC Staff Members**

```
1. Recipients: Select "Select Specific Staff Members"
2. Checkboxes appear ✓
3. Check the staff you want to email
   - ☑ Binod Shrestha
   - ☑ Ramesh Poudel
   - ☑ Nisha Gautam
   - etc.
4. Subject: Type email subject
5. Content: Type email message
6. Click "Send Email"
```

**Result:** Email goes only to selected staff

---

## 💡 EMAIL EXAMPLES

### Example 1: Performance Review Reminder

```
Subject: Q2 Performance Review - Action Required
Content:
Dear Staff,

Please submit your Q2 performance review by Friday.
The review form is available on the HR portal.

Best regards,
HR Department
```

### Example 2: System Maintenance Notice

```
Subject: ⚠️ Scheduled System Maintenance - May 15
Content:
Attention all staff,

Banking system will be down for maintenance on May 15
from 2 PM to 6 PM. Please plan accordingly.

Thank you,
IT Operations
```

### Example 3: Holiday Announcement

```
Subject: 🎉 Holiday Schedule Announcement
Content:
Dear Team,

Please note the following holidays:
- Dashain: October 13-17
- Tihar: November 1-3
- Constitution Day: September 19

HR Team
```

---

## 📊 CURRENT STAFF WHO CAN RECEIVE EMAILS

| #   | Name           | Email                | Department        | Status    |
| --- | -------------- | -------------------- | ----------------- | --------- |
| 1   | Binod Shrestha | binod@shinebank.npl  | Branch Operations | ✅ Active |
| 2   | Ramesh Poudel  | ramesh@shinebank.npl | Loan Processing   | ✅ Active |
| 3   | Nisha Gautam   | nisha@shinebank.npl  | Customer Support  | ✅ Active |
| 4   | Priya Limbu    | priya@shinebank.npl  | Risk & Compliance | ✅ Active |
| 5   | Suraj Thapa    | suraj@shinebank.npl  | IT Operations     | ✅ Active |
| 6   | Anita Sharma   | anita@shinebank.npl  | Branch Operations | ✅ Active |

---

## ✅ WHAT HAPPENS WHEN YOU SEND EMAIL

1. **Form Validation** - Checks if all fields are filled
2. **Recipient Selection** - Determines who gets the email
3. **Email Logging** - Records email in database
4. **TEST MODE** - Currently emails are logged (not actually sent)
5. **Status Message** - Shows "✅ Email sent to X staff members"
6. **Toast Notification** - Green success message appears

---

## 🔧 EMAIL SETTINGS

### Current Configuration

- **Test Mode:** ✅ ON (emails logged, not sent via SMTP)
- **Email Server:** smtp.gmail.com:587
- **Sender:** admin@shinebank.npl
- **Domain:** @shinebank.npl

### To Enable REAL Email Sending

Edit `app.py` and change:

```python
TEST_MODE = False  # Change from True to False
```

Then add Gmail app password:

```python
SENDER_PASSWORD = "your-app-password"
```

---

## 🎯 USE CASES

### ✅ Good for:

- Attendance reminders
- Leave approval notifications
- Performance review alerts
- System maintenance notices
- Holiday announcements
- Training schedules
- Policy updates
- Urgent messages to all staff

### ❌ Not for:

- Customer communications (use SMS/Phone)
- Sensitive financial data (use secure channels)
- Bulk newsletters (use email marketing tool)

---

## 🐛 TROUBLESHOOTING

### Issue: "Email sent but not visible"

**Solution:** Emails are in TEST MODE, check database:

```bash
python check_email_logs.py
```

### Issue: Can't find the form

**Solution:**

- Refresh page (Ctrl+F5)
- Login again as admin
- Scroll down on dashboard

### Issue: No staff appear in dropdown

**Solution:**

- Verify staff are "Active" status
- Verify staff have email addresses
- Check database: `python check_email_logs.py`

---

## 📱 FORMAT TIPS

### Subject Line (Best Practices)

- Keep under 60 characters
- Use action words: "Action Required", "Please Note"
- Include deadline if applicable
- Use emojis sparingly (🎉 ⚠️ ✅)

### Email Body (Best Practices)

- Start with greeting: "Dear Team" or "Hello All"
- Be clear and concise
- Use line breaks for readability
- Include deadline or date
- Sign off professionally

### Example Good Email

```
Subject: Training Session - June 20 @ 2 PM

Dear All,

Please join us for a mandatory training session:

Date: June 20, 2026
Time: 2:00 PM - 4:00 PM
Location: Conference Room A
Topic: New Banking System Features

Please confirm attendance by June 18.

Best regards,
Training Department
```

---

## 📊 EMAIL TRACKING

### View Email Logs

Run this command to see all sent emails:

```bash
python check_email_logs.py
```

**Sample Output:**

```
📧 EMAIL LOG: [Test Mode Enabled]

Email ID  | Recipient  | Subject          | Type   | Status
----------|-----------|------------------|--------|----------
1         | binod@... | Safety Briefing  | Staff  | Test-Logged
2         | ramesh@.. | Performance Rev. | Staff  | Test-Logged
```

---

## ✨ FEATURES

✅ Send to all staff with one click
✅ Select specific staff members
✅ Custom subject and message
✅ Email logging for audit trail
✅ Real-time status updates
✅ Toast notifications
✅ Automatic email addresses
✅ Role-based filtering (coming soon)

---

## 🎬 NEXT STEPS

1. ✅ Login to dashboard
2. ✅ Go to "Send Email to Staff" section
3. ✅ Try sending test email to all staff
4. ✅ Check email logs: `python check_email_logs.py`
5. ✅ Enable REAL email sending when ready (change TEST_MODE = False)

---

**Document Version:** 2.0
**Last Updated:** 2026-06-20
**Status:** ✅ Ready to Use
