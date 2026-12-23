(function () {
  'use strict';

  function getPlugins() {
    return (window.Capacitor && window.Capacitor.Plugins) || {};
  }

  function isNative() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  window.frameNativeHaptic = async function (style) {
    try {
      const { Haptics } = getPlugins();
      if (!Haptics) return false;
      await Haptics.impact({ style: style || 'LIGHT' });
      return true;
    } catch {
      return false;
    }
  };

  window.frameNativeSaveOrShare = async function (canvas, filename) {
    try {
      if (!isNative()) return false;
      const { Share, Filesystem } = getPlugins();
      if (!Share || !Filesystem || !canvas) return false;
      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1];
      const name = filename || ('FRAME-' + Date.now() + '.png');
      const saved = await Filesystem.writeFile({
        path: name,
        data: base64,
        directory: 'CACHE'
      });
      await Share.share({
        title: 'FRAME Photo',
        url: saved.uri,
        dialogTitle: 'Save or share your FRAME photo'
      });
      return true;
    } catch {
      return false;
    }
  };

  window.frameNativeInit = async function () {
    if (!isNative()) return;
    const { StatusBar, SplashScreen, KeepAwake, ScreenOrientation, App } = getPlugins();
    try { await StatusBar?.setBackgroundColor({ color: '#0A0A0C' }); } catch {}
    try { await StatusBar?.setStyle({ style: 'DARK' }); } catch {}
    try { await KeepAwake?.keepAwake(); } catch {}
    try { await ScreenOrientation?.lock({ orientation: 'portrait' }); } catch {}
    try { await SplashScreen?.hide(); } catch {}
    try {
      App?.addListener('appStateChange', ({ isActive }) => {
        if (isActive && typeof window.frameOnAppResume === 'function') {
          window.frameOnAppResume();
        }
      });
    } catch {}
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.frameNativeInit());
  } else {
    window.frameNativeInit();
  }
})();
