-- ============================================================
--  setup.sql — Smart Ingredient Manager
-- ============================================================

-- Step 1: Create the database
CREATE DATABASE IF NOT EXISTS ingredient_manager;

-- Step 2: Select the database
USE ingredient_manager;

-- Step 3: Create the ingredients table
CREATE TABLE IF NOT EXISTS ingredients (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  quantity    VARCHAR(100) NOT NULL,
  expiry_date DATE         NOT NULL,
  category    VARCHAR(80)  NOT NULL,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- Step 4: Insert sample data for testing
--   CURDATE() = today's date in MySQL
INSERT INTO ingredients (name, quantity, expiry_date, category) VALUES
  ('Milk',         '1 L',   CURDATE() - INTERVAL 2 DAY,  'Dairy'),       -- expired (2 days ago)
  ('Yogurt',       '500g',  CURDATE() + INTERVAL 1 DAY,  'Dairy'),       -- critical (1 day left)
  ('Spinach',      '200g',  CURDATE() + INTERVAL 3 DAY,  'Vegetables'),  -- soon (3 days left)
  ('Chicken',      '1 kg',  CURDATE() + INTERVAL 2 DAY,  'Meat'),        -- soon (2 days left)
  ('Basmati Rice', '2 kg',  CURDATE() + INTERVAL 30 DAY, 'Grains'),      -- normal (fresh)
  ('Apples',       '6 pcs', CURDATE() + INTERVAL 7 DAY,  'Fruits'),      -- normal (fresh)
  ('Cumin',        '50g',   CURDATE() + INTERVAL 180 DAY,'Spices');      -- normal (fresh)

-- To verify, run:
-- SELECT * FROM ingredients;