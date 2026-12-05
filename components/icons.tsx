export function StarIcon({ filled = true, half = false }: { filled?: boolean; half?: boolean }) {
  if (half) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2.5L14.9 8.5L21.5 9.4L16.7 14L17.9 20.5L12 17.4L6.1 20.5L7.3 14L2.5 9.4L9.1 8.5L12 2.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M12 2.5L12 17.4L6.1 20.5L7.3 14L2.5 9.4L9.1 8.5L12 2.5Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5L14.9 8.5L21.5 9.4L16.7 14L17.9 20.5L12 17.4L6.1 20.5L7.3 14L2.5 9.4L9.1 8.5L12 2.5Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.2C12 20.2 4 14.9 4 9.1C4 6.2 6.2 4 8.9 4C10.5 4 11.4 4.8 12 5.8C12.6 4.8 13.5 4 15.1 4C17.8 4 20 6.2 20 9.1C20 14.9 12 20.2 12 20.2Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function BookmarkIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 3.5H18V20.5L12 16.5L6 20.5V3.5Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function EyeOffIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 12C5.2 7.8 8.3 5.8 12 5.8C15.7 5.8 18.8 7.8 21 12C18.8 16.2 15.7 18.2 12 18.2C8.3 18.2 5.2 16.2 3 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export function FlagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 21V4H19L15.8 9.5L19 15H5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}
