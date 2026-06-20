/* ==========================================================================
   SHINE BANK UNIFIED CBS & OPERATIONS SYSTEM JAVASCRIPT
   Handles dynamic routing, timer stopwatch, CBS desks, and API integration.
   ========================================================================== */

// --- GLOBAL STATE ---
let state = {
    currentUser: null, // Holds logged in user object
    users: [], // All staff registry
    customers: [], // KYC customer profiles
    accounts: [], // Savings/Current accounts
    fixedDeposits: [], // Term deposits
    transactions: [], // Ledger history
    tasks: [], // Operations tasks
    workLogs: [], // Detailed logs ("k k kaam garyo")
    notices: [], // Notice board posts
    loans: [], // Loan applications
    transfers: [], // Inter-account transfers
    activeTimer: {
        taskId: null,
        startTime: null,
        accumulatedSeconds: 0,
        isRunning: false
    }
};

// Mode Detection: Use Backend API if served via server, fallback to localStorage if opened as file://
const isBackendMode = window.location.protocol !== 'file:' && window.location.hostname !== '';

// Chart References (to prevent chart overlapping bugs on update)
let hoursChartRef = null;
let categoryChartRef = null;

// Timer interval reference
let stopwatchInterval = null;

// Active tab under teller view
let activeTellerTab = 'cbsKycTab';
let activeTaskFilter = 'all';

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", async() => {
    await initApp();
    setupEventListeners();
    lucide.createIcons();
});

async function initApp() {
    if (isBackendMode) {
        try {
            await syncStateFromBackend();
            showToast("Connected to Shine Bank SQLite Backend", "success");
        } catch (err) {
            console.error("Backend sync failed. Using local cache:", err);
            loadLocalStorageState();
            showToast("Running in Local Offline Fallback Mode", "warning");
        }
    } else {
        loadLocalStorageState();
        showToast("Running in Standalone HTML Mode (Local Storage)", "warning");
    }

    // Check existing session
    const savedSessionUser = sessionStorage.getItem("sb_logged_user");
    if (savedSessionUser) {
        const userObj = JSON.parse(savedSessionUser);
        state.currentUser = userObj;
        loginRedirect(userObj);
    } else {
        showScreen("loginScreen");
        renderDemoLoginGrid();
    }
}

// --- LOCAL STORAGE MOCK SEEDS (OFFLINE FALLBACK) ---
function loadLocalStorageState() {
    if (!localStorage.getItem("sb_users")) {
        const seedUsers = [
            { id: "STF101", username: "admin", password: "admin123", name: "Super Admin", role: "Supervisor", department: "Administration", avatar: "SA", status: "Active", work_status: "Idle", current_task_id: null },
            { id: "STF102", username: "manager", password: "manager123", name: "Manager Pradeep", role: "Supervisor", department: "Branch Management", avatar: "MP", status: "Active", work_status: "Idle", current_task_id: null },
            { id: "EMP001", username: "rohan", password: "rohan123", name: "Rohan Sharma", role: "Employee", department: "Loan Processing", avatar: "RS", status: "Active", work_status: "Idle", current_task_id: null },
            { id: "EMP002", username: "aarav", password: "aarav123", name: "Aarav Joshi", role: "Employee", department: "Customer Support", avatar: "AJ", status: "Active", work_status: "Idle", current_task_id: null },
            { id: "EMP003", username: "sneha", password: "sneha123", name: "Sneha Shrestha", role: "Employee", department: "Risk & Compliance", avatar: "SS", status: "Active", work_status: "Idle", current_task_id: null },
            { id: "EMP004", username: "kiran", password: "kiran123", name: "Kiran Thapa", role: "Employee", department: "IT Operations", avatar: "KT", status: "Active", work_status: "Idle", current_task_id: null }
        ];
        const seedCustomers = [
            { id: "KYC-501", fullname: "Hari Bahadur Thapa", citizenship_no: "12-01-78-0938", dob: "1988-04-12", email: "hari.thapa@gmail.com", phone: "9851012345", kyc_status: "Approved", date_created: "2026-06-15" },
            { id: "KYC-502", fullname: "Gita Devi Shrestha", citizenship_no: "34-02-80-0482", dob: "1994-09-25", email: "gita.shrestha@hotmail.com", phone: "9841234567", kyc_status: "Pending", date_created: "2026-06-16" }
        ];
        const seedAccounts = [
            { account_no: "SB-200101", customer_id: "KYC-501", customer_name: "Hari Bahadur Thapa", account_type: "Savings", balance: 55000.0, status: "Active", date_opened: "2026-06-15", kyc_status: "Approved" }
        ];
        const seedTransactions = [
            { id: "TX-10001", account_no: "SB-200101", transaction_type: "Deposit", amount: 50000.0, running_balance: 50000.0, processed_by: "EMP001", teller_name: "Rohan Sharma", timestamp: "2026-06-15 10:30:15" },
            { id: "TX-10002", account_no: "SB-200101", transaction_type: "Deposit", amount: 5000.0, running_balance: 55000.0, processed_by: "EMP001", teller_name: "Rohan Sharma", timestamp: "2026-06-15 14:45:00" }
        ];
        const seedTasks = [
            { id: "TSK-101", title: "Audit Q1 Home Loan Files", description: "Review home loan documentation for Q1 applicant files. Check citizenship certificates, tax declarations, and collateral valuation reports for compliance.", assignee_id: "EMP003", category: "Compliance & Audit", priority: "High", due_date: "2026-06-20", status: "Completed", time_spent: 7200, date_created: "2026-06-12", completed_date: "2026-06-15", work_notes: "Verified 24 home loan files, cross-checked interest rates, flagged 3 files for missing citizenship copies, and updated the audit checklist excel tracker." },
            { id: "TSK-102", title: "Review Credit Limit Extension Requests", description: "Analyze credit limits extensions pending for 10 corporate accounts. Cross-verify with bank loan covenants and current risk ratings.", assignee_id: "EMP001", category: "Loan Processing", priority: "Medium", due_date: "2026-06-18", status: "In Progress", time_spent: 1800, date_created: "2026-06-13", completed_date: null, work_notes: null },
            { id: "TSK-103", title: "Resolve High Priority Core Firewall Block", description: "Investigate and solve connection blocks on Port 8443 causing service disruptions for mobile banking API integrations.", assignee_id: "EMP004", category: "IT Operations", priority: "High", due_date: "2026-06-16", status: "Completed", time_spent: 10800, date_created: "2026-06-14", completed_date: "2026-06-15", work_notes: "Upgraded router firewall on Core Switch B, reconfigured outbound policy on WAN gateway, verified latency, and confirmed connection stability for API calls." },
            { id: "TSK-104", title: "Investigate Cash Discrepancy (Acct #9842)", description: "Verify teller logs and vaults receipts for cash variance reported on account #9842 during evening closure.", assignee_id: "EMP003", category: "Compliance & Audit", priority: "High", due_date: "2026-06-17", status: "Pending", time_spent: 0, date_created: "2026-06-15", completed_date: null, work_notes: null }
        ];
        const seedLogs = [
            { id: "LOG-501", task_id: "TSK-101", task_title: "Audit Q1 Home Loan Files", employee_id: "EMP003", employee_name: "Sneha Shrestha", category: "Compliance & Audit", log_date: "2026-06-15", duration: 7200, notes: "Verified 24 home loan files, cross-checked interest rates, flagged 3 files for missing citizenship copies, and updated the audit checklist excel tracker." },
            { id: "LOG-502", task_id: "TSK-103", task_title: "Resolve High Priority Core Firewall Block", employee_id: "EMP004", employee_name: "Kiran Thapa", category: "IT Operations", log_date: "2026-06-15", duration: 10800, notes: "Upgraded router firmware on Core Switch B, reconfigured outbound policy on WAN gateway, verified latency, and confirmed connection stability for API calls." },
            { id: "LOG-503", task_id: "TSK-102", task_title: "Review Credit Limit Extension Requests", employee_id: "EMP001", employee_name: "Rohan Sharma", category: "Loan Processing", log_date: "2026-06-14", duration: 9000, notes: "Begun analysis of the top 5 corporate requests. Audited debt-to-equity ratios and drafted internal briefing notes for Supervisor review." }
        ];
        const seedNotices = [
            { id: "NTC-101", title: "Core System Maintenance", content: "The core banking system will undergo scheduled database index optimization this Sunday from 02:00 AM to 04:00 AM. Mobile transfers may experience intermittent latency.", date_posted: "2026-06-19", sender_name: "Manager Pradeep" },
            { id: "NTC-102", title: "FY 2082/83 Closing Preparations", content: "All tellers are requested to complete pending ledger reconciliations by Friday evening. Supervisor authorization is required for transactions above NPR 5 Lakhs.", date_posted: "2026-06-20", sender_name: "Super Admin" }
        ];

        localStorage.setItem("sb_users", JSON.stringify(seedUsers));
        localStorage.setItem("sb_customers", JSON.stringify(seedCustomers));
        localStorage.setItem("sb_accounts", JSON.stringify(seedAccounts));
        localStorage.setItem("sb_fd", JSON.stringify([]));
        localStorage.setItem("sb_transactions", JSON.stringify(seedTransactions));
        localStorage.setItem("sb_tasks", JSON.stringify(seedTasks));
        localStorage.setItem("sb_worklogs", JSON.stringify(seedLogs));
        localStorage.setItem("sb_active_timer", JSON.stringify(state.activeTimer));
        localStorage.setItem("sb_notices", JSON.stringify(seedNotices));
        localStorage.setItem("sb_loans", JSON.stringify([]));
        localStorage.setItem("sb_transfers", JSON.stringify([]));
    }

    state.users = JSON.parse(localStorage.getItem("sb_users"));
    state.customers = JSON.parse(localStorage.getItem("sb_customers"));
    state.accounts = JSON.parse(localStorage.getItem("sb_accounts"));
    state.fixedDeposits = JSON.parse(localStorage.getItem("sb_fd")) || [];
    state.transactions = JSON.parse(localStorage.getItem("sb_transactions"));
    state.tasks = JSON.parse(localStorage.getItem("sb_tasks"));
    state.workLogs = JSON.parse(localStorage.getItem("sb_worklogs"));
    state.activeTimer = JSON.parse(localStorage.getItem("sb_active_timer")) || state.activeTimer;
    state.notices = JSON.parse(localStorage.getItem("sb_notices")) || [];
    state.loans = JSON.parse(localStorage.getItem("sb_loans")) || [];
    state.transfers = JSON.parse(localStorage.getItem("sb_transfers")) || [];
}

function saveLocalState() {
    if (!isBackendMode) {
        localStorage.setItem("sb_users", JSON.stringify(state.users));
        localStorage.setItem("sb_customers", JSON.stringify(state.customers));
        localStorage.setItem("sb_accounts", JSON.stringify(state.accounts));
        localStorage.setItem("sb_fd", JSON.stringify(state.fixedDeposits));
        localStorage.setItem("sb_transactions", JSON.stringify(state.transactions));
        localStorage.setItem("sb_tasks", JSON.stringify(state.tasks));
        localStorage.setItem("sb_worklogs", JSON.stringify(state.workLogs));
        localStorage.setItem("sb_active_timer", JSON.stringify(state.activeTimer));
        localStorage.setItem("sb_notices", JSON.stringify(state.notices));
        localStorage.setItem("sb_loans", JSON.stringify(state.loans));
        localStorage.setItem("sb_transfers", JSON.stringify(state.transfers));
    }
}

// --- BACKEND SYNC ---
async function syncStateFromBackend() {
    const [usersRes, customersRes, accountsRes, fdRes, txRes, tasksRes, logsRes, noticesRes, loansRes, transfersRes] = await Promise.all([
        fetch("/api/users").then(r => r.json()),
        fetch("/api/customers").then(r => r.json()),
        fetch("/api/accounts").then(r => r.json()),
        fetch("/api/fd").then(r => r.json()),
        fetch("/api/transactions/history").then(r => r.json()),
        fetch("/api/tasks").then(r => r.json()),
        fetch("/api/worklogs").then(r => r.json()),
        fetch("/api/notices").then(r => r.json()).catch(() => []),
        fetch("/api/loans").then(r => r.json()).catch(() => []),
        fetch("/api/transfers").then(r => r.json()).catch(() => [])
    ]);

    state.users = usersRes;
    state.customers = customersRes;
    state.accounts = accountsRes;
    state.fixedDeposits = fdRes;
    state.transactions = txRes;
    state.tasks = tasksRes;
    state.workLogs = logsRes;
    state.notices = noticesRes;
    state.loans = loansRes;
    state.transfers = transfersRes;
}

// --- LOAD USER-SPECIFIC DATA (AFTER LOGIN) ---
async function loadUserSpecificData(userId, userRole) {
    try {
        if (userRole === 'Employee') {
            // Load only this employee's tasks, worklogs, and transactions
            const [tasksRes, logsRes, txRes] = await Promise.all([
                fetch(`/api/employee/tasks/${userId}`).then(r => r.json()).catch(e => {
                    console.warn("Could not fetch employee tasks:", e);
                    return [];
                }),
                fetch(`/api/employee/worklogs/${userId}`).then(r => r.json()).catch(e => {
                    console.warn("Could not fetch employee worklogs:", e);
                    return [];
                }),
                fetch(`/api/employee/transactions/${userId}`).then(r => r.json()).catch(e => {
                    console.warn("Could not fetch employee transactions:", e);
                    return [];
                })
            ]);

            // Update state with user-specific data
            state.tasks = tasksRes.filter(t => t.assignee_id === userId);
            state.workLogs = logsRes;
            state.transactions = txRes;

            console.log(`Loaded ${state.tasks.length} tasks, ${state.workLogs.length} work logs for employee ${userId}`);
        } else if (userRole === 'Supervisor') {
            // Supervisors can see all data
            await syncStateFromBackend();
        }
    } catch (error) {
        console.error("Error loading user-specific data:", error);
    }
}

// --- DYNAMIC DEMO INTERFACES ---
function renderDemoLoginGrid() {
    const grid = document.getElementById("loginEmployeeGrid");
    grid.innerHTML = "";

    const employees = state.users.filter(u => u.role === "Employee" && u.status === "Active");
    employees.forEach(emp => {
        const card = document.createElement("div");
        card.className = "emp-login-item";
        card.innerHTML = `
            <div class="emp-login-avatar">${emp.avatar}</div>
            <div class="emp-login-name">${emp.name}</div>
            <div class="emp-login-role">${emp.department}</div>
        `;
        card.addEventListener("click", () => {
            handleDemoLogin(emp);
        });
        grid.appendChild(card);
    });
}

function handleDemoLogin(userObj) {
    state.currentUser = userObj;
    sessionStorage.setItem("sb_logged_user", JSON.stringify(userObj));
    loginRedirect(userObj);
    showToast(`Logged in as ${userObj.name} (${userObj.role})`, "success");
}

