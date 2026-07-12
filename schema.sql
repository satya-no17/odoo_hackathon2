-- ============================================================================
-- AssetFlow — Enterprise Asset & Resource Management System
-- PostgreSQL schema (minimal-but-complete, covers every requirement in the
-- problem statement). Run this once against a fresh database.
-- ============================================================================

-- Needed for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Needed for the booking overlap EXCLUDE constraint (range + equality index)
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ============================================================================
-- ENUMS
-- ============================================================================
CREATE TYPE user_role            AS ENUM ('admin', 'asset_manager', 'department_head', 'employee');
CREATE TYPE active_status        AS ENUM ('active', 'inactive');
CREATE TYPE asset_status         AS ENUM ('available', 'allocated', 'reserved', 'under_maintenance', 'lost', 'retired', 'disposed');
CREATE TYPE allocation_status    AS ENUM ('active', 'returned', 'transferred');
CREATE TYPE transfer_status      AS ENUM ('requested', 'approved', 'rejected', 'completed');
CREATE TYPE booking_status       AS ENUM ('upcoming', 'ongoing', 'completed', 'cancelled');
CREATE TYPE maintenance_status   AS ENUM ('pending', 'approved', 'rejected', 'technician_assigned', 'in_progress', 'resolved');
CREATE TYPE maintenance_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE audit_cycle_status   AS ENUM ('open', 'closed');
CREATE TYPE audit_item_status    AS ENUM ('pending', 'verified', 'missing', 'damaged');

