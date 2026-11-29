import { axiosInstance } from "../helper/helper";
import { endpoints } from "./EndPoints/endpoints";

export const getPlansApi = () =>
  axiosInstance.get(endpoints.subscriptionPlans).then((r) => r.data);

export const getMySubscriptionApi = () =>
  axiosInstance.get(endpoints.subscriptionMe).then((r) => r.data);

export const createOrderApi = (plan) =>
  axiosInstance.post(endpoints.subscriptionOrder, { plan }).then((r) => r.data);

export const verifyPaymentApi = (payload) =>
  axiosInstance.post(endpoints.subscriptionVerify, payload).then((r) => r.data);
