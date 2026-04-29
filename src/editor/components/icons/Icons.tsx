import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 16, children, ...rest }: IconProps & { children: React.ReactNode }): JSX.Element {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            {...rest}
        >
            {children}
        </svg>
    );
}

export const IconUndo = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></Svg>
);
export const IconRedo = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></Svg>
);
export const IconHistory = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></Svg>
);
export const IconEye = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>
);
export const IconSave = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-7H7v7" /><path d="M7 3v5h8" /></Svg>
);
export const IconRocket = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M4.5 16.5c-1.5 1.5-2 5-2 5s3.5-.5 5-2c.85-.85.85-2.65 0-3.5a2.47 2.47 0 0 0-3 .5Z" /><path d="m12 15-3-3a22 22 0 0 1 9-9 7 7 0 0 1 1 4 22 22 0 0 1-3 5" /><path d="M9 12H5a1 1 0 0 1-.71-1.71L8 6.5h4" /><path d="M12 15v4a1 1 0 0 0 1.71.71L17.5 16V12" /></Svg>
);
export const IconImport = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></Svg>
);
export const IconExport = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 15V3" /><path d="m7 8 5-5 5 5" /><path d="M5 21h14" /></Svg>
);
export const IconPalette = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 22a10 10 0 1 1 10-10c0 2-1.5 3-3.5 3H17a2 2 0 0 0-2 2 3 3 0 0 1-3 3Z" /><circle cx="7.5" cy="10.5" r="1" /><circle cx="12" cy="7.5" r="1" /><circle cx="16.5" cy="10.5" r="1" /></Svg>
);
export const IconDesktop = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /></Svg>
);
export const IconTablet = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M11 18h2" /></Svg>
);
export const IconMobile = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></Svg>
);
export const IconSearch = (p: IconProps): JSX.Element => (
    <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
);
export const IconBlocks = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></Svg>
);
export const IconLayers = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /><path d="m3 18 9 5 9-5" /></Svg>
);
export const IconTemplate = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M9 21V9" /></Svg>
);
export const IconComponents = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 3 4 8v8l8 5 8-5V8l-8-5Z" /><path d="m4 8 8 5 8-5" /><path d="M12 13v8" /></Svg>
);
export const IconHeading = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M6 4v16" /><path d="M18 4v16" /><path d="M6 12h12" /></Svg>
);
export const IconText = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M4 6h16" /><path d="M4 12h12" /><path d="M4 18h16" /></Svg>
);
export const IconImage = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></Svg>
);
export const IconButton = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="8" width="18" height="9" rx="4" /><path d="M9 12h6" /></Svg>
);
export const IconSection = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></Svg>
);
export const IconContainer = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" /></Svg>
);
export const IconColumns = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="4" width="7" height="16" rx="1" /><rect x="14" y="4" width="7" height="16" rx="1" /></Svg>
);
export const IconGrid = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></Svg>
);
export const IconSpacer = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 4v16" /><path d="m6 8 6-4 6 4" /><path d="m6 16 6 4 6-4" /></Svg>
);
export const IconVideo = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="5" width="14" height="14" rx="2" /><path d="m21 8-4 4 4 4V8Z" /></Svg>
);
export const IconIcon = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m12 2 3 7 7 .5-5 4.5 1.5 7L12 17l-6.5 4L7 14 2 9.5 9 9l3-7Z" /></Svg>
);
export const IconForm = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="3" y="4" width="18" height="6" rx="1" /><rect x="3" y="14" width="11" height="6" rx="1" /></Svg>
);
export const IconWand = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m4 20 14-14" /><path d="m15 3 6 6" /><path d="M14 8h.01" /><path d="M9 4h.01" /><path d="M19 13h.01" /></Svg>
);
export const IconChevronDown = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>
);
export const IconEyeOff = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="m3 3 18 18" /><path d="M10.6 10.6A3 3 0 0 0 13.4 13.4" /><path d="M9.5 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a18.2 18.2 0 0 1-3 3.8" /><path d="M6.7 6.7A18.7 18.7 0 0 0 2 12s3.5 7 10 7a11 11 0 0 0 5.3-1.3" /></Svg>
);
export const IconLock = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Svg>
);
export const IconUnlock = (p: IconProps): JSX.Element => (
    <Svg {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 7-2.5" /></Svg>
);
export const IconEdit = (p: IconProps): JSX.Element => (
    <Svg {...p}><path d="M12 20h9" /><path d="m16.5 3.5 4 4L7 21l-4 1 1-4 12.5-14.5Z" /></Svg>
);
