import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getCurrentOrganization } from "../../api/organizations.api.js";

export const useCurrentOrganization = () => useApiQuery(queryKeys.organization, getCurrentOrganization);
