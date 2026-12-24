import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { extractApiError } from "@/api/errors";
import {
  apiTokenCatalogKey,
  apiTokensKey,
  invalidateApiTokens,
} from "@/api/queryKeys";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";

type ApiToken = components["schemas"]["ApiToken"];
type ApiTokenCreated = components["schemas"]["ApiTokenCreated"];
type ApiTokenCreateRequest = components["schemas"]["ApiTokenCreateRequest"];
type ApiTokenUpdateRequest = components["schemas"]["ApiTokenUpdateRequest"];

/** The viewer is not an admin of this org: retrying will not help. */
export class ApiTokensForbiddenError extends Error {}

const retryUnlessForbidden = (count: number, err: Error) =>
  !(err instanceof ApiTokensForbiddenError) && count < 1;

// Create and roll return the secret. It lives in the open dialog's mutation
// and nowhere else: no query cache, and gone from the mutation cache as soon
// as the dialog closes (decision 8).
const FORGET_SECRET = { gcTime: 0 } as const;

/** The org's tokens that are not deleted, newest first. */
export function useApiTokens(orgId: string, { enabled = true } = {}) {
  const { t } = useLanguage();
  return useQuery({
    queryKey: apiTokensKey(orgId),
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/organizations/{org_id}/api-tokens",
        { params: { path: { org_id: orgId } } },
      );
      if (response.status === 403) throw new ApiTokensForbiddenError();
      if (error || !data) throw new Error(t("failedLoadApiTokens"));
      return data;
    },
    enabled: enabled && !!orgId,
    retry: retryUnlessForbidden,
  });
}

/**
 * The permissions, templates and limits the token screen offers, for the
 * caller (`grantable`). Asked only while a token screen is open.
 */
export function useApiTokenCatalog(orgId: string, { enabled = true } = {}) {
  const { t } = useLanguage();
  return useQuery({
    queryKey: apiTokenCatalogKey(orgId),
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/organizations/{org_id}/api-tokens/catalog",
        { params: { path: { org_id: orgId } } },
      );
      if (response.status === 403) throw new ApiTokensForbiddenError();
      if (error || !data) throw new Error(t("failedLoadTokenCatalog"));
      return data;
    },
    enabled: enabled && !!orgId,
    retry: retryUnlessForbidden,
  });
}

function useInvalidateApiTokens(orgId: string) {
  const queryClient = useQueryClient();
  return () => invalidateApiTokens(queryClient, orgId);
}

/** The token without its secret, which never enters the query cache. */
function withoutSecret(created: ApiTokenCreated): ApiToken {
  const token: Partial<ApiTokenCreated> = { ...created };
  delete token.secret;
  return token as ApiToken;
}

export function useCreateApiToken(orgId: string) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateApiTokens(orgId);
  return useMutation<ApiTokenCreated, Error, ApiTokenCreateRequest>({
    ...FORGET_SECRET,
    mutationFn: async (body) => {
      const { data, error } = await api.POST(
        "/organizations/{org_id}/api-tokens",
        { params: { path: { org_id: orgId } }, body },
      );
      if (!data)
        throw new Error(extractApiError(error, t("failedCreateApiToken")));
      return data;
    },
    // The token's screen opens next: with the list cached it shows the token
    // at once instead of "not found" while the refetch runs.
    // A list not cached is left alone, so its first fetch is not skipped.
    onSuccess: (created) => {
      queryClient.setQueryData<ApiToken[]>(
        apiTokensKey(orgId),
        (list) => list && [withoutSecret(created), ...list],
      );
      invalidate();
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useRollApiToken(orgId: string) {
  const { t } = useLanguage();
  const invalidate = useInvalidateApiTokens(orgId);
  return useMutation<
    ApiTokenCreated,
    Error,
    { tokenId: string; graceSeconds: number }
  >({
    ...FORGET_SECRET,
    mutationFn: async ({ tokenId, graceSeconds }) => {
      const { data, error } = await api.POST(
        "/organizations/{org_id}/api-tokens/{token_id}/roll",
        {
          params: { path: { org_id: orgId, token_id: tokenId } },
          body: { grace_seconds: graceSeconds },
        },
      );
      if (!data)
        throw new Error(extractApiError(error, t("failedRollApiToken")));
      return data;
    },
    onSuccess: invalidate,
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateApiToken(orgId: string) {
  const { t } = useLanguage();
  const invalidate = useInvalidateApiTokens(orgId);
  return useMutation({
    mutationFn: async ({
      tokenId,
      body,
    }: {
      tokenId: string;
      body: ApiTokenUpdateRequest;
    }) => {
      const { data, error } = await api.PATCH(
        "/organizations/{org_id}/api-tokens/{token_id}",
        { params: { path: { org_id: orgId, token_id: tokenId } }, body },
      );
      if (!data)
        throw new Error(extractApiError(error, t("failedUpdateApiToken")));
      return data;
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("apiTokenUpdated"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteApiToken(orgId: string) {
  const { t } = useLanguage();
  const invalidate = useInvalidateApiTokens(orgId);
  return useMutation({
    mutationFn: async (tokenId: string) => {
      const { error } = await api.DELETE(
        "/organizations/{org_id}/api-tokens/{token_id}",
        { params: { path: { org_id: orgId, token_id: tokenId } } },
      );
      if (error)
        throw new Error(extractApiError(error, t("failedDeleteApiToken")));
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("apiTokenDeleted"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
