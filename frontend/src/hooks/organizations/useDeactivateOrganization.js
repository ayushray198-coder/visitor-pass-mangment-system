import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { deactivateCurrentOrganization } from "../../api/organizations.api.js";

export const useDeactivateOrganization = () => useApiMutation(deactivateCurrentOrganization, { invalidate: [queryKeys.organization, queryKeys.organizations] });
