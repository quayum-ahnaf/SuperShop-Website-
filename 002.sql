BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS sale_lots(
 line INTEGER REFERENCES lines, lot INTEGER REFERENCES lots, qty REAL NOT NULL,
 restored REAL DEFAULT 0 CHECK(restored>=0 AND restored<=qty), PRIMARY KEY(line,lot)
);
CREATE TABLE IF NOT EXISTS returns(
 id INTEGER PRIMARY KEY, oid INTEGER NOT NULL REFERENCES payments, cashier INTEGER NOT NULL REFERENCES users,
 reason TEXT NOT NULL, status TEXT CHECK(status in ('Requested','Returned','Declined')),
 amount REAL NOT NULL, cash REAL NOT NULL, at INTEGER NOT NULL, reviewer INTEGER REFERENCES users
);
CREATE INDEX IF NOT EXISTS return_order ON returns(oid,status);
CREATE UNIQUE INDEX IF NOT EXISTS one_request ON returns(oid) WHERE status='Requested';
CREATE TABLE IF NOT EXISTS return_lines(
 request INTEGER REFERENCES returns, line INTEGER REFERENCES lines, qty REAL CHECK(qty>0),PRIMARY KEY(request,line)
);
INSERT INTO returns(oid,cashier,reason,status,amount,cash,at)
 SELECT r.oid,p.cashier,r.reason,r.status,p.total,p.cash,r.at FROM refunds r JOIN payments p USING(oid)
 WHERE NOT EXISTS(SELECT 1 FROM returns n WHERE n.oid=r.oid);
INSERT OR IGNORE INTO return_lines SELECT r.id,l.id,l.qty FROM returns r JOIN refunds f USING(oid) JOIN lines l USING(oid)
 WHERE l.qty>0 AND r.at=f.at;
CREATE VIEW IF NOT EXISTS returned_qty AS
 SELECT line,round(sum(qty),2) qty FROM return_lines rl JOIN returns r ON r.id=rl.request
 WHERE status='Returned' GROUP BY line;
CREATE TABLE IF NOT EXISTS notification_reads(uid INTEGER REFERENCES users,oid INTEGER REFERENCES orders,history INTEGER REFERENCES history,PRIMARY KEY(uid,oid));
PRAGMA user_version=2;
COMMIT;
