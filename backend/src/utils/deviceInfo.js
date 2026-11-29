import UAParser from 'ua-parser-js';

const LAPTOP_MAX_SCREEN_WIDTH = 1600;
const MAX_FIELD_LENGTH = 100;

const clean = (value) => String(value || 'Unknown').trim().slice(0, MAX_FIELD_LENGTH);

// Edge includes "Chrome" in its UA, so check parsed browser name first
const getBrowserFamily = (name = '', isBrave = false, ua = '') => {
  if (isBrave) return 'other'; // Brave spoofs Chrome's UA
  if (/^edge|^ie/i.test(name)) return 'microsoft';
  if (/crios\//i.test(ua)) return 'chrome'; // iOS Chrome uses "CriOS"
  if (/chrome/i.test(name)) return 'chrome';
  return 'other';
};

const getDeviceType = (uaDeviceType, screenWidth, clientDeviceType, ua = '') => {
  if (uaDeviceType === 'mobile' || uaDeviceType === 'tablet' || /mobile|android|iphone|ipad|ipod/i.test(ua)) {
    return 'mobile';
  }

  if (clientDeviceType === 'desktop' || clientDeviceType === 'laptop') {
    return clientDeviceType;
  }

  const width = Number(screenWidth);
  return Number.isFinite(width) && width > 0 && width <= 1440
    ? 'laptop'
    : 'desktop';
};

export const getClientIp = (req) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
};

export const getDeviceInfo = (req, screenWidth, isBrave = false, clientDeviceType = null) => {
  const ua = req.headers['user-agent'] || '';
  const { browser, os, device } = new UAParser(ua).getResult();
  return {
    browser: clean(
      [isBrave ? 'Brave' : /crios\//i.test(ua) ? 'Chrome' : browser.name, browser.major]
        .filter(Boolean)
        .join(' '),
    ),
    browserFamily: getBrowserFamily(browser.name, isBrave, ua),
    os: clean([os.name, os.version].filter(Boolean).join(' ')),
    deviceType: getDeviceType(device.type, screenWidth, clientDeviceType, ua),
    ip: clean(getClientIp(req)),
  };
};
