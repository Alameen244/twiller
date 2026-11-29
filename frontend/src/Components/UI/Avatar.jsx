import { Avatar as MuiAvatar } from "@mui/material";

export const Avatar = ({
  src,
  alt = "",
  children,
  size = 40,
  borderColor,
  borderWidth,
  borderRadius = "50%",
  sx,
  imgProps,
  ...props
}) => {
  // Pass URL through directly so signed Firebase/Google avatar links aren't rejected
  const imageSrc = typeof src === "string" && src.trim() ? src.trim() : undefined;

  const border = borderColor
    ? `${borderWidth ?? 1}px solid ${borderColor}`
    : undefined;

  return (
    <MuiAvatar
      data-component="avatar"
      data-src-input={src || 'none'}
      data-src-valid={imageSrc || 'none'}
      src={imageSrc}
      alt={alt}
      {...props}
      // Google's avatar CDN needs referrer omitted or it may return a placeholder
      imgProps={{
        crossOrigin: "anonymous",
        referrerPolicy: "no-referrer",
        ...imgProps,
      }}
      sx={{
        width: size,
        height: size,
        borderRadius,
        border,
        bgcolor: "#536471",
        ...sx
      }}
    >
      {children}
    </MuiAvatar>
  );
};
