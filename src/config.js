import path from 'node:path';

export const SITE_URL = (process.env.SITE_URL || 'https://www.brandsetgo.in').replace(/\/+$/, '');
export const PORT = Number(process.env.PORT || 3000);
export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const TRUST_PROXY = process.env.TRUST_PROXY === '1';
export const PROD = process.env.NODE_ENV === 'production';
