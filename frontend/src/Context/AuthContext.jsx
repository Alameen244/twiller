import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  getLoggedInUser,
  registerUser,
  updateUser,
  confirmPhoneOtpApi,
  sendPhoneOtpApi,
  startLoginSessionApi,
  verifyLoginSessionApi,
  resendLoginOtpApi,
} from "../Apis/authApi";
import { auth } from "./firebase";
import { toast } from "react-toastify";
import { getAuthErrorMessage } from "./authErrors";
import i18n from "../i18n";
import { clearTranslationDelayNotice } from "../helper/useTweetTranslations";

const AuthContext = createContext(null);
const fallbackAvatar =
  "https://images.pexels.com/photos/1139743/pexels-photo-1139743.jpeg?auto=compress&cs=tinysrgb&w=400";

const USER_KEY = "twitter-user";
const readCachedUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.email ? parsed : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

const PENDING_KEY = "twitter-pending-login";
const readPending = () => {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_KEY));
    return value?.sessionId ? value : null;
  } catch {
    return null;
  }
};
const clearPending = () => sessionStorage.removeItem(PENDING_KEY);

export function AuthProvider({ children }) {
  // Hydrate cached user immediately (SWR) while Firebase verifies in background
  const [{ initialUser, initialPending, initialReady }] = useState(() => {
    const pending = readPending();
    if (pending) {
      return { initialUser: null, initialPending: pending, initialReady: true };
    }
    const cached = readCachedUser();
    if (cached) {
      return { initialUser: cached, initialPending: null, initialReady: true };
    }
    return { initialUser: null, initialPending: null, initialReady: !auth };
  });

  const [user, setUser] = useState(initialUser),
    [isLoading, setIsLoading] = useState(!initialReady),
    [isAuthReady, setIsAuthReady] = useState(initialReady),
    [pendingLogin, setPendingLogin] = useState(initialPending);

  // Suppresses onAuthStateChanged while login/signup/Google flows run
   const loginInProgress = useRef(false);
  const googleCallId = useRef(0);

  const save = (data) => {
    setUser(data);
    localStorage.setItem(USER_KEY, JSON.stringify(data));
    if (data?.language && data.language !== i18n.language) {
      i18n.changeLanguage(data.language);
    }
  };

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (loginInProgress.current) return;
      try {
        if (firebaseUser?.email) {
          const pending = readPending();
          if (pending) {
            // Keep OTP lock active across page refreshes
            setUser(null);
            setPendingLogin(pending);
          } else {
            save(await getLoggedInUser(firebaseUser.email));
          }
        } else {
          setUser(null);
          setPendingLogin(null);
          clearPending();
          localStorage.removeItem(USER_KEY);
        }
      } catch (error) {
        console.error("Failed to fetch user", error);
      } finally {
        setIsLoading(false);
        setIsAuthReady(true);
      }
    });
  }, []);

  const requireAuth = () => {
    if (!auth)
      throw new Error(
        "Firebase is not configured. Add VITE_FIREBASE_* values to .env.",
      );
  };
  const phoneRef = useRef(null);

  const sendPhoneOtp = async (phoneNumber) => {
    requireAuth();
    if (!auth.currentUser) throw new Error("Please log in first.");
    await sendPhoneOtpApi(phoneNumber);
    phoneRef.current = phoneNumber;
  };

  const verifyPhoneOtp = async (code) => {
    if (!phoneRef.current) throw new Error("Request an OTP first.");
    save(await confirmPhoneOtpApi(phoneRef.current, code));
    phoneRef.current = null;
  };

  const cancelPhoneFlow = () => {
    phoneRef.current = null;
  };

  const finishSignIn = async (loadProfile) => {
    try {
      const profile = await loadProfile();
      const session = await startLoginSessionApi();
      if (session.requiresOtp) {
        const pending = {
          sessionId: session.sessionId,
          maskedEmail: session.maskedEmail,
        };
        sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
        setPendingLogin(pending);
        return;
      }
      clearPending();
      setPendingLogin(null);
      clearTranslationDelayNotice();
      save(profile);
    } catch (err) {
      const data = err?.response?.data;
      toast.error(
        data?.message ||
          data?.error ||
          "Couldn't complete sign-in. Please try again.",
      );
      clearPending();
      setPendingLogin(null);
      if (auth) await signOut(auth).catch(() => {});
      throw err;
    }
  };

  const login = async (email, password) => {
    requireAuth();
    setIsLoading(true);
    loginInProgress.current = true;
    try {
      const c = await signInWithEmailAndPassword(auth, email, password);
      await finishSignIn(() => getLoggedInUser(c.user.email));
    } catch (err) {
      if (err?.code?.startsWith("auth/")) {
        toast.error(getAuthErrorMessage(err));
      }
      throw err;
    } finally {
      loginInProgress.current = false;
      setIsLoading(false);
    }
  };

  const signup = async (email, password, username, displayName) => {
    requireAuth();
    setIsLoading(true);
    loginInProgress.current = true;
    try {
      const c = await createUserWithEmailAndPassword(auth, email, password);
      await finishSignIn(() =>
        registerUser({
          username,
          displayName,
          avatar: c.user.photoURL || fallbackAvatar,
          email: c.user.email,
        }),
      );
    } catch (err) {
      if (err?.code?.startsWith("auth/")) {
        toast.error(getAuthErrorMessage(err));
      }
      throw err;
    } finally {
      loginInProgress.current = false;
      setIsLoading(false);
    }
  };

    const googlesignin = async () => {
    requireAuth();
    const myCall = ++googleCallId.current;
    setIsLoading(true);
    loginInProgress.current = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const c = await signInWithPopup(auth, provider);
      await finishSignIn(async () => {
        try {
          return await getLoggedInUser(c.user.email);
        } catch {
          return registerUser({
            username: c.user.email.split("@")[0],
            displayName: c.user.displayName || "User",
            avatar: c.user.photoURL || fallbackAvatar,
            email: c.user.email,
          });
        }
      });
    } catch (err) {
      const quiet = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];
      if (err?.code?.startsWith("auth/") && !quiet.includes(err.code)) {
        toast.error(getAuthErrorMessage(err));
      }
      throw err;
    } finally {
      if (googleCallId.current === myCall) {
        loginInProgress.current = false;
        setIsLoading(false);
      }
    }
  };
  const verifyLoginOtp = async (code) => {
    if (!pendingLogin) throw new Error("No login is waiting for verification.");
    await verifyLoginSessionApi(pendingLogin.sessionId, code);
    const profile = await getLoggedInUser(auth.currentUser.email);
    clearPending();
    setPendingLogin(null);
    save(profile);
  };

  const resendLoginOtp = async () => {
    if (!pendingLogin) throw new Error("No login is waiting for verification.");
    await resendLoginOtpApi(pendingLogin.sessionId);
  };

   const cancelLoginVerification = async () => {
    googleCallId.current += 1;
    loginInProgress.current = false;
    setIsLoading(false);
    clearPending();
    setPendingLogin(null);
    if (auth) await signOut(auth);
  };

  const updateProfile = async (profile) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const updatedUser = await updateUser(user.email, profile);
      save(updatedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    setPendingLogin(null);
    clearPending();
    clearTranslationDelayNotice();
    localStorage.removeItem("twitter-user");
    if (auth) await signOut(auth);
  };

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthReady,
      pendingLogin,
      login,
      signup,
      googlesignin,
      updateProfile,
      logout,
      sendPhoneOtp,
      verifyPhoneOtp,
      cancelPhoneFlow,
      verifyLoginOtp,
      resendLoginOtp,
      cancelLoginVerification,
    }),
    [user, isLoading, isAuthReady, pendingLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
};
