/**
 * Token storage utilities for managing Cognito JWT tokens
 */

const TOKEN_KEY = "legalens_token";
const USER_KEY = "legalens_user";

export interface StoredUser {
  id: string;
  email: string;
  name: string;
}

/**
 * Store the authentication token
 */
export function storeToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Retrieve the authentication token
 */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Remove the authentication token
 */
export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Store user information
 */
export function storeUser(user: StoredUser): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Retrieve user information
 */
export function getUser(): StoredUser | null {
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

/**
 * Remove user information
 */
export function removeUser(): void {
  localStorage.removeItem(USER_KEY);
}

/**
 * Clear all authentication data
 */
export function clearAuth(): void {
  removeToken();
  removeUser();
}

/**
 * Check if user is authenticated (has both token and user)
 */
export function isAuthenticated(): boolean {
  return getToken() !== null && getUser() !== null;
}

