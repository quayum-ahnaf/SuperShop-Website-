BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS brands(id INTEGER PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE NOT NULL,parent INTEGER REFERENCES categories);
CREATE TABLE IF NOT EXISTS catalog(pid INTEGER PRIMARY KEY REFERENCES products,brand INTEGER NOT NULL REFERENCES brands,category INTEGER NOT NULL REFERENCES categories,subcategory INTEGER REFERENCES categories);
INSERT OR IGNORE INTO brands(name) SELECT DISTINCT brand FROM products;
INSERT OR IGNORE INTO categories(name) SELECT DISTINCT category FROM products;
INSERT OR IGNORE INTO catalog(pid,brand,category)
 SELECT p.id,b.id,c.id FROM products p JOIN brands b ON b.name=p.brand JOIN categories c ON c.name=p.category;
CREATE TRIGGER IF NOT EXISTS product_catalog AFTER INSERT ON products BEGIN
 INSERT OR IGNORE INTO brands(name) VALUES(NEW.brand);
 INSERT OR IGNORE INTO categories(name) VALUES(NEW.category);
 INSERT INTO catalog(pid,brand,category)
 SELECT NEW.id,b.id,c.id FROM brands b,categories c WHERE b.name=NEW.brand AND c.name=NEW.category;
END;
DROP TRIGGER IF EXISTS updated_catalog;
CREATE TRIGGER updated_catalog AFTER UPDATE OF brand,category ON products BEGIN
 INSERT OR IGNORE INTO brands(name) VALUES(NEW.brand);
 INSERT OR IGNORE INTO categories(name) VALUES(NEW.category);
 UPDATE catalog SET brand=(SELECT id FROM brands WHERE name=NEW.brand),category=(SELECT id FROM categories WHERE name=NEW.category),
 subcategory=CASE WHEN category=(SELECT id FROM categories WHERE name=NEW.category) THEN subcategory END WHERE pid=NEW.id;
END;
CREATE TABLE IF NOT EXISTS ratings(uid INTEGER REFERENCES users,pid INTEGER REFERENCES products,stars INTEGER CHECK(stars BETWEEN 1 AND 5),PRIMARY KEY(uid,pid));
CREATE VIEW IF NOT EXISTS verified AS SELECT DISTINCT o.uid,l.pid FROM orders o JOIN lines l ON o.id=l.oid LEFT JOIN returned_qty q ON q.line=l.id WHERE o.status='Completed' AND l.qty>coalesce(q.qty,0);
PRAGMA user_version=3;
COMMIT;

