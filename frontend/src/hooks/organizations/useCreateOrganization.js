import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { createOrganization } from "../../api/organizations.api.js";

export const useCreateOrganization = () => useApiMutation(createOrganization, { invalidate: [queryKeys.organizations] });
