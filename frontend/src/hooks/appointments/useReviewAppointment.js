import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { reviewAppointment } from "../../api/appointments.api.js";

export const useReviewAppointment = () => useApiMutation(({ id, status }) => reviewAppointment(id, status), { invalidate: [queryKeys.appointments, queryKeys.passes, queryKeys.analytics] });
