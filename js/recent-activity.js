
/* =========================================
   NEXUS — RECENT ACTIVITY
========================================= */

function renderRecentActivity() {

    const list = document.getElementById("recent-activity-list");

    if (!list) return;

    const allTransactions = Array.isArray(transactions)
        ? [...transactions]
        : [];

    if (allTransactions.length === 0) {
        list.innerHTML = `
            <p class="recent-activity-empty">
                No transactions yet. Add your first transaction to see it here.
            </p>
        `;
        return;
    }

    const latestTransactions = allTransactions
        .filter(item => item && item.date)
        .sort((a, b) =>
            new Date(b.date + "T00:00:00") -
            new Date(a.date + "T00:00:00")
        )
        .slice(0, 5);

    if (latestTransactions.length === 0) {
        list.innerHTML = `
            <p class="recent-activity-empty">
                No recent transactions available.
            </p>
        `;
        return;
    }

    // CURRENCY SETTINGS

    const preferences = JSON.parse(
        localStorage.getItem("nexus-preferences") || "{}"
    );

    const currency = preferences.currency || "INR";

    const formatter = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 0
    });

    list.replaceChildren();

    // RENDER TRANSACTIONS

    latestTransactions.forEach(transaction => {

        const isIncome = transaction.type === "income";

        const row = document.createElement("div");
        row.className = "recent-activity-item";

        // ICON

        const icon = document.createElement("div");

        icon.className = `recent-activity-icon ${
            isIncome ? "income" : "expense"
        }`;

        icon.innerHTML = isIncome
            ? '<i class="fa-solid fa-arrow-down"></i>'
            : '<i class="fa-solid fa-arrow-up"></i>';

        // DETAILS

        const details = document.createElement("div");
        details.className = "recent-activity-details";

        const title = document.createElement("strong");
        title.textContent = transaction.title || "Untitled transaction";

        const meta = document.createElement("span");

        const date = new Date(transaction.date + "T00:00:00");

        const dateLabel = Number.isNaN(date.getTime())
            ? transaction.date
            : date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short"
            });

        meta.textContent = `${
            transaction.category || "Uncategorized"
        } · ${dateLabel}`;

        details.append(title, meta);

        // AMOUNT

        const amount = document.createElement("strong");

        amount.className = `recent-activity-amount ${
            isIncome ? "income" : "expense"
        }`;

        amount.textContent = `${
            isIncome ? "+" : "−"
        }${formatter.format(Number(transaction.amount) || 0)}`;

        // ADD ROW

        row.append(icon, details, amount);

        list.appendChild(row);

    });
}


// =========================================
// INITIALIZE RECENT ACTIVITY
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    const transactionList = document.getElementById("transaction-list");

    // Initial render
    renderRecentActivity();

    // Watch existing transaction list for updates
    if (transactionList) {

        const observer = new MutationObserver(() => {
            renderRecentActivity();
        });

        observer.observe(transactionList, {
            childList: true,
            subtree: true
        });

    }

    // Refresh after currency preferences are saved
    document.getElementById("save-preferences")
        ?.addEventListener("click", () => {
            renderRecentActivity();
        });

});
