export type LoginData = {
  email: string;
  password: string;
};

export type VerifyToken = {
  email: string;
  expired: number;
};
