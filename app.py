import os
import sqlite3
import time
import smtplib
from datetime import datetime, timedelta
from flask import Flask, request, jsonify, send_from_directory
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

app = Flask(__name__)

DB_FILE = "shine_bank_unified.db"

# --- EMAIL CONFIGURATION ---
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SENDER_EMAIL = "shinebank.npl@gmail.com"  # Change this to your email
SENDER_PASSWORD = "your_app_password"  # Use App Password for Gmail

def send_email(recipient_email, subject, body, is_html=False, email_type="General", related_to=None):
    """Send email notification and log it"""
    try:
        msg = MIMEMultipart()
        msg['From'] = SENDER_EMAIL
        msg['To'] = recipient_email
        msg['Subject'] = subject
        
        if is_html:
            msg.attach(MIMEText(body, 'html'))
        else:
            msg.attach(MIMEText(body, 'plain'))
        
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SENDER_EMAIL, SENDER_PASSWORD)
        server.send_message(msg)
        server.quit()
        
        # Log email to database
        conn = get_db_connection()
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        conn.execute("""
            INSERT INTO email_logs (recipient_email, subject, body, email_type, related_to, timestamp, status)
            VALUES (?, ?, ?, ?, ?, ?, 'Sent')
        """, (recipient_email, subject, body, email_type, related_to, timestamp))
        conn.commit()
        conn.close()
        
        print(f"Email sent to {recipient_email} ({email_type})")
        return True
    except Exception as e:
        print(f"Email sending failed: {str(e)}")
        return False

