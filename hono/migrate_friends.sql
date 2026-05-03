CREATE TABLE friend_request(
  requester_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT (DATETIME('now', 'localtime')),
  updated_at TIMESTAMP NOT NULL DEFAULT (DATETIME('now', 'localtime')),
  FOREIGN KEY (requester_id) REFERENCES user(id),
  FOREIGN KEY (receiver_id) REFERENCES user(id),
  UNIQUE (requester_id, receiver_id),
  CHECK (requester_id <> receiver_id)
);

CREATE TABLE friendship(
  user_id TEXT NOT NULL,
  friend_id TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT (DATETIME('now', 'localtime')),
  updated_at TIMESTAMP NOT NULL DEFAULT (DATETIME('now', 'localtime')),
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (friend_id) REFERENCES user(id),
  UNIQUE (user_id, friend_id),
  CHECK (user_id < friend_id)
);

CREATE TRIGGER trigger_friend_request_updated_at AFTER UPDATE ON friend_request
BEGIN
  UPDATE friend_request SET updated_at = DATETIME('now', 'localtime') WHERE rowid == NEW.rowid;
END;

CREATE TRIGGER trigger_friendship_updated_at AFTER UPDATE ON friendship
BEGIN
  UPDATE friendship SET updated_at = DATETIME('now', 'localtime') WHERE rowid == NEW.rowid;
END;
