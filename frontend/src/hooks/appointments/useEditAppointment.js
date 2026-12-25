import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { editAppointment } from "../../api/appointments.api.js";

export const useEditAppointment = () => useApiMutation(({ id, body }) => editAppointment(id, body), { invalidate: [queryKeys.appointments] });
