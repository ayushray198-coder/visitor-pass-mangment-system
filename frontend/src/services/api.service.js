import axiosInstance from "../api/axiosClient.js";

export const apiGet = async (url, params, config) => (await axiosInstance.get(url, { ...config, params })).data;
export const apiPost = async (url, body, config) => (await axiosInstance.post(url, body, config)).data;
export const apiPatch = async (url, body, config) => (await axiosInstance.patch(url, body, config)).data;
export const apiDelete = async (url, config) => (await axiosInstance.delete(url, config)).data;
