import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";

const OtpBox = styled("input")({
  width: "clamp(34px, 11vw, 46px)",
  height: "clamp(44px, 13vw, 54px)",
  textAlign: "center",
  fontSize: "clamp(18px, 5vw, 22px)",
  fontWeight: 700,
  background: "transparent",
  color: "#e7e9ea",
  caretColor: "#1d9bf0",
  border: "2px solid #333639",
  borderRadius: "8px",
  outline: "none",
  transition: "border-color 200ms ease",
  "&:focus": { borderColor: "#1d9bf0" },
  "&:disabled": { opacity: 0.5 },
  "&::-webkit-inner-spin-button, &::-webkit-outer-spin-button": {
    appearance: "none",
  },
});

const OtpInput = ({ length = 4, onOtpSubmit, disabled = false }) => {
  const [otp, setOtp] = useState(new Array(length).fill(""));
  const inputRefs = useRef([]);

  useEffect(() => {
    const firstEmpty = otp.indexOf("");
    const target = firstEmpty !== -1 ? firstEmpty : 0;
    inputRefs.current[target]?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (index, e) => {
    const value = e.target.value;
    if (isNaN(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    if (newOtp[index]) {
      const nextEmpty = newOtp.findIndex((v, i) => i > index && v === "");
      if (nextEmpty !== -1) {
        inputRefs.current[nextEmpty].focus();
      }
    }

    const combinedOtp = newOtp.join("");
    if (combinedOtp.length === length) onOtpSubmit(combinedOtp);
  };

  const handleClick = (index) => {
    const input = inputRefs.current[index];
    const len = input.value.length;
    input.setSelectionRange(len, len);

    if (index > 0 && !otp[index - 1]) {
      const firstEmpty = otp.indexOf("");
      inputRefs.current[firstEmpty].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const newOtp = [...otp];
      if (newOtp[index]) {
        newOtp[index] = "";
        setOtp(newOtp);
      } else if (index > 0) {
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputRefs.current[index - 1].focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (!/^\d+$/.test(pastedData)) return;

    const newOtp = [...otp];
    for (let i = 0; i < length; i++) {
      newOtp[i] = pastedData[i] || "";
    }
    setOtp(newOtp);

    const lastIndex = Math.min(pastedData.length - 1, length - 1);
    inputRefs.current[lastIndex].focus();

    const combinedOtp = newOtp.join("");
    if (combinedOtp.length === length) onOtpSubmit(combinedOtp);
  };

  return (
    <Box sx={{ display: "flex", gap: { xs: "6px", sm: "10px" }, justifyContent: "center", width: "100%" }}>
      {otp.map((value, index) => (
        <OtpBox
          key={index}
          disabled={disabled}
          type="text"
          inputMode="numeric"
          value={value}
          ref={(input) => (inputRefs.current[index] = input)}
          onChange={(e) => handleChange(index, e)}
          onClick={() => handleClick(index)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
        />
      ))}
    </Box>
  );
};

export default OtpInput;