# --- DATABASE CONNECTION ---
def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    # If DB already exists with data, we don't overwrite it unless needed
    # We always build schema if missing
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Staff Users Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            name TEXT NOT NULL,
            role TEXT CHECK(role IN ('Supervisor', 'Employee')) NOT NULL,
            department TEXT NOT NULL,
            avatar TEXT NOT NULL,
            status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
            work_status TEXT DEFAULT 'Idle',
            current_task_id TEXT
        )
    """)
    
   
    
    # 2. Customers Table (KYC Profiles)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS customers (
            id TEXT PRIMARY KEY,
            fullname TEXT NOT NULL,
            citizenship_no TEXT UNIQUE NOT NULL,
            dob TEXT NOT NULL,
            email TEXT,
            phone TEXT NOT NULL,
            kyc_status TEXT CHECK(kyc_status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
            date_created TEXT NOT NULL
        )
    """)
    
    # 3. Bank Accounts Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS accounts (
            account_no TEXT PRIMARY KEY,
            customer_id TEXT NOT NULL,
            account_type TEXT CHECK(account_type IN ('Savings', 'Current')) NOT NULL,
            balance REAL DEFAULT 0.0,
            status TEXT CHECK(status IN ('Active', 'Suspended')) DEFAULT 'Active',
            date_opened TEXT NOT NULL,
            FOREIGN KEY (customer_id) REFERENCES customers(id)
        )
    """)
    
    # 4. Fixed Deposits Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS fixed_deposits (
            fd_no TEXT PRIMARY KEY,
            account_no TEXT NOT NULL,
            principal_amount REAL NOT NULL,
            tenure_months INTEGER NOT NULL,
            interest_rate REAL NOT NULL,
            maturity_amount REAL NOT NULL,
            maturity_date TEXT NOT NULL,
            status TEXT CHECK(status IN ('Active', 'Matured', 'Closed')) DEFAULT 'Active',
            date_created TEXT NOT NULL,
            FOREIGN KEY (account_no) REFERENCES accounts(account_no)
        )
    """)
    
    # 5. Transactions Table (Bank Ledger)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            account_no TEXT NOT NULL,
            transaction_type TEXT CHECK(transaction_type IN ('Deposit', 'Withdrawal', 'FD_Creation', 'FD_Maturity')) NOT NULL,
            amount REAL NOT NULL,
            running_balance REAL NOT NULL,
            processed_by TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            FOREIGN KEY (account_no) REFERENCES accounts(account_no),
            FOREIGN KEY (processed_by) REFERENCES users(id)
        )
    """)
    
    # 6. Tasks Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            assignee_id TEXT NOT NULL,
            category TEXT NOT NULL,
            priority TEXT NOT NULL,
            due_date TEXT NOT NULL,
            status TEXT DEFAULT 'Pending',
            time_spent INTEGER DEFAULT 0,
            date_created TEXT NOT NULL,
            completed_date TEXT,
            work_notes TEXT,
            FOREIGN KEY (assignee_id) REFERENCES users(id)
        )
    """)
    
    # 7. Work Logs Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS work_logs (
            id TEXT PRIMARY KEY,
            task_id TEXT NOT NULL,
            task_title TEXT NOT NULL,
            employee_id TEXT NOT NULL,
            employee_name TEXT NOT NULL,
            category TEXT NOT NULL,
            log_date TEXT NOT NULL,
            duration INTEGER NOT NULL,
            notes TEXT NOT NULL,
            FOREIGN KEY (task_id) REFERENCES tasks(id),
            FOREIGN KEY (employee_id) REFERENCES users(id)
        )
    """)
    
    # 8. Active Timers Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS active_timers (
            employee_id TEXT PRIMARY KEY,
            task_id TEXT,
            start_time INTEGER,
            accumulated_seconds INTEGER DEFAULT 0,
            is_running INTEGER DEFAULT 0,
            FOREIGN KEY (employee_id) REFERENCES users(id),
            FOREIGN KEY (task_id) REFERENCES tasks(id)
        )
    """)
    
    # 9. Loans Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS loans (
            id TEXT PRIMARY KEY,
            account_no TEXT NOT NULL,
            customer_id TEXT NOT NULL,
            loan_amount REAL NOT NULL,
            interest_rate REAL NOT NULL,
            tenure_months INTEGER NOT NULL,
            loan_type TEXT CHECK(loan_type IN ('Personal', 'Home', 'Vehicle', 'Business')) NOT NULL,
            application_date TEXT NOT NULL,
            status TEXT CHECK(status IN ('Applied', 'Approved', 'Rejected', 'Disbursed', 'Closed')) DEFAULT 'Applied',
            approval_date TEXT,
            approval_by TEXT,
            disbursement_date TEXT,
            monthly_emi REAL NOT NULL,
            FOREIGN KEY (account_no) REFERENCES accounts(account_no),
            FOREIGN KEY (customer_id) REFERENCES customers(id),
            FOREIGN KEY (approval_by) REFERENCES users(id)
        )
    """)
    
    # 10. Transfers Table (Account to Account)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transfers (
            id TEXT PRIMARY KEY,
            from_account TEXT NOT NULL,
            to_account TEXT NOT NULL,
            amount REAL NOT NULL,
            reference TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            status TEXT CHECK(status IN ('Pending', 'Completed', 'Failed')) DEFAULT 'Completed',
            remarks TEXT,
            processed_by TEXT,
            FOREIGN KEY (from_account) REFERENCES accounts(account_no),
            FOREIGN KEY (to_account) REFERENCES accounts(account_no),
            FOREIGN KEY (processed_by) REFERENCES users(id)
        )
    """)
    
    # 11. Email Logs Table (Track sent emails)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS email_logs (
            id TEXT PRIMARY KEY,
            recipient_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            body TEXT,
            email_type TEXT,
            related_to TEXT,
            timestamp TEXT NOT NULL,
            status TEXT DEFAULT 'Sent'
        )
    """)
    
    # --- SEED DEFAULT USERS (IF TABLE IS EMPTY) ---
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] == 0:
        users_data = [
            ("STF101", "admin", "admin123", "Super Admin", "Supervisor", "Administration", "SA", "Active", "Idle", None),
            ("STF102", "manager", "manager123", "Manager Pradeep", "Supervisor", "Branch Management", "MP", "Active", "Idle", None),
            ("EMP001", "rohan", "rohan123", "Rohan Sharma", "Employee", "Loan Processing", "RS", "Active", "Idle", None),
            ("EMP002", "aarav", "aarav123", "Aarav Joshi", "Employee", "Customer Support", "AJ", "Active", "Idle", None),
            ("EMP003", "sneha", "sneha123", "Sneha Shrestha", "Employee", "Risk & Compliance", "SS", "Active", "Idle", None),
            ("EMP004", "kiran", "kiran123", "Kiran Thapa", "Employee", "IT Operations", "KT", "Active", "Idle", None)
        ]
        cursor.executemany("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", users_data)
        
        # Initialize active timers for employees
        for emp_id in ["EMP001", "EMP002", "EMP003", "EMP004"]:
            cursor.execute("INSERT INTO active_timers (employee_id, task_id, start_time, accumulated_seconds, is_running) VALUES (?, NULL, NULL, 0, 0)", (emp_id,))
            
    # --- SEED DEFAULT KYC PROFILES (IF TABLE IS EMPTY) ---
    cursor.execute("SELECT COUNT(*) FROM customers")
    if cursor.fetchone()[0] == 0:
        today_date = datetime.now().strftime("%Y-%m-%d")
        kyc_data = [
            ("KYC-501", "Hari Bahadur Thapa", "12-01-78-0938", "1988-04-12", "hari.thapa@gmail.com", "9851012345", "Approved", today_date),
            ("KYC-502", "Gita Devi Shrestha", "34-02-80-0482", "1994-09-25", "gita.shrestha@hotmail.com", "9841234567", "Pending", today_date)
        ]
        cursor.executemany("INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?, ?)", kyc_data)
        
        # Open default account
        account_no = "SB-200101"
        cursor.execute("""
            INSERT INTO accounts (account_no, customer_id, account_type, balance, status, date_opened)
            VALUES (?, 'KYC-501', 'Savings', 55000.0, 'Active', ?)
        """, (account_no, today_date))
        
        # Log default transactions
        tx_timestamp = (datetime.now() - timedelta(hours=2)).strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute("""
            INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
            VALUES ('TX-10001', ?, 'Deposit', 50000.0, 50000.0, 'EMP001', ?)
        """, (account_no, tx_timestamp))
        
        tx_timestamp2 = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute("""
            INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
            VALUES ('TX-10002', ?, 'Deposit', 5000.0, 55000.0, 'EMP001', ?)
        """, (account_no, tx_timestamp2))

    # --- SEED DEFAULT TASKS (IF TABLE IS EMPTY) ---
    cursor.execute("SELECT COUNT(*) FROM tasks")
    if cursor.fetchone()[0] == 0:
        tasks_data = [
            ("TSK-101", "Audit Q1 Home Loan Files", 
             "Review home loan documentation for Q1 applicant files. Check citizenship certificates, tax declarations, and collateral valuation reports for compliance.",
             "EMP003", "Compliance & Audit", "High", "2026-06-20", "Completed", 7200, "2026-06-12", "2026-06-15", 
             "Verified 24 home loan files, cross-checked interest rates, flagged 3 files for missing citizenship copies, and updated the audit checklist excel tracker."),
             
            ("TSK-102", "Review Credit Limit Extension Requests", 
             "Analyze credit limits extensions pending for 10 corporate accounts. Cross-verify with bank loan covenants and current risk ratings.",
             "EMP001", "Loan Processing", "Medium", "2026-06-18", "In Progress", 1800, "2026-06-13", None, None),
             
            ("TSK-103", "Resolve High Priority Core Firewall Block", 
             "Investigate and solve connection blocks on Port 8443 causing service disruptions for mobile banking API integrations.",
             "EMP004", "IT Operations", "High", "2026-06-16", "Completed", 10800, "2026-06-14", "2026-06-15", 
             "Upgraded router firmware on Core Switch B, reconfigured outbound policy on WAN gateway, verified latency, and confirmed connection stability for API calls."),
             
            ("TSK-104", "Investigate Cash Discrepancy (Acct #9842)", 
             "Verify teller logs and vaults receipts for cash variance reported on account #9842 during evening closure.",
             "EMP003", "Compliance & Audit", "High", "2026-06-17", "Pending", 0, "2026-06-15", None, None),
             
            ("TSK-105", "Address Customer complaints on Mobile app downtime", 
             "Reply to queries of customers whose online transfers failed during Sunday's maintenance window. Process refunds if double-debited.",
             "EMP002", "Customer Support", "Medium", "2026-06-19", "Pending", 0, "2026-06-15", None, None)
        ]
        cursor.executemany("INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", tasks_data)
        
        worklogs_data = [
            ("LOG-501", "TSK-101", "Audit Q1 Home Loan Files", "EMP003", "Sneha Shrestha", "Compliance & Audit", "2026-06-15", 7200, 
             "Verified 24 home loan files, cross-checked interest rates, flagged 3 files for missing citizenship copies, and updated the audit checklist excel tracker."),
            ("LOG-502", "TSK-103", "Resolve High Priority Core Firewall Block", "EMP004", "Kiran Thapa", "IT Operations", "2026-06-15", 10800, 
             "Upgraded router firmware on Core Switch B, reconfigured outbound policy on WAN gateway, verified latency, and confirmed connection stability for API calls."),
            ("LOG-503", "TSK-102", "Review Credit Limit Extension Requests", "EMP001", "Rohan Sharma", "Loan Processing", "2026-06-14", 9000, 
             "Begun analysis of the top 5 corporate requests. Audited debt-to-equity ratios and drafted internal briefing notes for Supervisor review.")
        ]
        cursor.executemany("INSERT INTO work_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", worklogs_data)

    conn.commit()
    conn.close()

# --- SERVER STATIC FILES CONTROLS ---
@app.route("/")
def serve_index():
    return send_from_directory(".", "index.html")

@app.route("/<path:path>")
def serve_static(path):
    return send_from_directory(".", path)

# --- USER ROLES AUTHENTICATION ---
@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.json
    username = data.get("username")
    password = data.get("password")
    
    conn = get_db_connection()
    user = conn.execute("SELECT * FROM users WHERE username = ? AND password = ? AND status = 'Active'", (username, password)).fetchone()
    conn.close()
    
    if user:
        return jsonify({
            "success": True, 
            "user": {
                "id": user["id"],
                "username": user["username"],
                "name": user["name"],
                "role": user["role"],
                "department": user["department"],
                "avatar": user["avatar"]
            }
        })
    return jsonify({"success": False, "message": "Invalid username, password, or account inactive."}), 401

# --- STAFF USER CREATION AND MAINTENANCE (ADMIN/SUPERVISOR ONLY) ---
@app.route("/api/users", methods=["GET"])
def get_users():
    conn = get_db_connection()
    users = conn.execute("SELECT id, username, name, role, department, avatar, status, work_status, current_task_id FROM users").fetchall()
    conn.close()
    return jsonify([dict(u) for u in users])

@app.route("/api/users", methods=["POST"])
def create_user():
    data = request.json
    role = data.get("role")
    
    # Auto-generate ID prefix based on role
    prefix = "STF" if role == "Supervisor" else "EMP"
    user_id = f"{prefix}{100 + int(time.time() * 10) % 900}"
    
    # Auto-generate initials for avatar
    name_parts = data['name'].split()
    avatar = "".join([p[0].upper() for p in name_parts[:2]]) if name_parts else "US"
    
    conn = get_db_connection()
    try:
        conn.execute("""
            INSERT INTO users (id, username, password, name, role, department, avatar, status, work_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', 'Idle')
        """, (user_id, data['username'], data['password'], data['name'], role, data['department'], avatar))
        
        # If it's an employee, also insert empty timer entry
        if role == "Employee":
            conn.execute("INSERT OR IGNORE INTO active_timers (employee_id, task_id, start_time, accumulated_seconds, is_running) VALUES (?, NULL, NULL, 0, 0)", (user_id,))
            
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"success": False, "message": "Username already exists."}), 400
    conn.close()
    return jsonify({"success": True, "user_id": user_id})

@app.route("/api/users/<user_id>/status", methods=["PUT"])
def toggle_user_status(user_id):
    data = request.json
    status = data.get("status")
    
    conn = get_db_connection()
    conn.execute("UPDATE users SET status = ? WHERE id = ?", (status, user_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# --- KYC CUSTOMER REGISTRATION & APPROVAL ---
@app.route("/api/customers", methods=["GET"])
def get_customers():
    conn = get_db_connection()
    customers = conn.execute("SELECT * FROM customers ORDER BY date_created DESC").fetchall()
    conn.close()
    return jsonify([dict(c) for c in customers])

@app.route("/api/customers", methods=["POST"])
def register_customer():
    data = request.json
    kyc_id = f"KYC-{1000 + int(time.time()) % 9000}"
    today_date = datetime.now().strftime("%Y-%m-%d")
    
    conn = get_db_connection()
    try:
        conn.execute("""
            INSERT INTO customers (id, fullname, citizenship_no, dob, email, phone, kyc_status, date_created)
            VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)
        """, (kyc_id, data['fullname'], data['citizenship_no'], data['dob'], data['email'], data['phone'], today_date))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"success": False, "message": "Citizenship number already registered."}), 400
    conn.close()
    return jsonify({"success": True, "customer_id": kyc_id})

@app.route("/api/customers/<kyc_id>/kyc", methods=["PUT"])
def process_kyc(kyc_id):
    data = request.json
    status = data.get("status") # 'Approved' or 'Rejected'
    
    conn = get_db_connection()
    conn.execute("UPDATE customers SET kyc_status = ? WHERE id = ?", (status, kyc_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# --- ACCOUNT OPENING ---
@app.route("/api/accounts", methods=["GET"])
def get_accounts():
    conn = get_db_connection()
    accounts = conn.execute("""
        SELECT a.*, c.fullname as customer_name, c.kyc_status
        FROM accounts a
        JOIN customers c ON a.customer_id = c.id
        ORDER BY a.date_opened DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(a) for a in accounts])

