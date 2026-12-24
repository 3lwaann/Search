const base = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const SearchIcon = () => (<svg {...base}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>);
export const StoreIcon = () => (<svg {...base}><path d="M4.5 10v9a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-9" /><path d="M3 9.5 5 4h14l2 5.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /></svg>);
export const ScanIcon = () => (<svg {...base}><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.500A1.5 1.5 0 0 1 20 5.500V8M20 16v2.500a1.5 1.5 0 0 1-1.5 1.500H16M8 20H5.500A1.5 1.5 0 0 1 4 18.500V16" /><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6" /></svg>);
export const UsedIcon = () => (<svg {...base}><path d="M4 9.5 12 4l8 5.500V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" /><path d="M9 20v-6h6v6" /></svg>);
export const ListIcon = () => (<svg {...base}><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1 1L6.5 5M3.5 12l1 1 2-2M3.5 18l1 1 2-2" /></svg>);
export const HeartIcon = ({ on = false }: { on?: boolean }) => (<svg {...base} fill={on ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10.200A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.800C19.5 15.4 12 20 12 20Z" /></svg>);
export const ChevronIcon = () => (<svg {...base}><path d="m9.5 5.5 6.5 6.5-6.5 6.5" /></svg>);
export const TorchIcon = () => (<svg {...base}><path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500Z" /></svg>);
export const PlusIcon = () => (<svg {...base}><path d="M12 5.5v13M5.500 12h13" /></svg>);
export const CheckIcon = () => (<svg {...base}><path d="m5 12.500 4.500 4.500L19 7.500" /></svg>);
export const CloseIcon = () => (<svg {...base}><path d="m6 6 12 12M18 6 6 18" /></svg>);
export const FilterIcon = () => (<svg {...base}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>);
export const MicIcon = () => (<svg {...base}><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" /></svg>);
