import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { isNewYearPopupActive } from '../utils/seasonalTheme';

const POPUP_SESSION_KEY = 'tufan_newyear_2027_popup_seen';

export default function NewYearPopup({ disabled = false, lang = 'tr' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isActive = !disabled && isNewYearPopupActive();

  useEffect(() => {
    if (!isActive) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(POPUP_SESSION_KEY) === 'true';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return;

    const markSeen = () => {
      try {
        sessionStorage.setItem(POPUP_SESSION_KEY, 'true');
      } catch {
        // ignore storage restrictions
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      markSeen();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g. Safari)
    let cleanupFallback = null;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };

      let pressedOutside = false;
      const onPointerDown = (e) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };

      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    // Open shortly after initial paint so hero content renders first
    const timerId = window.setTimeout(() => {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // ignore if already open or detached
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timerId);
      dialog.removeEventListener('close', handleClose);
      if (cleanupFallback) cleanupFallback();
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [isActive]);

  if (!isActive) return null;

  const closeLabel = lang === 'en' ? 'Close New Year greeting' : 'Yılbaşı kutlama penceresini kapat';
  const titleText =
    lang === 'en'
      ? 'Happy New Year 2027 - TUFAN Electric Vehicle Team'
      : 'Mutlu Yıllar 2027 - TUFAN Elektromobil Takımı';
  const imageAlt =
    'Mutlu Yıllar 2027. İster yolumuz önceden kesişmiş olsun ister bugün ilk kez tanışalım; yeni yılın hepimize önce sağlık, ardından mutluluk ve başarı getirmesini diliyoruz. 2027’nin daha çok ürettiğimiz, yeni başlangıçlara yelken açtığımız bir yıl olması dileğiyle. Mutlu yıllar! TUFAN.';

  return (
    <dialog
      ref={dialogRef}
      className="newyear-popup-dialog"
      closedby="any"
      aria-labelledby={titleId}
    >
      <h1 id={titleId} className="sr-only">
        {titleText}
      </h1>

      <div className="newyear-popup-frame">
        <form method="dialog" className="newyear-popup-close-form">
          <button
            type="submit"
            className="newyear-popup-close"
            aria-label={closeLabel}
            title={lang === 'en' ? 'Close' : 'Kapat'}
            autoFocus
          >
            <X size={20} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </form>

        <img
          src="/mutlu-yillar-2027.jpg"
          alt={imageAlt}
          width={1080}
          height={1920}
          decoding="async"
          className="newyear-popup-poster"
        />
      </div>
    </dialog>
  );
}
