# 📧 CUSTOMER REGISTRATION EMAIL FLOW

## 📝 REGISTRATION PROCESS

### Step 1: Customer Provides Email

When a customer registers, they provide:

- Full Name
- Citizenship Number
- Date of Birth
- **Email Address** ✉️ (REQUIRED)
- Phone Number

### Step 2: What Happens After Registration

#### ✅ **Confirmation Email Sent to Customer**

**Subject:** Account Registration Confirmation - Shine Bank KYC

**Email Content Template:**

```
Dear [Customer Name],

Thank you for registering with Shine Bank!

Your KYC Profile Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Customer ID: [KYC-XXXXX]
- Full Name: [Name]
- Citizenship No: [Citizenship]
- DOB: [Date]
- Phone: [Phone]
- KYC Status: PENDING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📌 **WHAT'S NEXT?**

Your account is under review. Our team will:
1. Verify your documents (2-3 working days)
2. Validate your information
3. Send you approval/rejection notification

⏱️ **Expected Timeline:** 2-3 business days

🔒 **Important:** Keep this KYC ID safe. You'll need it to:
- Open a bank account
- Apply for loans
- Make online transactions

If you have any questions, contact us at:
📞 Customer Support: +977-1-XXXX-XXXX
📧 Email: support@shinebank.npl

Best Regards,
Shine Bank
```

---

## 🔄 KYC APPROVAL EMAIL (After 2-3 Days)

### If KYC is APPROVED ✅

**Subject:** Your KYC Has Been Approved! - Shine Bank

**Content:**

```
Dear [Customer Name],

Great news! 🎉

Your KYC has been APPROVED!

✅ KYC Status: APPROVED
✅ KYC ID: [KYC-XXXXX]
✅ Approval Date: [Date]

🏦 **NEXT STEP:** Open Your Account

You can now open:
- Savings Account (Interest Rate: 2.5% p.a.)
- Current Account (No minimum balance)
- Fixed Deposit Account (Up to 7% p.a.)

📲 Click to Open Account: [Link to Account Opening Portal]

Or visit your nearest Shine Bank branch with your:
- Citizenship Certificate
- This email
- Your KYC ID: [KYC-XXXXX]

If you need help, reply to this email or call us!

Best Regards,
Shine Bank KYC Team
```

---

### If KYC is REJECTED ❌

**Subject:** KYC Application Status - Shine Bank

**Content:**

```
Dear [Customer Name],

Thank you for your interest in Shine Bank.

Unfortunately, your KYC application has been REJECTED.

❌ KYC Status: REJECTED
🆔 KYC ID: [KYC-XXXXX]

📋 **Reason (if provided):**
[Reason for rejection]

🔄 **What You Can Do:**

1. **Try Again:** Resubmit with correct information
2. **Contact Us:** Speak with our team
   📧 kyc@shinebank.npl
   📞 +977-1-XXXX-XXXX
3. **Provide Documentation:** Submit additional proof if needed

We look forward to helping you soon!

Best Regards,
Shine Bank KYC Team
```

---

## 🔗 EMAIL INTEGRATION POINTS

### Frontend (HTML/JavaScript)

```javascript
// When customer registers
registerCustomer = async (formData) => {
  const response = await fetch("/api/customers", {
    method: "POST",
    body: JSON.stringify({
      fullname: formData.name,
      citizenship_no: formData.citizenship,
      dob: formData.dob,
      email: formData.email, // ← Email captured here
      phone: formData.phone,
    }),
  });

  // Customer receives confirmation email automatically
};
```

### Backend (Python/Flask)

