CREATE TABLE enquiry (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  browser_hash TEXT NOT NULL,
  request_key TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('agency', 'owner-operator')),
  unit_band TEXT NOT NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('walkthrough', 'quote', 'pilot')),
  notice_version TEXT NOT NULL,
  source TEXT,
  process TEXT NOT NULL,
  goals TEXT NOT NULL,
  received_at TEXT NOT NULL,
  received_ms INTEGER NOT NULL,
  stage TEXT NOT NULL DEFAULT 'new'
    CHECK (stage IN ('new', 'assigned', 'contacted', 'qualified', 'handed-off', 'closed')),
  assignee TEXT,
  next_action TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE (browser_hash, request_key)
) STRICT;

CREATE TABLE enquiry_event (
  id INTEGER PRIMARY KEY,
  enquiry_id INTEGER NOT NULL REFERENCES enquiry(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  stage TEXT NOT NULL,
  assignee TEXT,
  note TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  UNIQUE (enquiry_id, version)
) STRICT;

CREATE INDEX enquiries_by_browser_and_age ON enquiry(browser_hash, received_ms DESC, id DESC);
CREATE INDEX enquiries_by_age ON enquiry(received_ms);
CREATE INDEX enquiries_by_queue ON enquiry(stage, id DESC);
