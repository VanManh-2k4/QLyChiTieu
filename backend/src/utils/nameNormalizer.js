export const DUPLICATE_NAME_MESSAGE = 'Tên đã tồn tại, vui lòng nhập tên khác!';

export function cleanEntityName(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeNameKey(value) {
  return cleanEntityName(value).normalize('NFC').toLocaleLowerCase('vi-VN');
}
