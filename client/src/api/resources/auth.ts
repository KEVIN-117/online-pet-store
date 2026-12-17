import { apiRequest, type ApiCallContext } from "../client";
import type { operations } from "../generated/schema";

export type RegisterBody =
  operations["registerUser"]["requestBody"]["content"]["application/json"];
export type RegisterResponse =
  operations["registerUser"]["responses"][201]["content"]["application/json"];
export type LoginBody =
  operations["loginUser"]["requestBody"]["content"]["application/json"];
export type LoginResponse =
  operations["loginUser"]["responses"][200]["content"]["application/json"];
export type RefreshSessionResponse =
  operations["refreshAuthToken"]["responses"][200]["content"]["application/json"];
export type CurrentUserResponse =
  operations["getCurrentUser"]["responses"][200]["content"]["application/json"];

export function register(
  body: RegisterBody,
  context?: ApiCallContext,
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>("/api/v1/auth/register", {
    ...context,
    method: "POST",
    body,
  });
}

export function login(
  body: LoginBody,
  context?: ApiCallContext,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/v1/auth/login", {
    ...context,
    method: "POST",
    body,
  });
}

export function refreshSession(
  context?: ApiCallContext,
): Promise<RefreshSessionResponse> {
  return apiRequest<RefreshSessionResponse>("/api/v1/auth/refresh", {
    ...context,
    method: "POST",
  });
}

export function logout(context?: ApiCallContext): Promise<void> {
  return apiRequest<void>("/api/v1/auth/logout", {
    ...context,
    method: "POST",
  });
}

export function getCurrentUser(
  context?: ApiCallContext,
): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>("/api/v1/auth/me", {
    ...context,
    method: "GET",
  });
}
