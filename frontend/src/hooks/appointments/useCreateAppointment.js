import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { createAppointment } from "../../api/appointments.api.js";

export const useCreateAppointment = () => useApiMutation(createAppointment, { invalidate: [queryKeys.appointments, queryKeys.analytics] });
