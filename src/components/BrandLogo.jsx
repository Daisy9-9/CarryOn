import React from 'react';
import logoUrl from '../assets/carryOn_logo.png';

/** The CarryOn logo. Gold on transparent, made for dark backgrounds. Set the height with `className`. */
export const BrandLogo = ({ className = 'h-12', alt = 'CarryOn — Bag & More' }) => (
  <img
    src={logoUrl}
    alt={alt}
    width={534}
    height={400}
    className={`w-auto object-contain ${className}`}
  />
);
