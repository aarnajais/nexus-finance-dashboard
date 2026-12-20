/* =================================
   NEXUS — ANALYTICS, BUDGETS & SAVINGS GOALS
   Uses formatCurrency() from currency.js
================================= */

let spendingChart = null;
let monthlyTrendChart = null;
let budgets = [];
let savingsGoals = [];

/* ---------- small helpers ---------- */

function isLightTheme() {
    return document.documentElement.dataset.theme === "light";
}

// "2026-12" built from LOCAL time (toISOString uses UTC and can be
// off by one month near midnight on the 1st of a month in India)
function getLocalMonthKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// The month shown in analytics (month picker if it exists, else this month)
function getAnalyticsMonth() {
    return document.getElementById("analytics-month")?.value ||
        getLocalMonthKey();
}

function setElementText(id, text) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = text;
    }
}

/* ---------- init ---------- */

function initializeAnalytics() {
    const monthInput = document.getElementById("analytics-month");

    if (monthInput) {
        monthInput.value = getLocalMonthKey();

        monthInput.addEventListener("change", () => {
            renderAnalyticsSummary();
            renderMonthlyComparison();
            renderTopExpenses();
            renderIncomeInsights();
        });
    }

    renderSpendingChart();
    renderMonthlyTrend();
    renderAnalyticsSummary();
    renderTopExpenses();
    renderIncomeInsights();
}

function refreshAnalyticsCharts() {
    renderSpendingChart();
    renderMonthlyTrend();
}

/* =================================
   SPENDING DOUGHNUT CHART
================================= */

