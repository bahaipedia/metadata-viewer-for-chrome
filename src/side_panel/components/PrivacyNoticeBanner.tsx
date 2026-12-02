import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { XMarkIcon, InformationCircleIcon } from '@heroicons/react/24/solid';

interface PrivacyNoticeBannerProps {
  variant: 'tags' | 'public';
  helpSection: 'tags' | 'label' | 'qa' | 'link';
  fromPath: string;
}

export const PrivacyNoticeBanner: React.FC<PrivacyNoticeBannerProps> = ({
  variant,
  helpSection,
  fromPath,
}) => {
  const navigate = useNavigate();
  const storageKey =
    variant === 'tags'
      ? 'privacy_notice_tags_dismissed'
      : 'privacy_notice_public_dismissed';

  const [visible, setVisible] = useState(false);

  useEffect(() => {
    chrome.storage.local.get([storageKey], (res) => {
      setVisible(!res[storageKey]);
    });

    const handleStorage = (
      changes: { [key: string]: chrome.storage.StorageChange },
      area: string
    ) => {
      if (area === 'local' && changes[storageKey]) {
        setVisible(!changes[storageKey].newValue);
      }
    };

    chrome.storage.onChanged.addListener(handleStorage);
    return () => chrome.storage.onChanged.removeListener(handleStorage);
  }, [storageKey]);

  const dismiss = () => {
    setVisible(false);
    chrome.storage.local.set({ [storageKey]: true });
  };

  if (!visible) return null;

  return (
    <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-100/95 dark:bg-slate-900/95 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 z-10">
      <div className="flex items-start gap-2">
        <InformationCircleIcon className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          {variant === 'tags' ? (
            <p>
              <strong className="text-slate-700 dark:text-slate-200">Private tags:</strong>{' '}
              Your tags and highlights stay private to your account. By default, tags may be used to help{' '}
              <b>Bahai.chat</b>’s AI learn about the meaning of Bahá’í texts (you can opt out anytime in{' '}
              <b>Settings</b>).{' '}
              <button
                type="button"
                onClick={() =>
                  navigate(`/help?section=${helpSection}&from=${encodeURIComponent(fromPath)}`)
                }
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Help guide &rarr;
              </button>
            </p>
          ) : (
            <p>
              <strong className="text-slate-700 dark:text-slate-200">Publicly shared:</strong>{' '}
              Items created in <b>Label</b>, <b>Q&amp;A</b>, and <b>Link</b> are publicly visible to all
              extension users and help power <b>Bahai.chat</b>.{' '}
              <button
                type="button"
                onClick={() =>
                  navigate(`/help?section=${helpSection}&from=${encodeURIComponent(fromPath)}`)
                }
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Help guide &rarr;
              </button>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          title="Dismiss"
          aria-label="Dismiss notice"
          className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 flex-shrink-0 p-0.5"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
