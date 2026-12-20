let transactions = [];

/* =================================
   NEXUS — TRANSACTIONS
================================= */

async function initializeTransactions() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    // Attach the form first, so adding transactions works
    // even if loading the old ones fails.
    setupTransactionForm(user);

    // Load transactions belonging to the logged-in user
    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

    if (error) {
        console.error("TRANSACTION DATABASE ERROR:", error);
        showToast("Database error: " + error.message, "error");
    }

    transactions = data || [];

    refreshTransactionViews();
}

function setupTransactionForm(user) {
    const form = document.getElementById("transaction-form");

    if (!form) return;

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const type = document.querySelector(
            'input[name="type"]:checked'
        )?.value;

        const amount = Number(
            document.getElementById("transaction-amount").value
        );

        const title = document
            .getElementById("transaction-title")
            .value.trim();

        const category = document.getElementById(
            "transaction-category"
        ).value;

        const date = document.getElementById("transaction-date").value;

        const notes = document
            .getElementById("transaction-notes")
            .value.trim();

        // FIX: also catches NaN and a missing type
        if (
            !type ||
            !title ||
            !category ||
            !date ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            showToast("Please enter valid transaction details.", "warning");
            return;
        }

        const modal = document.getElementById("transaction-modal");
        const editingId = modal.dataset.editingId;

        const transactionData = { type, amount, title, category, date, notes };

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
            let savedTransaction;

            if (editingId) {
                // user_id is not sent on update (it never changes)
                const { data, error } = await supabaseClient
                    .from("transactions")
                    .update(transactionData)
                    .eq("id", editingId)
                    .eq("user_id", user.id)
                    .select()
                    .single();

                if (error) throw error;

                savedTransaction = data;

                // FIX: compare as strings, because dataset values are strings
                transactions = transactions.map(item =>
                    String(item.id) === String(editingId)
                        ? savedTransaction
                        : item
                );
            } else {
                const { data, error } = await supabaseClient
                    .from("transactions")
                    .insert({ ...transactionData, user_id: user.id })
                    .select()
                    .single();

                if (error) throw error;

                savedTransaction = data;
                transactions.unshift(savedTransaction);
            }

            delete modal.dataset.editingId;
            form.reset();
            modal.classList.remove("active");

            refreshTransactionViews();

            showToast(
                editingId
                    ? "Transaction updated successfully!"
                    : "Transaction added successfully!",
                "success"
            );
        } catch (error) {
            console.error("Transaction save error:", error);
            showToast("Could not save transaction: " + error.message, "error");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.removeAttribute("aria-busy");
                submitButton.innerHTML = originalButtonHTML;
            }
        }
    });
}

function refreshTransactionViews() {
    updateSummary();

    renderTransactions();
    renderSpendingChart();
    renderMonthlyTrend();
    renderAnalyticsSummary();
    renderMonthlyComparison();
    renderBudgets();
    renderTopExpenses();
    renderIncomeInsights();
    renderRecentActivity();

    // FIX: the duplicate savings calculation was removed from here.
    // updateSummary() already sets the savings number.
}

