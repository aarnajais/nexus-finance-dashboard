
let transactions = [];


async function initializeTransactions() {
    const user = await window.nexusAuthReady;

    if (!user) return;

    // Load transactions belonging to the logged-in user
    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

if (error) {
    console.error("TRANSACTION DATABASE ERROR:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
    });

showToast("Database error: " + error.message, "error");    return;
}

    transactions = data || [];

    const form = document.getElementById("transaction-form");

    if (form) {
        form.addEventListener("submit", async function(event) {
            event.preventDefault();

            const type = document.querySelector(
                'input[name="type"]:checked'
            ).value;

            const amount = Number(
                document.getElementById("transaction-amount").value
            );

            const title = document.getElementById(
                "transaction-title"
            ).value.trim();

            const category = document.getElementById(
                "transaction-category"
            ).value;

            const date = document.getElementById(
                "transaction-date"
            ).value;

            const notes = document.getElementById(
                "transaction-notes"
            ).value.trim();

            if (!title || !category || !date || amount <= 0) {
showToast("Please enter valid transaction details.", "warning");                return;
            }

            const modal = document.getElementById("transaction-modal");
            const editingId = modal.dataset.editingId;

            const transactionData = {
                type,
                amount,
                title,
                category,
                date,
                notes,
                user_id: user.id
            };

            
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
                    const { data, error } = await supabaseClient
                        .from("transactions")
                        .update(transactionData)
                        .eq("id", editingId)
                        .eq("user_id", user.id)
                        .select()
                        .single();

                    if (error) throw error;

                    savedTransaction = data;

                    transactions = transactions.map(item =>
                        item.id === editingId
                            ? savedTransaction
                            : item
                    );

                } else {
                    const { data, error } = await supabaseClient
                        .from("transactions")
                        .insert(transactionData)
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
            } 
finally {
    if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-busy");
        submitButton.innerHTML = originalButtonHTML;
    }
}

        });
    }

    refreshTransactionViews();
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

    // Refresh savings summary
    const savingsElement = document.getElementById("total-savings");

    if (savingsElement) {
        const income = transactions
            .filter(item => item.type === "income")
            .reduce((total, item) => total + Number(item.amount), 0);

        const expenses = transactions
            .filter(item => item.type === "expense")
            .reduce((total, item) => total + Number(item.amount), 0);

        savingsElement.textContent =
            `₹${(income - expenses).toLocaleString("en-IN")}`;
    }
}




function renderTransactions() {
    const list = document.getElementById("transaction-list");

    if (!list) return;

    list.innerHTML = "";

    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const categoryFilter = document.getElementById("transaction-category-filter");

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
            transaction.date;

        const amount = row.querySelector(".transaction-amount");

        amount.textContent =
            `${transaction.type === "income" ? "+" : "-"}₹${transaction.amount.toLocaleString("en-IN")}`;

        amount.classList.add(transaction.type);

        row.querySelector(".edit-transaction-btn")
    .addEventListener("click", () => {
        editTransaction(transaction.id);
    });

        row.querySelector(".delete-transaction-btn")
            .addEventListener("click", () => {
                deleteTransaction(transaction.id);
            });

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

    document.getElementById("transaction-title").value =
        transaction.title;

    document.getElementById("transaction-amount").value =
        transaction.amount;

    document.getElementById("transaction-category").value =
        transaction.category;

    document.getElementById("transaction-date").value =
        transaction.date;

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

modal.querySelector(".modal-header h2").textContent =
    "Edit transaction";

modal.querySelector(".modal-submit").innerHTML =
    '<i class="fa-solid fa-check"></i> Update transaction';

modal.classList.add("active");
}



async function deleteTransaction(id) {
    const confirmed = confirm("Delete this transaction?");

    if (!confirmed) return;

    const user = window.currentUser;

    console.log("Deleting transaction:", id);
    console.log("Current user:", user?.id);

    if (!user) {
showToast("User session not found. Please log in again.", "warning");        return;
    }

    const { data, error } = await supabaseClient
        .from("transactions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id");

    if (error) {
        console.error("DELETE ERROR:", error);
showToast("Delete failed: " + error.message, "error");        return;
    }

    console.log("Deleted records:", data);

    if (!data || data.length === 0) {
showToast("No record was deleted. Check the transaction ...", "warning");        return;
    }

    transactions = transactions.filter(
        transaction => String(transaction.id) !== String(id)
    );

    refreshTransactionViews();

showToast("Transaction deleted successfully!", "success");}




function updateSummary() {
    console.log("Transactions currently loaded:", transactions.length);

    const income = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    const balance = income - expenses;

    document.getElementById("total-income").textContent =
        `₹${income.toLocaleString("en-IN")}`;

    document.getElementById("total-expenses").textContent =
        `₹${expenses.toLocaleString("en-IN")}`;

    document.getElementById("total-balance").textContent =
        `₹${balance.toLocaleString("en-IN")}`;

    const savingsElement = document.getElementById("total-savings");

    if (savingsElement) {
        savingsElement.textContent =
            `₹${balance.toLocaleString("en-IN")}`;
    }
}



function initializeTransactionFilters() {
    const searchInput = document.getElementById("transaction-search");
    const typeFilter = document.getElementById("transaction-type-filter");
    const categoryFilter = document.getElementById("transaction-category-filter");

    searchInput?.addEventListener("input", renderTransactions);
    typeFilter?.addEventListener("change", renderTransactions);
    categoryFilter?.addEventListener("change", renderTransactions);
}

function exportTransactionsCSV() {
    if (!transactions.length) {
showToast("No transactions available to export.", "info");        return;
    }

    const headers = [
        "Title",
        "Type",
        "Amount",
        "Category",
        "Date",
        "Notes"
    ];

    const rows = transactions.map(transaction => [
        transaction.title,
        transaction.type,
        transaction.amount,
        transaction.category,
        transaction.date,
        transaction.notes || ""
    ]);

    const escapeCSV = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nexus-transactions.csv";
    link.click();

    URL.revokeObjectURL(url);
}