import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { updateCurrentOrganization } from "../../api/organizations.api.js";

export const useUpdateOrganization = () => useApiMutation(updateCurrentOrganization, { invalidate: [queryKeys.organization, queryKeys.organizations] });
