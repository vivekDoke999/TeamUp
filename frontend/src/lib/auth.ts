
import api from "./api";

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Register a new user
export async function registerUser(data: RegisterData): Promise<User> {
  const response = await api.post<User>("/users/register", data);
  return response.data;
}

// Login and save the JWT token
export async function loginUser(data: LoginData): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>("/users/login", data);

  localStorage.setItem("access_token", response.data.access_token);

  return response.data;
}

// Get currently authenticated user
export async function getCurrentUser(): Promise<User> {
  const response = await api.get<User>("/users/me");
  return response.data;
}

// Logout
export function logoutUser(): void {
  localStorage.removeItem("access_token");
}
