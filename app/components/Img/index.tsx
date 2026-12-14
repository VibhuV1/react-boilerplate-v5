/**
 *
 * Img.tsx
 *
 * Renders an image, enforcing the usage of the alt="" tag
 */

import type { ImgHTMLAttributes } from 'react';

// We require the use of src and alt
interface ImgProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

function Img(props: ImgProps) {
  return <img className={props.className} src={props.src} alt={props.alt} />;
}

export default Img;
