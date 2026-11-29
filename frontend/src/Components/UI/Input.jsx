import { TextField } from "@mui/material";

export const Input = ({ sx, ...props }) => (
  <TextField
    fullWidth
    variant="outlined"
    {...props}
    slotProps={{
      input: {
        sx: {
          color: "#fff",
          "& input::placeholder": {
            color: "#71767b",
            opacity: 1
          },
          "& fieldset": {
            borderColor: "#536471"
          },
          "&:hover fieldset": {
            borderColor: "#71767b"
          },
          "&.Mui-focused fieldset": {
            borderColor: "#1d9bf0"
          },
          ...sx,
        },
      },
    }}
  />
);