function loginRedirect(userObj) {
    document.getElementById("headerAvatar").innerText = userObj.avatar;
    document.getElementById("headerUserName").innerText = userObj.name;
    document.getElementById("headerUserRole").innerText = `${userObj.role} - ${userObj.department}`;
    document.getElementById("appHeader").classList.remove("hidden");

    // Load user-specific data
    loadUserSpecificData(userObj.id, userObj.role);

    if (userObj.role === "Supervisor") {
        showScreen("supervisorScreen");
        initSupervisorDashboard();
    } else {
        showScreen("employeeScreen");
        initEmployeeDashboard();
    }
}

// --- SCREEN NAVIGATION ---
function showScreen(screenId) {
    const screens = ["loginScreen", "registrationScreen", "supervisorScreen", "employeeScreen"];
    screens.forEach(s => {
        const el = document.getElementById(s);
        if (s === screenId) {
            el.classList.remove("hidden");
        } else {
            el.classList.add("hidden");
        }
    });

    if (screenId === "loginScreen" || screenId === "registrationScreen") {
        document.getElementById("appHeader").classList.add("hidden");
    }
}

// --- SUPERVISOR SCREEN LOGIC ---
async function initSupervisorDashboard() {
    if (isBackendMode) {
        await syncStateFromBackend();
    }

    updateSupervisorMetrics();
    renderSupervisorCharts();
    renderStaffActivityTable();
    renderKycApprovalsTable();
    renderSupervisorLoansTable();
    renderNotices();
    renderMasterLogsTable();
    renderLedgerTable();
    populateAssigneeSelect();
}

function updateSupervisorMetrics() {
    if (isBackendMode) {
        fetch("/api/dashboard/metrics")
            .then(r => r.json())
            .then(data => {
                const metrics = data.metrics;
                document.getElementById("supMetricHours").innerText = `${metrics.total_hours}h`;
                document.getElementById("supMetricTasks").innerText = `${metrics.tasks_completed} / ${metrics.tasks_total}`;
                document.getElementById("supMetricActive").innerText = metrics.active_employees;
                document.getElementById("supMetricAssets").innerText = `NPR ${formatCurrency(metrics.total_assets)}`;

                // 📱 Banking Metrics
                document.getElementById("supMetricCustomers").innerText = metrics.total_customers || 0;
                document.getElementById("supMetricActiveAccounts").innerText = metrics.active_accounts || 0;
                document.getElementById("supMetricPendingKYC").innerText = metrics.pending_kyc || 0;
                document.getElementById("supMetricTodayDeposits").innerText = `NPR ${formatCurrency(metrics.today_deposits || 0)}`;
            });
    } else {
        const totSecs = state.workLogs.reduce((acc, log) => acc + log.duration, 0);
        const hours = round(totSecs / 3600.0, 1);

        const totTasks = state.tasks.length;
        const compTasks = state.tasks.filter(t => t.status === "Completed").length;

        const activeCount = state.users.filter(u => u.role === "Employee" && (u.work_status === "Working" || state.workLogs.some(log => log.employee_id === u.id && log.log_date === getTodayDateString()))).length;

        const deposits = state.accounts.reduce((acc, a) => acc + a.balance, 0.0);
        const fds = state.fixedDeposits.reduce((acc, f) => acc + f.principal_amount, 0.0);
        const assets = deposits + fds;

        document.getElementById("supMetricHours").innerText = `${hours}h`;
        document.getElementById("supMetricTasks").innerText = `${compTasks} / ${totTasks}`;
        document.getElementById("supMetricActive").innerText = activeCount;
        document.getElementById("supMetricAssets").innerText = `NPR ${formatCurrency(assets)}`;

        // 📱 Banking Metrics (Offline Mode)
        const totalCustomers = state.customers.length;
        const activeAccounts = state.accounts.filter(a => a.status === "Active").length;
        const pendingKYC = state.customers.filter(c => c.kyc_status === "Pending").length;

        // Today's deposits (transactions)
        const todayDate = getTodayDateString();
        const todayDeposits = state.transactions
            .filter(t => t.transaction_type === "Deposit" && t.timestamp.startsWith(todayDate))
            .reduce((acc, t) => acc + t.amount, 0);

        document.getElementById("supMetricCustomers").innerText = totalCustomers;
        document.getElementById("supMetricActiveAccounts").innerText = activeAccounts;
        document.getElementById("supMetricPendingKYC").innerText = pendingKYC;
        document.getElementById("supMetricTodayDeposits").innerText = `NPR ${formatCurrency(todayDeposits)}`;
    }
}

function renderSupervisorCharts() {
    let hoursLabels = [];
    let hoursData = [];
    let catLabels = [];
    let catData = [];

    if (isBackendMode) {
        fetch("/api/dashboard/metrics")
            .then(r => r.json())
            .then(data => {
                drawCharts(data.charts.hours.labels, data.charts.hours.data, data.charts.categories.labels, data.charts.categories.data);
            });
    } else {
        const empHoursMap = {};
        state.users.filter(u => u.role === "Employee").forEach(emp => {
            empHoursMap[emp.name] = 0;
        });
        state.workLogs.forEach(log => {
            if (empHoursMap[log.employee_name] !== undefined) {
                empHoursMap[log.employee_name] += log.duration;
            }
        });
        hoursLabels = Object.keys(empHoursMap);
        hoursData = Object.values(empHoursMap).map(s => round(s / 3600.0, 1));

        const catMap = {};
        state.tasks.forEach(t => {
            catMap[t.category] = (catMap[t.category] || 0) + 1;
        });
        catLabels = Object.keys(catMap);
        catData = Object.values(catMap);

        drawCharts(hoursLabels, hoursData, catLabels, catData);
    }
}

function drawCharts(hoursLabels, hoursData, catLabels, catData) {
    if (hoursChartRef) hoursChartRef.destroy();
    if (categoryChartRef) categoryChartRef.destroy();

    const isDark = !document.body.classList.contains("light-theme");
    const textColor = isDark ? "#9CA3AF" : "#4B5563";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)";

    const ctxBar = document.getElementById("hoursBarChart").getContext("2d");
    hoursChartRef = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: hoursLabels,
            datasets: [{
                label: 'Hours Logged',
                data: hoursData,
                backgroundColor: 'rgba(212, 175, 55, 0.6)',
                borderColor: '#D4AF37',
                borderWidth: 1.5,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 10 } }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 10 } },
                    beginAtZero: true
                }
            }
        }
    });

    const ctxDoughnut = document.getElementById("tasksDoughnutChart").getContext("2d");
    categoryChartRef = new Chart(ctxDoughnut, {
        type: 'doughnut',
        data: {
            labels: catLabels,
            datasets: [{
                data: catData,
                backgroundColor: [
                    '#D4AF37', '#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#8B5CF6'
                ],
                borderWidth: 1,
                borderColor: isDark ? '#060a13' : '#FFFFFF'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textColor,
                        boxWidth: 10,
                        font: { family: 'Plus Jakarta Sans', size: 9 }
                    }
                }
            }
        }
    });
}

