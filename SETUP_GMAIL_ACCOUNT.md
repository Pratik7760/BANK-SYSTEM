# 📧 ENABLE REAL EMAIL SENDING WITH YOUR GMAIL

Your email: **poudelpratik681@gmail.com**

---

## 🔐 STEP 1: CREATE GMAIL APP PASSWORD

Gmail doesn't allow direct password access for security reasons. You need an "App Password".

### Go Here:

```
https://myaccount.google.com/apppasswords
```

### If link doesn't work, do this:

1. Go to: https://myaccount.google.com
2. Click **Security** (left sidebar)
3. Scroll down to **"App passwords"**
4. Select: **Mail** and **Windows Computer** (or your device)
5. Click **Generate**
6. Google will show you a 16-character password
7. **Copy it** (you'll need it in step 2)

### Example password:

```
abcd efgh ijkl mnop
```

---

## ✏️ STEP 2: UPDATE app.py

Open `app.py` and find lines 14-18:

**BEFORE:**

```python
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SENDER_EMAIL = "shinebank.npl@gmail.com"  # Change this to your email
SENDER_PASSWORD = "your_app_password"  # Use App Password for Gmail
TEST_MODE = True  # Set to False when you have real Gmail credentials
```

**AFTER:**

```python
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SENDER_EMAIL = "poudelpratik681@gmail.com"  # Your email
SENDER_PASSWORD = "abcd efgh ijkl mnop"  # Your 16-char App Password (no spaces)
TEST_MODE = False  # Enable real email sending
```

### Example with your details:

```python
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SENDER_EMAIL = "poudelpratik681@gmail.com"
SENDER_PASSWORD = "abcdefghijklmnop"  # 16 characters from Google
TEST_MODE = False
```

---

## ⚠️ IMPORTANT NOTES

1. **Remove spaces** from the App Password when pasting
2. **Don't share** the App Password publicly
3. **Keep TEST_MODE = False** for real sending
4. **Restart Flask** after making changes:
   ```bash
   python app.py
   ```

---

## ✅ HOW TO VERIFY IT WORKS

After updating app.py and restarting:

1. Login to dashboard: http://localhost:5000
2. Go to "Send Email to Staff"
3. Send a test email to one staff member
4. Check their inbox (or spam folder)
5. You should see the email from: `poudelpratik681@gmail.com`

---

## 🐛 TROUBLESHOOTING

### Email not sending?

**Solution:** Check these:

- [ ] TEST_MODE = False (not True)
- [ ] App Password is 16 characters
- [ ] Flask is restarted after changes
- [ ] Gmail account has 2FA enabled
- [ ] Check terminal for error messages

### "Authentication failed"?

**Solution:**

- Generate new App Password from Google
- Make sure password has no extra spaces
- Enable "Less secure app access" if needed

### Emails go to spam?

**Solution:**

- Check spam folder first
- Add test sender to contacts
- Check Gmail filter rules

---

## 🎬 EXACT STEPS

### 1. Generate App Password (5 minutes)

```
1. Go to: https://myaccount.google.com/apppasswords
2. Select: Mail + Windows Computer
3. Click: Generate
4. Copy: 16-character password
```

### 2. Update app.py (2 minutes)

```
1. Open: app.py
2. Find: Lines 14-18
3. Change: SENDER_EMAIL to poudelpratik681@gmail.com
4. Change: SENDER_PASSWORD to your 16-char password
5. Change: TEST_MODE from True to False
6. Save file
```

### 3. Restart Flask (1 minute)

```bash
# In terminal
python app.py
```

### 4. Test Email (2 minutes)

```
1. Go to: http://localhost:5000
2. Login as: admin / admin123
3. Scroll to: Send Email to Staff
4. Send test email
5. Check inbox - should receive email from poudelpratik681@gmail.com
```

---

## 📞 SUPPORT

If emails still don't send:

1. Check Flask error messages in terminal
2. Verify App Password is correct
3. Check spam folder
4. Verify email addresses have @shinebank.npl domain

---

**Status:** Ready to enable real email sending ✅
