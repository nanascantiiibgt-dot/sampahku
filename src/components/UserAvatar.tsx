/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface UserAvatarProps {
  avatar?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'custom';
}

export default function UserAvatar({ avatar, className = "", size = 'md' }: UserAvatarProps) {
  if (!avatar || typeof avatar !== 'string' || avatar.trim() === '') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 select-none rounded-full border border-emerald-500/20 bg-emerald-50 text-emerald-700 font-bold ${className}`} style={{ width: '1em', height: '1em' }}>
        👤
      </span>
    );
  }

  // Clean potentially stringified URLs
  let cleanAvatar = avatar.trim();
  if (cleanAvatar.startsWith('"') && cleanAvatar.endsWith('"')) {
    cleanAvatar = cleanAvatar.slice(1, -1).trim();
  }
  if (cleanAvatar.startsWith("'") && cleanAvatar.endsWith("'")) {
    cleanAvatar = cleanAvatar.slice(1, -1).trim();
  }

  // Detect URL
  const isUrl = cleanAvatar.startsWith('http') || 
                cleanAvatar.startsWith('/') || 
                cleanAvatar.includes('googleusercontent.com') || 
                cleanAvatar.includes('.png') || 
                cleanAvatar.includes('.jpg') || 
                cleanAvatar.includes('.jpeg') || 
                cleanAvatar.includes('gravatar.com');

  const sizeClasses = {
    xs: 'w-4 h-4 text-[10px]',
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-12 h-12 text-xl',
    xl: 'w-16 h-16 text-3xl',
    custom: '',
  };

  const selectedSize = sizeClasses[size] || 'w-8 h-8 text-sm';

  if (isUrl) {
    return (
      <img 
        src={cleanAvatar} 
        alt="User Avatar" 
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover shrink-0 border border-emerald-500/25 bg-emerald-50 shadow-xs ${selectedSize} ${className}`}
        onError={(e) => {
          (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=User&background=random';
        }}
      />
    );
  }

  // If it's an emoji/short symbol, render normally
  // However, check if the string is too long (not an emoji/symbol).
  // In that case, DO NOT RENDER IT as text. Replace with an emoji or default avatar to avoid breaking layout!
  if (cleanAvatar.length > 8) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 select-none rounded-full border border-emerald-500/20 bg-emerald-50 text-emerald-700 font-bold ${selectedSize} ${className}`}>
        👤
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center shrink-0 select-none rounded-full border border-emerald-500/20 bg-emerald-50 ${selectedSize} ${className}`} role="img" aria-label="avatar">
      {cleanAvatar}
    </span>
  );
}