function renderStaffActivityTable() {
    const tbody = document.getElementById("teamStatusTableBody");
    tbody.innerHTML = "";

    const employees = state.users.filter(u => u.role === "Employee");
    employees.forEach(emp => {
        const todayLogs = state.workLogs.filter(wl => wl.employee_id === emp.id && wl.log_date === getTodayDateString());
        const loggedSecs = todayLogs.reduce((acc, wl) => acc + wl.duration, 0);
        const hoursLogged = round(loggedSecs / 3600.0, 1);

        let statusBadge = `<span class="badge badge-warning">Idle</span>`;
        let activeTaskText = `<span class="text-muted">No Active Session</span>`;
        let actions = ``;

        if (emp.work_status === "Working") {
            statusBadge = `<span class="badge badge-success">Active Tracking</span>`;
            const activeTask = state.tasks.find(t => t.id === emp.current_task_id);
            activeTaskText = activeTask ? activeTask.title : `<span class="text-success">Stopwatch Running</span>`;

            actions = `
                <button class="btn btn-secondary btn-icon" onclick="forcePauseTimer('${emp.id}')" title="Force Pause Timer">
                    <i data-lucide="pause" style="width: 14px; height: 14px;"></i>
                </button>
            `;
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div class="user-avatar" style="width:30px; height:30px; font-size:11px;">${emp.avatar}</div>
                    <strong>${emp.name}</strong>
                </div>
            </td>
            <td>${emp.department}</td>
            <td>${statusBadge}</td>
            <td>${activeTaskText}</td>
            <td>
                <div style="display: flex; gap: 8px;">
                    ${actions}
                    <span style="font-size:11px; font-weight:700; color:var(--gold-primary); display:flex; align-items:center;">Today: ${hoursLogged}h</span>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();
}

function renderKycApprovalsTable() {
    const tbody = document.getElementById("kycApprovalTableBody");
    tbody.innerHTML = "";

    const pendings = state.customers.filter(c => c.kyc_status === "Pending");
    if (pendings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 24px; color: var(--text-muted);">No pending KYC validations found.</td></tr>`;
        return;
    }

    pendings.forEach(c => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${c.id}</strong></td>
            <td><strong>${c.fullname}</strong></td>
            <td><code>${c.citizenship_no}</code></td>
            <td>${c.dob}</td>
            <td>${c.phone}</td>
            <td><span class="badge badge-warning">Pending Review</span></td>
            <td>
                <div style="display: flex; gap: 8px;">
                    <button class="btn btn-success" style="padding: 6px 12px; font-size: 11px;" onclick="updateKycStatus('${c.id}', 'Approved')">
                        <i data-lucide="check" style="width: 12px; height:12px;"></i> Approve
                    </button>
                    <button class="btn btn-danger" style="padding: 6px 12px; font-size: 11px;" onclick="updateKycStatus('${c.id}', 'Rejected')">
                        <i data-lucide="x" style="width: 12px; height:12px;"></i> Reject
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();
}

function renderMasterLogsTable() {
    const tbody = document.getElementById("masterLogsTableBody");
    tbody.innerHTML = "";

    if (state.workLogs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 24px; color: var(--text-muted);">No work logs recorded in the branch.</td></tr>`;
        return;
    }

    state.workLogs.forEach(log => {
        const hours = round(log.duration / 3600.0, 1);
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${log.log_date}</code></td>
            <td><strong>${log.employee_name}</strong></td>
            <td><span class="badge badge-info">${log.category}</span></td>
            <td>${log.task_title}</td>
            <td style="max-width: 250px; font-size: 12px; color: var(--text-secondary);">${log.notes}</td>
            <td><strong>${hours} hrs</strong></td>
            <td>
                <button class="btn btn-danger btn-icon" style="width: 28px; height: 28px;" onclick="deleteWorklog('${log.id}')" title="Delete Log">
                    <i data-lucide="trash-2" style="width: 12px; height:12px;"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();
}

function renderLedgerTable() {
    const tbody = document.getElementById("ledgerTableBody");
    tbody.innerHTML = "";

    if (state.transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 24px; color: var(--text-muted);">No transactions posted yet.</td></tr>`;
        return;
    }

    state.transactions.forEach(t => {
        const txClass = t.transaction_type === 'Deposit' || t.transaction_type === 'FD_Maturity' ? 'text-success' : 'text-danger';
        const symbol = t.transaction_type === 'Deposit' || t.transaction_type === 'FD_Maturity' ? '+' : '-';
        const tellerName = t.teller_name || t.processed_by;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${t.id}</code></td>
            <td><strong>${t.account_no}</strong></td>
            <td><span class="badge ${t.transaction_type === 'Deposit' ? 'badge-success' : 'badge-danger'}">${t.transaction_type}</span></td>
            <td class="${txClass}"><strong>${symbol} NPR ${formatCurrency(t.amount)}</strong></td>
            <td><strong>NPR ${formatCurrency(t.running_balance)}</strong></td>
            <td>${tellerName}</td>
            <td><span style="font-size:11px; color:var(--text-muted);">${t.timestamp}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function populateAssigneeSelect() {
    const select = document.getElementById("taskAssignee");
    select.innerHTML = "";

    const employees = state.users.filter(u => u.role === "Employee" && u.status === "Active");
    employees.forEach(emp => {
        const opt = document.createElement("option");
        opt.value = emp.id;
        opt.innerText = `${emp.name} (${emp.department})`;
        select.appendChild(opt);
    });
}

// --- EMPLOYEE SCREEN LOGIC ---
async function initEmployeeDashboard() {
    if (isBackendMode) {
        await syncStateFromBackend();
    }

    updateEmployeeMetrics();
    renderEmployeeTasks();
    renderEmployeeHistoryTable();
    renderEmployeeLoans();
    renderEmployeeTransfers();
    renderNotices();
    await syncActiveTimerDisplay();
}

function updateEmployeeMetrics() {
    const empId = state.currentUser.id;

    const todayLogs = state.workLogs.filter(wl => wl.employee_id === empId && wl.log_date === getTodayDateString());
    const secondsToday = todayLogs.reduce((acc, wl) => acc + wl.duration, 0);
    const hoursToday = round(secondsToday / 3600.0, 1);

    const myTasks = state.tasks.filter(t => t.assignee_id === empId);
    const completed = myTasks.filter(t => t.status === "Completed").length;
    const pending = myTasks.filter(t => t.status === "Pending" || t.status === "In Progress").length;

    document.getElementById("empMetricHours").innerText = `${hoursToday}h`;
    document.getElementById("empMetricCompleted").innerText = completed;
    document.getElementById("empMetricPending").innerText = pending;
}

function renderEmployeeTasks() {
    const container = document.getElementById("employeeTasksContainer");
    container.innerHTML = "";

    const empId = state.currentUser.id;
    let myTasks = state.tasks.filter(t => t.assignee_id === empId);

    if (activeTaskFilter !== 'all') {
        myTasks = myTasks.filter(t => t.status === activeTaskFilter);
    }

    if (myTasks.length === 0) {
        container.innerHTML = `<div class="text-center" style="padding: 30px; color: var(--text-muted); grid-column: 1/-1;">No tasks found in this category.</div>`;
        return;
    }

    myTasks.forEach(t => {
                const isCurrentTimerTask = state.activeTimer.taskId === t.id;
                const activeClass = isCurrentTimerTask && state.activeTimer.isRunning ? 'active-working' : '';
                const priorityBadge = t.priority === 'High' ? 'badge-danger' : (t.priority === 'Medium' ? 'badge-warning' : 'badge-gold');
                const formattedTime = formatDuration(t.time_spent);

                let startBtn = ``;
                let completeBtn = ``;

                if (t.status !== 'Completed') {
                    if (isCurrentTimerTask && state.activeTimer.isRunning) {
                        startBtn = `
                    <button class="btn btn-warning" onclick="pauseTaskTimer('${t.id}')">
                        <i data-lucide="pause"></i> Pause
                    </button>
                `;
                        completeBtn = `
                    <button class="btn btn-success" onclick="openWorkLogModal('${t.id}')">
                        <i data-lucide="check"></i> Log Done
                    </button>
                `;
                    } else {
                        startBtn = `
                    <button class="btn btn-primary" onclick="startTaskTimer('${t.id}')" ${state.activeTimer.isRunning ? 'disabled' : ''}>
                        <i data-lucide="play"></i> Start Work
                    </button>
                `;
                    }
                } else {
                    startBtn = `<span class="badge badge-success"><i data-lucide="check-circle" style="width:12px; height:12px; margin-right:4px;"></i> Completed</span>`;
                }

                const card = document.createElement("div");
                card.className = `task-card-item ${activeClass}`;
                card.innerHTML = `
            <div class="task-card-details">
                <div class="task-card-header">
                    <span class="task-card-title">${t.title}</span>
                    <span class="badge ${priorityBadge}">${t.priority}</span>
                    <span class="badge badge-info">${t.category}</span>
                </div>
                <p class="task-card-desc">${t.description}</p>
                <div class="task-card-meta">
                    <span><i data-lucide="calendar"></i> Due: ${t.due_date}</span>
                    <span><i data-lucide="clock"></i> Time Logged: ${formattedTime}</span>
                    ${t.completed_date ? `<span><i data-lucide="check-circle"></i> Logged Date: ${t.completed_date}</span>` : ''}
                </div>
                ${t.work_notes ? `<div style="font-size: 11px; margin-top: 10px; color: var(--text-secondary); font-style: italic;"><strong>Work Summary:</strong> "${t.work_notes}"</div>` : ''}
            </div>
            <div class="task-card-actions">
                ${startBtn}
                ${completeBtn}
            </div>
        `;
        container.appendChild(card);
    });
    lucide.createIcons();
}

function renderEmployeeHistoryTable() {
    const tbody = document.getElementById("employeeHistoryTableBody");
    tbody.innerHTML = "";
    
    const empId = state.currentUser.id;
    const myLogs = state.workLogs.filter(wl => wl.employee_id === empId);
    
    if (myLogs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="padding: 20px; color: var(--text-muted);">You haven't logged any work history sessions yet.</td></tr>`;
        return;
    }
    
    myLogs.forEach(log => {
        const hours = round(log.duration / 3600.0, 1);
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${log.log_date}</code></td>
            <td><strong>${log.task_title}</strong></td>
            <td><span class="badge badge-info">${log.category}</span></td>
            <td style="max-width: 300px; color:var(--text-secondary);">${log.notes}</td>
            <td><strong>${hours} hrs</strong></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- STOPWATCH TICKER LOGIC ---
async function startTaskTimer(taskId) {
    const empId = state.currentUser.id;
    
    if (isBackendMode) {
        await fetch("/api/timer/start", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ employee_id: empId, task_id: taskId })
        });
        await syncStateFromBackend();
    } else {
        const nowSecs = Math.floor(Date.now() / 1000);
        const taskObj = state.tasks.find(t => t.id === taskId);
        
        state.activeTimer = {
            taskId: taskId,
            startTime: nowSecs,
            accumulatedSeconds: taskObj ? taskObj.time_spent : 0,
            isRunning: true
        };
        
        const user = state.users.find(u => u.id === empId);
        if (user) {
            user.work_status = 'Working';
            user.current_task_id = taskId;
        }
        
        const task = state.tasks.find(t => t.id === taskId);
        if (task && task.status === 'Pending') {
            task.status = 'In Progress';
        }
        
        saveLocalState();
    }
    
    showToast("Stopwatch started successfully.", "success");
    await syncActiveTimerDisplay();
    renderEmployeeTasks();
}

async function pauseTaskTimer(taskId) {
    const empId = state.currentUser.id;
    
    if (isBackendMode) {
        await fetch("/api/timer/pause", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ employee_id: empId })
        });
        await syncStateFromBackend();
    } else {
        const nowSecs = Math.floor(Date.now() / 1000);
        if (state.activeTimer.isRunning && state.activeTimer.taskId === taskId) {
            const elapsed = nowSecs - state.activeTimer.startTime;
            const newAccumulated = state.activeTimer.accumulatedSeconds + elapsed;
            
            state.activeTimer.isRunning = false;
            state.activeTimer.accumulatedSeconds = newAccumulated;
            
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                task.time_spent = newAccumulated;
            }
            
            const user = state.users.find(u => u.id === empId);
            if (user) {
                user.work_status = 'Idle';
                user.current_task_id = null;
            }
            
            saveLocalState();
        }
    }
    
    showToast("Stopwatch paused.", "warning");
    await syncActiveTimerDisplay();
    renderEmployeeTasks();
}

async function syncActiveTimerDisplay() {
    const empId = state.currentUser.id;
    
    if (isBackendMode) {
        const res = await fetch(`/api/timer/${empId}`).then(r => r.json());
        state.activeTimer = {
            taskId: res.task_id,
            startTime: res.start_time,
            accumulatedSeconds: res.accumulated_seconds,
            isRunning: res.is_running === 1
        };
    }
    
    clearInterval(stopwatchInterval);
    
    if (state.activeTimer.isRunning) {
        const activeTask = state.tasks.find(t => t.id === state.activeTimer.taskId);
        
        document.getElementById("activeTaskDisplayPanel").classList.remove("hidden");
        document.getElementById("activeTaskTitleText").innerText = activeTask ? activeTask.title : "Running Session";
        document.getElementById("activeTaskCategoryText").innerText = activeTask ? activeTask.category : "Operations";
        
        document.getElementById("startTimerBtn").classList.add("hidden");
        document.getElementById("pauseTimerBtn").classList.remove("hidden");
        document.getElementById("stopTimerBtn").disabled = false;
        
        const clockEl = document.getElementById("timerClock");
        const tick = () => {
            const nowSecs = Math.floor(Date.now() / 1000);
            const elapsed = nowSecs - state.activeTimer.startTime;
            const currentTotalSeconds = state.activeTimer.accumulatedSeconds + elapsed;
            clockEl.innerText = formatTimeClock(currentTotalSeconds);
        };
        tick();
        stopwatchInterval = setInterval(tick, 1000);
        
        document.getElementById("timerStatusText").innerText = "WORKING SPREAD ACTIVE";
    } else {
        document.getElementById("activeTaskDisplayPanel").classList.add("hidden");
        document.getElementById("startTimerBtn").classList.remove("hidden");
        document.getElementById("pauseTimerBtn").classList.add("hidden");
        
        if (state.activeTimer.taskId) {
            document.getElementById("timerClock").innerText = formatTimeClock(state.activeTimer.accumulatedSeconds);
            document.getElementById("startTimerBtn").disabled = false;
            document.getElementById("stopTimerBtn").disabled = false;
            
            document.getElementById("startTimerBtn").onclick = () => startTaskTimer(state.activeTimer.taskId);
            document.getElementById("timerStatusText").innerText = "TRACKING SESSION PAUSED";
        } else {
            document.getElementById("timerClock").innerText = "00:00:00";
            document.getElementById("startTimerBtn").disabled = true;
            document.getElementById("stopTimerBtn").disabled = true;
            document.getElementById("timerStatusText").innerText = "NO ACTIVE TASK SELECTED";
        }
    }
}

// --- WORK LOG MODAL ---
function openWorkLogModal(taskId) {
    const taskObj = state.tasks.find(t => t.id === taskId);
    if (!taskObj) return;
    
    document.getElementById("modalTaskTitle").innerText = taskObj.title;
    
    let duration = state.activeTimer.accumulatedSeconds;
    if (state.activeTimer.isRunning && state.activeTimer.taskId === taskId) {
        const elapsed = Math.floor(Date.now() / 1000) - state.activeTimer.startTime;
        duration += elapsed;
    }
    
    document.getElementById("modalTimeSpent").innerText = formatTimeClock(duration);
    document.getElementById("workLogModal").classList.remove("hidden");
    
    document.getElementById("submitLogForm").dataset.taskId = taskId;
    document.getElementById("submitLogForm").dataset.duration = duration;
}

// --- CORE BANKING SYSTEM (CBS) TAB LOGIC ---
function setupCbsNavigation() {
    const links = document.querySelectorAll(".teller-nav-links li");
    links.forEach(link => {
        link.addEventListener("click", () => {
            links.forEach(l => l.classList.remove("active"));
            link.classList.add("active");
            
            const target = link.dataset.target;
            activeTellerTab = target;
            
            const tabs = document.querySelectorAll(".teller-tab-content");
            tabs.forEach(t => {
                if (t.id === target) {
                    t.classList.remove("hidden");
                } else {
                    t.classList.add("hidden");
                }
            });
            
            if (target === 'cbsAccountOpenTab') {
                populateApprovedKycDropdown();
            } else if (target === 'cbsAccountsListTab') {
                renderCustomerAccountsDirectory();
            }
        });
    });
}

function populateApprovedKycDropdown() {
    const select = document.getElementById("openAccountKycId");
    select.innerHTML = "";
    
    const approvedProfiles = state.customers.filter(c => c.kyc_status === "Approved");
    if (approvedProfiles.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.innerText = "-- No Approved KYC Profiles Available --";
        select.appendChild(opt);
        return;
    }
    
    approvedProfiles.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.innerText = `${c.fullname} (Citizenship: ${c.citizenship_no})`;
        select.appendChild(opt);
    });
}

function renderCustomerAccountsDirectory() {
    const tbody = document.getElementById("accountsListTableBody");
    tbody.innerHTML = "";
    
    if (state.accounts.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding: 16px; color: var(--text-muted);">No core bank accounts opened.</td></tr>`;
    } else {
        state.accounts.forEach(a => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><code>${a.account_no}</code></td>
                <td><strong>${a.customer_name}</strong></td>
                <td><span class="badge ${a.account_type === 'Savings' ? 'badge-gold' : 'badge-info'}">${a.account_type}</span></td>
                <td><strong>NPR ${formatCurrency(a.balance)}</strong></td>
                <td><span class="badge badge-success">${a.status}</span></td>
                <td><code>${a.date_opened}</code></td>
            `;
            tbody.appendChild(tr);
        });
    }
    
    const tbodyFd = document.getElementById("fdListTableBody");
    tbodyFd.innerHTML = "";
    
    if (state.fixedDeposits.length === 0) {
        tbodyFd.innerHTML = `<tr><td colspan="9" class="text-center" style="padding: 16px; color: var(--text-muted);">No term deposits certificates issued.</td></tr>`;
    } else {
        state.fixedDeposits.forEach(f => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><code>${f.fd_no}</code></td>
                <td><code>${f.account_no}</code></td>
                <td><strong>${f.customer_name}</strong></td>
                <td><strong>NPR ${formatCurrency(f.principal_amount)}</strong></td>
                <td><strong>${f.tenure_months} months</strong></td>
                <td><code>${f.interest_rate}% P.A.</code></td>
                <td><strong>NPR ${formatCurrency(f.maturity_amount)}</strong></td>
                <td><code>${f.maturity_date}</code></td>
                <td><span class="badge badge-success">${f.status}</span></td>
            `;
            tbodyFd.appendChild(tr);
        });
    }
}

function setupAccountVerification() {
    const accInput = document.getElementById("txAccountNo");
    const verifyBox = document.getElementById("clientVerificationBox");
    
    accInput.addEventListener("input", () => {
        const val = accInput.value.trim().toUpperCase();
        const acc = state.accounts.find(a => a.account_no.toUpperCase() === val);
        
        if (acc) {
            document.getElementById("verifyClientName").innerText = acc.customer_name;
            document.getElementById("verifyClientBalance").innerText = `NPR ${formatCurrency(acc.balance)}`;
            verifyBox.classList.remove("hidden");
        } else {
            verifyBox.classList.add("hidden");
        }
    });
}

function setupFdCalculations() {
    const principalInput = document.getElementById("fdPrincipal");
    const tenureInput = document.getElementById("fdTenure");
    const rateInput = document.getElementById("fdRate");
    
    const calculate = () => {
        const principal = parseFloat(principalInput.value) || 0;
        const tenure = parseInt(tenureInput.value) || 0;
        const rate = parseFloat(rateInput.value) || 0;
        
        if (principal > 0 && tenure > 0 && rate > 0) {
            const interest = principal * (rate / 100.0) * (tenure / 12.0);
            const maturity = principal + interest;
            
            const date = new Date();
            date.setDate(date.getDate() + (tenure * 30));
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            
            document.getElementById("calcInterest").innerText = `NPR ${formatCurrency(interest)}`;
            document.getElementById("calcMaturity").innerText = `NPR ${formatCurrency(maturity)}`;
            document.getElementById("calcMaturityDate").innerText = `${yyyy}-${mm}-${dd}`;
        } else {
            document.getElementById("calcInterest").innerText = "NPR 0.00";
            document.getElementById("calcMaturity").innerText = "NPR 0.00";
            document.getElementById("calcMaturityDate").innerText = "YYYY-MM-DD";
        }
    };
    
    principalInput.addEventListener("input", calculate);
    tenureInput.addEventListener("change", calculate);
    rateInput.addEventListener("input", calculate);
}

// --- EVENT HANDLERS ---
function setupEventListeners() {
    // 1. Auth Page Login Form
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const usernameInput = document.getElementById("loginUsername").value.trim();
        const passwordInput = document.getElementById("loginPassword").value.trim();
        
        if (isBackendMode) {
            try {
                const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: usernameInput, password: passwordInput })
                });
                
                if (res.ok) {
                    const data = await res.json();
                    handleDemoLogin(data.user);
                } else {
                    const err = await res.json();
                    showToast(err.message || "Login failed", "error");
                }
            } catch (err) {
                showToast("Connection to Server Interrupted", "error");
            }
        } else {
            const user = state.users.find(u => u.username === usernameInput && u.password === passwordInput && u.status === 'Active');
            if (user) {
                handleDemoLogin(user);
            } else {
                showToast("Invalid credentials or user deactivated", "error");
            }
        }
    });

    // 2. Demo Supervisor Switcher
    document.getElementById("selectSupervisorDemo").addEventListener("click", () => {
        const sup = state.users.find(u => u.role === "Supervisor");
        if (sup) {
            handleDemoLogin(sup);
        }
    });

    // 3. Logout Button
    document.getElementById("logoutBtn").addEventListener("click", () => {
        if (state.currentUser.role === 'Employee' && state.activeTimer.isRunning) {
            const verify = confirm("You have an active timer running! Logging out will pause your stopwatch session. Proceed?");
            if (!verify) return;
            pauseTaskTimer(state.activeTimer.taskId);
        }
        
        sessionStorage.removeItem("sb_logged_user");
        state.currentUser = null;
        showScreen("loginScreen");
        renderDemoLoginGrid();
        showToast("Logged out successfully.", "success");
    });

    // 3a. Switch to Registration Screen
    document.getElementById("switchToRegisterBtn").addEventListener("click", () => {
        showScreen("registrationScreen");
    });

    // 3b. Switch Back to Login Screen
    document.getElementById("switchToLoginBtn").addEventListener("click", () => {
        showScreen("loginScreen");
    });

    // 3c. Registration Form Submission
    document.getElementById("registrationForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const fullName = document.getElementById("regFullName").value.trim();
        const role = document.getElementById("regRole").value;
        const department = document.getElementById("regDepartment").value;
        const email = document.getElementById("regEmail").value.trim();
        const username = document.getElementById("regUsername").value.trim();
        const password = document.getElementById("regPassword").value;
        const confirmPassword = document.getElementById("regConfirmPassword").value;

        // Validation
        if (!fullName || !role || !department || !email || !username || !password) {
            showToast("Please fill all required fields.", "error");
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showToast("Please enter a valid email address.", "error");
            return;
        }

        if (password.length < 6) {
            showToast("Password must be at least 6 characters long.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showToast("Passwords do not match.", "error");
            return;
        }

        const payload = {
            name: fullName,
            username: username,
            password: password,
            email: email,
            role: role,
            department: department
        };

        if (isBackendMode) {
            try {
                const res = await fetch("/api/users", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                if (res.ok) {
                    const data = await res.json();
                    showToast("Account created successfully! Please login with your credentials.", "success");
                    document.getElementById("registrationForm").reset();
                    // Clear login form and switch to login screen
                    document.getElementById("loginForm").reset();
                    showScreen("loginScreen");
                } else {
                    const err = await res.json();
                    showToast(err.message || "Registration failed. Please try again.", "error");
                }
            } catch (err) {
                showToast("Connection to Server Interrupted", "error");
            }
        } else {
            // Offline mode: Check if username already exists
            const exists = state.users.some(u => u.username === username);
            if (exists) {
                showToast("Username already exists. Please choose a different one.", "error");
                return;
            }

            // Create new user
            const prefix = role === "Supervisor" ? "STF" : "EMP";
            const user_id = `${prefix}${Math.floor(Math.random() * 900) + 100}`;
            const initials = fullName.split(" ").map(n => n[0].toUpperCase()).join("").substring(0, 2);

            const newUser = {
                id: user_id,
                username: username,
                password: password,
                name: fullName,
                role: role,
                department: department,
                email: email,
                avatar: initials,
                status: 'Active',
                work_status: 'Idle',
                current_task_id: null
            };

            state.users.push(newUser);
            saveLocalState();
            showToast("Account created successfully! Please login with your credentials.", "success");
            document.getElementById("registrationForm").reset();
            document.getElementById("loginForm").reset();
            showScreen("loginScreen");
            renderDemoLoginGrid();
        }
    });

    // 4. Dark Theme Toggle
    document.getElementById("themeToggle").addEventListener("click", () => {
        const body = document.body;
        const icon = document.getElementById("themeIcon");
        
        if (body.classList.contains("light-theme")) {
            body.classList.remove("light-theme");
            icon.setAttribute("data-lucide", "sun");
        } else {
            body.classList.add("light-theme");
            icon.setAttribute("data-lucide", "moon");
        }
        lucide.createIcons();
        
        if (state.currentUser && state.currentUser.role === 'Supervisor') {
            renderSupervisorCharts();
        }
    });

    // 5. Supervisor Panel - Delegate Task Form
    document.getElementById("assignTaskForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            title: document.getElementById("taskTitle").value.trim(),
            assignee_id: document.getElementById("taskAssignee").value,
            category: document.getElementById("taskCategory").value,
            priority: document.getElementById("taskPriority").value,
            due_date: document.getElementById("taskDeadline").value,
            description: document.getElementById("taskDescription").value.trim()
        };
        
        if (isBackendMode) {
            await fetch("/api/tasks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            await syncStateFromBackend();
        } else {
            const task_id = `TSK-${Math.floor(Math.random() * 900) + 100}`;
            const date_created = getTodayDateString();
            const taskObj = {
                id: task_id,
                title: payload.title,
                description: payload.description,
                assignee_id: payload.assignee_id,
                category: payload.category,
                priority: payload.priority,
                due_date: payload.due_date,
                status: 'Pending',
                time_spent: 0,
                date_created: date_created,
                completed_date: null,
                work_notes: null
            };
            state.tasks.push(taskObj);
            saveLocalState();
        }
        
        showToast("Task assigned & dispatched to employee.", "success");
        document.getElementById("assignTaskForm").reset();
        initSupervisorDashboard();
    });

    // 6. Supervisor Panel - Register User Account Form
    document.getElementById("createUserForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            name: document.getElementById("staffName").value.trim(),
            username: document.getElementById("staffUsername").value.trim(),
            password: document.getElementById("staffPassword").value.trim(),
            role: document.getElementById("staffRole").value,
            department: document.getElementById("staffDept").value
        };
        
        if (isBackendMode) {
            const res = await fetch("/api/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                await syncStateFromBackend();
                showToast("Staff user account created successfully.", "success");
                document.getElementById("createUserForm").reset();
                initSupervisorDashboard();
            } else {
                const err = await res.json();
                showToast(err.message || "Failed to create user.", "error");
            }
        } else {
            const exists = state.users.some(u => u.username === payload.username);
            if (exists) {
                showToast("Username already exists.", "error");
                return;
            }
            
            const prefix = payload.role === "Supervisor" ? "STF" : "EMP";
            const user_id = `${prefix}${Math.floor(Math.random() * 900) + 100}`;
            const initials = payload.name.split(" ").map(n => n[0].toUpperCase()).join("").substring(0, 2);
            
            const newUser = {
                id: user_id,
                username: payload.username,
                password: payload.password,
                name: payload.name,
                role: payload.role,
                department: payload.department,
                avatar: initials,
                status: 'Active',
                work_status: 'Idle',
                current_task_id: null
            };
            
            state.users.push(newUser);
            saveLocalState();
            showToast("Staff user account created successfully.", "success");
            document.getElementById("createUserForm").reset();
            initSupervisorDashboard();
        }
    });

    // Add Admin Input Fields Function
    function addAdminInputField(index = null) {
        const container = document.getElementById("adminsContainer");
        const fieldId = index !== null ? index : Date.now();
        
        const adminDiv = document.createElement("div");
        adminDiv.id = `admin-${fieldId}`;
        adminDiv.style.backgroundColor = "rgba(255,255,255,0.03)";
        adminDiv.style.padding = "15px";
        adminDiv.style.borderRadius = "8px";
        adminDiv.style.marginBottom = "15px";
        adminDiv.style.border = "1px solid rgba(255,255,255,0.1)";
        
        adminDiv.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h4 style="margin: 0; font-size: 14px; color: #ccc;">Admin #${container.children.length + 1}</h4>
                <button type="button" class="removeAdminBtn" data-id="${fieldId}" style="background: rgba(239,68,68,0.2); border: none; color: #ef4444; padding: 4px 10px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                    ✕ Remove
                </button>
            </div>
            <div class="form-row">
                <div class="form-group col-6">
                    <label class="form-label">Full Name</label>
                    <input type="text" class="form-control admin-name" placeholder="e.g., John Doe" required>
                </div>
                <div class="form-group col-6">
                    <label class="form-label">Username</label>
                    <input type="text" class="form-control admin-username" placeholder="e.g., john.doe" required>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group col-6">
                    <label class="form-label">Password</label>
                    <input type="password" class="form-control admin-password" placeholder="password123" required>
                </div>
                <div class="form-group col-6">
                    <label class="form-label">Department</label>
                    <select class="form-control admin-department" required>
                        <option value="">Select Department</option>
                        <option value="Administration">Administration</option>
                        <option value="Branch Management">Branch Management</option>
                        <option value="Loan Processing">Loan Processing</option>
                        <option value="Customer Support">Customer Support</option>
                        <option value="Risk & Compliance">Risk & Compliance</option>
                        <option value="IT Operations">IT Operations</option>
                    </select>
                </div>
            </div>
        `;
        
        container.appendChild(adminDiv);
        
        // Add remove button listener
        adminDiv.querySelector(".removeAdminBtn").addEventListener("click", (e) => {
            e.preventDefault();
            adminDiv.remove();
        });
    }
    
    // Initialize with one empty admin field
    if (document.getElementById("adminsContainer")) {
        addAdminInputField();
    }
    
    // Add Admin Button Handler
    if (document.getElementById("addAdminBtn")) {
        document.getElementById("addAdminBtn").addEventListener("click", (e) => {
            e.preventDefault();
            addAdminInputField();
        });
    }

    // Bulk Admin Creation Form Handler
    document.getElementById("bulkCreateAdminsForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const container = document.getElementById("adminsContainer");
        const adminDivs = container.querySelectorAll("[id^='admin-']");
        
        if (adminDivs.length === 0) {
            showToast("Please add at least one admin.", "warning");
            return;
        }
        
        const adminsData = [];
        adminDivs.forEach(adminDiv => {
            const name = adminDiv.querySelector(".admin-name").value.trim();
            const username = adminDiv.querySelector(".admin-username").value.trim();
            const password = adminDiv.querySelector(".admin-password").value.trim();
            const department = adminDiv.querySelector(".admin-department").value.trim();
            
            if (name && username && password && department) {
                adminsData.push({ name, username, password, department });
            }
        });
        
        if (adminsData.length === 0) {
            showToast("Please fill in all required fields for at least one admin.", "warning");
            return;
        }
        
        let createdCount = 0;
        let failedCount = 0;
        const statusMsg = document.getElementById("bulkAdminsStatusMessage");
        statusMsg.style.display = "block";
        statusMsg.innerHTML = `⏳ Creating ${adminsData.length} admin account(s)...`;
        statusMsg.style.backgroundColor = "rgba(66, 135, 245, 0.2)";
        statusMsg.style.color = "#4287f5";
        
        for (const admin of adminsData) {
            const payload = {
                name: admin.name,
                username: admin.username,
                password: admin.password,
                role: "Supervisor",
                department: admin.department,
                email: `${admin.username}@shinebank.npl`
            };
            
            if (isBackendMode) {
                try {
                    const res = await fetch("/api/users", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    if (res.ok) {
                        createdCount++;
                    } else {
                        failedCount++;
                    }
                } catch (err) {
                    failedCount++;
                }
            } else {
                const exists = state.users.some(u => u.username === payload.username);
                if (!exists) {
                    const prefix = "STF";
                    const user_id = `${prefix}${Math.floor(Math.random() * 900) + 100}`;
                    const initials = payload.name.split(" ").map(n => n[0].toUpperCase()).join("").substring(0, 2);
                    
                    const newUser = {
                        id: user_id,
                        username: payload.username,
                        password: payload.password,
                        name: payload.name,
                        role: "Supervisor",
                        department: payload.department,
                        email: payload.email,
                        avatar: initials,
                        status: 'Active',
                        work_status: 'Idle',
                        current_task_id: null
                    };
                    
                    state.users.push(newUser);
                    createdCount++;
                } else {
                    failedCount++;
                }
            }
        }
        
        if (isBackendMode) {
            await syncStateFromBackend();
        } else {
            saveLocalState();
        }
        
        initSupervisorDashboard();
        
        // Clear all admin fields
        document.getElementById("adminsContainer").innerHTML = "";
        addAdminInputField();
        document.getElementById("bulkCreateAdminsForm").reset();
        
        // Show final status
        statusMsg.innerHTML = `✅ Successfully created ${createdCount} admin(s)`;
        if (failedCount > 0) {
            statusMsg.innerHTML += ` | ⚠ ${failedCount} failed`;
        }
        statusMsg.style.backgroundColor = createdCount > 0 ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)";
        statusMsg.style.color = createdCount > 0 ? "#22c55e" : "#ef4444";
        
        showToast(`✅ Created ${createdCount} admin account(s)!`, "success");
    });

    // Email Recipients Selection Change Handler
    document.getElementById("emailRecipients").addEventListener("change", (e) => {
        const staffMembersSelect = document.getElementById("staffMembersSelect");
        if (e.target.value === "select") {
            staffMembersSelect.style.display = "block";
            populateStaffCheckboxes();
        } else {
            staffMembersSelect.style.display = "none";
        }
    });

    // Function to populate staff checkboxes
    function populateStaffCheckboxes() {
        const checkboxContainer = document.getElementById("staffCheckboxes");
        checkboxContainer.innerHTML = "";
        
        state.users.forEach(user => {
            if (user.status === "Active" && user.email) {
                const checkbox = document.createElement("div");
                checkbox.style.marginBottom = "8px";
                checkbox.style.display = "flex";
                checkbox.style.alignItems = "center";
                checkbox.innerHTML = `
                    <input type="checkbox" value="${user.id}" class="staff-checkbox" style="margin-right: 10px;">
                    <label style="margin: 0; cursor: pointer;">
                        <strong>${user.name}</strong> (${user.department})
                    </label>
                `;
                checkboxContainer.appendChild(checkbox);
            }
        });
    }

    // Email Form Submission
    document.getElementById("emailStaffForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const recipientType = document.getElementById("emailRecipients").value;
        let recipientIds = [];
        
        if (recipientType === "all") {
            recipientIds = "all";
        } else {
            const checkboxes = document.querySelectorAll(".staff-checkbox:checked");
            if (checkboxes.length === 0) {
                showToast("Please select at least one staff member.", "warning");
                return;
            }
            recipientIds = Array.from(checkboxes).map(cb => cb.value);
        }
        
        const emailPayload = {
            recipient_ids: recipientIds,
            subject: document.getElementById("emailSubject").value.trim(),
            body: document.getElementById("emailBody").value.trim()
        };
        
        if (!emailPayload.subject || !emailPayload.body) {
            showToast("Subject and email content are required.", "warning");
            return;
        }
        
        try {
            const res = await fetch("/api/users/send-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(emailPayload)
            });
            
            if (res.ok) {
                const result = await res.json();
                showToast(`✓ Email sent to ${result.sent_count} staff member(s).`, "success");
                document.getElementById("emailStaffForm").reset();
                document.getElementById("staffMembersSelect").style.display = "none";
                
                if (result.failed_count > 0) {
                    showToast(`⚠ Failed to send to ${result.failed_count} recipient(s).`, "warning");
                }
            } else {
                const err = await res.json();
                showToast(err.message || "Failed to send email.", "error");
            }
        } catch (error) {
            console.error("Email send error:", error);
            showToast("Error sending email. Check console.", "error");
        }
    });

    // 7. Work Log Modal Cancellation
    document.getElementById("closeModalBtn").addEventListener("click", () => {
        document.getElementById("workLogModal").classList.add("hidden");
    });
    document.getElementById("cancelModalBtn").addEventListener("click", () => {
        document.getElementById("workLogModal").classList.add("hidden");
    });

    // 8. Submit Work Log Form
    document.getElementById("submitLogForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const taskId = document.getElementById("submitLogForm").dataset.taskId;
        const duration = parseInt(document.getElementById("submitLogForm").dataset.duration);
        const notes = document.getElementById("workNotes").value.trim();
        const empId = state.currentUser.id;
        
        if (isBackendMode) {
            await fetch("/api/worklogs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ employee_id: empId, task_id: taskId, notes: notes })
            });
            await syncStateFromBackend();
        } else {
            const logId = `LOG-${Math.floor(Math.random() * 900) + 100}`;
            const logDate = getTodayDateString();
            const task = state.tasks.find(t => t.id === taskId);
            
            const newLog = {
                id: logId,
                task_id: taskId,
                task_title: task ? task.title : "Operations Work Session",
                employee_id: empId,
                employee_name: state.currentUser.name,
                category: task ? task.category : "Operations",
                log_date: logDate,
                duration: duration,
                notes: notes
            };
            
            state.workLogs.push(newLog);
            
            if (task) {
                task.status = 'Completed';
                task.time_spent = duration;
                task.completed_date = logDate;
                task.work_notes = notes;
            }
            
            state.activeTimer = {
                taskId: null,
                startTime: null,
                accumulatedSeconds: 0,
                isRunning: false
            };
            
            const user = state.users.find(u => u.id === empId);
            if (user) {
                user.work_status = 'Idle';
                user.current_task_id = null;
            }
            
            saveLocalState();
        }
        
        document.getElementById("workLogModal").classList.add("hidden");
        document.getElementById("submitLogForm").reset();
        showToast("Work log submitted and task completed successfully.", "success");
        initEmployeeDashboard();
    });

    // 9. Stop stopwatch timer
    document.getElementById("stopTimerBtn").addEventListener("click", () => {
        if (state.activeTimer.taskId) {
            openWorkLogModal(state.activeTimer.taskId);
        }
    });

    // 10. Manual Log Form Submission
    document.getElementById("manualLogForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const empId = state.currentUser.id;
        const payload = {
            employee_id: empId,
            task_title: document.getElementById("manualTaskName").value.trim(),
            category: document.getElementById("manualCategory").value,
            hours: document.getElementById("manualHours").value,
            notes: document.getElementById("manualNotes").value.trim()
        };
        
        if (isBackendMode) {
            await fetch("/api/worklogs/manual", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            await syncStateFromBackend();
        } else {
            const logId = `LOG-M${Math.floor(Math.random() * 900) + 100}`;
            const mockTaskId = `TSK-M${Math.floor(Math.random() * 900) + 100}`;
            const logDate = getTodayDateString();
            const duration = Math.floor(parseFloat(payload.hours) * 3600);
            
            const mockTask = {
                id: mockTaskId,
                title: payload.task_title,
                description: 'Manually logged work session',
                assignee_id: empId,
                category: payload.category,
                priority: 'Medium',
                due_date: logDate,
                status: 'Completed',
                time_spent: duration,
                date_created: logDate,
                completed_date: logDate,
                work_notes: payload.notes
            };
            state.tasks.push(mockTask);
            
            const newLog = {
                id: logId,
                task_id: mockTaskId,
                task_title: payload.task_title,
                employee_id: empId,
                employee_name: state.currentUser.name,
                category: payload.category,
                log_date: logDate,
                duration: duration,
                notes: payload.notes
            };
            state.workLogs.push(newLog);
            saveLocalState();
        }
        
        document.getElementById("manualLogForm").reset();
        showToast("Manual log entry archived successfully.", "success");
        initEmployeeDashboard();
    });

    // 11. Task filter tabs
    const filterBtns = document.querySelectorAll("#taskFilters .tab-btn");
    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeTaskFilter = btn.dataset.filter;
            renderEmployeeTasks();
        });
    });

    // 12. CBS - Customer KYC Registration
    document.getElementById("kycRegisterForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            fullname: document.getElementById("kycName").value.trim(),
            citizenship_no: document.getElementById("kycDoc").value.trim(),
            dob: document.getElementById("kycDob").value,
            email: document.getElementById("kycEmail").value.trim(),
            phone: document.getElementById("kycPhone").value.trim()
        };
        
        if (isBackendMode) {
            const res = await fetch("/api/customers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                await syncStateFromBackend();
                showToast("KYC registration submitted. Awaiting Supervisor verification.", "success");
                document.getElementById("kycRegisterForm").reset();
                await logAutoCbsWork("Customer KYC Registration Processed", "Branch Operations", `Filed KYC application for customer ${payload.fullname} (Citizenship ID: ${payload.citizenship_no}).`);
            } else {
                const err = await res.json();
                showToast(err.message || "Failed to submit KYC.", "error");
            }
        } else {
            const exists = state.customers.some(c => c.citizenship_no === payload.citizenship_no);
            if (exists) {
                showToast("Citizenship number already registered.", "error");
                return;
            }
            
            const kyc_id = `KYC-${Math.floor(Math.random() * 9000) + 1000}`;
            const date = getTodayDateString();
            const newCust = {
                id: kyc_id,
                fullname: payload.fullname,
                citizenship_no: payload.citizenship_no,
                dob: payload.dob,
                email: payload.email,
                phone: payload.phone,
                kyc_status: 'Pending',
                date_created: date
            };
            state.customers.push(newCust);
            saveLocalState();
            
            showToast("KYC registration submitted. Awaiting Supervisor verification.", "success");
            document.getElementById("kycRegisterForm").reset();
            await logAutoCbsWork("Customer KYC Registration Processed", "Branch Operations", `Filed KYC application for customer ${payload.fullname} (Citizenship ID: ${payload.citizenship_no}).`);
        }
    });

    // 13. CBS - Account Opening
    document.getElementById("accountOpenForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            customer_id: document.getElementById("openAccountKycId").value,
            account_type: document.getElementById("openAccountType").value
        };
        
        if (!payload.customer_id) {
            showToast("Please select a verified customer profile.", "error");
            return;
        }
        
        if (isBackendMode) {
            const res = await fetch("/api/accounts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const data = await res.json();
                await syncStateFromBackend();
                showToast(`Bank account opened successfully. Account Number: ${data.account_no}`, "success");
                populateApprovedKycDropdown();
                
                const customerObj = state.customers.find(c => c.id === payload.customer_id);
                const custName = customerObj ? customerObj.fullname : "Valued Client";
                await logAutoCbsWork(`Opened New Bank Account (${payload.account_type})`, "Branch Operations", `Successfully initialized and opened account ${data.account_no} for client ${custName}.`);
            } else {
                const err = await res.json();
                showToast(err.message || "Failed to open account.", "error");
            }
        } else {
            const customerObj = state.customers.find(c => c.id === payload.customer_id);
            if (!customerObj || customerObj.kyc_status !== 'Approved') {
                showToast("Account opening blocked. KYC is not approved.", "error");
                return;
            }
            
            const accNo = `${payload.account_type === 'Savings' ? 'SB' : 'CA'}-${Math.floor(Math.random() * 900000) + 100000}`;
            const date = getTodayDateString();
            const newAcc = {
                account_no: accNo,
                customer_id: payload.customer_id,
                customer_name: customerObj.fullname,
                account_type: payload.account_type,
                balance: 0.0,
                status: 'Active',
                date_opened: date,
                kyc_status: 'Approved'
            };
            state.accounts.push(newAcc);
            saveLocalState();
            
            showToast(`Bank account opened successfully. Account Number: ${accNo}`, "success");
            populateApprovedKycDropdown();
            await logAutoCbsWork(`Opened New Bank Account (${payload.account_type})`, "Branch Operations", `Successfully initialized and opened account ${accNo} for client ${customerObj.fullname}.`);
        }
    });

    // 14. CBS - Teller Cash Counter (Deposit / Withdrawal)
    document.getElementById("transactionForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            account_no: document.getElementById("txAccountNo").value.trim().toUpperCase(),
            transaction_type: document.getElementById("txType").value,
            amount: parseFloat(document.getElementById("txAmount").value) || 0,
            processed_by: state.currentUser.id
        };
        
        if (payload.amount <= 0) {
            showToast("Amount must be greater than zero.", "error");
            return;
        }
        
        if (isBackendMode) {
            const res = await fetch("/api/transactions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const data = await res.json();
                await syncStateFromBackend();
                showToast(`Transaction successful!`, "success");
                document.getElementById("transactionForm").reset();
                document.getElementById("clientVerificationBox").classList.add("hidden");
                
                openPrintReceiptModal(data.receipt);
                await logAutoCbsWork(`Processed Cash Counter ${payload.transaction_type}`, "Branch Operations", `Authorized and processed cash counter transaction (${payload.transaction_type}) of NPR ${formatCurrency(payload.amount)} for account ${payload.account_no}.`);
            } else {
                const err = await res.json();
                showToast(err.message || "Transaction failed.", "error");
            }
        } else {
            const accIndex = state.accounts.findIndex(a => a.account_no.toUpperCase() === payload.account_no);
            if (accIndex === -1 || state.accounts[accIndex].status !== 'Active') {
                showToast("Active account number not found.", "error");
                return;
            }
            
            const account = state.accounts[accIndex];
            if (payload.transaction_type === "Withdrawal" && account.balance < payload.amount) {
                showToast("Insufficient balance to execute withdrawal.", "error");
                return;
            }
            
            const newBal = payload.transaction_type === "Withdrawal" ? account.balance - payload.amount : account.balance + payload.amount;
            account.balance = newBal;
            
            const txId = `TX-${Math.floor(Math.random() * 900000) + 100000}`;
            const timestamp = getTimestampString();
            
            const txObj = {
                id: txId,
                account_no: payload.account_no,
                transaction_type: payload.transaction_type,
                amount: payload.amount,
                running_balance: newBal,
                processed_by: payload.processed_by,
                teller_name: state.currentUser.name,
                timestamp: timestamp
            };
            
            state.transactions.push(txObj);
            saveLocalState();
            
            showToast(`Transaction successful!`, "success");
            document.getElementById("transactionForm").reset();
            document.getElementById("clientVerificationBox").classList.add("hidden");
            
            openPrintReceiptModal({
                transaction_id: txId,
                account_no: payload.account_no,
                customer_name: account.customer_name,
                transaction_type: payload.transaction_type,
                amount: payload.amount,
                running_balance: newBal,
                timestamp: timestamp
            });
            
            await logAutoCbsWork(`Processed Cash Counter ${payload.transaction_type}`, "Branch Operations", `Authorized and processed cash counter transaction (${payload.transaction_type}) of NPR ${formatCurrency(payload.amount)} for account ${payload.account_no}.`);
        }
    });

    // 15. CBS - Create Term Fixed Deposit
    document.getElementById("fdForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            account_no: document.getElementById("fdAccountNo").value.trim().toUpperCase(),
            principal_amount: parseFloat(document.getElementById("fdPrincipal").value) || 0,
            tenure_months: parseInt(document.getElementById("fdTenure").value),
            interest_rate: parseFloat(document.getElementById("fdRate").value) || 0,
            processed_by: state.currentUser.id
        };
        
        if (payload.principal_amount < 5000) {
            showToast("Minimum Fixed Deposit principal is NPR 5,000.", "error");
            return;
        }
        
        if (isBackendMode) {
            const res = await fetch("/api/fd", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const data = await res.json();
                await syncStateFromBackend();
                showToast(`Fixed Deposit opened successfully! Certificate No: ${data.fd_no}`, "success");
                document.getElementById("fdForm").reset();
                document.getElementById("calcInterest").innerText = "NPR 0.00";
                document.getElementById("calcMaturity").innerText = "NPR 0.00";
                document.getElementById("calcMaturityDate").innerText = "YYYY-MM-DD";
                
                const accountObj = state.accounts.find(a => a.account_no === payload.account_no);
                const custName = accountObj ? accountObj.customer_name : "Valued Client";
                await logAutoCbsWork("Opened Fixed Deposit Certificate", "Branch Operations", `Created fixed deposit certificate ${data.fd_no} for client ${custName} with principal NPR ${formatCurrency(payload.principal_amount)} at ${payload.interest_rate}% P.A. for ${payload.tenure_months} months.`);
            } else {
                const err = await res.json();
                showToast(err.message || "Failed to create Fixed Deposit.", "error");
            }
        } else {
            const accIndex = state.accounts.findIndex(a => a.account_no.toUpperCase() === payload.account_no);
            if (accIndex === -1 || state.accounts[accIndex].status !== 'Active') {
                showToast("Source savings account not active.", "error");
                return;
            }
            
            const account = state.accounts[accIndex];
            if (account.balance < payload.principal_amount) {
                showToast("Insufficient balance in source savings account.", "error");
                return;
            }
            
            const newSourceBalance = account.balance - payload.principal_amount;
            account.balance = newSourceBalance;
            
            const interest = payload.principal_amount * (payload.interest_rate / 100.0) * (payload.tenure_months / 12.0);
            const maturityAmount = payload.principal_amount + interest;
            
            const today = new Date();
            today.setDate(today.getDate() + (payload.tenure_months * 30));
            const maturityDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            
            const fdNo = `FD-${Math.floor(Math.random() * 900000) + 100000}`;
            const timestamp = getTimestampString();
            
            const txId = `TX-${Math.floor(Math.random() * 900000) + 100000}`;
            state.transactions.push({
                id: txId,
                account_no: payload.account_no,
                transaction_type: 'Withdrawal',
                amount: payload.principal_amount,
                running_balance: newSourceBalance,
                processed_by: payload.processed_by,
                teller_name: state.currentUser.name,
                timestamp: timestamp
            });
            
            const fdObj = {
                fd_no: fdNo,
                account_no: payload.account_no,
                customer_name: account.customer_name,
                principal_amount: payload.principal_amount,
                tenure_months: payload.tenure_months,
                interest_rate: payload.interest_rate,
                maturity_amount: maturityAmount,
                maturity_date: maturityDate,
                status: 'Active',
                date_created: getTodayDateString()
            };
            state.fixedDeposits.push(fdObj);
            saveLocalState();
            
            showToast(`Fixed Deposit opened successfully! Certificate No: ${fdNo}`, "success");
            document.getElementById("fdForm").reset();
            document.getElementById("calcInterest").innerText = "NPR 0.00";
            document.getElementById("calcMaturity").innerText = "NPR 0.00";
            document.getElementById("calcMaturityDate").innerText = "YYYY-MM-DD";
            
            await logAutoCbsWork("Opened Fixed Deposit Certificate", "Branch Operations", `Created fixed deposit certificate ${fdNo} for client ${account.customer_name} with principal NPR ${formatCurrency(payload.principal_amount)} at ${payload.interest_rate}% P.A. for ${payload.tenure_months} months.`);
        }
    });

    // 16. Receipt Close
    document.getElementById("closeReceiptBtn").addEventListener("click", () => {
        document.getElementById("receiptModal").classList.add("hidden");
    });

    // 17. Master Logs Export
    document.getElementById("exportLogsBtn").addEventListener("click", () => {
        exportLogsToCSV();
    });

    // 18. PDF Exports
    const downloadStatementBtn = document.getElementById("downloadStatementPdf");
    if (downloadStatementBtn) {
        downloadStatementBtn.addEventListener("click", async () => {
            const accountNo = downloadStatementBtn.getAttribute('data-account-no');
            if (accountNo && isBackendMode) {
                try {
                    window.location.href = `/api/accounts/${accountNo}/statement/pdf`;
                } catch (err) {
                    showToast("Failed to download PDF", "error");
                }
            }
        });
    }

    const downloadReceiptBtn = document.getElementById("downloadReceiptPdf");
    if (downloadReceiptBtn) {
        downloadReceiptBtn.addEventListener("click", async () => {
            const txId = downloadReceiptBtn.getAttribute('data-transaction-id');
            if (txId && isBackendMode) {
                try {
                    window.location.href = `/api/transactions/${txId}/receipt/pdf`;
                } catch (err) {
                    showToast("Failed to download PDF", "error");
                }
            }
        });
    }

    setupCbsNavigation();
    setupAccountVerification();
    setupFdCalculations();
    setupNoticeBoard();
    setupLoanManagement();
    setupTransfers();
    setupStatementGenerator();
    setupLocalization();
    setupReports();
}

// --- AUTOMATIC TELLER WORK HOUR LOGGING FOR CBS ACTIONS ---
async function logAutoCbsWork(taskTitle, category, notes) {
    const empId = state.currentUser.id;
    const payload = {
        employee_id: empId,
        task_title: taskTitle,
        category: category,
        hours: 0.2, // 12 minutes
        notes: notes
    };
    
    if (isBackendMode) {
        await fetch("/api/worklogs/manual", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        await syncStateFromBackend();
    } else {
        const logId = `LOG-A${Math.floor(Math.random() * 900) + 100}`;
        const mockTaskId = `TSK-A${Math.floor(Math.random() * 900) + 100}`;
        const logDate = getTodayDateString();
        const duration = 720; // 12 mins
        
        state.tasks.push({
            id: mockTaskId,
            title: payload.task_title,
            description: 'Automated logging of Core Banking System event',
            assignee_id: empId,
            category: payload.category,
            priority: 'Low',
            due_date: logDate,
            status: 'Completed',
            time_spent: duration,
            date_created: logDate,
            completed_date: logDate,
            work_notes: payload.notes
        });
        
        state.workLogs.push({
            id: logId,
            task_id: mockTaskId,
            task_title: payload.task_title,
            employee_id: empId,
            employee_name: state.currentUser.name,
            category: payload.category,
            log_date: logDate,
            duration: duration,
            notes: payload.notes
        });
        saveLocalState();
    }
    
    showToast(`Time logged for CBS Operation: 12 minutes.`, "info");
    updateEmployeeMetrics();
    renderEmployeeHistoryTable();
}

// --- SUPERVISOR ACTIONS ---
async function forcePauseTimer(empId) {
    const verify = confirm("Are you sure you want to force pause this employee's stopwatch timer?");
    if (!verify) return;
    
    if (isBackendMode) {
        await fetch("/api/timer/pause", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ employee_id: empId })
        });
        await syncStateFromBackend();
    } else {
        const empUser = state.users.find(u => u.id === empId);
        if (empUser && empUser.work_status === 'Working') {
            empUser.work_status = 'Idle';
            empUser.current_task_id = null;
        }
        state.activeTimer = { taskId: null, startTime: null, accumulatedSeconds: 0, isRunning: false };
        saveLocalState();
    }
    
    showToast("Employee timer paused.", "warning");
    initSupervisorDashboard();
}

async function updateKycStatus(kycId, newStatus) {
    const msg = `Are you sure you want to ${newStatus === 'Approved' ? 'approve' : 'reject'} customer profile ${kycId}?`;
    const verify = confirm(msg);
    if (!verify) return;
    
    if (isBackendMode) {
        await fetch(`/api/customers/${kycId}/kyc`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus })
        });
        await syncStateFromBackend();
    } else {
        const index = state.customers.findIndex(c => c.id === kycId);
        if (index !== -1) {
            state.customers[index].kyc_status = newStatus;
            saveLocalState();
        }
    }
    
    showToast(`KYC status updated: ${newStatus}`, "success");
    initSupervisorDashboard();
}

async function deleteWorklog(logId) {
    const verify = confirm("Are you sure you want to delete this work session log? This cannot be undone.");
    if (!verify) return;
    
    if (isBackendMode) {
        await fetch(`/api/worklogs/${logId}`, {
            method: "DELETE"
        });
        await syncStateFromBackend();
    } else {
        state.workLogs = state.workLogs.filter(wl => wl.id !== logId);
        saveLocalState();
    }
    
    showToast("Work log deleted.", "error");
    initSupervisorDashboard();
}

// --- PRINT RECEIPT SLIP POPUP ---
function openPrintReceiptModal(receipt) {
    document.getElementById("recTxId").innerText = receipt.transaction_id;
    document.getElementById("recTimestamp").innerText = receipt.timestamp;
    document.getElementById("recAccountNo").innerText = receipt.account_no;
    document.getElementById("recName").innerText = receipt.customer_name;
    document.getElementById("recType").innerText = receipt.transaction_type;
    document.getElementById("recAmount").innerText = `NPR ${formatCurrency(receipt.amount)}`;
    document.getElementById("recBalance").innerText = `NPR ${formatCurrency(receipt.running_balance)}`;
    document.getElementById("recTellerSig").innerText = state.currentUser.name;
    
    // Store transaction ID for PDF export
    const pdfBtn = document.getElementById("downloadReceiptPdf");
    if (pdfBtn) {
        pdfBtn.setAttribute('data-transaction-id', receipt.transaction_id);
    }
    
    document.getElementById("receiptModal").classList.remove("hidden");
}

// --- CSV EXPORTER ---
function exportLogsToCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Employee,Category,Task Title,Work Completed Notes,Hours Logged\n";
    
    state.workLogs.forEach(log => {
        const hours = round(log.duration / 3600.0, 1);
        const row = `"${log.log_date}","${log.employee_name}","${log.category}","${log.task_title.replace(/"/g, '""')}","${log.notes.replace(/"/g, '""')}",${hours}`;
        csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `shine_bank_operations_report_${getTodayDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- UTILITY METHODS ---
function getTodayDateString() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function getTimestampString() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

function formatCurrency(val) {
    return parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function round(value, precision) {
    const multiplier = Math.pow(10, precision || 0);
    return Math.round(value * multiplier) / multiplier;
}

function formatDuration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) {
        return `${h}h ${m}m`;
    }
    return `${m} mins`;
}

function formatTimeClock(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let icon = "info";
    if (type === "success") icon = "check-circle";
    if (type === "warning") icon = "alert-triangle";
    if (type === "error") icon = "shield-alert";
    
    toast.innerHTML = `
        <i data-lucide="${icon}" style="min-width: 18px; height:18px;"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);
    lucide.createIcons();
    
    setTimeout(() => {
        toast.style.animation = "slideOutRight 0.3s ease forwards";
        toast.addEventListener("animationend", () => {
            toast.remove();
        });
    }, 4000);
}

// --- TRANSLATIONS FOR ENGLISH & NEPALI ---
const translations = {
    en: {
        appName: "SHINE BANK",
        appSubName: "Unified CBS & Operations Hub",
        cbsKycTab: "Customer KYC Form",
        cbsAccountOpenTab: "Open Account",
        cbsTransactionTab: "Deposit & Withdraw",
        cbsFdTab: "Term Fixed Deposit",
        cbsLoanTab: "Loan Application",
        cbsTransferTab: "Money Transfer",
        cbsStatementTab: "Account Statement",
        cbsAccountsListTab: "Customer Directory",
        teamAnnouncements: "Team Announcements",
        kycDesk: "Customer KYC Authorization Desk",
        loanDesk: "Loan Authorization Desk",
        masterLogs: "Master Operations Log",
        ledger: "Bank Transaction Ledger"
    },
    np: {
        appName: "शाइन बैंक",
        appSubName: "एकीकृत कोर बैंकिङ र सञ्चालन हब",
        cbsKycTab: "ग्राहक KYC फारम",
        cbsAccountOpenTab: "खाता खोल्नुहोस्",
        cbsTransactionTab: "निक्षेप तथा झिक्ने",
        cbsFdTab: "मुद्दती निक्षेप (FD)",
        cbsLoanTab: "ऋण आवेदन",
        cbsTransferTab: "रकम स्थानान्तरण",
        cbsStatementTab: "खाता विवरण",
        cbsAccountsListTab: "ग्राहक निर्देशिका",
        teamAnnouncements: "टोली घोषणाहरू",
        kycDesk: "ग्राहक KYC प्रमाणीकरण डेस्क",
        loanDesk: "ऋण प्रमाणीकरण डेस्क",
        masterLogs: "मास्टर सञ्चालन लग",
        ledger: "बैंक कारोबार बही (लेजर)"
    }
};

let currentLang = localStorage.getItem("sb_lang") || "en";

function setupLocalization() {
    const btn = document.getElementById("langToggle");
    if (btn) {
        btn.addEventListener("click", () => {
            currentLang = currentLang === "en" ? "np" : "en";
            localStorage.setItem("sb_lang", currentLang);
            translatePage();
            showToast(`Language switched to ${currentLang === 'en' ? 'English' : 'नेपाली'}`, "info");
        });
    }
    translatePage();
}

function translatePage() {
    const dict = translations[currentLang];
    if (!dict) return;

    const appNameEl = document.querySelector(".logo-text h1");
    if (appNameEl) appNameEl.innerText = dict.appName;

    const appSubEl = document.querySelector(".logo-text span");
    if (appSubEl) appSubEl.innerText = dict.appSubName;

    const navLinks = document.querySelectorAll(".teller-nav-links li");
    navLinks.forEach(link => {
        const target = link.dataset.target;
        if (dict[target]) {
            const icon = link.querySelector("i");
            link.innerHTML = "";
            if (icon) link.appendChild(icon);
            link.appendChild(document.createTextNode(" " + dict[target]));
        }
    });

    const noticesHeader = document.querySelector(".notice-board-card .section-header h3");
    if (noticesHeader) {
        const icon = noticesHeader.querySelector("i");
        noticesHeader.innerHTML = "";
        if (icon) noticesHeader.appendChild(icon);
        noticesHeader.appendChild(document.createTextNode(" " + dict.teamAnnouncements));
    }

    const kycDeskTitle = document.querySelector("#supervisorScreen h3 i[data-lucide='user-check']");
    if (kycDeskTitle && kycDeskTitle.parentElement) {
        const icon = kycDeskTitle.parentElement.querySelector("i");
        kycDeskTitle.parentElement.innerHTML = "";
        if (icon) kycDeskTitle.parentElement.appendChild(icon);
        kycDeskTitle.parentElement.appendChild(document.createTextNode(" " + dict.kycDesk));
    }

    const loanDeskTitle = document.querySelector("#supervisorScreen h3 i[data-lucide='landmark']");
    if (loanDeskTitle && loanDeskTitle.parentElement) {
        const icon = loanDeskTitle.parentElement.querySelector("i");
        loanDeskTitle.parentElement.innerHTML = "";
        if (icon) loanDeskTitle.parentElement.appendChild(icon);
        loanDeskTitle.parentElement.appendChild(document.createTextNode(" " + dict.loanDesk));
    }

    const masterLogsTitle = document.querySelector("#supervisorScreen h3 i[data-lucide='file-spreadsheet']");
    if (masterLogsTitle && masterLogsTitle.parentElement) {
        const icon = masterLogsTitle.parentElement.querySelector("i");
        masterLogsTitle.parentElement.innerHTML = "";
        if (icon) masterLogsTitle.parentElement.appendChild(icon);
        masterLogsTitle.parentElement.appendChild(document.createTextNode(" " + dict.masterLogs));
    }

    const ledgerTitle = document.querySelector("#supervisorScreen h3 i[data-lucide='database']");
    if (ledgerTitle && ledgerTitle.parentElement) {
        const icon = ledgerTitle.parentElement.querySelector("i");
        ledgerTitle.parentElement.innerHTML = "";
        if (icon) ledgerTitle.parentElement.appendChild(icon);
        ledgerTitle.parentElement.appendChild(document.createTextNode(" " + dict.ledger));
    }

    lucide.createIcons();
}

// --- NOTICE BOARD FUNCTIONALITY ---
function setupNoticeBoard() {
    const form = document.getElementById("publishNoticeForm");
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = document.getElementById("noticeTitle").value.trim();
            const content = document.getElementById("noticeContent").value.trim();
            const posted_by = state.currentUser.id;

            if (isBackendMode) {
                await fetch("/api/notices", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title, content, posted_by })
                });
                await syncStateFromBackend();
            } else {
                const noticeId = `NTC-${Math.floor(Math.random() * 900) + 100}`;
                state.notices.unshift({
                    id: noticeId,
                    title,
                    content,
                    date_posted: getTodayDateString(),
                    posted_by,
                    sender_name: state.currentUser.name
                });
                saveLocalState();
            }

            showToast("Announcement posted successfully.", "success");
            form.reset();
            renderNotices();
        });
    }
}

function renderNotices() {
    const empFeed = document.getElementById("employeeNoticesFeed");
    if (empFeed) {
        empFeed.innerHTML = "";
        if (!state.notices || state.notices.length === 0) {
            empFeed.innerHTML = `<div class="text-center" style="padding: 12px; color: var(--text-muted); font-size: 11px;">No announcements.</div>`;
        } else {
            state.notices.forEach(n => {
                const item = document.createElement("div");
                item.className = "notice-item";
                item.innerHTML = `
                    <div class="notice-header">
                        <span class="notice-title">${n.title}</span>
                        <span class="notice-date">${n.date_posted}</span>
                    </div>
                    <div class="notice-content">${n.content}</div>
                    <div class="notice-author">- ${n.sender_name || 'System'}</div>
                `;
                empFeed.appendChild(item);
            });
        }
    }

    const supFeed = document.getElementById("noticeListSupervisor");
    if (supFeed) {
        supFeed.innerHTML = "";
        if (!state.notices || state.notices.length === 0) {
            supFeed.innerHTML = `<div class="text-center" style="padding: 12px; color: var(--text-muted); font-size: 11px;">No notices published yet.</div>`;
        } else {
            state.notices.forEach(n => {
                const item = document.createElement("div");
                item.className = "notice-supervisor-item";
                item.innerHTML = `
                    <div class="notice-supervisor-content">
                        <div class="notice-supervisor-title">${n.title}</div>
                        <div style="font-size: 11px; color: var(--text-secondary); margin: 4px 0;">${n.content}</div>
                        <div class="notice-supervisor-meta">Posted: ${n.date_posted} by ${n.sender_name || 'System'}</div>
                    </div>
                    <button class="btn btn-danger btn-icon" style="width: 28px; height: 28px; padding: 0;" onclick="deleteNotice('${n.id}')">
                        <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i>
                    </button>
                `;
                supFeed.appendChild(item);
            });
            lucide.createIcons();
        }
    }
}

window.deleteNotice = async (noticeId) => {
    const verify = confirm("Are you sure you want to delete this notice?");
    if (!verify) return;

    if (isBackendMode) {
        await fetch(`/api/notices/${noticeId}`, { method: "DELETE" });
        await syncStateFromBackend();
    } else {
        state.notices = state.notices.filter(n => n.id !== noticeId);
        saveLocalState();
    }
    showToast("Notice deleted.", "error");
    renderNotices();
};

// --- LOAN MANAGEMENT FUNCTIONALITY ---
function setupLoanManagement() {
    const amountInput = document.getElementById("loanAmount");
    const rateInput = document.getElementById("loanRate");
    const tenureInput = document.getElementById("loanTenure");
    const emiDisplay = document.getElementById("loanEmiDisplay");

    const updateEmi = () => {
        const principal = parseFloat(amountInput.value) || 0;
        const annualRate = parseFloat(rateInput.value) || 0;
        const tenure = parseInt(tenureInput.value) || 0;

        if (principal > 0 && annualRate > 0 && tenure > 0) {
            const monthlyRate = annualRate / 100 / 12;
            const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / (Math.pow(1 + monthlyRate, tenure) - 1);
            emiDisplay.innerText = formatCurrency(emi);
        } else {
            emiDisplay.innerText = "--";
        }
    };

    if (amountInput && rateInput && tenureInput) {
        amountInput.addEventListener("input", updateEmi);
        rateInput.addEventListener("input", updateEmi);
        tenureInput.addEventListener("input", updateEmi);
    }

    const form = document.getElementById("loanApplicationForm");
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const account_no = document.getElementById("loanAccountNo").value.trim().toUpperCase();
            const loan_type = document.getElementById("loanType").value;
            const loan_amount = parseFloat(amountInput.value) || 0;
            const interest_rate = parseFloat(rateInput.value) || 0;
            const tenure_months = parseInt(tenureInput.value) || 0;

            const acc = state.accounts.find(a => a.account_no === account_no);
            if (!acc) {
                showToast("Account number not found.", "error");
                return;
            }

            if (isBackendMode) {
                const res = await fetch("/api/loans", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        account_no,
                        customer_id: acc.customer_id,
                        loan_amount,
                        interest_rate,
                        tenure_months,
                        loan_type
                    })
                });
                if (res.ok) {
                    await syncStateFromBackend();
                    showToast("Loan application submitted successfully.", "success");
                    form.reset();
                    emiDisplay.innerText = "--";
                    renderEmployeeLoans();
                    await logAutoCbsWork("Loan Application Filed", "Loan Processing", `Filed ${loan_type} loan application of NPR ${formatCurrency(loan_amount)} for account ${account_no}.`);
                } else {
                    const err = await res.json();
                    showToast(err.message || "Failed to submit loan", "error");
                }
            } else {
                const loanId = `LN-${Math.floor(Math.random() * 900000) + 100000}`;
                const monthlyRate = interest_rate / 100 / 12;
                const monthly_emi = (loan_amount * monthlyRate * Math.pow(1 + monthlyRate, tenure_months)) / (Math.pow(1 + monthlyRate, tenure_months) - 1);
                
                state.loans.push({
                    id: loanId,
                    account_no,
                    customer_id: acc.customer_id,
                    customer_name: acc.customer_name,
                    loan_amount,
                    interest_rate,
                    tenure_months,
                    loan_type,
                    application_date: getTodayDateString(),
                    status: 'Applied',
                    approval_date: null,
                    approval_by: null,
                    disbursement_date: null,
                    monthly_emi
                });
                saveLocalState();
                showToast("Loan application submitted successfully.", "success");
                form.reset();
                emiDisplay.innerText = "--";
                renderEmployeeLoans();
                await logAutoCbsWork("Loan Application Filed", "Loan Processing", `Filed ${loan_type} loan application of NPR ${formatCurrency(loan_amount)} for account ${account_no}.`);
            }
        });
    }
}

function renderEmployeeLoans() {
    const tbody = document.getElementById("loansListTableBody");
    if (!tbody) return;

    tbody.innerHTML = "";
    const empLoans = state.loans || [];
    if (empLoans.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 16px; color: var(--text-muted);">No loans recorded.</td></tr>`;
        return;
    }

    empLoans.forEach(l => {
        let statusBadge = `<span class="badge badge-warning">${l.status}</span>`;
        if (l.status === 'Approved') statusBadge = `<span class="badge badge-info">${l.status}</span>`;
        if (l.status === 'Disbursed') statusBadge = `<span class="badge badge-success">${l.status}</span>`;
        if (l.status === 'Rejected') statusBadge = `<span class="badge badge-danger">${l.status}</span>`;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${l.id}</code></td>
            <td><strong>${l.loan_type}</strong></td>
            <td>NPR ${formatCurrency(l.loan_amount)}</td>
            <td>NPR ${formatCurrency(l.monthly_emi)}</td>
            <td>${statusBadge}</td>
            <td><code>${l.application_date}</code></td>
            <td>
                ${l.status === 'Approved' ? `
                    <button class="btn btn-success" style="padding: 4px 8px; font-size: 11px;" onclick="disburseLoan('${l.id}')">
                        Disburse
                    </button>
                ` : `<span class="text-muted" style="font-size: 11px;">N/A</span>`}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderSupervisorLoansTable() {
    const tbody = document.getElementById("loanApprovalTableBody");
    if (!tbody) return;

    tbody.innerHTML = "";
    const pendingLoans = state.loans.filter(l => l.status === 'Applied' || l.status === 'Approved');
    if (pendingLoans.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding: 16px; color: var(--text-muted);">No pending loan authorizations found.</td></tr>`;
        return;
    }

    pendingLoans.forEach(l => {
        const customerName = l.customer_name || 'Valued Client';
        let actionBtns = '';

        if (l.status === 'Applied') {
            actionBtns = `
                <button class="btn btn-success" style="padding: 4px 8px; font-size: 11px;" onclick="approveLoan('${l.id}')">
                    Approve
                </button>
                <button class="btn btn-danger" style="padding: 4px 8px; font-size: 11px; margin-left: 4px;" onclick="rejectLoan('${l.id}')">
                    Reject
                </button>
            `;
        } else if (l.status === 'Approved') {
            actionBtns = `
                <button class="btn btn-primary" style="padding: 4px 8px; font-size: 11px;" onclick="disburseLoan('${l.id}')">
                    Disburse
                </button>
            `;
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${l.id}</code></td>
            <td><strong>${customerName}</strong></td>
            <td><code>${l.account_no}</code></td>
            <td><span class="badge badge-info">${l.loan_type}</span></td>
            <td><strong>NPR ${formatCurrency(l.loan_amount)}</strong></td>
            <td>NPR ${formatCurrency(l.monthly_emi)}</td>
            <td><span class="badge ${l.status === 'Approved' ? 'badge-info' : 'badge-warning'}">${l.status}</span></td>
            <td>
                <div style="display: flex;">${actionBtns}</div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.approveLoan = async (loanId) => {
    const verify = confirm(`Approve loan application ${loanId}?`);
    if (!verify) return;

    if (isBackendMode) {
        const res = await fetch(`/api/loans/${loanId}/approve`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ approval_by: state.currentUser.id })
        });
        if (res.ok) {
            await syncStateFromBackend();
            showToast("Loan application approved.", "success");
            initSupervisorDashboard();
        } else {
            const err = await res.json();
            showToast(err.message || "Failed to approve loan", "error");
        }
    } else {
        const loan = state.loans.find(l => l.id === loanId);
        if (loan) {
            loan.status = 'Approved';
            loan.approval_date = getTodayDateString();
            loan.approval_by = state.currentUser.id;
            saveLocalState();
            showToast("Loan application approved.", "success");
            initSupervisorDashboard();
        }
    }
};

window.rejectLoan = async (loanId) => {
    const verify = confirm(`Reject loan application ${loanId}?`);
    if (!verify) return;

    if (isBackendMode) {
        const res = await fetch(`/api/loans/${loanId}/reject`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" }
        });
        if (res.ok) {
            await syncStateFromBackend();
            showToast("Loan application rejected.", "error");
            initSupervisorDashboard();
        } else {
            const err = await res.json();
            showToast(err.message || "Failed to reject loan", "error");
        }
    } else {
        const loan = state.loans.find(l => l.id === loanId);
        if (loan) {
            loan.status = 'Rejected';
            saveLocalState();
            showToast("Loan application rejected.", "error");
            initSupervisorDashboard();
        }
    }
};

window.disburseLoan = async (loanId) => {
    const verify = confirm("Disburse this loan? The principal amount will be credited to the customer account.");
    if (!verify) return;

    if (isBackendMode) {
        const res = await fetch(`/api/loans/${loanId}/disburse`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" }
        });
        if (res.ok) {
            await syncStateFromBackend();
            showToast("Loan disbursed successfully! Account balance updated.", "success");
            if (state.currentUser.role === 'Supervisor') {
                initSupervisorDashboard();
            } else {
                initEmployeeDashboard();
            }
        } else {
            const err = await res.json();
            showToast(err.message || "Failed to disburse loan", "error");
        }
    } else {
        const loan = state.loans.find(l => l.id === loanId);
        if (!loan || loan.status !== 'Approved') {
            showToast("Loan must be approved before disbursement.", "error");
            return;
        }

        const acc = state.accounts.find(a => a.account_no === loan.account_no);
        if (!acc) {
            showToast("Linked account not found.", "error");
            return;
        }

        acc.balance += loan.loan_amount;
        loan.status = 'Disbursed';
        loan.disbursement_date = getTodayDateString();

        const txId = `TX-${Math.floor(Math.random() * 900000) + 100000}`;
        state.transactions.unshift({
            id: txId,
            account_no: loan.account_no,
            transaction_type: 'Deposit',
            amount: loan.loan_amount,
            running_balance: acc.balance,
            processed_by: 'SYSTEM',
            teller_name: 'SYSTEM',
            timestamp: getTimestampString()
        });

        saveLocalState();
        showToast("Loan disbursed successfully! Account balance updated.", "success");
        if (state.currentUser.role === 'Supervisor') {
            initSupervisorDashboard();
        } else {
            initEmployeeDashboard();
        }
    }
};

// --- MONEY TRANSFER FUNCTIONALITY ---
function setupTransfers() {
    const form = document.getElementById("moneyTransferForm");
    const fromInput = document.getElementById("transferFromAccount");
    const balanceCheck = document.getElementById("transferCheckBalance");

    if (fromInput && balanceCheck) {
        fromInput.addEventListener("input", () => {
            const val = fromInput.value.trim().toUpperCase();
            const acc = state.accounts.find(a => a.account_no.toUpperCase() === val);
            if (acc) {
                balanceCheck.innerText = `Source Balance: NPR ${formatCurrency(acc.balance)}`;
                balanceCheck.style.color = "var(--gold-primary)";
            } else {
                balanceCheck.innerText = "Check source account balance";
                balanceCheck.style.color = "var(--text-muted)";
            }
        });
    }

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const from_account = fromInput.value.trim().toUpperCase();
            const to_account = document.getElementById("transferToAccount").value.trim().toUpperCase();
            const amount = parseFloat(document.getElementById("transferAmount").value) || 0;
            const reference = document.getElementById("transferReference").value.trim();
            const processed_by = state.currentUser.id;

            if (from_account === to_account) {
                showToast("Source and destination accounts cannot be the same.", "error");
                return;
            }

            if (isBackendMode) {
                const res = await fetch("/api/transfers", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ from_account, to_account, amount, reference, processed_by })
                });
                if (res.ok) {
                    await syncStateFromBackend();
                    showToast("Transfer completed successfully.", "success");
                    form.reset();
                    if (balanceCheck) {
                        balanceCheck.innerText = "Check source account balance";
                        balanceCheck.style.color = "var(--text-muted)";
                    }
                    renderEmployeeTransfers();
                    await logAutoCbsWork("Inter-Account Transfer Processed", "Branch Operations", `Processed transfer of NPR ${formatCurrency(amount)} from ${from_account} to ${to_account}.`);
                } else {
                    const err = await res.json();
                    showToast(err.message || "Transfer failed.", "error");
                }
            } else {
                const srcAcc = state.accounts.find(a => a.account_no.toUpperCase() === from_account);
                const destAcc = state.accounts.find(a => a.account_no.toUpperCase() === to_account);

                if (!srcAcc || srcAcc.status !== 'Active') {
                    showToast("Active source account not found.", "error");
                    return;
                }
                if (!destAcc || destAcc.status !== 'Active') {
                    showToast("Active destination account not found.", "error");
                    return;
                }
                if (srcAcc.balance < amount) {
                    showToast("Insufficient balance in source account.", "error");
                    return;
                }

                srcAcc.balance -= amount;
                destAcc.balance += amount;

                const trfId = `TRF-${Math.floor(Math.random() * 900000) + 100000}`;
                const timestamp = getTimestampString();

                state.transfers.unshift({
                    id: trfId,
                    from_account,
                    to_account,
                    amount,
                    reference,
                    timestamp,
                    status: 'Completed',
                    processed_by
                });

                const txId1 = `TX-${Math.floor(Math.random() * 900000) + 100000}`;
                state.transactions.unshift({
                    id: txId1,
                    account_no: from_account,
                    transaction_type: 'Withdrawal',
                    amount,
                    running_balance: srcAcc.balance,
                    processed_by,
                    teller_name: state.currentUser.name,
                    timestamp
                });

                const txId2 = `TX-${Math.floor(Math.random() * 900000) + 100000}`;
                state.transactions.unshift({
                    id: txId2,
                    account_no: to_account,
                    transaction_type: 'Deposit',
                    amount,
                    running_balance: destAcc.balance,
                    processed_by,
                    teller_name: state.currentUser.name,
                    timestamp
                });

                saveLocalState();
                showToast("Transfer completed successfully.", "success");
                form.reset();
                if (balanceCheck) {
                    balanceCheck.innerText = "Check source account balance";
                    balanceCheck.style.color = "var(--text-muted)";
                }
                renderEmployeeTransfers();
                await logAutoCbsWork("Inter-Account Transfer Processed", "Branch Operations", `Processed transfer of NPR ${formatCurrency(amount)} from ${from_account} to ${to_account}.`);
            }
        });
    }
}