-- ============================================================================
-- Reusable trigger: keep updated_at fresh
-- ============================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- DEPARTMENTS  (head_id FK added after users table exists — circular ref)
-- ============================================================================
CREATE TABLE departments (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL UNIQUE,
  parent_department_id  UUID REFERENCES departments(id) ON DELETE SET NULL,
  head_id               UUID, -- FK added below once users exists
  status                active_status NOT NULL DEFAULT 'active',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- USERS  (employee directory — everyone starts here)
-- ============================================================================
CREATE TABLE users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  department_id  UUID REFERENCES departments(id) ON DELETE SET NULL,
  role           user_role NOT NULL DEFAULT 'employee', -- only ever changed by admin, never at signup
  status         active_status NOT NULL DEFAULT 'active',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE departments
  ADD CONSTRAINT fk_departments_head FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- PASSWORD RESET TOKENS (forgot-password flow)
-- ============================================================================
CREATE TABLE password_reset_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- ASSET CATEGORIES
-- ============================================================================
CREATE TABLE asset_categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL UNIQUE,          -- Electronics, Furniture, Vehicles...
  custom_fields JSONB NOT NULL DEFAULT '{}',   -- e.g. {"warranty_period_months": 24}
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- ASSETS
-- ============================================================================
CREATE SEQUENCE asset_tag_seq START 1;

CREATE TABLE assets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_tag         TEXT UNIQUE,                -- auto-generated: AF-0001
  name              TEXT NOT NULL,
  category_id       UUID REFERENCES asset_categories(id),
  serial_number     TEXT,
  qr_code           TEXT,
  acquisition_date  DATE,
  acquisition_cost  NUMERIC(12,2),              -- reporting/ranking only, no accounting link
  condition         TEXT,                        -- New / Good / Fair / Poor
  location          TEXT,
  photo_url         TEXT,
  is_bookable       BOOLEAN NOT NULL DEFAULT FALSE,
  status            asset_status NOT NULL DEFAULT 'available',
  created_by        UUID REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION generate_asset_tag()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.asset_tag IS NULL THEN
    NEW.asset_tag := 'AF-' || LPAD(nextval('asset_tag_seq')::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assets_asset_tag BEFORE INSERT ON assets
  FOR EACH ROW EXECUTE FUNCTION generate_asset_tag();
CREATE TRIGGER trg_assets_updated_at BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_assets_category ON assets(category_id);
CREATE INDEX idx_assets_search ON assets USING gin (
  to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(asset_tag,'') || ' ' || coalesce(serial_number,''))
);

-- ============================================================================
-- ASSET ALLOCATIONS  (who currently holds what)
-- ============================================================================
CREATE TABLE asset_allocations (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id               UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  employee_id            UUID REFERENCES users(id),
  department_id          UUID REFERENCES departments(id),
  allocated_date          DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date   DATE,
  actual_return_date     DATE,
  return_condition_notes TEXT,
  status                 allocation_status NOT NULL DEFAULT 'active',
  allocated_by           UUID REFERENCES users(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- THE core conflict rule: an asset can only have ONE active allocation at a time.
CREATE UNIQUE INDEX uq_one_active_allocation_per_asset
  ON asset_allocations(asset_id) WHERE (status = 'active');

CREATE INDEX idx_allocations_employee ON asset_allocations(employee_id);
CREATE INDEX idx_allocations_overdue ON asset_allocations(expected_return_date) WHERE status = 'active';

CREATE TRIGGER trg_allocations_updated_at BEFORE UPDATE ON asset_allocations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- TRANSFER REQUESTS
-- ============================================================================
CREATE TABLE transfer_requests (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id              UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  current_allocation_id UUID REFERENCES asset_allocations(id),
  from_employee_id      UUID REFERENCES users(id),
  to_employee_id        UUID REFERENCES users(id),
  requested_by          UUID REFERENCES users(id),
  status                transfer_status NOT NULL DEFAULT 'requested',
  approved_by           UUID REFERENCES users(id),
  approved_at           TIMESTAMPTZ,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_transfer_requests_status ON transfer_requests(status);

-- ============================================================================
-- RESOURCE BOOKINGS  (shared/bookable assets, time-slot based)
-- ============================================================================
CREATE TABLE resource_bookings (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id       UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  booked_by      UUID NOT NULL REFERENCES users(id),
  department_id  UUID REFERENCES departments(id),
  start_time     TIMESTAMPTZ NOT NULL,
  end_time       TIMESTAMPTZ NOT NULL,
  status         booking_status NOT NULL DEFAULT 'upcoming',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_booking_time CHECK (end_time > start_time)
);

-- THE core overlap rule, enforced at the DB level (belt-and-braces alongside
-- an application-level check): no two non-cancelled bookings for the same
-- asset may share any time range.
ALTER TABLE resource_bookings
  ADD CONSTRAINT excl_booking_overlap
  EXCLUDE USING gist (
    asset_id WITH =,
    tstzrange(start_time, end_time) WITH &&
  ) WHERE (status <> 'cancelled');

CREATE INDEX idx_bookings_asset_time ON resource_bookings(asset_id, start_time, end_time);

-- ============================================================================
-- MAINTENANCE REQUESTS
-- ============================================================================
CREATE TABLE maintenance_requests (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id           UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  raised_by          UUID NOT NULL REFERENCES users(id),
  issue_description  TEXT NOT NULL,
  priority           maintenance_priority NOT NULL DEFAULT 'medium',
  photo_url          TEXT,
  status             maintenance_status NOT NULL DEFAULT 'pending',
  approved_by        UUID REFERENCES users(id),
  approved_at        TIMESTAMPTZ,
  rejection_reason   TEXT,
  technician_name    TEXT,
  assigned_at        TIMESTAMPTZ,
  resolved_at        TIMESTAMPTZ,
  resolution_notes   TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_maintenance_status ON maintenance_requests(status);
CREATE INDEX idx_maintenance_asset ON maintenance_requests(asset_id);

CREATE TRIGGER trg_maintenance_updated_at BEFORE UPDATE ON maintenance_requests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- AUDIT CYCLES + AUDITORS + AUDIT ITEMS
-- ============================================================================
CREATE TABLE audit_cycles (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL,
  scope_department_id  UUID REFERENCES departments(id),
  scope_location       TEXT,
  start_date           DATE NOT NULL,
  end_date             DATE NOT NULL,
  status               audit_cycle_status NOT NULL DEFAULT 'open',
  created_by           UUID REFERENCES users(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at            TIMESTAMPTZ
);

CREATE TABLE audit_cycle_auditors (
  audit_cycle_id  UUID NOT NULL REFERENCES audit_cycles(id) ON DELETE CASCADE,
  auditor_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (audit_cycle_id, auditor_id)
);

CREATE TABLE audit_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_cycle_id  UUID NOT NULL REFERENCES audit_cycles(id) ON DELETE CASCADE,
  asset_id        UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  status          audit_item_status NOT NULL DEFAULT 'pending',
  notes           TEXT,
  verified_by     UUID REFERENCES users(id),
  verified_at     TIMESTAMPTZ,
  UNIQUE (audit_cycle_id, asset_id)
);

CREATE INDEX idx_audit_items_cycle ON audit_items(audit_cycle_id);
CREATE INDEX idx_audit_items_flagged ON audit_items(status) WHERE status IN ('missing','damaged');

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================
CREATE TABLE notifications (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type                TEXT NOT NULL, -- 'asset_assigned' | 'maintenance_approved' | 'booking_reminder' | ...
  title               TEXT NOT NULL,
  message             TEXT NOT NULL,
  related_entity_type TEXT,          -- 'asset' | 'booking' | 'maintenance_request' | 'transfer_request' | 'audit_item'
  related_entity_id   UUID,
  is_read             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;

-- ============================================================================
-- ACTIVITY LOGS  (who did what, when — full audit trail)
-- ============================================================================
CREATE TABLE activity_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id),
  action      TEXT NOT NULL,      -- 'asset.created', 'booking.cancelled', 'maintenance.approved' ...
  entity_type TEXT,
  entity_id   UUID,
  details     JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_logs_entity ON activity_logs(entity_type, entity_id);
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);

-- ============================================================================
-- SEED: bootstrap department + admin account
-- (There is no "sign up as admin" — this is the one and only exception,
--  used to bootstrap the system before any promotions can happen.)
-- Replace the password_hash below with a real bcrypt hash before running,
-- e.g. via: node -e "console.log(require('bcrypt').hashSync('ChangeMe123!',10))"
-- ============================================================================
INSERT INTO departments (name, status) VALUES ('Administration', 'active');

INSERT INTO users (name, email, password_hash, department_id, role, status)
SELECT 'System Admin', 'admin@assetflow.local',
       '$2b$10$REPLACE_WITH_REAL_BCRYPT_HASH',
       id, 'admin', 'active'
FROM departments WHERE name = 'Administration';
