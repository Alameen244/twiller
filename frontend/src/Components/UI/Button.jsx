import { Button as MuiButton } from '@mui/material';

export const Button = ({ sx, ...props }) => (
  <MuiButton
    {...props}
    sx={{
      textTransform: "none",
      minWidth: 0,
      borderRadius: 999,
      ...sx,
    }}
  />
);