function renderEmployeeTransfers() {
    const tbody = document.getElementById("transfersListTableBody");
    if (!tbody) return;

    tbody.innerHTML = "";
    const list = state.transfers || [];
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 16px; color: var(--text-muted);">No transfers recorded.</td></tr>`;
        return;
    }

    list.forEach(t => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${t.id}</code></td>
            <td><code>${t.from_account}</code></td>
            <td><code>${t.to_account}</code></td>
            <td><strong>NPR ${formatCurrency(t.amount)}</strong></td>
            <td>${t.reference}</td>
            <td><span style="font-size:11px; color:var(--text-muted);">${t.timestamp}</span></td>
            <td><span class="badge badge-success">${t.status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- STATEMENT GENERATION FUNCTIONALITY ---
function setupStatementGenerator() {
    const form = document.getElementById("statementGeneratorForm");
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const account_no = document.getElementById("statementAccountNo").value.trim().toUpperCase();
            const from_date = document.getElementById("statementFromDate").value;
            const to_date = document.getElementById("statementToDate").value;

            if (isBackendMode) {
                try {
                    let url = `/api/accounts/${account_no}/statement`;
                    if (from_date && to_date) {
                        url += `?from_date=${from_date}%2000:00:00&to_date=${to_date}%2023:59:59`;
                    }
                    const res = await fetch(url);
                    if (res.ok) {
                        const data = await res.json();
                        renderStatementDisplay(data);
                    } else {
                        const err = await res.json();
                        showToast(err.message || "Failed to fetch statement.", "error");
                    }
                } catch (err) {
                    showToast("Error connecting to server.", "error");
                }
            } else {
                const acc = state.accounts.find(a => a.account_no.toUpperCase() === account_no);
                if (!acc) {
                    showToast("Account not found.", "error");
                    return;
                }

                let txs = state.transactions.filter(t => t.account_no.toUpperCase() === account_no);
                if (from_date && to_date) {
                    const start = new Date(from_date + "T00:00:00");
                    const end = new Date(to_date + "T23:59:59");
                    txs = txs.filter(t => {
                        const tDate = new Date(t.timestamp.replace(" ", "T"));
                        return tDate >= start && tDate <= end;
                    });
                }

                const data = {
                    account_no: acc.account_no,
                    customer_name: acc.customer_name,
                    account_type: acc.account_type,
                    balance: acc.balance,
                    date_opened: acc.date_opened,
                    statement_generated: getTimestampString(),
                    transactions: txs
                };
                renderStatementDisplay(data);
            }
        });
    }
}

