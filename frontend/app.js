
"use strict";

// The API address is supplied by config.js, loaded before this file.
const message = document.querySelector("#message");
const accountCards = document.querySelector("#account-cards");
const transactionRows = document.querySelector("#transaction-rows");
const transactionCount = document.querySelector("#transaction-count");
const tableSummary = document.querySelector("#table-summary");

const searchInput = document.querySelector("#search");
const accountFilter = document.querySelector("#account-filter");
const formAccount = document.querySelector("#form-account");

const dialog = document.querySelector("#transaction-dialog");
const form = document.querySelector("#new-transaction");
const submitButton = document.querySelector("#submit-transaction");
const formError = document.querySelector("#form-error");

function showFormError(text) {
  formError.textContent = text;
}

let transactions = [];
let accounts = [];

const moneyFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  return moneyFormatter.format(Number(value));
}

function showMessage(text, kind = "info") {
  message.textContent = text;
  message.className = text ? kind : "";
}

function createElement(tag, className, value) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (value !== undefined) {
    element.textContent = String(value);
  }

  return element;
}

function formatDate(value) {
  const parts = value.split("-");

  if (parts.length !== 3) {
    return value;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Produce a useful error message for 400, 404, 422 and 500.
async function errorMessage(response) {
  const prefix = `${response.status} ${response.statusText}`;

  if (!response.headers.get("content-type")?.includes("application/json")) {
    return prefix;
  }

  let body;

  try {
    body = await response.json();
  } catch {
    return prefix;
  }

  if (typeof body.detail === "string") {
    return `${prefix}: ${body.detail}`;
  }

  if (Array.isArray(body.detail)) {
    const problems = body.detail.map((problem) => {
      const field = (problem.loc || [])
        .filter((part) => part !== "body")
        .join(".");

      return `${field || "Input"}: ${problem.msg}`;
    });

    return `${prefix}: ${problems.join("; ")}`;
  }

  return prefix;
}

// All API calls use this function.
async function callApi(path, options = {}) {
  let response;

  try {
    response = await fetch(API_BASE + path, options);
  } catch {
    throw new Error(
      `Cannot connect to the API at ${API_BASE}. ` +
      "Make sure the FastAPI server is running."
    );
  }

  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Load accounts into dashboard cards and dropdowns.
function renderAccounts() {
  accountCards.replaceChildren();

  if (accounts.length === 0) {
    accountCards.append(
      createElement(
        "p",
        "empty-state",
        "No accounts yet. Import your ledger CSV to get started."
      )
    );
  }

  for (const account of accounts) {
    const card = createElement("article", "account-card");
    const header = createElement("div", "account-card-top");

    const name = createElement(
      "span",
      "account-name",
      account.name
    );

    const icon = createElement(
      "span",
      "account-icon",
      account.name.toLowerCase().includes("sav") ? "◎" : "▣"
    );

    header.append(name, icon);

    const balance = createElement(
      "div",
      "account-balance",
      formatMoney(account.balance)
    );

    const caption = createElement(
      "div",
      "account-caption",
      "Current account balance"
    );

    card.append(header, balance, caption);
    accountCards.append(card);
  }

  // Populate the dropdowns using real account names.
  const selectedFilter = accountFilter.value;

  accountFilter.replaceChildren(
    new Option("All accounts", "")
  );

  formAccount.replaceChildren(
    new Option("Select an account", "")
  );

  for (const account of accounts) {
    accountFilter.add(new Option(account.name, account.name));
    formAccount.add(new Option(account.name, account.name));
  }

  if (accounts.some((a) => a.name === selectedFilter)) {
    accountFilter.value = selectedFilter;
  }

  document.querySelector("#open-form").disabled =
    accounts.length === 0;
}

// Filter and sort transactions in the browser.
function filteredTransactions() {
  const search = searchInput.value.trim().toLowerCase();
  const account = accountFilter.value;

  return transactions
    .filter((transaction) => {
      const matchesAccount =
        !account || transaction.account === account;

      const searchable = [
        transaction.description,
        transaction.category,
        transaction.account,
        transaction.date,
        transaction.id,
      ]
        .join(" ")
        .toLowerCase();

      return matchesAccount && searchable.includes(search);
    })
    .sort((a, b) => {
      const byDate = b.date.localeCompare(a.date);
      return byDate || b.id - a.id;
    });
}

// Render transaction rows without inserting untrusted HTML.
function renderTransactions() {
  const visible = filteredTransactions();

  transactionRows.replaceChildren();

  transactionCount.textContent =
    `${transactions.length} record${transactions.length === 1 ? "" : "s"}`;

  tableSummary.textContent =
    `Showing ${visible.length} of ${transactions.length} transactions`;

  if (visible.length === 0) {
    const row = document.createElement("tr");

    const cell = createElement(
      "td",
      "empty-state",
      transactions.length === 0
        ? "No transactions found. Your ledger is empty."
        : "No transactions match your search."
    );

    cell.colSpan = 6;
    row.append(cell);
    transactionRows.append(row);
    return;
  }

  for (const transaction of visible) {
    const row = document.createElement("tr");

    const description = createElement(
      "td",
      "transaction-description",
      transaction.description
    );

    const date = createElement(
      "td",
      "",
      formatDate(transaction.date)
    );

    const account = createElement(
      "td",
      "",
      transaction.account
    );

    const categoryCell = document.createElement("td");
    categoryCell.append(
      createElement(
        "span",
        "category-badge",
        transaction.category
      )
    );

    const amount = createElement(
      "td",
      `amount ${Number(transaction.amount) >= 0 ? "positive" : "negative"}`,
      formatMoney(transaction.amount)
    );

    const actions = createElement("td", "actions");
    const deleteButton = createElement(
      "button",
      "delete-button",
      "Delete"
    );

    deleteButton.type = "button";
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${transaction.description}`
    );

    deleteButton.addEventListener("click", () => {
      deleteTransaction(transaction);
    });

    actions.append(deleteButton);

    row.append(
      description,
      date,
      account,
      categoryCell,
      amount,
      actions
    );

    transactionRows.append(row);
  }
}

// Load the actual data from FastAPI.
async function refresh() {
  try {
    const [accountData, transactionData] = await Promise.all([
      callApi("/accounts"),
      callApi("/transactions"),
    ]);

    accounts = accountData;
    transactions = transactionData;

    renderAccounts();
    renderTransactions();
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// Delete a transaction only after user confirmation.
async function deleteTransaction(transaction) {
  const confirmed = window.confirm(
    `Delete "${transaction.description}" (${formatMoney(transaction.amount)})?\n\n` +
    "This action cannot be undone."
  );

  if (!confirmed) {
    return;
  }

  try {
    await callApi(`/transactions/${transaction.id}`, {
      method: "DELETE",
    });

    await refresh();
    showMessage(
      `Transaction #${transaction.id} was deleted successfully.`,
      "success"
    );
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// Use the local date rather than UTC to avoid date shifts.
function localToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Open and close the new transaction form.
function openForm() {
  form.reset();
  showFormError("");
  form.elements.date.value = localToday();
  dialog.showModal();
}

function closeForm() {
  dialog.close();
}

document.querySelector("#open-form").addEventListener(
  "click",
  openForm
);

document.querySelector("#close-form").addEventListener(
  "click",
  closeForm
);

document.querySelector("#cancel-form").addEventListener(
  "click",
  closeForm
);

document.querySelector("#refresh").addEventListener(
  "click",
  async () => {
    showMessage("");
    await refresh();
  }
);

// Re-render locally when the user searches or filters.
searchInput.addEventListener("input", renderTransactions);
accountFilter.addEventListener("change", renderTransactions);

// Submit the transaction as JSON to FastAPI.
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!form.reportValidity()) {
    return;
  }

  const transaction = Object.fromEntries(new FormData(form));

  const amountPattern = /^[+-]?\d+(\.\d{1,2})?$/;

  if (!amountPattern.test(transaction.amount.trim())) {
    showFormError(
      "Please enter a valid amount with at most two decimal places."
    );
    form.elements.amount.focus();
    return;
  }

  showFormError("");

  transaction.amount = transaction.amount.trim();

  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  try {
    const created = await callApi("/transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(transaction),
    });

    closeForm();
    await refresh();

    showMessage(
      `Transaction #${created.id} was added successfully.`,
      "success"
    );
  } catch (error) {
  showFormError(error.message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Save transaction";
  }
});

// Load the dashboard when the page first opens.
refresh();
