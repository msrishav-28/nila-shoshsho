import {Platform} from 'react-native';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const localDevelopment = process.env.NODE_ENV === 'development';
const publicApp = 'https://nila-shoshsho-pwa.vercel.app';

export const BACKEND_URL = (
  process.env.EXPO_PUBLIC_ACCOUNT_API_URL?.trim() ||
  (localDevelopment ? `http://${localHost}:5001/api` : `${publicApp}/api`)
).replace(/\/+$/, '');
export const AIBACKEND_URL = (
  process.env.EXPO_PUBLIC_ADVICE_API_URL?.trim() ||
  (localDevelopment ? `http://${localHost}:5002` : `${publicApp}/advice`)
).replace(/\/+$/, '');