function renderSpendingChart() {
    const chartElement = document.getElementById("spending-chart");

    if (!chartElement || typeof Chart === "undefined") return;

    const periodSelect = document.getElementById("period-select");
    const selectedPeriod = periodSelect?.value || "this-month";

    // Attach the dropdown listener only once
    if (periodSelect && !periodSelect.dataset.listenerAttached) {
        periodSelect.addEventListener("change", renderSpendingChart);
        periodSelect.dataset.listenerAttached = "true";
    }

    // Work out the date range
    const now = new Date();
    let startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    let endDate = startDate;

    if (selectedPeriod === "last-month") {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = startDate;
    } else if (selectedPeriod === "last-3-months") {
        startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    }

    const startKey = getLocalMonthKey(startDate);
    const endKey = getLocalMonthKey(endDate);

    const filteredTransactions = transactions.filter(transaction => {
        if (transaction.type !== "expense" || !transaction.date) {
            return false;
        }

        const transactionMonth = String(transaction.date).slice(0, 7);

        return transactionMonth >= startKey && transactionMonth <= endKey;
    });

    // Category-wise spending
    const categoryTotals = {};

    filteredTransactions.forEach(transaction => {
        categoryTotals[transaction.category] =
            (categoryTotals[transaction.category] || 0) +
            Number(transaction.amount);
    });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);
    const total = values.reduce((sum, value) => sum + value, 0);
    const hasData = values.length > 0;

    let canvas = document.getElementById("spending-canvas");

    if (!canvas) {
        chartElement.innerHTML = `<canvas id="spending-canvas"></canvas>`;
        canvas = document.getElementById("spending-canvas");
    }

    if (spendingChart) {
        spendingChart.destroy();
    }

    // Text in the middle of the doughnut
    const centerTextPlugin = {
        id: "centerText",

        afterDraw(chart) {
            const { ctx, chartArea } = chart;

            if (!chartArea) return;

            const centerX = (chartArea.left + chartArea.right) / 2;
            const centerY = (chartArea.top + chartArea.bottom) / 2;

            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.font = "12px Arial";
            ctx.fillStyle = isLightTheme() ? "#647089" : "#AAB0C0";
            ctx.fillText("TOTAL SPENT", centerX, centerY - 15);

            ctx.font = "bold 23px Arial";
            ctx.fillStyle = "#D4AF37";
            ctx.fillText(formatCurrency(total), centerX, centerY + 13);

            ctx.restore();
        }
    };

    // FIX: the plugin goes at the top level of the config, not inside
    // "options" (before, it never ran, so the center text never showed)
    spendingChart = new Chart(canvas, {
        type: "doughnut",

        plugins: [centerTextPlugin],

        data: {
            labels: hasData ? labels : ["No expenses yet"],

            datasets: [{
                data: hasData ? values : [1],

                backgroundColor: [
                    "#D4AF37",
                    "#45C4B0",
                    "#7C8CFF",
                    "#E9A86C",
                    "#B18AFF",
                    "#ED7898",
                    "#5CA8E8",
                    "#8B9BA8"
                ],

                borderColor: isLightTheme() ? "#FFFFFF" : "#111D30",
                borderWidth: 4,
                hoverOffset: 12,
                borderRadius: 5
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "74%",

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: isLightTheme() ? "#566078" : "#AAB0C0",
                        padding: 18,
                        usePointStyle: true,
                        pointStyle: "circle",
                        font: { size: 12 }
                    }
                },

                tooltip: {
                    backgroundColor: "#17243A",
                    titleColor: "#FFFFFF",
                    bodyColor: "#D4AF37",
                    padding: 14,
                    cornerRadius: 10,

                    callbacks: {
                        label: function (context) {
                            if (!hasData) return " No expenses yet";

                            const amount = Number(context.raw);

                            const percentage = total > 0
                                ? ((amount / total) * 100).toFixed(1)
                                : "0.0";

                            return ` ${formatCurrency(amount)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/* =================================
   INCOME VS EXPENSES (6 MONTHS)
================================= */

function renderMonthlyTrend() {
    const canvas = document.getElementById("monthly-trend-chart");

    if (!canvas || typeof Chart === "undefined") return;

    const monthlyData = {};

    // Create the last six months
    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        monthlyData[getLocalMonthKey(date)] = {
            label: date.toLocaleDateString("en-IN", { month: "short" }),
            income: 0,
            expenses: 0
        };
    }

    transactions.forEach(transaction => {
        const key = String(transaction.date).slice(0, 7);

        if (!monthlyData[key]) return;

        // FIX: Number() so a text amount can never be joined as a string
        const amount = Number(transaction.amount);

        if (transaction.type === "income") {
            monthlyData[key].income += amount;
        } else {
            monthlyData[key].expenses += amount;
        }
    });

    const months = Object.values(monthlyData);

    if (monthlyTrendChart) {
        monthlyTrendChart.destroy();
    }

    const tickColor = isLightTheme() ? "#566078" : "#8991a5";

    monthlyTrendChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: months.map(month => month.label),

            datasets: [
                {
                    label: "Income",
                    data: months.map(month => month.income),
                    backgroundColor: "#45c4b0",
                    borderRadius: 6
                },
                {
                    label: "Expenses",
                    data: months.map(month => month.expenses),
                    backgroundColor: "#7c8cff",
                    borderRadius: 6
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: isLightTheme() ? "#566078" : "#aab0c0",
                        usePointStyle: true,
                        padding: 20
                    }
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            ` ${context.dataset.label}: ${formatCurrency(context.raw)}`
                    }
                }
            },

            scales: {
                x: {
                    ticks: { color: tickColor },
                    grid: { display: false }
                },

                y: {
                    beginAtZero: true,

                    ticks: {
                        color: tickColor,
                        callback: value => formatCurrency(value)
                    },

                    grid: {
                        color: isLightTheme()
                            ? "rgba(20,30,60,0.08)"
                            : "rgba(255,255,255,0.06)"
                    }
                }
            }
        }
    });
}

/* =================================
   SUMMARY CARDS
================================= */

function renderAnalyticsSummary() {
    // FIX: every card now uses the same month. Before, "highest category"
    // and "largest expense" used all-time data, while the daily average
    // divided all-time spending by today's day number.
    const selectedMonth = getAnalyticsMonth();

    const monthTransactions = transactions.filter(transaction =>
        String(transaction.date).startsWith(selectedMonth)
    );

    const expenses = monthTransactions.filter(
        transaction => transaction.type === "expense"
    );

    const categoryTotals = {};

    expenses.forEach(transaction => {
        categoryTotals[transaction.category] =
            (categoryTotals[transaction.category] || 0) +
            Number(transaction.amount);
    });

    const highestCategory = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])[0];

    const totalExpenses = expenses.reduce(
        (sum, transaction) => sum + Number(transaction.amount),
        0
    );

    // Days to divide by: today's date for the current month,
    // otherwise the number of days in that month
    const [year, month] = selectedMonth.split("-").map(Number);
    const now = new Date();

    const daysCounted = selectedMonth === getLocalMonthKey(now)
        ? now.getDate()
        : new Date(year, month, 0).getDate();

    const average = daysCounted > 0 ? totalExpenses / daysCounted : 0;

    const largest = expenses.reduce(
        (max, transaction) =>
            Number(transaction.amount) > Number(max?.amount || 0)
                ? transaction
                : max,
        null
    );

    setElementText(
        "highest-category",
        highestCategory ? highestCategory[0] : "None"
    );

    setElementText(
        "highest-category-amount",
        formatCurrency(highestCategory ? highestCategory[1] : 0)
    );

    setElementText("daily-average", formatCurrency(Math.round(average)));

    setElementText(
        "largest-expense",
        formatCurrency(largest ? largest.amount : 0)
    );

    setElementText(
        "largest-expense-title",
        largest ? largest.title : "No transactions"
    );

    setElementText("monthly-transactions", monthTransactions.length);
}

/* =================================
   BUDGETS
================================= */

async function initializeBudgets() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    const monthStart = `${getLocalMonthKey()}-01`;

    // FIX: set up the form first, so adding a budget still works
    // even if loading the old budgets fails
    setupBudgetForm(user, monthStart);

    const { data, error } = await supabaseClient
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .eq("month", monthStart);

    if (error) {
        console.error("Budget loading error:", error);
        showToast("Could not load budgets.", "error");
    }

    budgets = (data || []).map(item => ({
        id: item.id,
        category: item.category,
        limit: Number(item.monthly_limit)
    }));

    renderBudgets();
}

function setupBudgetForm(user, monthStart) {
    const form = document.getElementById("budget-form");
    const openButton = document.getElementById("add-budget-btn");
    const closeButton = document.getElementById("close-budget-modal");
    const modal = document.getElementById("budget-modal");

    if (!form || !openButton || !closeButton || !modal) return;

    openButton.addEventListener("click", () => {
        modal.classList.add("active");
    });

    closeButton.addEventListener("click", () => {
        modal.classList.remove("active");
    });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.classList.remove("active");
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const category = document.getElementById("budget-category").value;
        const limit = Number(document.getElementById("budget-limit").value);

        if (!category || !Number.isFinite(limit) || limit <= 0) {
            showToast("Please enter a valid budget.", "warning");
            return;
        }

        const submitButton = form.querySelector(".modal-submit");
        const originalButtonHTML = submitButton?.innerHTML;

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.setAttribute("aria-busy", "true");
            submitButton.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                <span>Saving...</span>
            `;
        }

        try {
            const { data: savedBudget, error } = await supabaseClient
                .from("budgets")
                .upsert(
                    {
                        user_id: user.id,
                        category,
                        monthly_limit: limit,
                        month: monthStart
                    },
                    { onConflict: "user_id,category,month" }
                )
                .select()
                .single();

            if (error) throw error;

            const updatedBudget = {
                id: savedBudget.id,
                category: savedBudget.category,
                limit: Number(savedBudget.monthly_limit)
            };

            const existingIndex = budgets.findIndex(
                budget => budget.category === category
            );

            if (existingIndex >= 0) {
                budgets[existingIndex] = updatedBudget;
            } else {
                budgets.push(updatedBudget);
            }

            renderBudgets();

            form.reset();
            modal.classList.remove("active");

            showToast("Budget saved successfully!", "success");
        } catch (error) {
            console.error("Budget save error:", error);
            showToast("Could not save budget: " + error.message, "error");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.removeAttribute("aria-busy");
                submitButton.innerHTML = originalButtonHTML;
            }
        }
    });
}

function renderBudgets() {
    const budgetList = document.getElementById("budget-list");

    if (!budgetList) return;

    budgetList.innerHTML = "";

    if (budgets.length === 0) {
        budgetList.innerHTML = `
            <div class="empty-budget">
                <i class="fa-solid fa-chart-pie"></i>
                <h4>No budgets created yet</h4>
                <p>Create your first budget to start tracking expenses.</p>
            </div>
        `;
        return;
    }

    const currentMonth = getLocalMonthKey();

    budgets.forEach(budget => {
        const spent = transactions
            .filter(transaction =>
                transaction.type === "expense" &&
                transaction.category === budget.category &&
                String(transaction.date).slice(0, 7) === currentMonth
            )
            .reduce(
                (total, transaction) => total + Number(transaction.amount),
                0
            );

        const percentage = budget.limit > 0
            ? (spent / budget.limit) * 100
            : 0;

        const progress = Math.min(percentage, 100);

        const card = document.createElement("div");
        card.className = "budget-card";

        card.innerHTML = `
            <div class="budget-card-header">
                <div>
                    <h4></h4>
                    <p class="budget-status"></p>
                </div>
                <i class="fa-solid fa-chart-pie"></i>
            </div>

            <div class="budget-amounts">
                <span class="spent-amount"></span>
                <span class="limit-amount"></span>
            </div>

            <div class="budget-progress">
                <div class="budget-progress-fill"></div>
            </div>

            <p class="remaining-amount" style="margin-top:12px"></p>
        `;

        card.querySelector("h4").textContent = budget.category;

        card.querySelector(".budget-status").textContent =
            percentage > 100 ? "Over budget" : "Within budget";

        card.querySelector(".spent-amount").textContent =
            `${formatCurrency(spent)} spent`;

        card.querySelector(".limit-amount").textContent =
            formatCurrency(budget.limit);

        const fill = card.querySelector(".budget-progress-fill");
        fill.style.width = `${progress}%`;

        if (percentage > 100) {
            fill.classList.add("over-budget");
        }

        const remaining = budget.limit - spent;

        card.querySelector(".remaining-amount").textContent =
            remaining >= 0
                ? `${formatCurrency(remaining)} remaining`
                : `${formatCurrency(Math.abs(remaining))} over limit`;

        budgetList.appendChild(card);
    });
}

/* =================================
   SAVINGS GOALS
================================= */

async function initializeSavingsGoals() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    // FIX: form first, then load (same reason as budgets)
    setupSavingsGoalForm(user);

    const { data, error } = await supabaseClient
        .from("savings_goals")
        .select("*")
        .eq("user_id", user.id);

    if (error) {
        console.error("Savings goals loading error:", error);
        showToast("Could not load savings goals.", "error");
    }

    savingsGoals = (data || []).map(item => ({
        id: item.id,
        name: item.title,
        target: Number(item.target_amount),
        saved: Number(item.current_amount)
    }));

    renderSavingsGoals();
}

