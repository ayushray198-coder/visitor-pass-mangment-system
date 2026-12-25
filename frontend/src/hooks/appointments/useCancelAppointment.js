import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { cancelAppointment } from "../../api/appointments.api.js";

export const useCancelAppointment = () => useApiMutation(cancelAppointment, { invalidate: [queryKeys.appointments, queryKeys.analytics] });
