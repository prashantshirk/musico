import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'me.prashantshirke.musico',
  appName: 'Musico',
  webDir: 'dist',
  server: {
    url: 'https://musico.prashantshirke.me',
    cleartext: false,
    allowNavigation: ['musico.prashantshirke.me', 'music.prashantshirke.me'],
  },
  android: {
    backgroundColor: '#000000',
  },
};

export default config;
