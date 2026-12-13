CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY,owner TEXT,kind TEXT,title TEXT,category TEXT,zip TEXT,day TEXT,contact TEXT,state TEXT DEFAULT 'open',created INTEGER);
CREATE TABLE IF NOT EXISTS links(a TEXT,b TEXT,status TEXT DEFAULT 'pending',PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS reports(id TEXT,reporter TEXT,PRIMARY KEY(id,reporter));

