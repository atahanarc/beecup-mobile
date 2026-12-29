import { recordFailure } from '../services/diagnostics';
import { Image, type ImageProps } from 'expo-image';
import { useState } from 'react';
import { resolveImageUrl } from '../services/productImage';

const logo = require('../assets/images/icon.png.png');

export function ProductPhoto({ uri, ...props }: Omit<ImageProps, 'source'> & { uri?: string }) {
  const url = resolveImageUrl(uri);
  const [failed, setFailed] = useState<string>();
  const fallback = !url || failed === url;
  return <Image {...props} source={fallback ? logo : {uri: url}}
    recyclingKey={url || 'logo'} contentFit={fallback ? 'contain' : props.contentFit || 'cover'}
    onError={fallback ? undefined : () => { recordFailure('image'); setFailed(url); }} />;
}
