import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Share2,
  PlusSquare,
  MoreVertical,
  Laptop,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Layers,
  ArrowRight,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  MonitorDown
} from 'lucide-react';
import {
  getPlatformInfo,
  dismissPrompt,
  promptInstall,
  subscribeToInstallPrompt
} from '../utils/pwaManager';

export default function PWAInstallPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('prompt'); // 'prompt' | 'tutorial'
  const [platform, setPlatform] = useState(() => getPlatformInfo());
  const [hasNativePrompt, setHasNativePrompt] = useState(false);
  const [selectedBrowserTab, setSelectedBrowserTab] = useState('desktop'); // 'desktop' | 'chrome' | 'safari'
  const [installedSuccess, setInstalledSuccess] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync platform and manual trigger listener (no auto-popup on page load)
  useEffect(() => {
    const currentPlatform = getPlatformInfo();
    setPlatform(currentPlatform);

    if (currentPlatform.isIOS) {
      setSelectedBrowserTab('safari');
    } else if (currentPlatform.isAndroid) {
      setSelectedBrowserTab('chrome');
    } else {
      setSelectedBrowserTab('desktop');
    }

    const unsubscribe = subscribeToInstallPrompt((available) => {
      setHasNativePrompt(available);
    });

    const handleOpenRequest = () => {
      const refreshedPlatform = getPlatformInfo();
      setPlatform(refreshedPlatform);
      if (refreshedPlatform.isIOS) {
        setSelectedBrowserTab('safari');
      } else if (refreshedPlatform.isAndroid) {
        setSelectedBrowserTab('chrome');
      } else {
        setSelectedBrowserTab('desktop');
      }
      setActiveTab('prompt');
      setIsOpen(true);
    };

    const handleInstalled = () => {
      setInstalledSuccess(true);
      setHasNativePrompt(false);
      setTimeout(() => {
        setIsOpen(false);
        setInstalledSuccess(false);
      }, 2500);
    };

    window.addEventListener('open-pwa-install', handleOpenRequest);
    window.addEventListener('pwa-installed', handleInstalled);

    return () => {
      unsubscribe();
      window.removeEventListener('open-pwa-install', handleOpenRequest);
      window.removeEventListener('pwa-installed', handleInstalled);
    };
  }, []);

  const handleDismiss = () => {
    dismissPrompt(7);
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handlePrimaryClick = async () => {
    if (platform.isStandalone) {
      setIsOpen(false);
      return;
    }

    if (platform.isIOS) {
      setActiveTab('tutorial');
      return;
    }

    if (hasNativePrompt) {
      setIsPrompting(true);
      try {
        const result = await promptInstall();
        setIsPrompting(false);
        if (result.success) {
          setInstalledSuccess(true);
          setTimeout(() => {
            setIsOpen(false);
            setInstalledSuccess(false);
          }, 2400);
        } else if (result.outcome === 'dismissed') {
          setIsOpen(false);
        } else {
          setActiveTab('tutorial');
        }
      } catch (e) {
        setIsPrompting(false);
        setActiveTab('tutorial');
      }
    } else {
      setActiveTab('tutorial');
    }
  };

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (!isOpen || platform.isStandalone) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm transition-opacity duration-300 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="w-full max-w-[460px] sm:rounded-3xl rounded-t-3xl bg-white border border-zinc-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[86vh] animate-slideUp"
        style={{
          backgroundColor: '#FFFFFF',
          borderColor: '#E4E4E7',
          boxShadow: '0 24px 60px -12px rgba(0, 0, 0, 0.22)'
        }}
      >
        {/* TOP HEADER BANNER (Crisp Monochrome) */}
        <div
          className="relative px-6 pt-5 pb-4 border-b border-zinc-200 overflow-hidden"
          style={{ backgroundColor: '#FAFAFA' }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close download modal"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-600 hover:text-zinc-950 flex items-center justify-center transition-all cursor-pointer z-10"
          >
            <X size={17} strokeWidth={2.4} />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="relative w-12 h-12 rounded-2xl bg-white p-1.5 shadow-sm border border-zinc-200 flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src="/assets/pv_official_logo.png"
                alt="ProfessorVirus App Icon"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.src = '/assets/pwa-icon-192.png';
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-wider mb-1">
                <Download size={10} />
                <span>
                  {platform.isIOS
                    ? 'iOS App'
                    : platform.isAndroid
                    ? 'Android App'
                    : 'Desktop & Mobile App'}
                </span>
              </div>
              <h2
                id="pwa-install-title"
                className="font-['Outfit',sans-serif] text-lg sm:text-xl font-black text-zinc-950 leading-tight tracking-tight"
              >
                Download ProfessorVirus
              </h2>
            </div>
          </div>
        </div>

        {/* BODY CONTAINER */}
        <div className="p-6 overflow-y-auto flex-1 font-['Plus_Jakarta_Sans',sans-serif] text-zinc-700 bg-white">
          {installedSuccess ? (
            <div className="py-8 flex flex-col items-center text-center animate-scaleIn">
              <div className="w-16 h-16 rounded-full bg-zinc-900 text-white flex items-center justify-center mb-4 shadow-md">
                <CheckCircle2 size={34} strokeWidth={2.5} />
              </div>
              <h3 className="font-['Outfit',sans-serif] text-xl font-black text-zinc-950 mb-1">
                App Installed Successfully
              </h3>
              <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
                ProfessorVirus is now installed on your device. Launch it anytime for instant access to Notes, PYQs, and Tools.
              </p>
            </div>
          ) : activeTab === 'prompt' ? (
            <div className="space-y-4">
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                Install the standalone ProfessorVirus experience on your desktop or phone for instant launch, clean full-screen focus, and offline caching.
              </p>

              {/* Feature Highlights Grid */}
              <div className="grid grid-cols-2 gap-2.5 py-1">
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center flex-shrink-0">
                    <Smartphone size={15} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-zinc-950 leading-tight">1-Click Launch</div>
                    <div className="text-[10px] text-zinc-500">Desktop & home screen</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center flex-shrink-0">
                    <Layers size={15} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-zinc-950 leading-tight">Zero Bloat</div>
                    <div className="text-[10px] text-zinc-500">&lt; 1 MB lightweight app</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center flex-shrink-0">
                    <Sparkles size={15} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-zinc-950 leading-tight">Fast Offline</div>
                    <div className="text-[10px] text-zinc-500">Instant page caching</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center flex-shrink-0">
                    <ShieldCheck size={15} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-zinc-950 leading-tight">Distraction-Free</div>
                    <div className="text-[10px] text-zinc-500">Standalone window</div>
                  </div>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="pt-2 space-y-2.5">
                <button
                  id="pwa-add-to-home-btn"
                  type="button"
                  onClick={handlePrimaryClick}
                  disabled={isPrompting}
                  className="w-full py-3.5 px-4 rounded-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white font-['Outfit',sans-serif] font-bold text-sm tracking-wide shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Download size={17} strokeWidth={2.4} />
                  <span>
                    {isPrompting
                      ? 'Opening Install Prompt...'
                      : hasNativePrompt
                      ? 'Install ProfessorVirus App'
                      : 'View Install Instructions'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    id="pwa-maybe-later-btn"
                    type="button"
                    onClick={handleDismiss}
                    className="flex-1 py-2.5 px-3 rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 font-semibold text-xs transition-colors cursor-pointer text-center"
                  >
                    Close
                  </button>

                  <button
                    id="pwa-how-to-install-btn"
                    type="button"
                    onClick={() => setActiveTab('tutorial')}
                    className="py-2.5 px-4 rounded-full border border-zinc-300 hover:border-zinc-950 hover:bg-zinc-50 text-zinc-950 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span>Platform Guide</span>
                    <ArrowRight size={13} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div id="pwa-tutorial-container" className="space-y-4">
              <button
                type="button"
                onClick={() => setActiveTab('prompt')}
                className="inline-flex items-center gap-1 text-xs font-bold text-zinc-900 hover:underline cursor-pointer"
              >
                ← Back
              </button>

              {platform.isInAppBrowser && (
                <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle size={18} className="text-zinc-900 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold mb-0.5">In-App Browser Detected</div>
                    <div className="text-[11px] leading-relaxed text-zinc-600">
                      Open this link in <strong>Safari</strong> or <strong>Chrome</strong> to install the app.
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {copiedLink ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedLink ? 'Link Copied!' : 'Copy Website Link'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* PLATFORM TABS */}
              <div>
                <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">
                  Select Your Device
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 border border-zinc-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSelectedBrowserTab('desktop')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedBrowserTab === 'desktop'
                        ? 'bg-zinc-950 text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBrowserTab('chrome')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedBrowserTab === 'chrome'
                        ? 'bg-zinc-950 text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Android
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBrowserTab('safari')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedBrowserTab === 'safari'
                        ? 'bg-zinc-950 text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    iPhone (iOS)
                  </button>
                </div>
              </div>

              {selectedBrowserTab === 'desktop' ? (
                <div className="space-y-3 bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      1
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Open <strong className="text-zinc-950">Chrome</strong> or <strong className="text-zinc-950">Microsoft Edge</strong> on Windows, macOS, or Linux.
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      2
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Click the <strong className="text-zinc-950 inline-flex items-center gap-1"><MonitorDown size={12} /> Install ProfessorVirus</strong> icon on the right side of the browser address bar (or open Browser Menu → <strong>Save and share → Install page as app</strong>).
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      3
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Click <strong className="text-zinc-950">Install</strong> — ProfessorVirus opens in its own dedicated desktop window and pins to your taskbar or dock.
                    </div>
                  </div>
                </div>
              ) : selectedBrowserTab === 'safari' ? (
                <div className="space-y-3 bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      1
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Tap the <strong className="text-zinc-950">Share</strong> (<Share2 size={12} className="inline" />) button in Safari's toolbar.
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      2
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Scroll down and tap <strong className="text-zinc-950">"Add to Home Screen"</strong> (<PlusSquare size={12} className="inline" />).
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      3
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Tap <strong className="text-zinc-950">"Add"</strong> in the top-right corner to install immediately.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      1
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Tap the <strong className="text-zinc-950">Three Dots</strong> (<MoreVertical size={12} className="inline" />) menu in Chrome.
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      2
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Select <strong className="text-zinc-950">"Install app"</strong> or <strong className="text-zinc-950">"Add to Home screen"</strong>.
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200" />
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-zinc-950 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                      3
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-700">
                      Tap <strong className="text-zinc-950">"Install"</strong> to add ProfessorVirus to your Android home screen.
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center gap-2">
                {hasNativePrompt && !platform.isIOS ? (
                  <button
                    type="button"
                    onClick={handlePrimaryClick}
                    className="flex-1 py-3 px-4 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-['Outfit',sans-serif] font-bold text-xs tracking-wide shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download size={15} />
                    <span>Install Now</span>
                  </button>
                ) : (
                  <button
                    id="pwa-tutorial-got-it-btn"
                    type="button"
                    onClick={handleClose}
                    className="flex-1 py-3 px-4 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-['Outfit',sans-serif] font-bold text-xs tracking-wide shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Done</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM SAFE AREA */}
        <div className="px-6 py-3 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between text-[11px] text-zinc-500">
          <div className="flex items-center gap-1.5">
            <Laptop size={13} className="text-zinc-800" />
            <span>Works on Windows, macOS, Android &amp; iOS</span>
          </div>
          <span className="font-semibold text-zinc-700">Free</span>
        </div>
      </div>
    </div>
  );
}