@app.route("/api/accounts", methods=["POST"])
def open_account():
    data = request.json
    customer_id = data.get("customer_id")
    account_type = data.get("account_type")
    
    conn = get_db_connection()
    
    # Verify KYC Approval
    customer = conn.execute("SELECT kyc_status FROM customers WHERE id = ?", (customer_id,)).fetchone()
    if not customer:
        conn.close()
        return jsonify({"success": False, "message": "Customer profile not found."}), 404
        
    if customer["kyc_status"] != "Approved":
        conn.close()
        return jsonify({"success": False, "message": "Account opening blocked. KYC is not approved."}), 400
        
    # Open Account
    account_no = f"{'SB' if account_type=='Savings' else 'CA'}-{100000 + int(time.time()) % 900000}"
    today_date = datetime.now().strftime("%Y-%m-%d")
    
    conn.execute("""
        INSERT INTO accounts (account_no, customer_id, account_type, balance, status, date_opened)
        VALUES (?, ?, ?, 0.0, 'Active', ?)
    """, (account_no, customer_id, account_type, today_date))
    
    conn.commit()
    conn.close()
    return jsonify({"success": True, "account_no": account_no})

# --- TELLER CASH TRANSACTIONS (DEPOSIT / WITHDRAWAL) ---
@app.route("/api/transactions", methods=["POST"])
def process_transaction():
    data = request.json
    account_no = data.get("account_no")
    tx_type = data.get("transaction_type") # 'Deposit' or 'Withdrawal'
    amount = float(data.get("amount"))
    processed_by = data.get("processed_by")
    
    if amount <= 0:
        return jsonify({"success": False, "message": "Amount must be greater than zero."}), 400
        
    conn = get_db_connection()
    account = conn.execute("SELECT * FROM accounts WHERE account_no = ? AND status = 'Active'", (account_no,)).fetchone()
    
    if not account:
        conn.close()
        return jsonify({"success": False, "message": "Active account number not found."}), 404
        
    current_balance = account["balance"]
    
    if tx_type == "Withdrawal":
        if current_balance < amount:
            conn.close()
            return jsonify({"success": False, "message": "Insufficient balance."}), 400
        new_balance = current_balance - amount
    else:
        new_balance = current_balance + amount
        
    tx_id = f"TX-{100000 + int(time.time() * 100) % 900000}"
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # 1. Update Account balance
    conn.execute("UPDATE accounts SET balance = ? WHERE account_no = ?", (new_balance, account_no))
    
    # 2. Insert Transaction Ledger
    conn.execute("""
        INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (tx_id, account_no, tx_type, amount, new_balance, processed_by, timestamp))
    
    # Fetch customer name for slip printing
    cust = conn.execute("SELECT fullname FROM customers WHERE id = ?", (account["customer_id"],)).fetchone()
    cust_name = cust["fullname"] if cust else "Valued Client"
    
    conn.commit()
    conn.close()
    
    return jsonify({
        "success": True,
        "receipt": {
            "transaction_id": tx_id,
            "account_no": account_no,
            "customer_name": cust_name,
            "transaction_type": tx_type,
            "amount": amount,
            "running_balance": new_balance,
            "timestamp": timestamp
        }
    })

# --- FIXED DEPOSIT (FD) SERVICES ---
@app.route("/api/fd", methods=["POST"])
def create_fixed_deposit():
    data = request.json
    account_no = data.get("account_no")
    principal = float(data.get("principal_amount"))
    tenure = int(data.get("tenure_months"))
    rate = float(data.get("interest_rate"))
    processed_by = data.get("processed_by")
    
    if principal <= 0 or tenure <= 0 or rate <= 0:
        return jsonify({"success": False, "message": "All FD variables must be positive numbers."}), 400
        
    conn = get_db_connection()
    
    # Validate Account
    account = conn.execute("SELECT balance, customer_id FROM accounts WHERE account_no = ? AND status = 'Active'", (account_no,)).fetchone()
    if not account:
        conn.close()
        return jsonify({"success": False, "message": "Source account not active."}), 404
        
    if account["balance"] < principal:
        conn.close()
        return jsonify({"success": False, "message": "Insufficient funds in source account to create FD."}), 400
        
    # FD Calculations (Simple Interest formula for term deposits)
    interest = principal * (rate / 100.0) * (tenure / 12.0)
    maturity_amount = principal + interest
    
    today = datetime.now()
    maturity_date = (today + timedelta(days=tenure * 30)).strftime("%Y-%m-%d")
    today_date = today.strftime("%Y-%m-%d")
    fd_no = f"FD-{100000 + int(time.time()) % 900000}"
    
    # 1. Deduct Principal from Savings/Current account
    new_source_balance = account["balance"] - principal
    conn.execute("UPDATE accounts SET balance = ? WHERE account_no = ?", (new_source_balance, account_no))
    
    # 2. Log withdrawal transaction for FD creation
    tx_id = f"TX-{100000 + int(time.time() * 100) % 900000}"
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn.execute("""
        INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
        VALUES (?, ?, 'Withdrawal', ?, ?, ?, ?)
    """, (tx_id, account_no, principal, new_source_balance, processed_by, timestamp))
    
    # 3. Create Fixed Deposit record
    conn.execute("""
        INSERT INTO fixed_deposits (fd_no, account_no, principal_amount, tenure_months, interest_rate, maturity_amount, maturity_date, status, date_created)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', ?)
    """, (fd_no, account_no, principal, tenure, rate, maturity_amount, maturity_date, today_date))
    
    conn.commit()
    conn.close()
    
    return jsonify({
        "success": True,
        "fd_no": fd_no,
        "maturity_amount": maturity_amount,
        "maturity_date": maturity_date
    })

@app.route("/api/fd", methods=["GET"])
def get_fixed_deposits():
    conn = get_db_connection()
    fd_list = conn.execute("""
        SELECT fd.*, c.fullname as customer_name
        FROM fixed_deposits fd
        JOIN accounts a ON fd.account_no = a.account_no
        JOIN customers c ON a.customer_id = c.id
        ORDER BY fd.date_created DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(f) for f in fd_list])