function setupSavingsGoalForm(user) {
    const form = document.getElementById("goal-form");
    const openButton = document.getElementById("add-goal-btn");
    const closeButton = document.getElementById("close-goal-modal");
    const modal = document.getElementById("goal-modal");

    if (!form || !openButton || !closeButton || !modal) return;

    openButton.addEventListener("click", () => {
        modal.classList.add("active");
    });

    closeButton.addEventListener("click", () => {
        modal.classList.remove("active");
    });

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.classList.remove("active");
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const name = document.getElementById("goal-name").value.trim();
        const target = Number(document.getElementById("goal-target").value);
        const saved = Number(document.getElementById("goal-saved").value);

        if (
            !name ||
            !Number.isFinite(target) ||
            !Number.isFinite(saved) ||
            target <= 0 ||
            saved < 0 ||
            saved > target
        ) {
            showToast("Please enter valid savings goal details.", "warning");
            return;
        }

        const submitButton = form.querySelector(".modal-submit");
        const originalButtonHTML = submitButton?.innerHTML;

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.setAttribute("aria-busy", "true");
            submitButton.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                <span>Saving...</span>
            `;
        }

        try {
            const { data: newGoal, error } = await supabaseClient
                .from("savings_goals")
                .insert({
                    user_id: user.id,
                    title: name,
                    target_amount: target,
                    current_amount: saved
                })
                .select()
                .single();

            if (error) throw error;

            savingsGoals.push({
                id: newGoal.id,
                name: newGoal.title,
                target: Number(newGoal.target_amount),
                saved: Number(newGoal.current_amount)
            });

            renderSavingsGoals();

            form.reset();
            modal.classList.remove("active");

            showToast("Savings goal created successfully!", "success");
        } catch (error) {
            console.error("Savings goal save error:", error);
            showToast("Could not save savings goal: " + error.message, "error");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.removeAttribute("aria-busy");
                submitButton.innerHTML = originalButtonHTML;
            }
        }
    });
}

async function saveSavingsGoals(goal) {
    // FIX: same user source as the rest of the app
    // (window.currentUser may not be set)
    const user = await window.nexusAuthReady;

    if (!user) return false;

    const { error } = await supabaseClient
        .from("savings_goals")
        .update({ current_amount: goal.saved })
        .eq("id", goal.id)
        .eq("user_id", user.id);

    if (error) {
        console.error("Savings contribution error:", error);
        showToast("Could not update savings: " + error.message, "error");
        return false;
    }

    return true;
}

function renderSavingsGoals() {
    const list = document.getElementById("savings-list");

    if (!list) return;

    list.innerHTML = "";

    if (savingsGoals.length === 0) {
        list.innerHTML = `
            <div class="empty-budget">
                <i class="fa-solid fa-bullseye"></i>
                <h4>No savings goals yet</h4>
                <p>Create a goal and start tracking your progress.</p>
            </div>
        `;
        return;
    }

    savingsGoals.forEach(goal => {
        const percentage = goal.target > 0
            ? Math.min((goal.saved / goal.target) * 100, 100)
            : 0;

        const card = document.createElement("div");
        card.className = "savings-card";

        card.innerHTML = `
            <div class="savings-card-header">
                <div>
                    <h4></h4>
                    <p class="goal-status"></p>
                </div>
                <div class="savings-icon">
                    <i class="fa-solid fa-bullseye"></i>
                </div>
            </div>

            <div class="savings-amounts">
                <span class="goal-saved"></span>
                <span class="goal-target"></span>
            </div>

            <div class="savings-progress">
                <div class="savings-progress-fill"></div>
            </div>

            <p class="goal-percentage" style="margin-top:10px"></p>

            <div class="savings-actions">
                <button class="contribute-btn">+ Add savings</button>
            </div>
        `;

        card.querySelector("h4").textContent = goal.name;

        card.querySelector(".goal-status").textContent =
            percentage >= 100 ? "Goal completed!" : "Keep going";

        card.querySelector(".goal-saved").textContent =
            `${formatCurrency(goal.saved)} saved`;

        card.querySelector(".goal-target").textContent =
            formatCurrency(goal.target);

        card.querySelector(".savings-progress-fill").style.width =
            `${percentage}%`;

        card.querySelector(".goal-percentage").textContent =
            `${percentage.toFixed(1)}% completed`;

        card.querySelector(".contribute-btn").addEventListener(
            "click",
            async event => {
                const button = event.currentTarget;
                const remaining = goal.target - goal.saved;

                if (remaining <= 0) {
                    showToast("You've already completed this goal!", "warning");
                    return;
                }

                const input = prompt(
                    `How much would you like to add? Remaining: ${formatCurrency(remaining)}`
                );

                // Cancel button
                if (input === null) return;

                // FIX: accepts "1,000" and shows a message for bad input
                const contribution = Number(input.replace(/,/g, ""));

                if (!Number.isFinite(contribution) || contribution <= 0) {
                    showToast("Please enter a valid amount.", "warning");
                    return;
                }

                if (contribution > remaining) {
                    showToast(
                        "That amount is greater than the remaining target.",
                        "warning"
                    );
                    return;
                }

                const previousSaved = goal.saved;
                const originalButtonHTML = button.innerHTML;

                goal.saved += contribution;

                button.disabled = true;
                button.setAttribute("aria-busy", "true");
                button.innerHTML =
                    '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

                try {
                    const updated = await saveSavingsGoals(goal);

                    if (!updated) {
                        goal.saved = previousSaved;
                        return;
                    }

                    showToast(
                        "Savings contribution added successfully!",
                        "success"
                    );

                    renderSavingsGoals();
                } catch (error) {
                    goal.saved = previousSaved;
                    console.error("Contribution error:", error);
                    showToast("Something went wrong while saving.", "error");
                } finally {
                    button.disabled = false;
                    button.removeAttribute("aria-busy");
                    button.innerHTML = originalButtonHTML;
                }
            }
        );

        list.appendChild(card);
    });
}

/* =================================
   MONTHLY COMPARISON
   (needs the month picker and the four result elements in the HTML;
   it quietly does nothing if they are not there)
================================= */

function renderMonthlyComparison() {
    const monthInput = document.getElementById("analytics-month");
    const selectedEl = document.getElementById("selected-month-expenses");
    const previousEl = document.getElementById("previous-month-expenses");
    const changeElement = document.getElementById("monthly-expense-change");
    const messageElement = document.getElementById("monthly-expense-message");

    if (
        !monthInput ||
        !selectedEl ||
        !previousEl ||
        !changeElement ||
        !messageElement
    ) {
        return;
    }

    const selectedMonth = monthInput.value || getLocalMonthKey();
    const [year, month] = selectedMonth.split("-").map(Number);

    const previousMonthKey = getLocalMonthKey(
        new Date(year, month - 2, 1)
    );

    const sumExpenses = key =>
        transactions
            .filter(t => t.type === "expense" && String(t.date).startsWith(key))
            .reduce((sum, t) => sum + Number(t.amount), 0);

    const currentExpenses = sumExpenses(selectedMonth);
    const previousExpenses = sumExpenses(previousMonthKey);

    // FIX: removed the local formatCurrency that always printed ₹
    // and hid the global one
    selectedEl.textContent = formatCurrency(currentExpenses);
    previousEl.textContent = formatCurrency(previousExpenses);

    if (previousExpenses === 0) {
        changeElement.textContent = "—";
        messageElement.textContent = "No previous month spending to compare";
        return;
    }

    const change =
        ((currentExpenses - previousExpenses) / previousExpenses) * 100;

    changeElement.textContent =
        `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;

    messageElement.textContent =
        change > 0
            ? "Spending increased"
            : change < 0
                ? "Spending decreased"
                : "Spending stayed the same";
}

