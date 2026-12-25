import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listAppointments } from "../../api/appointments.api.js";

export const useAppointments = (params) => useApiQuery([...queryKeys.appointments, params || {}], () => listAppointments(params));
