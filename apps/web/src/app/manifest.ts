import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EventLoop',
    short_name: 'EventLoop',
    description: 'Your event in your pocket: live agenda, rooms and your schedule.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#111113',
    icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }],
  };
}