# --- TRANSACTION HISTORY / LEDGER ---
@app.route("/api/transactions/history", methods=["GET"])
def get_transactions():
    conn = get_db_connection()
    txs = conn.execute("""
        SELECT t.*, u.name as teller_name
        FROM transactions t
        JOIN users u ON t.processed_by = u.id
        ORDER BY t.timestamp DESC
        LIMIT 50
    """).fetchall()
    conn.close()
    return jsonify([dict(t) for t in txs])

# --- USER-SPECIFIC DATA ENDPOINTS ---
@app.route("/api/employee/tasks/<emp_id>", methods=["GET"])
def get_employee_tasks(emp_id):
    """Get only tasks assigned to specific employee"""
    conn = get_db_connection()
    tasks = conn.execute("""
        SELECT * FROM tasks 
        WHERE assignee_id = ?
        ORDER BY status DESC, due_date ASC
    """, (emp_id,)).fetchall()
    conn.close()
    return jsonify([dict(t) for t in tasks])

@app.route("/api/employee/worklogs/<emp_id>", methods=["GET"])
def get_employee_worklogs(emp_id):
    """Get all work logs for specific employee"""
    conn = get_db_connection()
    worklogs = conn.execute("""
        SELECT * FROM work_logs 
        WHERE employee_id = ?
        ORDER BY log_date DESC
    """, (emp_id,)).fetchall()
    conn.close()
    return jsonify([dict(w) for w in worklogs])

