export function Logo({ title }: { title?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <polygon points="4,24 16,8 24,24" fill="#4f86f7" />
      <polygon points="16,8 32,8 24,24" fill="#7fa8ff" />
      <polygon points="24,24 32,8 40,24" fill="#b9d0ff" />
      <polygon points="32,8 48,8 40,24" fill="#7fa8ff" />
      <polygon points="48,8 60,24 40,24" fill="#4f86f7" />
      <polygon points="4,24 24,24 32,58" fill="#1d4fd1" />
      <polygon points="24,24 40,24 32,58" fill="#0f3fa6" />
      <polygon points="40,24 60,24 32,58" fill="#0a2d7a" />
      <path d="M13 32h10l4-7 5 14 4-9 3 2h12" fill="none" stroke="#5cf2c8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
