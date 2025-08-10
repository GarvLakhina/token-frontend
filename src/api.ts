import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

export interface TokenInfo {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: string;
  adminId: string | null;
}

export interface User {
  id: string;
  username: string;
  isAdmin: boolean;
  balance: string;
}

export interface BalanceResponse {
  userId: string;
  balance: string;
  username: string;
}

export const getTokenInfo = async (): Promise<TokenInfo> => {
  const response = await axios.get(`${API_URL}/info`);
  return response.data;
};

export const getBalance = async (userId: string): Promise<BalanceResponse> => {
  const response = await axios.get(`${API_URL}/balance/${userId}`);
  return response.data;
};

export const transferTokens = async (from: string, to: string, amount: string) => {
  const response = await axios.post(`${API_URL}/transfer`, { from, to, amount });
  return response.data;
};

export const mintTokens = async (adminId: string, to: string, amount: string) => {
  const response = await axios.post(`${API_URL}/mint`, { adminId, to, amount });
  return response.data;
};

export const getAllUsers = async (): Promise<User[]> => {
  const response = await axios.get(`${API_URL}/users`);
  return response.data;
};

export const createUser = async (username: string, isAdmin: boolean = false): Promise<User> => {
  const response = await axios.post(`${API_URL}/users`, { username, isAdmin });
  return response.data;
};
