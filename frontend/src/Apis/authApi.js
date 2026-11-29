import { endpoints } from "./EndPoints/endpoints";
import { axiosInstance } from "../helper/helper";

export const getLoggedInUser = (email) =>
    axiosInstance.get(endpoints.loggedInUser,
        {
            params: { email }
        })
        .then((r) => r.data);
export const registerUser = (payload) =>
    axiosInstance.post(endpoints.register, payload)
        .then((r) => r.data);
export const updateUser = (email, payload) =>
    axiosInstance.patch(endpoints.userUpdate(email)
        , payload)
        .then((r) => r.data);
export const sendPhoneOtpApi = (phoneNumber) =>
    axiosInstance.post(endpoints.phoneSendOtp, { phoneNumber }).then((r) => r.data);
export const confirmPhoneOtpApi = (phoneNumber, code) =>
    axiosInstance.post(endpoints.phoneVerifyOtp, { phoneNumber, code }).then((r) => r.data);
export const forgotPasswordRequestApi = (payload) =>
    axiosInstance.post(endpoints.forgotPasswordRequest, payload).then((r) => r.data);
export const forgotPasswordResetApi = (payload) =>
    axiosInstance.post(endpoints.forgotPasswordReset, payload).then((r) => r.data);


// Brave spoofs Chrome's UA, so check navigator.brave directly
const detectBrave = async () => {
    try {
        return Boolean(navigator.brave && (await navigator.brave.isBrave()));
    } catch {
        return false;
    }
};

const detectDeviceType = async () => {
    try {
        const ua = navigator.userAgent || "";
        const isMobile = /mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua);
        const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk)/i.test(ua);
        if (isMobile || isTablet) return "mobile";

        if (typeof navigator.getBattery === "function") {
            try {
                const battery = await navigator.getBattery();
                if (!battery.charging || (battery.dischargingTime !== Infinity && !Number.isNaN(battery.dischargingTime))) {
                    return "laptop";
                }
            } catch {
            }
        }

        // Use physical pixels so OS DPI scaling doesn't shrink desktop screen width
        const dpr = window.devicePixelRatio || 1;
        const physicalWidth = Math.round((window.screen?.width || window.innerWidth || 0) * dpr);
        const cssWidth = window.screen?.width || window.innerWidth || 0;

        if (physicalWidth >= 1800 || cssWidth >= 1500) {
            return "desktop";
        }

        return "laptop";
    } catch {
        return "desktop";
    }
};

export const startLoginSessionApi = async () => {
    const isBrave = await detectBrave();
    const dpr = window.devicePixelRatio || 1;
    const physicalWidth = Math.round((window.screen?.width || window.innerWidth || 0) * dpr);
    const deviceType = await detectDeviceType();

    return axiosInstance
        .post(endpoints.loginSession, {
            screenWidth: physicalWidth || window.screen.width,
            deviceType,
            isBrave,
        })
        .then((r) => r.data);
};
export const verifyLoginSessionApi = (sessionId, code) =>
    axiosInstance.post(endpoints.loginSessionVerify, { sessionId, code }).then((r) => r.data);
export const resendLoginOtpApi = (sessionId) =>
    axiosInstance.post(endpoints.loginSessionResend, { sessionId }).then((r) => r.data);
export const getLoginHistoryApi = () =>
    axiosInstance.get(endpoints.loginHistory).then((r) => r.data);



export const requestLanguageOtpApi = (language) =>
    axiosInstance.post(endpoints.languageRequestOtp, { language }).then((r) => r.data);
export const verifyLanguageOtpApi = (language, code) =>
    axiosInstance.post(endpoints.languageVerifyOtp, { language, code }).then((r) => r.data);