```python
@app.route("/api/customers", methods=["POST"])
def register_customer():
    data = request.json
    kyc_id = f"KYC-{1000 + int(time.time()) % 9000}"
    today_date = datetime.now().strftime("%Y-%m-%d")

    conn = get_db_connection()
    try:
        conn.execute("""
            INSERT INTO customers (id, fullname, citizenship_no, dob,
                                  email, phone, kyc_status, date_created)
            VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)
        """, (kyc_id, data['fullname'], data['citizenship_no'],
              data['dob'], data['email'], data['phone'], today_date))
        conn.commit()

        # ✅ SEND REGISTRATION CONFIRMATION EMAIL
        send_email(
            recipient_email=data['email'],
            subject="Account Registration Confirmation - Shine Bank KYC",
            body=f"""Dear {data['fullname']},

Thank you for registering with Shine Bank!

Your KYC Profile Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Customer ID: {kyc_id}
Full Name: {data['fullname']}
Citizenship No: {data['citizenship_no']}
DOB: {data['dob']}
Phone: {data['phone']}
KYC Status: PENDING
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Your application is under review (2-3 working days).

Best Regards,
Shine Bank KYC Team""",
            email_type="KYC Registration",
            related_to=f"Customer: {kyc_id}"
        )

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"success": False, "message": "Already registered."}), 400

    conn.close()
    return jsonify({"success": True, "customer_id": kyc_id})
```

---

## 📊 EMAIL FLOW DIAGRAM

```
┌─────────────────────────────┐
│ CUSTOMER REGISTRATION       │
│ Provides: Name, Email, etc. │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│ SYSTEM CREATES KYC PROFILE  │
│ Status: PENDING             │
└──────────────┬──────────────┘
               │
               ▼
    ┌─ ✉️ CONFIRMATION EMAIL ◀─┐
    │   (Sent Immediately)       │
    │                            │
    │   "Your application is     │
    │    under review"           │
    │                            │
    └────────────────────────────┘
               │
         (Wait 2-3 days)
               │
               ▼
        ┌──────────────┐
        │ KYC APPROVAL │
        │ (Manual)     │
        └──────┬───────┘
               │
         ┌─────┴─────┐
         │           │
         ▼           ▼
    ✅ APPROVED  ❌ REJECTED
        │           │
        ▼           ▼
    ✉️ Email #2   ✉️ Email #3
    "KYC         "Application
     Approved"   Rejected"
        │           │
        ▼           ▼
   Can Open      Try Again or
   Account       Contact Support
```

---

## 📧 Email Templates Summary

| Trigger                 | Email                           | Status       |
| ----------------------- | ------------------------------- | ------------ |
| Customer Registers      | Confirmation Email (Pending)    | ✅ Auto-sent |
| Supervisor Approves KYC | Approval Email                  | ✅ Auto-sent |
| Supervisor Rejects KYC  | Rejection Email                 | ✅ Auto-sent |
| Email Log Check         | Dashboard shows all emails sent | ✅ Logged    |

---

## 🎯 TEST FLOW

### To Test Customer Registration Email:

1. **Go to Registration Form**
   - URL: http://localhost:5000

2. **Fill Registration Form**

   ```
   Name: Test Customer
   Citizenship: 12-01-78-9999
   DOB: 1990-01-01
   Email: test@example.com
   Phone: 9851234567
   ```

3. **Submit Form**
   - KYC ID created (e.g., KYC-5234)
   - Email sent to: test@example.com

4. **Check Email Logs**
   - Dashboard → Email Logs
   - Should see: "Account Registration Confirmation"
   - Recipient: test@example.com
   - Status: Sent/Test-Logged

5. **Approve KYC**
   - Dashboard → KYC Queue → Approve
   - Approval email sent to customer

---

## 🔒 Security Notes

✅ **What's Protected:**

- Customer email only used for notifications
- No spam; only transactional emails
- Email addresses verified during KYC
- All emails logged for audit trail

⚠️ **Email Validation:**

- Valid email format required
- No duplicate registrations
- Bounce detection recommended
- GDPR compliance: Store emails securely

---

_Last Updated: 2026-06-20_
_Email System: Gmail SMTP (Configured)_
