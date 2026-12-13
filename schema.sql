CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY,owner TEXT,kind TEXT,title TEXT,category TEXT,zip TEXT,day TEXT,contact TEXT,state TEXT DEFAULT 'open',created INTEGER);
CREATE TABLE IF NOT EXISTS links(a TEXT,b TEXT,status TEXT DEFAULT 'pending',PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS reports(id TEXT,reporter TEXT,PRIMARY KEY(id,reporter));

CREATE TABLE IF NOT EXISTS moderators(owner TEXT PRIMARY KEY);
CREATE INDEX IF NOT EXISTS post_owner ON posts(owner,created);
CREATE INDEX IF NOT EXISTS post_date ON posts(state,day);

