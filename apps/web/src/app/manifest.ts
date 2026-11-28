import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LinkUp',
    short_name: 'LinkUp',
    description: 'Your event in your pocket: live agenda, rooms and your schedule.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f5f0',
    theme_color: '#111411',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
