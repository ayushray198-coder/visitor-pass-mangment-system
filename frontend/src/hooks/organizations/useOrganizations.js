import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listOrganizations } from "../../api/organizations.api.js";

export const useOrganizations = (params = {}) => useApiQuery([...queryKeys.organizations, params], () => listOrganizations(params), { requiresAuth: false });