function renderStatementDisplay(data) {
    const section = document.getElementById("statementDisplaySection");
    const container = document.getElementById("statementTableContainer");
    const header = document.getElementById("statementHeader");
    const tbody = document.getElementById("statementTableBody");
    const pdfBtn = document.getElementById("downloadStatementPdf");

    if (!section || !container || !header || !tbody) return;

    header.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--border-color); padding-bottom: 16px;">
            <div>
                <h4 style="font-size: 18px; color: var(--gold-primary);">${data.customer_name}</h4>
                <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Account Number: <code>${data.account_no}</code> (${data.account_type})</p>
                <p style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">Opened on: ${data.date_opened}</p>
            </div>
            <div style="text-align: right;">
                <h4 style="font-size: 18px; color: var(--text-primary);">Ledger Balance</h4>
                <p style="font-size: 20px; font-weight: 800; color: var(--gold-primary); margin-top: 4px;">NPR ${formatCurrency(data.balance)}</p>
                <p style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">Generated: ${data.statement_generated}</p>
            </div>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px;">
            <button class="btn btn-secondary" onclick="window.print()"><i data-lucide="printer"></i> Print Statement</button>
        </div>
    `;

    tbody.innerHTML = "";
    if (data.transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="padding: 20px; color: var(--text-muted);">No transactions found in this period.</td></tr>`;
    } else {
        data.transactions.forEach(t => {
            const isCredit = t.transaction_type === 'Deposit' || t.transaction_type === 'FD_Maturity';
            const txClass = isCredit ? 'text-success' : 'text-danger';
            const symbol = isCredit ? '+' : '-';

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><code>${t.timestamp}</code></td>
                <td><code>${t.id}</code></td>
                <td><span class="badge ${isCredit ? 'badge-success' : 'badge-danger'}">${t.transaction_type}</span></td>
                <td class="${txClass}"><strong>${symbol} NPR ${formatCurrency(t.amount)}</strong></td>
                <td><strong>NPR ${formatCurrency(t.running_balance)}</strong></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Store current account for PDF export
    if (pdfBtn) {
        pdfBtn.setAttribute('data-account-no', data.account_no);
        pdfBtn.style.display = 'inline-block';
    }

    section.style.display = "block";
    container.style.display = "block";
    lucide.createIcons();
    showToast("Statement generated successfully.", "success");
}

// --- REPORTS & ANALYTICS FUNCTIONALITY ---
function setupReports() {
    const reportTabs = document.querySelectorAll("#reportTabs .tab-btn");
    reportTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            reportTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            const reportType = tab.dataset.report;
            const contents = document.querySelectorAll(".report-content");
            contents.forEach(c => {
                if (c.id === `${reportType}ReportContent`) {
                    c.classList.remove("hidden");
                } else {
                    c.classList.add("hidden");
                }
            });
        });
    });

    const today = getTodayDateString();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    const dDate = document.getElementById("dailyReportDate");
    const pFrom = document.getElementById("perfFromDate");
    const pTo = document.getElementById("perfToDate");
    const tFrom = document.getElementById("txFromDate");
    const tTo = document.getElementById("txToDate");

    if (dDate) dDate.value = today;
    if (pFrom) pFrom.value = weekAgoStr;
    if (pTo) pTo.value = today;
    if (tFrom) tFrom.value = today;
    if (tTo) tTo.value = today;

    const genDailyBtn = document.getElementById("generateDailyReportBtn");
    if (genDailyBtn) {
        genDailyBtn.addEventListener("click", async () => {
            const date = dDate.value;
            if (isBackendMode) {
                const res = await fetch(`/api/reports/daily?date=${date}`).then(r => r.json());
                displayDailyReport(res);
            } else {
                const txs = state.transactions.filter(t => t.timestamp.startsWith(date));
                const deposits = txs.filter(t => t.transaction_type === 'Deposit').reduce((sum, t) => sum + t.amount, 0);
                const withdrawals = txs.filter(t => t.transaction_type === 'Withdrawal').reduce((sum, t) => sum + t.amount, 0);
                const newAccs = state.accounts.filter(a => a.date_opened === date).length;
                const newCusts = state.customers.filter(c => c.date_created === date).length;
                displayDailyReport({
                    report_date: date,
                    total_deposits: deposits,
                    total_withdrawals: withdrawals,
                    transaction_count: txs.length,
                    new_accounts: newAccs,
                    new_customers: newCusts,
                    net_cash_flow: deposits - withdrawals
                });
            }
        });
    }

    const genCustBtn = document.getElementById("generateCustomerReportBtn");
    if (genCustBtn) {
        genCustBtn.addEventListener("click", async () => {
            const status = document.getElementById("customerReportStatus").value;
            if (isBackendMode) {
                const url = status ? `/api/reports/customer?kyc_status=${status}` : '/api/reports/customer';
                const res = await fetch(url).then(r => r.json());
                displayCustomerReport(res);
            } else {
                const list = status ? state.customers.filter(c => c.kyc_status === status) : state.customers;
                const res = list.map(c => {
                    const accs = state.accounts.filter(a => a.customer_id === c.id);
                    const totalBal = accs.reduce((sum, a) => sum + a.balance, 0);
                    return {
                        id: c.id,
                        fullname: c.fullname,
                        kyc_status: c.kyc_status,
                        account_count: accs.length,
                        total_balance: totalBal,
                        date_created: c.date_created
                    };
                });
                displayCustomerReport(res);
            }
        });
    }

    const genPerfBtn = document.getElementById("generatePerfReportBtn");
    if (genPerfBtn) {
        genPerfBtn.addEventListener("click", async () => {
            const from = pFrom.value;
            const to = pTo.value;
            if (isBackendMode) {
                const res = await fetch(`/api/reports/performance?from_date=${from}&to_date=${to}`).then(r => r.json());
                displayPerfReport(res.employees);
            } else {
                const res = state.users.filter(u => u.role === 'Employee').map(emp => {
                    const logs = state.workLogs.filter(wl => wl.employee_id === emp.id && wl.log_date >= from && wl.log_date <= to);
                    const totalHours = logs.reduce((sum, wl) => sum + wl.duration, 0) / 3600;
                    const completed = state.tasks.filter(t => t.assignee_id === emp.id && t.status === 'Completed' && t.completed_date >= from && t.completed_date <= to).length;
                    const days = new Set(logs.map(wl => wl.log_date)).size;
                    return {
                        name: emp.name,
                        department: emp.department,
                        tasks_completed: completed,
                        total_hours: round(totalHours, 1),
                        working_days: days,
                        avg_task_duration: completed > 0 ? round(totalHours * 3600 / completed, 0) : 0
                    };
                });
                displayPerfReport(res);
            }
        });
    }

    const genTxBtn = document.getElementById("generateTxReportBtn");
    if (genTxBtn) {
        genTxBtn.addEventListener("click", async () => {
            const from = tFrom.value;
            const to = tTo.value;
            if (isBackendMode) {
                const res = await fetch(`/api/reports/transaction?from_date=${from}&to_date=${to}`).then(r => r.json());
                displayTxReport(res);
            } else {
                const txs = state.transactions.filter(t => {
                    const date = t.timestamp.split(" ")[0];
                    return date >= from && date <= to;
                });
                const deposits = txs.filter(t => t.transaction_type === 'Deposit').reduce((sum, t) => sum + t.amount, 0);
                const withdrawals = txs.filter(t => t.transaction_type === 'Withdrawal').reduce((sum, t) => sum + t.amount, 0);
                displayTxReport({
                    summary: {
                        total_deposits: deposits,
                        total_withdrawals: withdrawals,
                        net_cash_flow: deposits - withdrawals,
                        total_transactions: txs.length
                    },
                    transactions: txs
                });
            }
        });
    }
}

