const istFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const getISTDayKey = (date = new Date()) => {
  const parts = Object.fromEntries(
    istFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const istTimeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const getISTMinutesOfDay = (date = new Date()) => {
  const parts = Object.fromEntries(
    istTimeFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return Number(parts.hour) * 60 + Number(parts.minute);
};
