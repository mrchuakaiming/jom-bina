-- Keep approved product values public while stewards prepare edits for review.
ALTER TABLE public.products
  ADD COLUMN approval_status text,
  ADD COLUMN pending_name text,
  ADD COLUMN pending_description text,
  ADD COLUMN pending_community_story text,
  ADD COLUMN pending_category text,
  ADD COLUMN pending_price_label text,
  ADD COLUMN pending_image_path text,
  ADD COLUMN pending_edit_status text;

-- Existing seeded and catalogued products predate moderation and remain visible.
UPDATE public.products
SET approval_status = 'approved';

ALTER TABLE public.products
  ALTER COLUMN approval_status SET DEFAULT 'pending',
  ALTER COLUMN approval_status SET NOT NULL,
  ADD CONSTRAINT products_approval_status_check
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD CONSTRAINT products_pending_edit_status_check
    CHECK (pending_edit_status IS NULL OR pending_edit_status IN ('pending', 'approved', 'rejected')),
  ADD CONSTRAINT products_pending_edit_fields_check
    CHECK (
      (pending_edit_status IS NULL
        AND pending_name IS NULL
        AND pending_description IS NULL
        AND pending_community_story IS NULL
        AND pending_category IS NULL
        AND pending_price_label IS NULL
        AND pending_image_path IS NULL)
      OR
      (pending_edit_status IS NOT NULL
        AND pending_name IS NOT NULL
        AND pending_description IS NOT NULL
        AND pending_community_story IS NOT NULL
        AND pending_category IS NOT NULL
        AND pending_price_label IS NOT NULL)
    );

CREATE INDEX products_approval_status_idx ON public.products (approval_status);

-- Column-level transition rules complement RLS because the client has table-level
-- INSERT/UPDATE grants and policies cannot compare old and new row values.
CREATE OR REPLACE FUNCTION private.enforce_product_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  acting_role public.user_role := (SELECT private.current_role());
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF acting_role IS DISTINCT FROM 'steward'::public.user_role
      OR NEW.approval_status <> 'pending'
      OR NEW.pending_edit_status IS NOT NULL THEN
      RAISE EXCEPTION 'Products must be submitted by a steward for review';
    END IF;

    RETURN NEW;
  END IF;

  IF acting_role = 'admin'::public.user_role THEN
    IF OLD.approval_status = 'pending' AND NEW.approval_status = 'approved' THEN
      RETURN NEW;
    END IF;

    IF OLD.approval_status = 'pending' AND NEW.approval_status = 'rejected' THEN
      RETURN NEW;
    END IF;

    IF OLD.approval_status = 'approved'
      AND OLD.pending_edit_status = 'pending'
      AND NEW.pending_edit_status IN ('approved', 'rejected') THEN
      IF NEW.pending_edit_status = 'approved' THEN
        NEW.name := OLD.pending_name;
        NEW.description := OLD.pending_description;
        NEW.community_story := OLD.pending_community_story;
        NEW.category := OLD.pending_category;
        NEW.price_label := OLD.pending_price_label;
        NEW.image_path := OLD.pending_image_path;
      END IF;

      NEW.pending_name := NULL;
      NEW.pending_description := NULL;
      NEW.pending_community_story := NULL;
      NEW.pending_category := NULL;
      NEW.pending_price_label := NULL;
      NEW.pending_image_path := NULL;
      NEW.pending_edit_status := NULL;
    END IF;

    RETURN NEW;
  END IF;

  IF acting_role IS DISTINCT FROM 'steward'::public.user_role
    OR NEW.community_id <> OLD.community_id
    OR NEW.approval_status <> OLD.approval_status THEN
    RAISE EXCEPTION 'Only the linked steward or an admin can manage this product';
  END IF;

  IF OLD.approval_status IN ('pending', 'rejected') THEN
    IF NEW.pending_edit_status IS NOT NULL THEN
      RAISE EXCEPTION 'A product awaiting initial approval cannot have a pending edit';
    END IF;

    IF OLD.approval_status = 'rejected' THEN
      NEW.approval_status := 'pending';
    END IF;

    RETURN NEW;
  END IF;

  IF ROW(NEW.name, NEW.description, NEW.community_story, NEW.category, NEW.price_label, NEW.image_path)
    IS DISTINCT FROM ROW(OLD.name, OLD.description, OLD.community_story, OLD.category, OLD.price_label, OLD.image_path) THEN
    RAISE EXCEPTION 'Approved product values must be submitted as a pending edit';
  END IF;

  IF NEW.pending_edit_status IS DISTINCT FROM OLD.pending_edit_status
    AND NEW.pending_edit_status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'Only an admin can review a pending product edit';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER products_enforce_moderation
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_product_moderation();

-- Remove the earlier anonymous/public read policy and expose only approved
-- products to signed-in users. Stewards can also read their own submissions.
DROP POLICY IF EXISTS products_public_read ON public.products;
DROP POLICY IF EXISTS products_steward_insert ON public.products;
DROP POLICY IF EXISTS products_steward_update ON public.products;

CREATE POLICY products_authenticated_read
  ON public.products
  FOR SELECT
  TO authenticated
  USING (
    approval_status = 'approved'
    OR (SELECT private.is_community_steward(community_id::text))
    OR (SELECT private.is_admin())
  );

CREATE POLICY products_steward_insert
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    approval_status = 'pending'
    AND (SELECT private.is_community_steward(community_id::text))
  );

CREATE POLICY products_steward_update
  ON public.products
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)))
  WITH CHECK (
    (SELECT private.is_community_steward(community_id::text))
    AND approval_status IN ('pending', 'approved', 'rejected')
  );

CREATE POLICY products_admin_update
  ON public.products
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY products_steward_delete
  ON public.products
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_community_steward(community_id::text)));

GRANT DELETE ON public.products TO authenticated;
