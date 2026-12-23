import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface CreateCheckoutRequest {
  productId: string;
}

export interface CreateCheckoutResponse {
  url: string;
  checkoutId: string;
}

export const billingApi = createApi({
  reducerPath: "billingApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/billing" }),
  tagTypes: ["Billing"],
  endpoints: (builder) => ({
    createCheckout: builder.mutation<
      CreateCheckoutResponse,
      CreateCheckoutRequest
    >({
      query: (body) => ({
        url: "/checkout",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useCreateCheckoutMutation } = billingApi;
