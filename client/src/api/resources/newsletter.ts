import { apiRequest, type ApiCallContext } from "../client";
import type { operations } from "../generated/schema";

export type SubscribeNewsletterBody =
  operations["subscribeNewsletter"]["requestBody"]["content"]["application/json"];
export type SubscribeNewsletterResponse =
  operations["subscribeNewsletter"]["responses"][201]["content"]["application/json"];

export function subscribeNewsletter(
  body: SubscribeNewsletterBody,
  context?: ApiCallContext,
): Promise<SubscribeNewsletterResponse> {
  return apiRequest<SubscribeNewsletterResponse>("/api/v1/newsletter", {
    ...context,
    method: "POST",
    body,
  });
}
