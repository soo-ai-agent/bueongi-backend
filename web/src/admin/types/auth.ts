export interface AdminTokenBundle {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}

export interface AdminUser {
  id: number;
  provider: string;
  email: string;
  roles: string[];
}
