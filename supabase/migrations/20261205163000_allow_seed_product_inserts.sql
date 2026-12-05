-- Allow seeded catalogue products to exist as approved without a steward session.
--
-- `supabase/seed.sql` and controlled administrative scripts run as the postgres
-- role, where auth.uid() is NULL and private.current_role() returns NULL. The
-- moderation trigger added in 20261205120000_add_product_moderation.sql treats
-- every session as an application user, so seed inserts fail with
-- "Products must be submitted by a steward for review".
--
-- Sessions without an authenticated Supabase user are exactly the seed/admin
-- path reserved for the service context; runtime application traffic always
-- carries an authenticated JWT. Bypassing moderation checks for those
-- sessions keeps RLS and the application checks unchanged while letting the
-- documented seed data load.
CREATE OR REPLACE FUNCTION private.enforce_product_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  acting_role public.user_role := (SELECT private.current_role());
BEGIN
  -- Seed and administrative sessions have no authenticated user; moderation
  -- is an application-flow rule, so those sessions are exempt here.
  IF (SELECT auth.uid()) IS NULL THEN
    RETURN NEW;
  END IF;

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