function formatDisplayDate(dateString) {
    const parsed = new Date(dateString + "T00:00:00");

    if (Number.isNaN(parsed.getTime())) return dateString;

    return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function renderTransactions() {
    const list = document.getElementById("transaction-list");

    if (!list) return;

    list.innerHTML = "";

    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const categoryFilter = document.getElementById(
        "transaction-category-filter"
    );

    const searchTerm = searchInput?.value.toLowerCase().trim() || "";
    const selectedType = typeFilter?.value || "all";
    const selectedCategory = categoryFilter?.value || "all";

    const filteredTransactions = transactions.filter(transaction => {
        const matchesSearch =
            transaction.title.toLowerCase().includes(searchTerm) ||
            transaction.category.toLowerCase().includes(searchTerm);

        const matchesType =
            selectedType === "all" || transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            transaction.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    filteredTransactions.forEach(transaction => {
        const row = document.createElement("div");

        row.className = "advanced-transaction-row";

        row.innerHTML = `
            <span class="transaction-description"></span>
            <span class="transaction-category"></span>
            <span class="transaction-date"></span>
            <strong class="transaction-amount"></strong>

            <div class="transaction-actions">
                <button class="edit-transaction-btn" aria-label="Edit transaction">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="delete-transaction-btn" aria-label="Delete transaction">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;

        row.querySelector(".transaction-description").textContent =
            transaction.title;

        row.querySelector(".transaction-category").textContent =
            transaction.category;

        row.querySelector(".transaction-date").textContent =
            formatDisplayDate(transaction.date);

        const amount = row.querySelector(".transaction-amount");

        amount.textContent = `${
            transaction.type === "income" ? "+" : "-"
        }${formatCurrency(transaction.amount)}`;

        amount.classList.add(transaction.type);

        row.querySelector(".edit-transaction-btn").addEventListener(
            "click",
            () => editTransaction(transaction.id)
        );

        row.querySelector(".delete-transaction-btn").addEventListener(
            "click",
            () => deleteTransaction(transaction.id)
        );

        list.appendChild(row);
    });

    const emptyState = document.getElementById("transaction-empty-state");

    if (emptyState) {
        emptyState.hidden = filteredTransactions.length > 0;
    }
}

function editTransaction(id) {
    const transaction = transactions.find(
        item => String(item.id) === String(id)
    );

    if (!transaction) return;

    document.getElementById("transaction-title").value = transaction.title;
    document.getElementById("transaction-amount").value = transaction.amount;
    document.getElementById("transaction-category").value =
        transaction.category;
    document.getElementById("transaction-date").value = transaction.date;
    document.getElementById("transaction-notes").value =
        transaction.notes || "";

    const typeInput = document.querySelector(
        `input[name="type"][value="${transaction.type}"]`
    );

    if (typeInput) {
        typeInput.checked = true;
    }

    const modal = document.getElementById("transaction-modal");

    modal.dataset.editingId = id;

    modal.querySelector(".modal-header h2").textContent = "Edit transaction";

    modal.querySelector(".modal-submit").innerHTML =
        '<i class="fa-solid fa-check"></i> Update transaction';

    modal.classList.add("active");
}

async function deleteTransaction(id) {
    const confirmed = confirm("Delete this transaction?");

    if (!confirmed) return;

    // FIX: same user source as the rest of the app
    const user = await window.nexusAuthReady;

    if (!user) {
        showToast("User session not found. Please log in again.", "warning");
        return;
    }

    const { data, error } = await supabaseClient
        .from("transactions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id");

    if (error) {
        console.error("DELETE ERROR:", error);
        showToast("Delete failed: " + error.message, "error");
        return;
    }

    if (!data || data.length === 0) {
        // FIX: finished the unfinished message
        showToast(
            "Could not delete this transaction. Please refresh and try again.",
            "warning"
        );
        return;
    }

    transactions = transactions.filter(
        transaction => String(transaction.id) !== String(id)
    );

    refreshTransactionViews();

    showToast("Transaction deleted successfully!", "success");
}

function updateSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    const balance = income - expenses;

    document.getElementById("total-income").textContent =
        formatCurrency(income);

    document.getElementById("total-expenses").textContent =
        formatCurrency(expenses);

    document.getElementById("total-balance").textContent =
        formatCurrency(balance);

    const savingsElement = document.getElementById("total-savings");

    if (savingsElement) {
        savingsElement.textContent = formatCurrency(balance);
    }
}

function initializeTransactionFilters() {
    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const categoryFilter = document.getElementById(
        "transaction-category-filter"
    );

    searchInput?.addEventListener("input", renderTransactions);
    typeFilter?.addEventListener("change", renderTransactions);
    categoryFilter?.addEventListener("change", renderTransactions);
}

function exportTransactionsCSV() {
    if (!transactions.length) {
        showToast("No transactions available to export.", "info");
        return;
    }

    const headers = ["Title", "Type", "Amount", "Category", "Date", "Notes"];

    const rows = transactions.map(transaction => [
        transaction.title,
        transaction.type,
        transaction.amount,
        transaction.category,
        transaction.date,
        transaction.notes || ""
    ]);

    // FIX: stops Excel from running text that starts with = + - @ as a formula
    const escapeCSV = value => {
        let text = String(value ?? "");

        if (/^[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    // FIX: BOM at the start so Excel reads ₹ and other characters properly
    const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nexus-transactions.csv";
    link.click();

    // FIX: wait a moment so the download is not cancelled
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
