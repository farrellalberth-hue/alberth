-- Standalone synthetic ERP lab. Apply only to a new, isolated PostgreSQL database.
BEGIN;
CREATE SCHEMA erp_lab;
REVOKE ALL ON SCHEMA erp_lab FROM PUBLIC;

CREATE TABLE erp_lab.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120)
);
CREATE TABLE erp_lab.memberships (
  organization_id uuid NOT NULL REFERENCES erp_lab.organizations(id),
  actor_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('operator','viewer')),
  PRIMARY KEY (organization_id, actor_id)
);
CREATE TABLE erp_lab.products (
  organization_id uuid NOT NULL REFERENCES erp_lab.organizations(id),
  id uuid NOT NULL,
  sku text NOT NULL CHECK (length(sku) BETWEEN 1 AND 64),
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, sku)
);
CREATE TABLE erp_lab.inventory (
  organization_id uuid NOT NULL,
  product_id uuid NOT NULL,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity BETWEEN 0 AND 2000000000),
  PRIMARY KEY (organization_id, product_id),
  FOREIGN KEY (organization_id, product_id) REFERENCES erp_lab.products(organization_id, id)
);
-- A request claim serializes retries; the completed movement is the durable result.
CREATE TABLE erp_lab.requests (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  product_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('receipt','sale')),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, product_id) REFERENCES erp_lab.products(organization_id, id)
);
CREATE TABLE erp_lab.movements (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  product_id uuid NOT NULL,
  delta integer NOT NULL CHECK (delta BETWEEN -1000000 AND 1000000 AND delta <> 0),
  balance_after integer NOT NULL CHECK (balance_after BETWEEN 0 AND 2000000000),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id) REFERENCES erp_lab.requests(organization_id, request_id),
  FOREIGN KEY (organization_id, product_id) REFERENCES erp_lab.products(organization_id, id)
);
CREATE INDEX movements_product_idx ON erp_lab.movements(organization_id, product_id, created_at);

-- TRUST BOUNDARY: p_actor is supplied by a trusted server, not a browser.
-- A separate authenticated API must resolve the actor from verified identity.
-- The caller must not be granted direct table writes.
CREATE FUNCTION erp_lab.post_movement(
  p_org uuid, p_actor uuid, p_product uuid, p_request uuid, p_kind text, p_quantity integer
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $fn$
DECLARE
  prior erp_lab.requests%ROWTYPE;
  claimed uuid;
  delta_qty integer;
  result_balance integer;
BEGIN
  IF p_org IS NULL OR p_actor IS NULL OR p_product IS NULL OR p_request IS NULL
     OR p_kind IS NULL OR p_kind NOT IN ('receipt','sale')
     OR p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 1000000 THEN
    RAISE EXCEPTION 'invalid movement' USING ERRCODE = '22023';
  END IF;

  -- Lock membership so a concurrent role revocation cannot race this operation.
  PERFORM 1 FROM erp_lab.memberships
    WHERE organization_id = p_org AND actor_id = p_actor AND role = 'operator' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'movement not authorized' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM erp_lab.inventory WHERE organization_id = p_org AND product_id = p_product;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'inventory item not found' USING ERRCODE = '22023';
  END IF;

  INSERT INTO erp_lab.requests(organization_id, request_id, actor_id, product_id, kind, quantity)
    VALUES (p_org, p_request, p_actor, p_product, p_kind, p_quantity)
    ON CONFLICT (organization_id, request_id) DO NOTHING RETURNING request_id INTO claimed;

  IF NOT FOUND THEN
    SELECT * INTO STRICT prior FROM erp_lab.requests
      WHERE organization_id = p_org AND request_id = p_request;
    IF (prior.actor_id, prior.product_id, prior.kind, prior.quantity)
        IS DISTINCT FROM (p_actor, p_product, p_kind, p_quantity) THEN
      RAISE EXCEPTION 'idempotency key reused with different request' USING ERRCODE = '22023';
    END IF;
    SELECT balance_after INTO STRICT result_balance FROM erp_lab.movements
      WHERE organization_id = p_org AND request_id = p_request;
    RETURN result_balance;
  END IF;

  delta_qty := CASE WHEN p_kind = 'sale' THEN -p_quantity ELSE p_quantity END;
  -- PostgreSQL locks the updated row and rechecks the predicate after waiting.
  UPDATE erp_lab.inventory SET quantity = quantity + delta_qty
    WHERE organization_id = p_org AND product_id = p_product
      AND quantity + delta_qty BETWEEN 0 AND 2000000000
    RETURNING quantity INTO result_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient stock or inventory limit' USING ERRCODE = '23514';
  END IF;

  INSERT INTO erp_lab.movements(organization_id, request_id, product_id, delta, balance_after)
    VALUES (p_org, p_request, p_product, delta_qty, result_balance);
  RETURN result_balance;
END;
$fn$;
REVOKE ALL ON ALL TABLES IN SCHEMA erp_lab FROM PUBLIC;
REVOKE ALL ON FUNCTION erp_lab.post_movement(uuid,uuid,uuid,uuid,text,integer) FROM PUBLIC;
COMMIT;