/* =================================
   TOP 5 EXPENSES
================================= */

function renderTopExpenses() {
    const container = document.getElementById("top-expenses-list");

    if (!container) return;

    const selectedMonth = getAnalyticsMonth();

    const topExpenses = transactions
        .filter(transaction =>
            transaction.type === "expense" &&
            String(transaction.date).startsWith(selectedMonth)
        )
        .sort((a, b) => Number(b.amount) - Number(a.amount))
        .slice(0, 5);

    container.innerHTML = "";

    if (topExpenses.length === 0) {
        container.textContent = "No expenses recorded for this month.";
        return;
    }

    const highestAmount = Number(topExpenses[0].amount);

    topExpenses.forEach((transaction, index) => {
        const amount = Number(transaction.amount);

        const percentage = highestAmount > 0
            ? (amount / highestAmount) * 100
            : 0;

        const item = document.createElement("div");
        item.className = "top-expense-item";

        const details = document.createElement("div");
        details.className = "top-expense-details";

        const title = document.createElement("span");
        title.className = "top-expense-title";
        title.textContent = `${index + 1}. ${transaction.title}`;

        const amountText = document.createElement("strong");
        amountText.textContent = formatCurrency(amount);

        const category = document.createElement("p");
        category.textContent =
            `${transaction.category} · ${formatDisplayDate(transaction.date)}`;

        const progress = document.createElement("div");
        progress.className = "top-expense-progress";

        const fill = document.createElement("div");
        fill.className = "top-expense-fill";
        fill.style.width = `${percentage}%`;

        details.append(title, amountText);
        progress.appendChild(fill);
        item.append(details, category, progress);

        container.appendChild(item);
    });
}

/* =================================
   INCOME INSIGHTS
================================= */

function renderIncomeInsights() {
    const selectedMonth = getAnalyticsMonth();

    const monthlyTransactions = transactions.filter(transaction =>
        String(transaction.date).startsWith(selectedMonth)
    );

    const income = monthlyTransactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = monthlyTransactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const netSavings = income - expenses;

    const savingsRate = income > 0 ? (netSavings / income) * 100 : 0;

    // FIX: removed the local formatCurrency that always printed ₹
    setElementText("analytics-income", formatCurrency(income));
    setElementText("analytics-net-savings", formatCurrency(netSavings));
    setElementText("analytics-savings-rate", `${savingsRate.toFixed(1)}%`);
}
