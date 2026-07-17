// Smart Expense Tracker JavaScript
// This script handles transactions, storage, UI updates, and filtering.

// Get DOM elements for later use
const transactionForm = document.getElementById('transaction-form');
const titleInput = document.getElementById('transaction-title');
const amountInput = document.getElementById('transaction-amount');
const typeInput = document.getElementById('transaction-type');
const messageElement = document.getElementById('form-message');
const transactionList = document.getElementById('transaction-list');
const totalBalance = document.getElementById('total-balance');
const totalIncome = document.getElementById('total-income');
const totalExpense = document.getElementById('total-expense');
const incomeSubtotal = document.getElementById('income-subtotal');
const expenseSubtotal = document.getElementById('expense-subtotal');
const grandTotal = document.getElementById('grand-total');
const transactionCount = document.getElementById('transaction-count');
const searchInput = document.getElementById('search-input');
const filterButtons = document.querySelectorAll('.nav-button');

// Application state variables
let transactions = [];
let activeFilter = 'all';
let searchTerm = '';

// Load transactions from local storage when the page opens
const loadTransactions = () => {
  const savedData = localStorage.getItem('smartExpenseTrackerTransactions');
  if (!savedData) return [];

  try {
    const parsedData = JSON.parse(savedData);
    return Array.isArray(parsedData) ? parsedData : [];
  } catch (error) {
    console.error('Failed to parse localStorage data', error);
    return [];
  }
};

// Save the current transaction array to local storage
const saveTransactions = () => {
  localStorage.setItem('smartExpenseTrackerTransactions', JSON.stringify(transactions));
};

// Format numbers into local currency string
const formatCurrency = (value) => {
  return value.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  });
};

// Create a readable date and time string for each transaction
const formatDateTime = (timestamp) => {
  const date = new Date(timestamp);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };

  return date.toLocaleString('en-US', options);
};

// Show a temporary validation or success message below the form
const showMessage = (text, isError = true) => {
  messageElement.textContent = text;
  messageElement.style.color = isError ? 'var(--danger)' : 'var(--success)';

  setTimeout(() => {
    messageElement.textContent = '';
  }, 3500);
};

// Update dashboard totals and transaction count
const updateSummary = (items) => {
  const incomeTotal = items
    .filter((transaction) => transaction.type === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const expenseTotal = items
    .filter((transaction) => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const balance = incomeTotal - expenseTotal;
  const combinedTotal = incomeTotal + expenseTotal;

  totalIncome.textContent = formatCurrency(incomeTotal);
  totalExpense.textContent = formatCurrency(expenseTotal);
  totalBalance.textContent = formatCurrency(balance);
  transactionCount.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;

  if (incomeSubtotal) {
    incomeSubtotal.textContent = formatCurrency(incomeTotal);
  }
  if (expenseSubtotal) {
    expenseSubtotal.textContent = formatCurrency(expenseTotal);
  }
  if (grandTotal) {
    grandTotal.textContent = formatCurrency(combinedTotal);
  }
};

// Build a single list item for a transaction
const createTransactionItem = (transaction) => {
  const listItem = document.createElement('li');
  listItem.className = 'transaction-item';
  listItem.dataset.id = transaction.id;

  const details = document.createElement('div');
  details.className = 'transaction-details';

  const title = document.createElement('p');
  title.className = 'transaction-title';
  title.textContent = transaction.title;

  const meta = document.createElement('span');
  meta.className = 'transaction-meta';
  meta.textContent = `${transaction.type.toUpperCase()} • ${formatDateTime(transaction.date)}`;

  details.append(title, meta);

  const amount = document.createElement('p');
  amount.className = `transaction-amount ${
    transaction.type === 'income' ? 'amount-income' : 'amount-expense'
  }`;
  amount.textContent = transaction.type === 'income' ? `+${formatCurrency(transaction.amount)}` : `-${formatCurrency(transaction.amount)}`;

  const deleteButton = document.createElement('button');
  deleteButton.className = 'delete-button';
  deleteButton.textContent = 'Remove';
  deleteButton.setAttribute('aria-label', `Delete ${transaction.title}`);
  deleteButton.addEventListener('click', () => deleteTransaction(transaction.id));

  listItem.append(details, amount, deleteButton);
  return listItem;
};

// Render the currently visible transactions using active filter and search input
const renderTransactions = () => {
  const filteredTransactions = transactions
    .filter((transaction) => {
      if (activeFilter === 'income') return transaction.type === 'income';
      if (activeFilter === 'expense') return transaction.type === 'expense';
      return true;
    })
    .filter((transaction) => transaction.title.toLowerCase().includes(searchTerm.toLowerCase()));

  transactionList.innerHTML = '';

  if (filteredTransactions.length === 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.className = 'transaction-item';
    emptyMessage.textContent = 'No matching transactions found.';
    transactionList.appendChild(emptyMessage);
  } else {
    filteredTransactions.forEach((transaction) => {
      transactionList.appendChild(createTransactionItem(transaction));
    });
  }

  updateSummary(transactions);
};

// Add a new transaction to the app state and save it
const addTransaction = (title, amount, type) => {
  const newTransaction = {
    id: Date.now().toString(),
    title: title.trim(),
    amount: Number(amount),
    type,
    date: Date.now(),
  };

  transactions.unshift(newTransaction);
  saveTransactions();
  renderTransactions();
  showMessage('Transaction added successfully', false);
};

// Remove a transaction by its unique id
const deleteTransaction = (transactionId) => {
  transactions = transactions.filter((transaction) => transaction.id !== transactionId);
  saveTransactions();
  renderTransactions();
  showMessage('Transaction removed', false);
};

// Handle the form submission event and validate inputs
const handleFormSubmit = (event) => {
  event.preventDefault();

  const title = titleInput.value;
  const amount = amountInput.value;
  const type = typeInput.value;

  if (!title.trim()) {
    showMessage('Please enter a transaction title.');
    return;
  }

  const numericAmount = Number(amount);
  if (amount === '' || Number.isNaN(numericAmount)) {
    showMessage('Amount is required and must be a number.');
    return;
  }

  if (numericAmount <= 0) {
    showMessage('Amount must be greater than zero.');
    return;
  }

  addTransaction(title, numericAmount, type);
  transactionForm.reset();
};

// Update active filter buttons visually and refresh the list
const updateActiveFilter = (filterType) => {
  activeFilter = filterType;

  filterButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.filter === filterType);
  });

  renderTransactions();
};

// Listen for filter button clicks
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const selectedFilter = button.dataset.filter;
    updateActiveFilter(selectedFilter);
  });
});

// Listen for search input to filter transactions instantly
searchInput.addEventListener('input', (event) => {
  searchTerm = event.target.value;
  renderTransactions();
});

// Initialize application state and render saved data
const init = () => {
  transactions = loadTransactions();
  renderTransactions();
};

transactionForm.addEventListener('submit', handleFormSubmit);
init();
