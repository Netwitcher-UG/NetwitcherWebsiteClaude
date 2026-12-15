const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const PATHS = {
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M12 6v12M6 12h12" />,
  lock: <><rect x="5" y="11" width="14" height="9.5" rx="2.2" fill="currentColor" stroke="none" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 2.8V6.5M16 2.8V6.5" /></>,
  phone: <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" />,
  video: <><rect x="3" y="6" width="12.5" height="12" rx="2.5" /><path d="m15.5 10.5 5.5-3v9l-5.5-3" /></>,
  file: <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 0v5h5" />,
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className} {...S}>{PATHS[name]}</svg>;
export const Pin = () => <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 .8A9.2 9.2 0 0 0 .8 10c0 6.4 7.2 12 8.6 13a1 1 0 0 0 1.2 0c1.4-1 8.6-6.600 8.6-13A9.200 9.200 0 0 0 10 .8Z" fill="#6d35dd" /><circle cx="10" cy="9.800" r="3.700" fill="#fff" /></svg>;
export const Play = ({ size = 24 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.600v14.800a1 1 0 0 0 1.500.87l12.200-7.400a1 1 0 0 0 0-1.740L8.500 3.730A1 1 0 0 0 7 4.600Z" fill="currentColor" /></svg>;
export const WhatsApp = ({ size = 30 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm0 1.800a8.200 8.200 0 1 1-4.200 15.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 0 1 12 3.800Zm-3.500 4c-.2 0-.5.100-.7.400-.3.300-.9.900-.9 2.100s.9 2.400 1 2.600c.100.200 1.800 2.800 4.400 3.800 2.100.9 2.600.7 3 .6.500 0 1.500-.6 1.700-1.200.200-.6.200-1.100.200-1.200l-.5-.3-1.700-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.200-.3.200-.5.100-.7-.3-1.500-.6-2.500-1.500-.7-.700-1.200-1.400-1.300-1.700-.1-.2 0-.4.100-.5l.4-.4.200-.4v-.5L9.300 8.300c-.200-.5-.4-.5-.6-.5h-.2Z" /></svg>;