@app.route("/api/employee/transactions/<emp_id>", methods=["GET"])
def get_employee_transactions(emp_id):
    """Get all transactions processed by specific employee"""
    conn = get_db_connection()
    txs = conn.execute("""
        SELECT t.*, u.name as teller_name, c.fullname as customer_name, a.customer_id
        FROM transactions t
        LEFT JOIN users u ON t.processed_by = u.id
        LEFT JOIN accounts a ON t.account_no = a.account_no
        LEFT JOIN customers c ON a.customer_id = c.id
        WHERE t.processed_by = ?
        ORDER BY t.timestamp DESC
    """, (emp_id,)).fetchall()
    conn.close()
    return jsonify([dict(t) for t in txs])

# --- TASKS ENDPOINTS ---
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    conn = get_db_connection()
    tasks = conn.execute("SELECT * FROM tasks ORDER BY date_created DESC").fetchall()
    conn.close()
    return jsonify([dict(t) for t in tasks])

@app.route("/api/tasks", methods=["POST"])
def create_task():
    data = request.json
    task_id = f"TSK-{100 + int(time.time() * 10) % 900}"
    date_created = datetime.now().strftime("%Y-%m-%d")
    
    conn = get_db_connection()
    conn.execute("""
        INSERT INTO tasks (id, title, description, assignee_id, category, priority, due_date, status, time_spent, date_created)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', 0, ?)
    """, (task_id, data['title'], data['description'], data['assignee_id'], data['category'], data['priority'], data['due_date'], date_created))
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "task_id": task_id})

# --- LIVE WORK STOPWATCH TIMERS ---
@app.route("/api/timer/<emp_id>", methods=["GET"])
def get_timer(emp_id):
    conn = get_db_connection()
    timer = conn.execute("SELECT * FROM active_timers WHERE employee_id = ?", (emp_id,)).fetchone()
    conn.close()
    if timer:
        return jsonify(dict(timer))
    return jsonify({"employee_id": emp_id, "task_id": None, "start_time": None, "accumulated_seconds": 0, "is_running": 0})

