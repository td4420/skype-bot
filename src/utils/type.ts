export type LoginData = {
  email: string;
  password: string;
};

export type VerifyToken = {
  email: string;
  expired: number;
};

export type AdminData = {
  id: string;
  name: string;
};
