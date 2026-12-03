import { type AudioPlayer, type AudioSource, useAudioPlayer } from 'expo-audio';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { useSettings } from '@/lib/settings';

const successSource = require('@/assets/sounds/success.wav');

// expo-audio's web player creates an HTMLAudioElement while rendering, which
// crashes the static web export (Node has no `Audio`). Skip the player during
// server rendering; the choice is fixed per environment, so hook order is stable.
const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';
const usePlayer: (source: AudioSource) => AudioPlayer | null = isServerRender
  ? () => null
  : useAudioPlayer;

export function useSuccessSound(): () => void {
  const player = usePlayer(successSource);
  const { settings } = useSettings();

  return useCallback(() => {
    if (!settings.soundsEnabled || !player) return;
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // Web / missing audio backend — fail silently, the gameplay still advances.
    }
  }, [player, settings.soundsEnabled]);
}