@app.route("/api/timer/start", methods=["POST"])
def start_timer():
    data = request.json
    emp_id = data['employee_id']
    task_id = data['task_id']
    now_ts = int(time.time())
    
    conn = get_db_connection()
    timer = conn.execute("SELECT * FROM active_timers WHERE employee_id = ?", (emp_id,)).fetchone()
    
    accumulated = timer['accumulated_seconds'] if timer else 0
    if timer and timer['task_id'] != task_id:
        task = conn.execute("SELECT time_spent FROM tasks WHERE id = ?", (task_id,)).fetchone()
        accumulated = task['time_spent'] if task else 0
        
    conn.execute("""
        UPDATE active_timers 
        SET task_id = ?, start_time = ?, accumulated_seconds = ?, is_running = 1 
        WHERE employee_id = ?
    """, (task_id, now_ts, accumulated, emp_id))
    
    conn.execute("UPDATE users SET work_status = 'Working', current_task_id = ? WHERE id = ?", (task_id, emp_id))
    conn.execute("UPDATE tasks SET status = 'In Progress' WHERE id = ? AND status = 'Pending'", (task_id,))
    
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/timer/pause", methods=["POST"])
def pause_timer():
    data = request.json
    emp_id = data['employee_id']
    now_ts = int(time.time())
    
    conn = get_db_connection()
    timer = conn.execute("SELECT * FROM active_timers WHERE employee_id = ?", (emp_id,)).fetchone()
    
    if timer and timer['is_running'] == 1:
        elapsed = now_ts - timer['start_time']
        new_accumulated = timer['accumulated_seconds'] + elapsed
        
        conn.execute("""
            UPDATE active_timers 
            SET is_running = 0, accumulated_seconds = ? 
            WHERE employee_id = ?
        """, (new_accumulated, emp_id))
        
        conn.execute("UPDATE tasks SET time_spent = ? WHERE id = ?", (new_accumulated, timer['task_id']))
        conn.execute("UPDATE users SET work_status = 'Idle', current_task_id = NULL WHERE id = ?", (emp_id,))
        
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/worklogs", methods=["POST"])
def add_worklog():
    data = request.json
    emp_id = data['employee_id']
    task_id = data['task_id']
    notes = data['notes']
    log_date = datetime.now().strftime("%Y-%m-%d")
    log_id = f"LOG-{100 + int(time.time() * 10) % 900}"
    
    conn = get_db_connection()
    emp = conn.execute("SELECT name FROM users WHERE id = ?", (emp_id,)).fetchone()
    task = conn.execute("SELECT title, category FROM tasks WHERE id = ?", (task_id,)).fetchone()
    timer = conn.execute("SELECT * FROM active_timers WHERE employee_id = ?", (emp_id,)).fetchone()
    
    if not emp or not task:
        conn.close()
        return jsonify({"success": False, "error": "Invalid employee or task ID"}), 400
        
    duration = 0
    if timer:
        if timer['is_running'] == 1:
            duration = timer['accumulated_seconds'] + (int(time.time()) - timer['start_time'])
        else:
            duration = timer['accumulated_seconds']
            
    if 'manual_duration' in data:
        duration = int(data['manual_duration'])
        
    # 1. Update task to Completed
    conn.execute("""
        UPDATE tasks 
        SET status = 'Completed', time_spent = ?, completed_date = ?, work_notes = ? 
        WHERE id = ?
    """, (duration, log_date, notes, task_id))
    
    # 2. Insert work log
    conn.execute("""
        INSERT INTO work_logs (id, task_id, task_title, employee_id, employee_name, category, log_date, duration, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (log_id, task_id, task['title'], emp_id, emp['name'], task['category'], log_date, duration, notes))
    
    # 3. Reset employee status & timer
    conn.execute("UPDATE users SET work_status = 'Idle', current_task_id = NULL WHERE id = ?", (emp_id,))
    conn.execute("""
        UPDATE active_timers 
        SET task_id = NULL, start_time = NULL, accumulated_seconds = 0, is_running = 0 
        WHERE employee_id = ?
    """, (emp_id,))
    
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/worklogs/manual", methods=["POST"])
def add_manual_log():
    data = request.json
    emp_id = data['employee_id']
    task_title = data['task_title']
    category = data['category']
    notes = data['notes']
    duration = int(float(data['hours']) * 3600)
    log_date = datetime.now().strftime("%Y-%m-%d")
    
    log_id = f"LOG-M{100 + int(time.time() * 10) % 900}"
    mock_task_id = f"TSK-M{100 + int(time.time() * 10) % 900}"
    
    conn = get_db_connection()
    emp = conn.execute("SELECT name FROM users WHERE id = ?", (emp_id,)).fetchone()
    
    if not emp:
        conn.close()
        return jsonify({"success": False, "error": "Invalid employee ID"}), 400
        
    # Create completed mock task
    conn.execute("""
        INSERT INTO tasks (id, title, description, assignee_id, category, priority, due_date, status, time_spent, date_created, completed_date, work_notes)
        VALUES (?, ?, 'Manually logged work session', ?, ?, 'Medium', ?, 'Completed', ?, ?, ?, ?)
    """, (mock_task_id, task_title, emp_id, category, log_date, duration, log_date, log_date, notes))
    
    # Create work log
    conn.execute("""
        INSERT INTO work_logs (id, task_id, task_title, employee_id, employee_name, category, log_date, duration, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (log_id, mock_task_id, task_title, emp_id, emp['name'], category, log_date, duration, notes))
    
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/worklogs", methods=["GET"])
def get_worklogs():
    conn = get_db_connection()
    logs = conn.execute("SELECT * FROM work_logs ORDER BY log_date DESC, id DESC").fetchall()
    conn.close()
    return jsonify([dict(l) for l in logs])

@app.route("/api/worklogs/<log_id>", methods=["DELETE"])
def delete_worklog(log_id):
    conn = get_db_connection()
    conn.execute("DELETE FROM work_logs WHERE id = ?", (log_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# --- SUPERVISOR DASHBOARD ANALYTICS METRICS ---
@app.route("/api/dashboard/metrics", methods=["GET"])
def get_dashboard_metrics():
    conn = get_db_connection()
    
    # 1. Total Hours Logged
    tot_seconds = conn.execute("SELECT SUM(duration) FROM work_logs").fetchone()[0] or 0
    total_hours = round(tot_seconds / 3600.0, 1)
    
    # 2. Tasks Completed vs Total Tasks
    total_tasks = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0] or 0
    completed_tasks = conn.execute("SELECT COUNT(*) FROM tasks WHERE status = 'Completed'").fetchone()[0] or 0
    
    # 3. Active Employees Today
    active_emp_count = conn.execute("SELECT COUNT(DISTINCT id) FROM users WHERE role = 'Employee' AND (work_status = 'Working' OR id IN (SELECT DISTINCT employee_id FROM work_logs WHERE log_date = date('now', 'localtime')))").fetchone()[0] or 0
    
    # 4. Bank CBS Totals
    total_deposits = conn.execute("SELECT SUM(balance) FROM accounts WHERE status = 'Active'").fetchone()[0] or 0.0
    total_fd_principal = conn.execute("SELECT SUM(principal_amount) FROM fixed_deposits WHERE status = 'Active'").fetchone()[0] or 0.0
    total_cbs_assets = total_deposits + total_fd_principal
    
    # 5. Work Hours by Team Member
    members_hours = conn.execute("""
        SELECT u.name, COALESCE(SUM(wl.duration), 0) as total_duration
        FROM users u
        LEFT JOIN work_logs wl ON u.id = wl.employee_id
        WHERE u.role = 'Employee'
        GROUP BY u.id
    """).fetchall()
    
    chart_hours_labels = [row['name'] for row in members_hours]
    chart_hours_data = [round(row['total_duration'] / 3600.0, 1) for row in members_hours]
    
    # 6. Task load distribution by category
    categories = conn.execute("SELECT category, COUNT(*) as task_count FROM tasks GROUP BY category").fetchall()
    chart_cat_labels = [row['category'] for row in categories]
    chart_cat_data = [row['task_count'] for row in categories]
    
    # 7. Recent Transactions
    recent_transactions = conn.execute("""
        SELECT t.*, u.name as teller_name
        FROM transactions t
        JOIN users u ON t.processed_by = u.id
        ORDER BY t.timestamp DESC
        LIMIT 10
    """).fetchall()
    
    # 8. Productivity Rate Calculation
    productivity_rate = round((completed_tasks / total_tasks * 100), 1) if total_tasks > 0 else 0.0
    
    conn.close()
    
    return jsonify({
        "metrics": {
            "total_hours": total_hours,
            "tasks_completed": completed_tasks,
            "tasks_total": total_tasks,
            "active_employees": active_emp_count,
            "productivity_rate": productivity_rate,
            "total_deposits": round(total_deposits, 2),
            "total_fd": round(total_fd_principal, 2),
            "total_assets": round(total_cbs_assets, 2)
        },
        "charts": {
            "hours": {
                "labels": chart_hours_labels,
                "data": chart_hours_data
            },
            "categories": {
                "labels": chart_cat_labels,
                "data": chart_cat_data
            }
        },
        "recent_txs": [dict(t) for t in recent_transactions]
    })
# --- LOAN MANAGEMENT SYSTEM ---
@app.route("/api/loans", methods=["GET"])
def get_loans():
    conn = get_db_connection()
    loans = conn.execute("""
        SELECT l.*, c.fullname as customer_name
        FROM loans l
        JOIN customers c ON l.customer_id = c.id
        ORDER BY l.application_date DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(l) for l in loans])

@app.route("/api/loans", methods=["POST"])
def apply_loan():
    data = request.json
    account_no = data.get("account_no")
    customer_id = data.get("customer_id")
    loan_amount = float(data.get("loan_amount"))
    interest_rate = float(data.get("interest_rate"))
    tenure_months = int(data.get("tenure_months"))
    loan_type = data.get("loan_type")
    
    if loan_amount <= 0 or interest_rate < 0 or tenure_months <= 0:
        return jsonify({"success": False, "message": "Invalid loan parameters"}), 400
    
    # Calculate monthly EMI
    monthly_rate = interest_rate / 100 / 12
    monthly_emi = (loan_amount * monthly_rate * (1 + monthly_rate) ** tenure_months) / ((1 + monthly_rate) ** tenure_months - 1)
    
    loan_id = f"LN-{100000 + int(time.time()) % 900000}"
    app_date = datetime.now().strftime("%Y-%m-%d")
    
    conn = get_db_connection()
    conn.execute("""
        INSERT INTO loans (id, account_no, customer_id, loan_amount, interest_rate, tenure_months, loan_type, application_date, status, monthly_emi)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Applied', ?)
    """, (loan_id, account_no, customer_id, loan_amount, interest_rate, tenure_months, loan_type, app_date, monthly_emi))
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "loan_id": loan_id})

@app.route("/api/loans/<loan_id>/approve", methods=["PUT"])
def approve_loan(loan_id):
    data = request.json
    approval_by = data.get("approval_by")  # Supervisor ID
    
    conn = get_db_connection()
    
    # Get loan details
    loan = conn.execute("SELECT * FROM loans WHERE id = ?", (loan_id,)).fetchone()
    if not loan:
        conn.close()
        return jsonify({"success": False, "message": "Loan not found"}), 404
    
    # Update loan status
    approval_date = datetime.now().strftime("%Y-%m-%d")
    conn.execute("""
        UPDATE loans 
        SET status = 'Approved', approval_date = ?, approval_by = ?
        WHERE id = ?
    """, (approval_date, approval_by, loan_id))
    
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "message": "Loan approved successfully"})

@app.route("/api/loans/<loan_id>/disburse", methods=["PUT"])
def disburse_loan(loan_id):
    data = request.json
    
    conn = get_db_connection()
    loan = conn.execute("SELECT * FROM loans WHERE id = ?", (loan_id,)).fetchone()
    
    if not loan:
        conn.close()
        return jsonify({"success": False, "message": "Loan not found"}), 404
    
    if loan["status"] != "Approved":
        conn.close()
        return jsonify({"success": False, "message": "Loan must be approved before disbursement"}), 400
    
    # Add loan amount to account
    disburse_date = datetime.now().strftime("%Y-%m-%d")
    tx_id = f"TX-{100000 + int(time.time() * 100) % 900000}"
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    account = conn.execute("SELECT balance FROM accounts WHERE account_no = ?", (loan["account_no"],)).fetchone()
    new_balance = account["balance"] + loan["loan_amount"]
    
    # Update account balance
    conn.execute("UPDATE accounts SET balance = ? WHERE account_no = ?", (new_balance, loan["account_no"]))
    
    # Log transaction
    conn.execute("""
        INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
        VALUES (?, ?, 'Deposit', ?, ?, ?, ?)
    """, (tx_id, loan["account_no"], loan["loan_amount"], new_balance, "SYSTEM", timestamp))
    
    # Update loan status
    conn.execute("""
        UPDATE loans SET status = 'Disbursed', disbursement_date = ? WHERE id = ?
    """, (disburse_date, loan_id))
    
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "message": "Loan disbursed successfully"})

# --- MONEY TRANSFER BETWEEN ACCOUNTS ---
@app.route("/api/transfers", methods=["POST"])
def transfer_money():
    data = request.json
    from_account = data.get("from_account")
    to_account = data.get("to_account")
    amount = float(data.get("amount"))
    reference = data.get("reference")
    processed_by = data.get("processed_by")
    
    if amount <= 0:
        return jsonify({"success": False, "message": "Amount must be greater than zero"}), 400
    
    conn = get_db_connection()
    
    # Get source account
    src_acc = conn.execute("SELECT * FROM accounts WHERE account_no = ? AND status = 'Active'", (from_account,)).fetchone()
    if not src_acc:
        conn.close()
        return jsonify({"success": False, "message": "Source account not found or inactive"}), 404
    
    if src_acc["balance"] < amount:
        conn.close()
        return jsonify({"success": False, "message": "Insufficient balance in source account"}), 400
    
    # Get destination account
    dest_acc = conn.execute("SELECT * FROM accounts WHERE account_no = ? AND status = 'Active'", (to_account,)).fetchone()
    if not dest_acc:
        conn.close()
        return jsonify({"success": False, "message": "Destination account not found or inactive"}), 404
    
    # Perform transfer
    transfer_id = f"TRF-{100000 + int(time.time()) % 900000}"
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Deduct from source
    src_new_balance = src_acc["balance"] - amount
    conn.execute("UPDATE accounts SET balance = ? WHERE account_no = ?", (src_new_balance, from_account))
    
    # Add to destination
    dest_new_balance = dest_acc["balance"] + amount
    conn.execute("UPDATE accounts SET balance = ? WHERE account_no = ?", (dest_new_balance, to_account))
    
    # Log transfer
    conn.execute("""
        INSERT INTO transfers (id, from_account, to_account, amount, reference, timestamp, status, processed_by)
        VALUES (?, ?, ?, ?, ?, ?, 'Completed', ?)
    """, (transfer_id, from_account, to_account, amount, reference, timestamp, processed_by))
    
    # Log transactions
    tx_id1 = f"TX-{100000 + int(time.time() * 100) % 900000}"
    conn.execute("""
        INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
        VALUES (?, ?, 'Withdrawal', ?, ?, ?, ?)
    """, (tx_id1, from_account, amount, src_new_balance, processed_by, timestamp))
    
    tx_id2 = f"TX-{100000 + int(time.time() * 100) % 900001}"
    conn.execute("""
        INSERT INTO transactions (id, account_no, transaction_type, amount, running_balance, processed_by, timestamp)
        VALUES (?, ?, 'Deposit', ?, ?, ?, ?)
    """, (tx_id2, to_account, amount, dest_new_balance, processed_by, timestamp))
    
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "transfer_id": transfer_id})

@app.route("/api/transfers", methods=["GET"])
def get_transfers():
    conn = get_db_connection()
    transfers = conn.execute("""
        SELECT t.*, u.name as processed_by_name
        FROM transfers t
        LEFT JOIN users u ON t.processed_by = u.id
        ORDER BY t.timestamp DESC
        LIMIT 50
    """).fetchall()
    conn.close()
    return jsonify([dict(t) for t in transfers])

# --- ACCOUNT STATEMENTS ---
@app.route("/api/accounts/<account_no>/statement", methods=["GET"])
def get_account_statement(account_no):
    """Generate account statement with transaction history"""
    from_date = request.args.get("from_date")
    to_date = request.args.get("to_date")
    
    conn = get_db_connection()
    
    # Get account & customer info
    account = conn.execute("""
        SELECT a.*, c.fullname as customer_name, c.citizenship_no
        FROM accounts a
        JOIN customers c ON a.customer_id = c.id
        WHERE a.account_no = ?
    """, (account_no,)).fetchone()
    
    if not account:
        conn.close()
        return jsonify({"success": False, "message": "Account not found"}), 404
    
    # Get transactions
    if from_date and to_date:
        txs = conn.execute("""
            SELECT * FROM transactions
            WHERE account_no = ? AND timestamp BETWEEN ? AND ?
            ORDER BY timestamp DESC
        """, (account_no, from_date, to_date)).fetchall()
    else:
        txs = conn.execute("""
            SELECT * FROM transactions
            WHERE account_no = ?
            ORDER BY timestamp DESC
            LIMIT 100
        """, (account_no,)).fetchall()
    
    conn.close()
    
    statement = {
        "account_no": account["account_no"],
        "customer_name": account["customer_name"],
        "citizenship_no": account["citizenship_no"],
        "account_type": account["account_type"],
        "balance": account["balance"],
        "date_opened": account["date_opened"],
        "statement_generated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "transactions": [dict(t) for t in txs]
    }
    
    return jsonify(statement)

# --- REPORTS GENERATION ---
@app.route("/api/reports/daily", methods=["GET"])
def daily_report():
    """Generate daily transaction report"""
    report_date = request.args.get("date", datetime.now().strftime("%Y-%m-%d"))
    
    conn = get_db_connection()
    
    # Total deposits
    deposits = conn.execute("""
        SELECT SUM(amount) as total FROM transactions
        WHERE transaction_type = 'Deposit' AND DATE(timestamp) = ?
    """, (report_date,)).fetchone()
    
    # Total withdrawals
    withdrawals = conn.execute("""
        SELECT SUM(amount) as total FROM transactions
        WHERE transaction_type = 'Withdrawal' AND DATE(timestamp) = ?
    """, (report_date,)).fetchone()
    
    # Transaction count
    tx_count = conn.execute("""
        SELECT COUNT(*) as count FROM transactions WHERE DATE(timestamp) = ?
    """, (report_date,)).fetchone()
    
    # Active employees
    active_emps = conn.execute("""
        SELECT COUNT(DISTINCT employee_id) as count FROM work_logs WHERE log_date = ?
    """, (report_date,)).fetchone()
    
    # New accounts
    new_accs = conn.execute("""
        SELECT COUNT(*) as count FROM accounts WHERE date_opened = ?
    """, (report_date,)).fetchone()
    
    # New customers
    new_custs = conn.execute("""
        SELECT COUNT(*) as count FROM customers WHERE date_created = ?
    """, (report_date,)).fetchone()
    
    conn.close()
    
    return jsonify({
        "report_date": report_date,
        "total_deposits": deposits["total"] or 0,
        "total_withdrawals": withdrawals["total"] or 0,
        "transaction_count": tx_count["count"],
        "active_employees": active_emps["count"],
        "new_accounts": new_accs["count"],
        "new_customers": new_custs["count"],
        "net_cash_flow": (deposits["total"] or 0) - (withdrawals["total"] or 0)
    })

@app.route("/api/reports/customer", methods=["GET"])
def customer_report():
    """Generate customer KYC and account report"""
    status = request.args.get("kyc_status")  # 'Pending', 'Approved', 'Rejected'
    
    conn = get_db_connection()
    
    if status:
        customers = conn.execute("""
            SELECT c.*, COUNT(DISTINCT a.account_no) as account_count, SUM(COALESCE(a.balance, 0)) as total_balance
            FROM customers c
            LEFT JOIN accounts a ON c.id = a.customer_id
            WHERE c.kyc_status = ?
            GROUP BY c.id
            ORDER BY c.date_created DESC
        """, (status,)).fetchall()
    else:
        customers = conn.execute("""
            SELECT c.*, COUNT(DISTINCT a.account_no) as account_count, SUM(COALESCE(a.balance, 0)) as total_balance
            FROM customers c
            LEFT JOIN accounts a ON c.id = a.customer_id
            GROUP BY c.id
            ORDER BY c.date_created DESC
        """).fetchall()
    
    conn.close()
    
    return jsonify([dict(c) for c in customers])

@app.route("/api/reports/performance", methods=["GET"])
def performance_report():
    """Generate employee performance report"""
    from_date = request.args.get("from_date", (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d"))
    to_date = request.args.get("to_date", datetime.now().strftime("%Y-%m-%d"))
    
    conn = get_db_connection()
    
    # Employee performance
    perf = conn.execute("""
        SELECT 
            u.id,
            u.name,
            u.department,
            COUNT(DISTINCT wl.id) as tasks_completed,
            SUM(wl.duration) as total_hours,
            COUNT(DISTINCT wl.log_date) as working_days,
            AVG(wl.duration) as avg_task_duration
        FROM users u
        LEFT JOIN work_logs wl ON u.id = wl.employee_id AND wl.log_date BETWEEN ? AND ?
        WHERE u.role = 'Employee'
        GROUP BY u.id
        ORDER BY total_hours DESC
    """, (from_date, to_date)).fetchall()
    
    conn.close()
    
    return jsonify({
        "report_period": f"{from_date} to {to_date}",
        "employees": [dict(p) for p in perf]
    })

@app.route("/api/reports/transaction", methods=["GET"])
def transaction_report():
    """Generate detailed transaction report"""
    from_date = request.args.get("from_date", (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d"))
    to_date = request.args.get("to_date", datetime.now().strftime("%Y-%m-%d"))
    
    conn = get_db_connection()
    
    txs = conn.execute("""
        SELECT t.*, u.name as teller_name, c.fullname as customer_name
        FROM transactions t
        JOIN users u ON t.processed_by = u.id
        JOIN accounts a ON t.account_no = a.account_no
        JOIN customers c ON a.customer_id = c.id
        WHERE DATE(t.timestamp) BETWEEN ? AND ?
        ORDER BY t.timestamp DESC
    """, (from_date, to_date)).fetchall()
    
    # Calculate summary
    total_deposits = sum(t["amount"] for t in txs if t["transaction_type"] == "Deposit")
    total_withdrawals = sum(t["amount"] for t in txs if t["transaction_type"] == "Withdrawal")
    
    conn.close()
    
    return jsonify({
        "report_period": f"{from_date} to {to_date}",
        "summary": {
            "total_deposits": total_deposits,
            "total_withdrawals": total_withdrawals,
            "net_cash_flow": total_deposits - total_withdrawals,
            "total_transactions": len(txs)
        },
        "transactions": [dict(t) for t in txs]
    })
if __name__ == "__main__":
    init_db()
    print("Database configured successfully.")
    print("Shine Bank Unified Server starting on http://localhost:5000")
    app.run(debug=True, port=5000)