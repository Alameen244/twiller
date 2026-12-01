let timerId = null;

self.onmessage = (event) => {
  const { type, intervalMs = 20000 } = event.data || {};
  if (type === "start") {
    if (timerId !== null) clearInterval(timerId);
    timerId = setInterval(() => {
      self.postMessage("tick");
    }, intervalMs);
  } else if (type === "stop") {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }
};