function displayDailyReport(data) {
    document.getElementById("dailyTotalDeposits").innerText = `NPR ${formatCurrency(data.total_deposits)}`;
    document.getElementById("dailyTotalWithdrawals").innerText = `NPR ${formatCurrency(data.total_withdrawals)}`;
    document.getElementById("dailyNetFlow").innerText = `NPR ${formatCurrency(data.net_cash_flow)}`;
    document.getElementById("dailyTxCount").innerText = data.transaction_count;

    const details = document.getElementById("dailyReportDetails");
    details.innerHTML = `
        <div class="glass-panel" style="padding: 16px; margin-top: 16px;">
            <h5 style="color: var(--gold-primary); font-size: 14px; margin-bottom: 8px;">Activity Details for ${data.report_date}</h5>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
                <li>New Customers Registered: <strong>${data.new_customers}</strong></li>
                <li>New Bank Accounts Opened: <strong>${data.new_accounts}</strong></li>
            </ul>
        </div>
    `;
    document.getElementById("dailyReportDisplay").style.display = "block";
}

function displayCustomerReport(data) {
    const tbody = document.getElementById("customerReportBody");
    tbody.innerHTML = "";
    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding: 20px;">No customers found.</td></tr>`;
    } else {
        data.forEach(c => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><code>${c.id}</code></td>
                <td><strong>${c.fullname}</strong></td>
                <td><span class="badge ${c.kyc_status === 'Approved' ? 'badge-success' : (c.kyc_status === 'Pending' ? 'badge-warning' : 'badge-danger')}">${c.kyc_status}</span></td>
                <td><strong>${c.account_count || 0}</strong></td>
                <td><strong>NPR ${formatCurrency(c.total_balance || 0)}</strong></td>
                <td><code>${c.date_created}</code></td>
            `;
            tbody.appendChild(tr);
        });
    }
    document.getElementById("customerReportTable").style.display = "block";
}

function displayPerfReport(data) {
    const tbody = document.getElementById("perfReportBody");
    tbody.innerHTML = "";
    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding: 20px;">No performance logs.</td></tr>`;
    } else {
        data.forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong>${p.name}</strong></td>
                <td>${p.department}</td>
                <td><strong>${p.tasks_completed}</strong></td>
                <td><strong>${p.total_hours} hrs</strong></td>
                <td>${p.working_days} days</td>
                <td>${p.tasks_completed > 0 ? formatDuration(p.avg_task_duration) : 'N/A'}</td>
            `;
            tbody.appendChild(tr);
        });
    }
    document.getElementById("perfReportTable").style.display = "block";
}

function displayTxReport(data) {
    document.getElementById("txReportDeposits").innerText = `NPR ${formatCurrency(data.summary.total_deposits)}`;
    document.getElementById("txReportWithdrawals").innerText = `NPR ${formatCurrency(data.summary.total_withdrawals)}`;
    document.getElementById("txReportNetFlow").innerText = `NPR ${formatCurrency(data.summary.net_cash_flow)}`;
    document.getElementById("txReportCount").innerText = data.summary.total_transactions;

    const tbody = document.getElementById("txReportBody");
    tbody.innerHTML = "";
    if (data.transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 20px;">No transactions recorded.</td></tr>`;
    } else {
        data.transactions.forEach(t => {
            const isCredit = t.transaction_type === 'Deposit' || t.transaction_type === 'FD_Maturity';
            const txClass = isCredit ? 'text-success' : 'text-danger';
            const symbol = isCredit ? '+' : '-';
            const tellerName = t.teller_name || t.processed_by;
            const customerName = t.customer_name || 'Valued Client';

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><code>${t.id}</code></td>
                <td><strong>${customerName}</strong></td>
                <td><code>${t.account_no}</code></td>
                <td><span class="badge ${isCredit ? 'badge-success' : 'badge-danger'}">${t.transaction_type}</span></td>
                <td class="${txClass}"><strong>${symbol} NPR ${formatCurrency(t.amount)}</strong></td>
                <td>${tellerName}</td>
                <td><span style="font-size: 11px; color: var(--text-muted);">${t.timestamp}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    document.getElementById("txReportSummary").style.display = "flex";
    document.getElementById("txReportTable").style.display = "block";
}