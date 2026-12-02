import { api } from "../../api/ApiClient";

export interface UserRequestDTO {
  email: string;
  name: string;
  password: string;
}

export interface UserResponseDTO {
  id: number;
  email: string;
  name: string;
  profileImage: string | null;
}

export interface UpdateProfileRequestDTO {
  name: string;
}

export interface ChangePasswordRequestDTO {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function changeMyPassword(data: ChangePasswordRequestDTO): Promise<void> {
  return api("/api/users/me/password", { method: "POST", body: JSON.stringify(data) });
}

export function uploadProfilePhoto(photo: File): Promise<UserResponseDTO> {
  const body = new FormData();
  body.append("photo", photo);
  return api("/api/users/me/photo", { method: "POST", body });
}

export function removeProfilePhoto(): Promise<UserResponseDTO> {
  return api("/api/users/me/photo", { method: "DELETE" });
}

export function updateMyProfile(data: UpdateProfileRequestDTO): Promise<UserResponseDTO> {
  return api("/api/auth/me", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}
export function createUser(data: UserRequestDTO): Promise<UserResponseDTO> {
  return api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
