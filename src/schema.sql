CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT NOT NULL CHECK(json_type(tags) = 'array'),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
