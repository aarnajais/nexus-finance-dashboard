
let spendingChart = null;

function initializeAnalytics() {
    renderSpendingChart();
    renderMonthlyTrend();
    renderAnalyticsSummary();
    renderTopExpenses();
    renderIncomeInsights();

    const monthInput = document.getElementById("analytics-month");
    if (monthInput) {
        monthInput.value = new Date().toISOString().slice(0, 7);
        monthInput.addEventListener("change", () => {    renderMonthlyComparison();renderTopExpenses(); renderIncomeInsights();});
}
}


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


// Calculate selected date range

const now = new Date();

const currentMonthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
);

let startDate;
let endDate = currentMonthStart;

switch (selectedPeriod.trim().toLowerCase()) {

    case "this-month":
    case "this month":
        startDate = currentMonthStart;
        break;

    case "last-month":
    case "last month":
        startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 1,
            1
        );
        endDate = startDate;
        break;

    case "last-3-months":
    case "last 3 months":
        startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 2,
            1
        );
        break;

    default:
        startDate = currentMonthStart;
}

const formatMonth = date =>
    `${date.getFullYear()}-${String(
        date.getMonth() + 1
    ).padStart(2, "0")}`;

const startKey = formatMonth(startDate);
const endKey = formatMonth(endDate);

const filteredTransactions = transactions.filter(transaction => {
    if (transaction.type !== "expense" || !transaction.date) {
        return false;
    }

    const transactionMonth = String(transaction.date).slice(0, 7);

    return transactionMonth >= startKey &&
           transactionMonth <= endKey;
});


    // Calculate category-wise spending
    const categoryTotals = {};

    filteredTransactions.forEach(transaction => {
        categoryTotals[transaction.category] =
            (categoryTotals[transaction.category] || 0) +
            Number(transaction.amount);
    });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    let canvas = document.getElementById("spending-canvas");

    if (!canvas) {
        chartElement.innerHTML = `
            <canvas id="spending-canvas"></canvas>
        `;

        canvas = document.getElementById("spending-canvas");
    }

    if (spendingChart) {
        spendingChart.destroy();
    }

    const total = values.reduce((sum, value) => sum + value, 0);

    // Center text plugin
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
            ctx.fillStyle = document.documentElement.dataset.theme === "light"
    ? "#647089"
    : "#AAB0C0";
            ctx.fillText("TOTAL SPENT", centerX, centerY - 15);

            ctx.font = "bold 23px Arial";
            ctx.fillStyle = "#D4AF37";

            ctx.fillText(
                `₹${total.toLocaleString("en-IN")}`,
                centerX,
                centerY + 13
            );

            ctx.restore();
        }
    };

    // Create doughnut chart
    spendingChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: labels.length ? labels : ["No expenses yet"],

            datasets: [{
                data: values.length ? values : [1],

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

                borderColor: document.documentElement.dataset.theme === "light"
    ? "#FFFFFF"
    : "#111D30",
                borderWidth: 4,
                hoverOffset: 12,
                borderRadius: 5
            }]
        },

        

        options: {
            plugins: [centerTextPlugin],
            responsive: true,
            maintainAspectRatio: false,
            cutout: "74%",

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: document.documentElement.dataset.theme === "light"
    ? "#566078"
    : "#AAB0C0",
                        padding: 18,
                        usePointStyle: true,
                        pointStyle: "circle",

                        font: {
                            size: 12
                        }
                    }
                },

                tooltip: {
                    backgroundColor: "#17243A",
                    titleColor: "#FFFFFF",
                    bodyColor: "#D4AF37",
                    padding: 14,
                    cornerRadius: 10,

                    callbacks: {
                        label: function(context) {
                            const amount = Number(context.raw);

                            const percentage = total > 0
                                ? ((amount / total) * 100).toFixed(1)
                                : "0.0";

                            return ` ₹${amount.toLocaleString("en-IN")} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}



let monthlyTrendChart = null;

function renderMonthlyTrend() {
    const canvas = document.getElementById("monthly-trend-chart");

    if (!canvas || typeof Chart === "undefined") return;

    const monthlyData = {};

    // Create the last six months
    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        const key = `${date.getFullYear()}-${String(
            date.getMonth() + 1
        ).padStart(2, "0")}`;

        monthlyData[key] = {
            label: date.toLocaleDateString("en-IN", {
                month: "short"
            }),
            income: 0,
            expenses: 0
        };
    }

    transactions.forEach(transaction => {
        const key = transaction.date.slice(0, 7);

        if (!monthlyData[key]) return;

        if (transaction.type === "income") {
            monthlyData[key].income += transaction.amount;
        } else {
            monthlyData[key].expenses += transaction.amount;
        }
    });

    const months = Object.values(monthlyData);

    if (monthlyTrendChart) {
        monthlyTrendChart.destroy();
    }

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
                        color: document.documentElement.dataset.theme === "light"
    ? "#566078"
    : "#aab0c0",
                        usePointStyle: true,
                        padding: 20
                    }
                }
            },

            scales: {
                x: {
                   ticks: {
    color: document.documentElement.dataset.theme === "light"
        ? "#566078"
        : "#8991a5"
},
                    grid: { display: false }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: document.documentElement.dataset.theme === "light"
    ? "#566078"
    : "#8991a5",
                        callback: value => "₹" +
                            value.toLocaleString("en-IN")
                    },
                    grid: {
                        color: document.documentElement.dataset.theme === "light"
    ? "rgba(20,30,60,0.08)"
    : "rgba(255,255,255,0.06)"
                    }
                }
            }
        }
    });
}


function renderAnalyticsSummary() {

    const expenses = transactions.filter(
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
        (sum, transaction) => sum + Number(transaction.amount), 0
    );

    const average = totalExpenses / new Date().getDate();

    const largest = expenses.reduce(
        (max, transaction) =>
            Number(transaction.amount) > Number(max?.amount || 0)
                ? transaction
                : max,
        null
    );

    const now = new Date();

    const monthlyCount = transactions.filter(transaction => {
        const date = new Date(transaction.date + "T00:00:00");

        return date.getMonth() === now.getMonth() &&
               date.getFullYear() === now.getFullYear();
    }).length;

    document.getElementById("highest-category").textContent =
        highestCategory ? highestCategory[0] : "None";

    document.getElementById("highest-category-amount").textContent =
        highestCategory
            ? `₹${highestCategory[1].toLocaleString("en-IN")}`
            : "₹0";

    document.getElementById("daily-average").textContent =
        `₹${Math.round(average).toLocaleString("en-IN")}`;

    document.getElementById("largest-expense").textContent =
        largest
            ? `₹${Number(largest.amount).toLocaleString("en-IN")}`
            : "₹0";

    document.getElementById("largest-expense-title").textContent =
        largest ? largest.title : "No transactions";

    document.getElementById("monthly-transactions").textContent =
        monthlyCount;
}

let budgets = [];


async function initializeBudgets() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    const now = new Date();
    const monthStart = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        "01"
    ].join("-");

    const { data, error } = await supabaseClient
        .from("budgets")
        .select("*")
        .eq("user_id", user.id)
        .eq("month", monthStart);

    if (error) {
        console.error("Budget loading error:", error);
showToast("Could not load budgets.", "error");        return;
    }

    budgets = data.map(item => ({
        id: item.id,
        category: item.category,
        limit: Number(item.monthly_limit)
    }));

    const form = document.getElementById("budget-form");
    const openButton = document.getElementById("add-budget-btn");
    const closeButton = document.getElementById("close-budget-modal");
    const modal = document.getElementById("budget-modal");

    if (!form || !openButton || !closeButton || !modal) {
        renderBudgets();
        return;
    }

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

    if (!category || limit <= 0) {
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
            .upsert({
                user_id: user.id,
                category,
                monthly_limit: limit,
                month: monthStart
            }, {
                onConflict: "user_id,category,month"
            })
            .select()
            .single();

        if (error) throw error;

        const existingIndex = budgets.findIndex(
            budget => budget.category === category
        );

        const updatedBudget = {
            id: savedBudget.id,
            category: savedBudget.category,
            limit: Number(savedBudget.monthly_limit)
        };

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
    renderBudgets();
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

    budgets.forEach(budget => {
        const spent = transactions
            .filter(transaction =>
                transaction.type === "expense" &&
                transaction.category === budget.category &&
                transaction.date.slice(0, 7) ===
                    new Date().toISOString().slice(0, 7)
            )
            .reduce((total, transaction) => total + transaction.amount, 0);

const percentage = (spent / budget.limit) * 100;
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
            `₹${spent.toLocaleString("en-IN")} spent`;

        card.querySelector(".limit-amount").textContent =
            `₹${budget.limit.toLocaleString("en-IN")}`;

        const fill = card.querySelector(".budget-progress-fill");
        fill.style.width = `${progress}%`;

        if (percentage > 100) {
            fill.classList.add("over-budget");
        }

        const remaining = budget.limit - spent;

        card.querySelector(".remaining-amount").textContent =
            remaining >= 0
                ? `₹${remaining.toLocaleString("en-IN")} remaining`
                : `₹${Math.abs(remaining).toLocaleString("en-IN")} over limit`;

        budgetList.appendChild(card);
    });
}

let savingsGoals = [];


async function initializeSavingsGoals() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("savings_goals")
        .select("*")
        .eq("user_id", user.id);

    if (error) {
        console.error("Savings goals loading error:", error);
showToast("Could not load savings goals.", "error");        return;
    }

    savingsGoals = data.map(item => ({
        id: item.id,
        name: item.title,
        target: Number(item.target_amount),
        saved: Number(item.current_amount)
    }));

    const form = document.getElementById("goal-form");
    const openButton = document.getElementById("add-goal-btn");
    const closeButton = document.getElementById("close-goal-modal");
    const modal = document.getElementById("goal-modal");

    if (!form || !openButton || !closeButton || !modal) {
        renderSavingsGoals();
        return;
    }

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

    if (!name || target <= 0 || saved < 0 || saved > target) {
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
renderSavingsGoals();
}



async function saveSavingsGoals(goal) {
    const user = window.currentUser;

    if (!user) return false;

    const { error } = await supabaseClient
        .from("savings_goals")
        .update({
            current_amount: goal.saved
        })
        .eq("id", goal.id)
        .eq("user_id", user.id);

    if (error) {
        console.error("Savings contribution error:", error);
showToast("Could not update savings: " + error.message, "error");        return false;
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
        const percentage = Math.min(
            (goal.saved / goal.target) * 100,
            100
        );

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
            `₹${goal.saved.toLocaleString("en-IN")} saved`;

        card.querySelector(".goal-target").textContent =
            `₹${goal.target.toLocaleString("en-IN")}`;

        card.querySelector(".savings-progress-fill").style.width =
            `${percentage}%`;

        card.querySelector(".goal-percentage").textContent =
            `${percentage.toFixed(1)}% completed`;

        
card.querySelector(".contribute-btn").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const remaining = goal.target - goal.saved;

    if (remaining <= 0) {
        showToast("You've already completed this goal!", "warning");
        return;
    }

    const contribution = Number(
        prompt(`How much would you like to add? Remaining: ₹${remaining}`)
    );

    if (!Number.isFinite(contribution) || contribution <= 0) {
        return;
    }

    if (contribution > remaining) {
        showToast("That amount is greater than the remaining target.", "warning");
        return;
    }

    const previousSaved = goal.saved;
    const originalButtonHTML = button.innerHTML;

    goal.saved += contribution;

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

    try {
        const updated = await saveSavingsGoals(goal);

        if (!updated) {
            goal.saved = previousSaved;
            return;
        }

        showToast("Savings contribution added successfully!", "success");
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
});

        list.appendChild(card);
    });
}


function renderMonthlyComparison() {
    const monthInput = document.getElementById("analytics-month");

    if (!monthInput) return;

    const selectedMonth = monthInput.value ||
        new Date().toISOString().slice(0, 7);

    const [year, month] = selectedMonth.split("-").map(Number);

    const currentStart = new Date(year, month - 1, 1);
    const previousStart = new Date(year, month - 2, 1);

    const previousMonthKey =
        `${previousStart.getFullYear()}-${String(previousStart.getMonth() + 1).padStart(2, "0")}`;

    const currentExpenses = transactions
        .filter(t => t.type === "expense" && t.date.startsWith(selectedMonth))
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const previousExpenses = transactions
        .filter(t => t.type === "expense" && t.date.startsWith(previousMonthKey))
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const formatCurrency = amount =>
        `₹${amount.toLocaleString("en-IN")}`;

    document.getElementById("selected-month-expenses").textContent =
        formatCurrency(currentExpenses);

    document.getElementById("previous-month-expenses").textContent =
        formatCurrency(previousExpenses);

    const changeElement = document.getElementById("monthly-expense-change");
    const messageElement = document.getElementById("monthly-expense-message");

    if (previousExpenses === 0) {
        changeElement.textContent = "—";
        messageElement.textContent = "No previous month spending to compare";
    } else {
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
}


function renderTopExpenses() {
    const container = document.getElementById("top-expenses-list");
    const monthInput = document.getElementById("analytics-month");

    if (!container) return;

    const selectedMonth = monthInput?.value ||
        new Date().toISOString().slice(0, 7);

    const topExpenses = transactions
        .filter(transaction =>
            transaction.type === "expense" &&
            transaction.date.startsWith(selectedMonth)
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
        amountText.textContent =
            `₹${amount.toLocaleString("en-IN")}`;

        const category = document.createElement("p");
        category.textContent =
            `${transaction.category} · ${transaction.date}`;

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


function renderIncomeInsights() {
    const monthInput = document.getElementById("analytics-month");

    const selectedMonth = monthInput?.value ||
        new Date().toISOString().slice(0, 7);

    const monthlyTransactions = transactions.filter(
        t => t.date.startsWith(selectedMonth)
    );

    const income = monthlyTransactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = monthlyTransactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const netSavings = income - expenses;

    const savingsRate = income > 0
        ? (netSavings / income) * 100
        : 0;

    const formatCurrency = amount =>
        `₹${amount.toLocaleString("en-IN")}`;

    document.getElementById("analytics-income").textContent =
        formatCurrency(income);

    document.getElementById("analytics-net-savings").textContent =
        formatCurrency(netSavings);

    document.getElementById("analytics-savings-rate").textContent =
        `${savingsRate.toFixed(1)}%`;
}

function refreshAnalyticsCharts() {
    renderSpendingChart();
    renderMonthlyTrend();
}