import { Gem } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export function ProductImage({ src, alt, className, iconClassName }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        className={cn('h-full w-full object-cover', className)}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div className={cn('flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/40 dark:to-amber-900/20', className)}>
      <Gem className={cn('h-10 w-10 text-amber-400/70', iconClassName)} />
    </div>
  );
}
