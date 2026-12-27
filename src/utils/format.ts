export const formatVND = (amount: number): string => {
  if (isNaN(amount)) return '0 đ';
  return amount.toLocaleString('vi-VN') + ' đ';
};

export const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  const now = new Date();
  
  const isToday = 
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = 
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const timeStr = `${hours}:${minutes}`;

  if (isToday) return `Hôm nay, ${timeStr}`;
  if (isYesterday) return `Hôm qua, ${timeStr}`;

  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${day}/${month}, ${timeStr}`;
};

export const generateVietQRUrl = (
  bankName: string,
  bankAccount: string,
  amount: number,
  description: string,
  accountName?: string
): string => {
  const cleanBank = bankName.trim().toUpperCase();
  const cleanAccount = bankAccount.trim();
  const cleanAmount = Math.round(amount);
  const cleanDesc = encodeURIComponent(description.slice(0, 50));
  const nameParam = accountName ? `&accountName=${encodeURIComponent(accountName)}` : '';

  return `https://img.vietqr.io/image/${cleanBank}-${cleanAccount}-compact2.png?amount=${cleanAmount}&addInfo=${cleanDesc}${nameParam}`;
};

export const isAvatarUrl = (str?: string): boolean => {
  if (!str) return false;
  return (
    str.startsWith('http://') ||
    str.startsWith('https://') ||
    str.startsWith('data:') ||
    str.startsWith('file://') ||
    str.startsWith('content://') ||
    str.startsWith('ph://') ||
    str.startsWith('blob:')
  );
};

export const getAvatarInitial = (avatar?: string, name?: string): string => {
  if (avatar && !isAvatarUrl(avatar)) {
    return avatar; // emoji or 1-2 chars initial
  }
  if (name && name.trim().length > 0) {
    return name.trim()[0].toUpperCase();
  }
  return 'U';
};
