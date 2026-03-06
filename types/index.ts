export interface IUser {
  _id: string;
  name: string;
  mobile: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminPayload {
  username: string;
  role: 'admin';
}