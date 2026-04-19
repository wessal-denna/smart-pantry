// ============================================================
//  app.js — Smart Ingredient Manager
//  Backend: Node.js + Express + MySQL (all in one file)
// ============================================================
 
const express = require('express');
const mysql   = require('mysql2/promise');
const path    = require('path');
 
const app  = express();
const PORT = 3000;
 
// ------------------------------------------------------------
// Middleware
// ------------------------------------------------------------
app.use(express.json());                                      // parse JSON request bodies
app.use(express.static(path.join(__dirname, 'public')));      // serve HTML/CSS/JS from /public
 
 
// ------------------------------------------------------------
// Database Connection
// ------------------------------------------------------------
const db = mysql.createPool({
  host:     'localhost',
  user:     'root',       // change to your MySQL username
  password: '',           // change to your MySQL password
  database: 'ingredient_manager'
});
 
 
// ------------------------------------------------------------
// Helper Function: Compute Expiry Status
// Given an expiry date, return status + days left.
// ------------------------------------------------------------
function getExpiryStatus(expiryDate) {
  const today  = new Date();
  today.setHours(0, 0, 0, 0);                        // ignore time, compare dates only
 
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
 
  const diffMs   = expiry - today;                    // difference in milliseconds
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));  // convert to days
 
  let status;
  if (daysLeft < 0)       status = 'expired';
  else if (daysLeft <= 1) status = 'critical_soon';
  else if (daysLeft <= 3) status = 'soon';
  else                    status = 'normal';
 
  return { status, daysLeft };
}
 
 
// ------------------------------------------------------------
// Helper Function: Sort Priority
// expired=0, critical_soon=1, soon=2, normal=3
// ------------------------------------------------------------
function getSortPriority(status) {
  const order = { expired: 0, critical_soon: 1, soon: 2, normal: 3 };
  return order[status];
}
 
 
// ============================================================
//  ROUTES
// ============================================================
 
 
// ------------------------------------------------------------
// GET /ingredients
// Fetch all ingredients, add expiry status, sort by urgency
// ------------------------------------------------------------
app.get('/ingredients', async (req, res) => {
  try {
    // 1. Get all rows from the database
    const [rows] = await db.query('SELECT * FROM ingredients');
 
    // 2. Add computed expiry status to each ingredient
    const ingredients = rows.map(ingredient => {
      const { status, daysLeft } = getExpiryStatus(ingredient.expiry_date);
      return { ...ingredient, status, daysLeft };
    });
 
    // 3. Sort: expired first → critical → soon → normal
    ingredients.sort((a, b) => getSortPriority(a.status) - getSortPriority(b.status));
 
    // 4. Send the result as JSON
    res.json(ingredients);
 
  } catch (error) {
    console.error('Error fetching ingredients:', error);
    res.status(500).json({ error: 'Failed to fetch ingredients' });
  }
});
 
 
// ------------------------------------------------------------
// GET /ingredients/:id
// Fetch a single ingredient by its ID
// ------------------------------------------------------------
app.get('/ingredients/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Query the database for the ingredient
    const [rows] = await db.query('SELECT * FROM ingredients WHERE id = ?', [id]);

    // 2. Check if it exists
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ingredient not found' });
    }

    // 3. Add expiry status
    const ingredient = rows[0];
    const { status, daysLeft } = getExpiryStatus(ingredient.expiry_date);

    res.json({ ...ingredient, status, daysLeft });

  } catch (error) {
    console.error('Error fetching ingredient by ID:', error);
    res.status(500).json({ error: 'Failed to fetch ingredient' });
  }
});
// ------------------------------------------------------------
// POST /ingredients
// Add a new ingredient to the database
// ------------------------------------------------------------
app.post('/ingredients', async (req, res) => {
  try {
    // 1. Get data sent from the frontend form
    const { name, quantity, expiry_date, category } = req.body;
 
    // 2. Basic validation — make sure nothing is empty
    if (!name || !quantity || !expiry_date || !category) {
      return res.status(400).json({ error: 'All fields are required' });
    }
 
    // 3. Insert into database
    const [result] = await db.query(
      'INSERT INTO ingredients (name, quantity, expiry_date, category) VALUES (?, ?, ?, ?)',
      [name, quantity, expiry_date, category]
    );
 
    // 4. Respond with success + the new row's ID
    res.status(201).json({ message: 'Ingredient added', id: result.insertId });
 
  } catch (error) {
    console.error('Error adding ingredient:', error);
    res.status(500).json({ error: 'Failed to add ingredient' });
  }
});
 
 
// ------------------------------------------------------------
// PUT /ingredients/:id
// Update an existing ingredient by ID
// ------------------------------------------------------------
app.put('/ingredients/:id', async (req, res) => {
  try {
    // 1. Get the ID from the URL and the new data from the request body
    const { id } = req.params;
    const { name, quantity, expiry_date, category } = req.body;
 
    // 2. Basic validation
    if (!name || !quantity || !expiry_date || !category) {
      return res.status(400).json({ error: 'All fields are required' });
    }
 
    // 3. Run the UPDATE query
    const [result] = await db.query(
      'UPDATE ingredients SET name = ?, quantity = ?, expiry_date = ?, category = ? WHERE id = ?',
      [name, quantity, expiry_date, category, id]
    );
 
    // 4. Check if any row was actually updated
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ingredient not found' });
    }
 
    res.json({ message: 'Ingredient updated' });
 
  } catch (error) {
    console.error('Error updating ingredient:', error);
    res.status(500).json({ error: 'Failed to update ingredient' });
  }
});
 
 
// ------------------------------------------------------------
// DELETE /ingredients/:id
// Remove an ingredient from the database by ID
// ------------------------------------------------------------
app.delete('/ingredients/:id', async (req, res) => {
  try {
    // 1. Get the ID from the URL
    const { id } = req.params;
 
    // 2. Run the DELETE query
    const [result] = await db.query(
      'DELETE FROM ingredients WHERE id = ?',
      [id]
    );
 
    // 3. Check if any row was deleted
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ingredient not found' });
    }
 
    res.json({ message: 'Ingredient deleted' });
 
  } catch (error) {
    console.error('Error deleting ingredient:', error);
    res.status(500).json({ error: 'Failed to delete ingredient' });
  }
});
 
 
// ------------------------------------------------------------
// Start the Server
// ------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});