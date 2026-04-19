// public/script.js - Frontend logic using fetch() to call the Express API

const API = '/ingredients';

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Show a temporary feedback message below the form */
function showMessage(text, type = 'success') {
  const el = document.getElementById('form-message');
  el.textContent = text;
  el.className = `form-message ${type}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

/** Format a date string (YYYY-MM-DD) to a readable format */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Map status key → display label */
const STATUS_LABELS = {
  expired:       'Expired',
  critical_soon: 'Critical',
  soon:          'Soon',
  normal:        'Fresh',
};

/** Map status key → CSS class */
const STATUS_CLASSES = {
  expired:       'status-expired',
  critical_soon: 'status-critical',
  soon:          'status-soon',
  normal:        'status-normal',
};

// ── Load & Render ─────────────────────────────────────────────────────────────

/** Fetch all ingredients from the API and render the table */
async function loadIngredients() {
  try {
    const res = await fetch(API);
    const data = await res.json();
    renderTable(data);
  } catch (err) {
    console.error('Failed to load ingredients:', err);
  }
}

/** Render the ingredient rows into the table */
function renderTable(ingredients) {
  const tbody = document.getElementById('table-body');
  const countEl = document.getElementById('item-count');

  countEl.textContent = `${ingredients.length} item${ingredients.length !== 1 ? 's' : ''}`;

  if (ingredients.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No ingredients yet. Add one above!</td></tr>`;
    return;
  }

  tbody.innerHTML = ingredients.map((item, index) => {
    const statusClass = STATUS_CLASSES[item.status] || 'status-normal';
    const statusLabel = STATUS_LABELS[item.status] || item.status;
    const daysTag = item.daysLeft < 0
      ? `<span class="days-tag">(${Math.abs(item.daysLeft)}d ago)</span>`
      : `<span class="days-tag">(${item.daysLeft}d left)</span>`;

    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td>${escapeHtml(item.quantity)}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${formatDate(item.expiry_date)}</td>
        <td>
          <span class="status-pill ${statusClass}">${statusLabel}</span>
          ${daysTag}
        </td>
        <td>
          <div class="action-group">
            <button class="btn-edit"   onclick="openEditModal(${item.id}, '${escapeHtml(item.name)}', '${escapeHtml(item.quantity)}', '${escapeHtml(item.category)}', '${item.expiry_date.toString().slice(0,10)}')">Edit</button>
            <button class="btn-delete" onclick="deleteIngredient(${item.id})">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/** Escape HTML to prevent XSS */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Add Ingredient ─────────────────────────────────────────────────────────────

async function addIngredient() {
  const name        = document.getElementById('name').value.trim();
  const quantity    = document.getElementById('quantity').value.trim();
  const category    = document.getElementById('category').value;
  const expiry_date = document.getElementById('expiry_date').value;

  if (!name || !quantity || !category || !expiry_date) {
    showMessage('Please fill in all fields.', 'error');
    return;
  }

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, quantity, category, expiry_date }),
    });

    const data = await res.json();

    if (res.ok) {
      showMessage(`✔ "${name}" added to your pantry!`, 'success');
      // Clear form fields
      document.getElementById('name').value = '';
      document.getElementById('quantity').value = '';
      document.getElementById('category').value = '';
      document.getElementById('expiry_date').value = '';
      loadIngredients();
    } else {
      showMessage(data.error || 'Failed to add ingredient.', 'error');
    }
  } catch (err) {
    showMessage('Network error. Is the server running?', 'error');
  }
}

// ── Delete Ingredient ──────────────────────────────────────────────────────────

async function deleteIngredient(id) {
  if (!confirm('Delete this ingredient?')) return;

  try {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (res.ok) {
      loadIngredients();
    } else {
      alert(data.error || 'Failed to delete.');
    }
  } catch (err) {
    alert('Network error.');
  }
}

// ── Edit Modal ─────────────────────────────────────────────────────────────────

function openEditModal(id, name, quantity, category, expiryDate) {
  document.getElementById('edit-id').value       = id;
  document.getElementById('edit-name').value     = name;
  document.getElementById('edit-quantity').value = quantity;
  document.getElementById('edit-category').value = category;
  document.getElementById('edit-expiry').value   = expiryDate;

  document.getElementById('edit-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('edit-modal').classList.add('hidden');
}

async function saveEdit() {
  const id          = document.getElementById('edit-id').value;
  const name        = document.getElementById('edit-name').value.trim();
  const quantity    = document.getElementById('edit-quantity').value.trim();
  const category    = document.getElementById('edit-category').value;
  const expiry_date = document.getElementById('edit-expiry').value;

  if (!name || !quantity || !category || !expiry_date) {
    alert('Please fill in all fields.');
    return;
  }

  try {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, quantity, category, expiry_date }),
    });

    const data = await res.json();

    if (res.ok) {
      closeModal();
      loadIngredients();
    } else {
      alert(data.error || 'Failed to update.');
    }
  } catch (err) {
    alert('Network error.');
  }
}

// Close modal if clicking outside the box
document.getElementById('edit-modal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// ── Init ───────────────────────────────────────────────────────────────────────
loadIngredients();