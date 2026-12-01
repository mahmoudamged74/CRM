export const isBlank = (v) => v === undefined || v === null || String(v).trim() === ''
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ''))
