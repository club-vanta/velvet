import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { extractApiError } from "@/api/errors";
import { invalidateOrgRoles, orgRolesKey } from "@/api/queryKeys";
import type { components } from "@/api/types";
import type { OrgPermission } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";

type OrgRole = components["schemas"]["OrgRolePublic"];
type OrgRoleList = components["schemas"]["OrgRoleListResponse"];

/**
 * The org's roles (Admin, Staff, then custom ones by name) and the permission
 * catalog. Only who has `roles:manage` may read them.
 */
export function useOrgRoles(orgId: string, { enabled = true } = {}) {
  const { t } = useLanguage();
  return useQuery({
    queryKey: orgRolesKey(orgId),
    queryFn: async () => {
      const { data, error } = await api.GET("/organizations/{org_id}/roles", {
        params: { path: { org_id: orgId } },
      });
      if (error || !data) throw new Error(t("failedLoadRoles"));
      return data;
    },
    enabled: enabled && !!orgId,
  });
}

function useInvalidateRoles(orgId: string) {
  const queryClient = useQueryClient();
  return () => invalidateOrgRoles(queryClient, orgId);
}

export function useCreateOrgRole(orgId: string) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateRoles(orgId);
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await api.POST("/organizations/{org_id}/roles", {
        params: { path: { org_id: orgId } },
        body: { name, permissions: [] },
      });
      if (!data) throw new Error(extractApiError(error, t("failedCreateRole")));
      return data;
    },
    onSuccess: (created) => {
      // In the list right away, so it opens at once; the refetch sorts it.
      queryClient.setQueryData<OrgRoleList>(
        orgRolesKey(orgId),
        (list) => list && { ...list, roles: [...list.roles, created] },
      );
      invalidate();
      toast.success(t("roleCreated"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

/** Saves the whole list of permissions the role keeps, not a diff. */
export function useUpdateOrgRolePermissions(orgId: string) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateRoles(orgId);
  return useMutation({
    mutationFn: async ({
      roleId,
      permissions,
    }: {
      roleId: string;
      permissions: OrgPermission[];
    }) => {
      const { data, error } = await api.PATCH(
        "/organizations/{org_id}/roles/{role_id}",
        {
          params: { path: { org_id: orgId, role_id: roleId } },
          body: { permissions },
        },
      );
      if (!data) throw new Error(extractApiError(error, t("failedSaveRole")));
      return data;
    },
    onSuccess: (saved) => {
      // The saved role in place right away: the switches never flash back
      // to the old permissions while the list refetches.
      queryClient.setQueryData<OrgRoleList>(
        orgRolesKey(orgId),
        (list) =>
          list && {
            ...list,
            roles: list.roles.map((r: OrgRole) =>
              r.id === saved.id ? saved : r,
            ),
          },
      );
      invalidate();
      toast.success(t("roleSaved"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteOrgRole(orgId: string) {
  const { t } = useLanguage();
  const invalidate = useInvalidateRoles(orgId);
  return useMutation({
    mutationFn: async (roleId: string) => {
      const { error } = await api.DELETE(
        "/organizations/{org_id}/roles/{role_id}",
        { params: { path: { org_id: orgId, role_id: roleId } } },
      );
      if (error) throw new Error(extractApiError(error, t("failedDeleteRole")));
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("roleDeleted"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
