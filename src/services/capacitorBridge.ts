import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Initializes native Android integrations (StatusBar and SplashScreen)
 * when running inside a Capacitor native container. No-op on web.
 */
export async function initCapacitorApp(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0B0B0B' });
  } catch {
    // Ignore if StatusBar plugin is unavailable on current platform
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if SplashScreen plugin is unavailable
  }
}

/**
 * Registers the Android hardware back button handler.
 * Returns a cleanup function to remove the listener.
 */
export function registerAndroidBackHandler(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  const listenerPromise = CapacitorApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      void CapacitorApp.exitApp();
    }
  });

  return () => {
    if (removed) return;
    removed = true;
    void listenerPromise.then((handle) => handle.remove());
  };
}

/**
 * Registers a listener for native Android app resume (foregrounding) events.
 */
export function registerAndroidResumeHandler(onResume: () => void): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  const listenerPromise = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      onResume();
    }
  });

  return () => {
    if (removed) return;
    removed = true;
    void listenerPromise.then((handle) => handle.remove());
  };
}
