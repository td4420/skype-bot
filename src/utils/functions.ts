export const getDefaultMinutes = () => {
  return Array.from({ length: 60 }, (_, index) => index);
};

export const getDefaultHours = () => {
  return Array.from({ length: 24 }, (_, index) => index);
};

export const getDefaultDayOfMonths = () => {
  return Array.from({ length: 31 }, (_, index) => index + 1);
};

export const getDefaultMonths = () => {
  return Array.from({ length: 12 }, (_, index) => index + 1);
};

export const getDefaultDayOfWeeks = () => {
  return Array.from({ length: 7 }, (_, index) => index);
};
