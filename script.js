// Aplikasi Keuangan Keluarga
class FinanceManager {
  constructor() {
    this.transactions = this.loadTransactions();
    this.currentFilter = null;
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setDefaultDates();
    this.updateDashboard();
    this.displayRecentTransactions();
    this.displayAllTransactions();
  }

  setupEventListeners() {
    // Tab navigation
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) =>
        this.switchTab(e.target.dataset.tab)
      );
    });

    // Form submissions
    document
      .getElementById("incomeForm")
      .addEventListener("submit", (e) => this.handleIncomeSubmit(e));
    document
      .getElementById("expenseForm")
      .addEventListener("submit", (e) => this.handleExpenseSubmit(e));

    // Filter functions
    document
      .getElementById("filterBtn")
      .addEventListener("click", () => this.applyFilter());
    document
      .getElementById("clearFilterBtn")
      .addEventListener("click", () => this.clearFilter());
  }

  setDefaultDates() {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("incomeDate").value = today;
    document.getElementById("expenseDate").value = today;
  }

  switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.remove("active");
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");

    // Update tab content
    document.querySelectorAll(".tab-content").forEach((content) => {
      content.classList.remove("active");
    });
    document.getElementById(tabName).classList.add("active");

    // Refresh data when switching to report tab
    if (tabName === "report") {
      this.displayAllTransactions();
      this.updateReportSummary();
    }
  }

  handleIncomeSubmit(e) {
    e.preventDefault();

    const amount = parseFloat(document.getElementById("incomeAmount").value);
    const category = document.getElementById("incomeCategory").value;
    const description = document.getElementById("incomeDescription").value;
    const date = document.getElementById("incomeDate").value;

    if (!amount || !category || !date) {
      this.showNotification(
        "Mohon lengkapi semua field yang wajib diisi!",
        "error"
      );
      return;
    }

    const transaction = {
      id: this.generateId(),
      type: "income",
      amount: amount,
      category: category,
      description: description || "",
      date: date,
      timestamp: new Date().getTime(),
    };

    this.addTransaction(transaction);
    this.showNotification("Pemasukan berhasil ditambahkan!", "success");
    this.resetForm("incomeForm");
    this.setDefaultDates();
  }

  handleExpenseSubmit(e) {
    e.preventDefault();

    const amount = parseFloat(document.getElementById("expenseAmount").value);
    const category = document.getElementById("expenseCategory").value;
    const description = document.getElementById("expenseDescription").value;
    const date = document.getElementById("expenseDate").value;

    if (!amount || !category || !date) {
      this.showNotification(
        "Mohon lengkapi semua field yang wajib diisi!",
        "error"
      );
      return;
    }

    const transaction = {
      id: this.generateId(),
      type: "expense",
      amount: amount,
      category: category,
      description: description || "",
      date: date,
      timestamp: new Date().getTime(),
    };

    this.addTransaction(transaction);
    this.showNotification("Pengeluaran berhasil ditambahkan!", "success");
    this.resetForm("expenseForm");
    this.setDefaultDates();
  }

  addTransaction(transaction) {
    this.transactions.push(transaction);
    this.saveTransactions();
    this.updateDashboard();
    this.displayRecentTransactions();
    this.displayAllTransactions();
    this.updateReportSummary();
  }

  deleteTransaction(id) {
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
      this.transactions = this.transactions.filter((t) => t.id !== id);
      this.saveTransactions();
      this.updateDashboard();
      this.displayRecentTransactions();
      this.displayAllTransactions();
      this.updateReportSummary();
      this.showNotification("Transaksi berhasil dihapus!", "success");
    }
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  resetForm(formId) {
    document.getElementById(formId).reset();
  }

  updateDashboard() {
    const { totalIncome, totalExpense, balance } = this.calculateTotals();

    document.getElementById("totalIncome").textContent =
      this.formatCurrency(totalIncome);
    document.getElementById("totalExpense").textContent =
      this.formatCurrency(totalExpense);
    document.getElementById("totalBalance").textContent =
      this.formatCurrency(balance);

    // Update balance color
    const balanceElement = document.getElementById("totalBalance");
    balanceElement.style.color = balance >= 0 ? "#fbbf24" : "#ef4444";
  }

  calculateTotals(transactions = this.transactions) {
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    return { totalIncome, totalExpense, balance };
  }

  displayRecentTransactions() {
    const recentTransactions = [...this.transactions]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5);

    const container = document.getElementById("recentTransactionsList");

    if (recentTransactions.length === 0) {
      container.innerHTML = '<p class="no-data">Belum ada transaksi</p>';
      return;
    }

    container.innerHTML = recentTransactions
      .map((transaction) => this.createTransactionHTML(transaction))
      .join("");
  }

  displayAllTransactions() {
    const transactionsToShow = this.currentFilter
      ? this.getFilteredTransactions()
      : this.transactions;

    const sortedTransactions = [...transactionsToShow].sort(
      (a, b) => b.timestamp - a.timestamp
    );

    const container = document.getElementById("allTransactionsList");

    if (sortedTransactions.length === 0) {
      container.innerHTML = '<p class="no-data">Belum ada transaksi</p>';
      return;
    }

    container.innerHTML = sortedTransactions
      .map((transaction) => this.createTransactionHTML(transaction, true))
      .join("");
  }

  createTransactionHTML(transaction, showActions = false) {
    const date = new Date(transaction.date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const actionsHTML = showActions
      ? `
            <div class="transaction-actions">
                <button class="btn btn-danger btn-small" onclick="financeManager.deleteTransaction('${transaction.id}')">
                    Hapus
                </button>
            </div>
        `
      : "";

    return `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-header">
                    <div class="transaction-amount ${transaction.type}">
                        ${
                          transaction.type === "income" ? "+" : "-"
                        } ${this.formatCurrency(transaction.amount)}
                    </div>
                    <div class="transaction-category">${
                      transaction.category
                    }</div>
                </div>
                ${
                  transaction.description
                    ? `<div class="transaction-description">${transaction.description}</div>`
                    : ""
                }
                <div class="transaction-date">${date}</div>
                ${actionsHTML}
            </div>
        `;
  }

  applyFilter() {
    const monthInput = document.getElementById("reportMonth").value;
    if (!monthInput) {
      this.showNotification("Pilih bulan untuk filter!", "error");
      return;
    }

    this.currentFilter = monthInput;
    this.displayAllTransactions();
    this.updateReportSummary();
    this.showNotification("Filter berhasil diterapkan!", "success");
  }

  clearFilter() {
    this.currentFilter = null;
    document.getElementById("reportMonth").value = "";
    this.displayAllTransactions();
    this.updateReportSummary();
    this.showNotification("Filter dihapus!", "success");
  }

  getFilteredTransactions() {
    if (!this.currentFilter) return this.transactions;

    const [year, month] = this.currentFilter.split("-");

    return this.transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.date);
      const transactionYear = transactionDate.getFullYear().toString();
      const transactionMonth = (transactionDate.getMonth() + 1)
        .toString()
        .padStart(2, "0");

      return transactionYear === year && transactionMonth === month;
    });
  }

  updateReportSummary() {
    const transactionsToAnalyze = this.currentFilter
      ? this.getFilteredTransactions()
      : this.transactions;

    const { totalIncome, totalExpense, balance } = this.calculateTotals(
      transactionsToAnalyze
    );

    document.getElementById("reportTotalIncome").textContent =
      this.formatCurrency(totalIncome);
    document.getElementById("reportTotalExpense").textContent =
      this.formatCurrency(totalExpense);

    const balanceElement = document.getElementById("reportBalance");
    balanceElement.textContent = this.formatCurrency(balance);
    balanceElement.className = balance >= 0 ? "income-text" : "expense-text";
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  showNotification(message, type = "success") {
    const notification = document.getElementById("notification");
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.add("show");

    setTimeout(() => {
      notification.classList.remove("show");
    }, 3000);
  }

  saveTransactions() {
    try {
      // Simpan ke localStorage jika tersedia
      if (typeof Storage !== "undefined") {
        localStorage.setItem(
          "familyFinanceTransactions",
          JSON.stringify(this.transactions)
        );
      }
    } catch (error) {
      console.warn("Tidak dapat menyimpan ke localStorage:", error);
    }
  }

  loadTransactions() {
    try {
      // Muat dari localStorage jika tersedia
      if (typeof Storage !== "undefined") {
        const saved = localStorage.getItem("familyFinanceTransactions");
        return saved ? JSON.parse(saved) : [];
      }
    } catch (error) {
      console.warn("Tidak dapat memuat dari localStorage:", error);
    }
    return [];
  }

  // Export data ke JSON
  exportData() {
    const dataStr = JSON.stringify(this.transactions, null, 2);
    const dataUri =
      "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

    const exportFileDefaultName = `keuangan-keluarga-${
      new Date().toISOString().split("T")[0]
    }.json`;

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
  }

  // Import data dari JSON
  importData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedTransactions = JSON.parse(e.target.result);
        if (Array.isArray(importedTransactions)) {
          if (
            confirm("Data akan menimpa semua transaksi yang ada. Lanjutkan?")
          ) {
            this.transactions = importedTransactions;
            this.saveTransactions();
            this.updateDashboard();
            this.displayRecentTransactions();
            this.displayAllTransactions();
            this.updateReportSummary();
            this.showNotification("Data berhasil diimpor!", "success");
          }
        } else {
          this.showNotification("Format file tidak valid!", "error");
        }
      } catch (error) {
        this.showNotification("Error membaca file!", "error");
      }
    };
    reader.readAsText(file);
  }

  // Reset semua data
  resetAllData() {
    if (
      confirm(
        "Apakah Anda yakin ingin menghapus SEMUA data? Tindakan ini tidak dapat dibatalkan!"
      )
    ) {
      if (confirm("Konfirmasi sekali lagi: Semua transaksi akan dihapus!")) {
        this.transactions = [];
        this.saveTransactions();
        this.updateDashboard();
        this.displayRecentTransactions();
        this.displayAllTransactions();
        this.updateReportSummary();
        this.showNotification("Semua data berhasil dihapus!", "success");
      }
    }
  }

  // Statistik kategori
  getCategoryStats(type = "expense") {
    const categoryTransactions = this.transactions.filter(
      (t) => t.type === type
    );
    const categoryTotals = {};

    categoryTransactions.forEach((transaction) => {
      if (!categoryTotals[transaction.category]) {
        categoryTotals[transaction.category] = 0;
      }
      categoryTotals[transaction.category] += transaction.amount;
    });

    return Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: (
          (amount /
            categoryTransactions.reduce((sum, t) => sum + t.amount, 0)) *
          100
        ).toFixed(1),
      }));
  }

  // Analisis bulanan
  getMonthlyAnalysis() {
    const monthlyData = {};

    this.transactions.forEach((transaction) => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { income: 0, expense: 0 };
      }

      monthlyData[monthKey][transaction.type] += transaction.amount;
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        income: data.income,
        expense: data.expense,
        balance: data.income - data.expense,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }
}

// Fungsi utilitas untuk PWA
function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("SW registered: ", registration);
        })
        .catch((registrationError) => {
          console.log("SW registration failed: ", registrationError);
        });
    });
  }
}

// Inisialisasi aplikasi
let financeManager;

document.addEventListener("DOMContentLoaded", () => {
  financeManager = new FinanceManager();
  registerServiceWorker();

  // Handle install prompt
  let deferredPrompt;
  window.addEventListener("beforeinstallprompt", (e) => {
    deferredPrompt = e;
    // Tampilkan tombol install jika diperlukan
  });

  // Handle keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case "1":
          e.preventDefault();
          financeManager.switchTab("dashboard");
          break;
        case "2":
          e.preventDefault();
          financeManager.switchTab("income");
          break;
        case "3":
          e.preventDefault();
          financeManager.switchTab("expense");
          break;
        case "4":
          e.preventDefault();
          financeManager.switchTab("report");
          break;
      }
    }
  });
});
