-- Harden public.users against self-elevation.
--
-- The baseline policy allows an authenticated user to update their own row.
-- Without a column guard that also lets the user rewrite role, plan,
-- subscription fields, academy access, staff.hired and suspended. A user
-- could therefore grant themselves admin access, a paid plan, staff status or
-- evade a suspension. The server-controlled app_metadata is the authority for
-- admin/fund access; this trigger protects the public row from self-writes.
--
-- Service-role writes (admin API, billing webhooks, hiring) are unchanged.

create or replace function public.tb_guard_user_privileges()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  jwt_role text := coalesce(auth.role(), '');
  privileged boolean := false;
  old_settings jsonb := '{}'::jsonb;
  new_settings jsonb := '{}'::jsonb;
  kept_settings jsonb := '{}'::jsonb;
begin
  -- Only trust current_user when there is no JWT role claim. Inside a
  -- SECURITY DEFINER RPC called by a signed-in user, current_user may be
  -- postgres while the JWT still says "authenticated"; that must not become
  -- a privilege bypass.
  if jwt_role = '' then
    privileged := current_user in ('postgres', 'supabase_admin', 'service_role', 'supabase_storage_admin');
  else
    privileged := jwt_role = 'service_role';
  end if;

  if privileged then
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    if NEW.id is distinct from auth.uid() then
      raise exception 'users row must belong to the signed-in account' using errcode = '42501';
    end if;
    NEW.role := 'user';
    NEW.plan := null;
    NEW."subscriptionId" := null;
    NEW."subscriptionStatus" := null;
    NEW."subscriptionPriceId" := null;
    NEW."currentPeriodEnd" := null;
    NEW."cancelScheduled" := false;
    NEW."paddleCustomerId" := null;
    NEW."academyAccess" := false;
    NEW."academyPurchasedAt" := null;
    NEW.trial_ends_at := null;
    NEW.user_settings := case
      when jsonb_typeof(NEW.user_settings) = 'object' then NEW.user_settings
      else '{}'::jsonb
    end;
    NEW.user_settings := NEW.user_settings
      - 'staff' - 'suspended' - 'suspendedAt' - 'suspendedReason' - 'suspendedDetail'
      - 'fundAccess' - 'fund_access';
    return NEW;
  end if;

  if TG_OP = 'UPDATE' then
    if NEW.id is distinct from auth.uid() then
      raise exception 'users row must belong to the signed-in account' using errcode = '42501';
    end if;

    -- Privileged columns stay at their stored values. Admin, billing and
    -- hiring flows use the service role and bypass this branch.
    NEW.email := OLD.email;
    NEW.role := OLD.role;
    NEW.plan := OLD.plan;
    NEW."subscriptionId" := OLD."subscriptionId";
    NEW."subscriptionStatus" := OLD."subscriptionStatus";
    NEW."subscriptionPriceId" := OLD."subscriptionPriceId";
    NEW."currentPeriodEnd" := OLD."currentPeriodEnd";
    NEW."cancelScheduled" := OLD."cancelScheduled";
    NEW."paddleCustomerId" := OLD."paddleCustomerId";
    NEW."academyAccess" := OLD."academyAccess";
    NEW."academyPurchasedAt" := OLD."academyPurchasedAt";
    NEW.trial_ends_at := OLD.trial_ends_at;
    NEW.created_at := OLD.created_at;

    -- Keep user preferences editable, but never let the browser replace the
    -- security-sensitive settings with a self-written value.
    old_settings := case
      when jsonb_typeof(OLD.user_settings) = 'object' then OLD.user_settings
      else '{}'::jsonb
    end;
    new_settings := case
      when jsonb_typeof(NEW.user_settings) = 'object' then NEW.user_settings
      else '{}'::jsonb
    end;

    kept_settings := jsonb_strip_nulls(jsonb_build_object(
      'staff', old_settings->'staff',
      'suspended', old_settings->'suspended',
      'suspendedAt', old_settings->'suspendedAt',
      'suspendedReason', old_settings->'suspendedReason',
      'suspendedDetail', old_settings->'suspendedDetail',
      'fundAccess', old_settings->'fundAccess',
      'fund_access', old_settings->'fund_access'
    ));

    NEW.user_settings := (new_settings
      - 'staff' - 'suspended' - 'suspendedAt' - 'suspendedReason' - 'suspendedDetail'
      - 'fundAccess' - 'fund_access') || kept_settings;
    return NEW;
  end if;

  return NEW;
end;
$$;

drop trigger if exists tb_guard_user_privileges on public.users;
create trigger tb_guard_user_privileges
  before insert or update on public.users
  for each row execute function public.tb_guard_user_privileges();

comment on function public.tb_guard_user_privileges() is
  'Prevents authenticated users from self-granting role, plan, subscription, academy, staff, suspension or fund-access privileges.';
