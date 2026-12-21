import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductThumbnailProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-10 h-10 rounded-lg',
  md: 'w-12 h-12 rounded-lg',
  lg: 'w-16 h-16 rounded-xl',
};

const ICON_SIZES = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export function ProductThumbnail({ src, alt, size = 'md' }: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 flex items-center justify-center bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-[#64748B] dark:text-[#A1A1AA]`}
        aria-hidden="true"
      >
        <Package className={ICON_SIZES[size]} strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 overflow-hidden bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A]`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
