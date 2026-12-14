const read = (name: string, fallback = ''): string =>
  process.env[name] || fallback;

export const PORT = Number(read('PORT', '3000'));

export const JWT_SECRET = read('JWT_SECRET');
export const JWT_ACCESS_EXPIRES_IN = read('JWT_ACCESS_EXPIRES_IN', '15m');
export const JWT_REFRESH_EXPIRES_IN = read('JWT_REFRESH_EXPIRES_IN', '7d');

/** Folder for the JSON data files. `:memory:` keeps everything in RAM. */
export const LOCAL_DATA_DIR = read('LOCAL_DATA_DIR', './.data');

export const REGIONAL_CACHE_TTL_HOURS = Number(
  read('REGIONAL_CACHE_TTL_HOURS', '24'),
);
