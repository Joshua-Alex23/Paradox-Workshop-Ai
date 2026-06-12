const STORAGE_KEY = "personal-expense-tracker-expenses";

const form = document.querySelector("#expenseForm");
const amountInput = document.querySelector("#amount");
const descriptionInput = document.querySelector("#description");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const formError = document.querySelector("#formError");
const expenseRows = document.querySelector("#expenseRows");
const expenseCount = document.querySelector("#expenseCount");
const clearAllButton = document.querySelector("#clearAll");
const monthFilter = document.querySelector("#monthFilter");
const yearFilter = document.querySelector("#yearFilter");
const grandTotal = document.querySelector("#grandTotal");
const monthTotal = document.querySelector("#monthTotal");
const yearTotal = document.querySelector("#yearTotal");
const categoryTotals = document.querySelector("#categoryTotals");

const categories = [
  "Food",
  "Transport",
  "Bills",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Travel",
  "Other",
];

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

let expenses = loadExpenses();

function loadExpenses() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) {
      return [];
    }

    return stored
      .filter((expense) => {
        return (
          expense &&
          Number.isFinite(Number(expense.amount)) &&
          typeof expense.description === "string" &&
          isValidDateString(expense.date)
        );
      })
      .map((expense) => ({
        id: String(expense.id || createId()),
        amount: Number(expense.amount),
        description: expense.description.trim(),
        category: normalizeCategory(expense.category),
        date: expense.date,
      }));
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function isValidDateString(value) {
  const parts = getDateParts(value);
  if (!parts) {
    return false;
  }

  const date = new Date(parts.year, parts.monthIndex, parts.day);
  return (
    date.getFullYear() === parts.year &&
    date.getMonth() === parts.monthIndex &&
    date.getDate() === parts.day
  );
}

function parseExpenseDate(value) {
  const parts = getDateParts(value);
  return new Date(parts.year, parts.monthIndex, parts.day);
}

function getDateParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

function getExpenseYear(expense) {
  return parseExpenseDate(expense.date).getFullYear();
}

function getExpenseMonth(expense) {
  return parseExpenseDate(expense.date).getMonth();
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function sumExpenses(items) {
  return items.reduce((total, expense) => total + expense.amount, 0);
}

function normalizeCategory(value) {
  if (typeof value !== "string") {
    return "Other";
  }

  const category = value.trim();
  return categories.includes(category) ? category : "Other";
}

function renderCategoryOptions() {
  categoryInput.innerHTML = categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("");
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function renderFilters() {
  const now = new Date();
  const selectedMonth = monthFilter.value || String(now.getMonth());
  const selectedYear = yearFilter.value || String(now.getFullYear());
  const expenseYears = expenses.map(getExpenseYear);
  const years = Array.from(new Set([now.getFullYear(), ...expenseYears])).sort((a, b) => b - a);

  monthFilter.innerHTML = monthNames
    .map((month, index) => {
      const selected = String(index) === selectedMonth ? "selected" : "";
      return `<option value="${index}" ${selected}>${month}</option>`;
    })
    .join("");

  yearFilter.innerHTML = years
    .map((year) => {
      const selected = String(year) === selectedYear ? "selected" : "";
      return `<option value="${year}" ${selected}>${year}</option>`;
    })
    .join("");
}

function renderExpenses() {
  const sortedExpenses = [...expenses].sort((a, b) => {
    return parseExpenseDate(b.date) - parseExpenseDate(a.date);
  });

  expenseRows.innerHTML = sortedExpenses
    .map((expense) => {
      const date = dateFormatter.format(parseExpenseDate(expense.date));
      return `
        <tr>
          <td>${escapeHtml(expense.description)}</td>
          <td><span class="category-pill">${escapeHtml(expense.category)}</span></td>
          <td>${date}</td>
          <td class="amount-cell">${formatCurrency(expense.amount)}</td>
          <td class="action-cell">
            <button class="delete-button" type="button" data-delete-id="${expense.id}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");

  document.body.classList.toggle("is-empty", expenses.length === 0);
  expenseCount.textContent =
    expenses.length === 0
      ? "No expenses yet."
      : `${expenses.length} expense${expenses.length === 1 ? "" : "s"} recorded.`;
}

function renderTotals() {
  const selectedMonth = Number(monthFilter.value);
  const selectedYear = Number(yearFilter.value);
  const yearlyExpenses = expenses.filter((expense) => getExpenseYear(expense) === selectedYear);
  const monthlyExpenses = yearlyExpenses.filter((expense) => getExpenseMonth(expense) === selectedMonth);

  grandTotal.textContent = formatCurrency(sumExpenses(expenses));
  yearTotal.textContent = formatCurrency(sumExpenses(yearlyExpenses));
  monthTotal.textContent = formatCurrency(sumExpenses(monthlyExpenses));
  renderCategoryTotals(monthlyExpenses);
}

function renderCategoryTotals(items) {
  const totals = categories
    .map((category) => ({
      category,
      total: sumExpenses(items.filter((expense) => expense.category === category)),
    }))
    .filter((item) => item.total > 0);

  if (totals.length === 0) {
    categoryTotals.innerHTML = '<p class="category-empty">No spending in the selected month.</p>';
    return;
  }

  categoryTotals.innerHTML = totals
    .sort((a, b) => b.total - a.total)
    .map((item) => {
      return `
        <div class="category-total-row">
          <span>${escapeHtml(item.category)}</span>
          <strong>${formatCurrency(item.total)}</strong>
        </div>
      `;
    })
    .join("");
}

function render() {
  renderFilters();
  renderExpenses();
  renderTotals();
  clearAllButton.disabled = expenses.length === 0;
}

function setDefaultDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  dateInput.value = `${year}-${month}-${day}`;
}

function getFormExpense() {
  const amount = Number(amountInput.value);
  const description = descriptionInput.value.trim();
  const category = normalizeCategory(categoryInput.value);
  const date = dateInput.value;

  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Enter an amount greater than zero." };
  }

  if (!description) {
    return { error: "Enter a short description." };
  }

  if (!category) {
    return { error: "Choose a category." };
  }

  if (!isValidDateString(date)) {
    return { error: "Choose a valid expense date." };
  }

  return {
    expense: {
      id: createId(),
      amount: Math.round(amount * 100) / 100,
      description,
      category,
      date,
    },
  };
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = getFormExpense();

  if (result.error) {
    formError.textContent = result.error;
    return;
  }

  expenses.push(result.expense);
  saveExpenses();
  form.reset();
  setDefaultDate();
  formError.textContent = "";
  render();
  descriptionInput.focus();
});

expenseRows.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-id]");
  if (!deleteButton) {
    return;
  }

  expenses = expenses.filter((expense) => expense.id !== deleteButton.dataset.deleteId);
  saveExpenses();
  render();
});

clearAllButton.addEventListener("click", () => {
  if (expenses.length === 0) {
    return;
  }

  const shouldClear = confirm("Delete all saved expenses?");
  if (!shouldClear) {
    return;
  }

  expenses = [];
  saveExpenses();
  render();
});

monthFilter.addEventListener("change", renderTotals);
yearFilter.addEventListener("change", renderTotals);

setDefaultDate();
renderCategoryOptions();
render();
