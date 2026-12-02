import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, MessageCircle, Send, Share2, Twitter } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const TARGETS = [
  { id: 'copy', label: 'Copy link', icon: Copy },
  { id: 'x', label: 'Share on X', icon: Twitter },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'telegram', label: 'Telegram', icon: Send },
  { id: 'email', label: 'Email', icon: Mail },
];

function shareUrl() {
  if (typeof window === 'undefined') return '';
  return window.location.href;
}

function openExternal(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Compact share orb with a staggered glass menu.
 *
 * Copy is the default action. Social targets open in a new tab so the member
 * never loses the page they were reading.
 */
export default function ShareOrb({ label = 'Share this page', className = '' }) {
  const { toast } = useToast();
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return undefined;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: 'Link copied', description: 'Share it anywhere.' });
    } catch {
      toast({ variant: 'destructive', title: 'Could not copy', description: url });
    }
    setOpen(false);
  };

  const share = (id) => {
    const url = shareUrl();
    const text = 'TradingBible — trade, journal and learn in one terminal';
    if (id === 'copy') return copy();
    if (id === 'x') return openExternal(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    if (id === 'whatsapp') return openExternal(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`);
    if (id === 'telegram') return openExternal(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    if (id === 'email') return openExternal(`mailto:?subject=${encodeURIComponent('TradingBible')}&body=${encodeURIComponent(`${text}\n\n${url}`)}`);
    return undefined;
  };

  return (
    <div className={`tb-share-orb ${className}`.trim()} ref={wrapRef}>
      <button
        type="button"
        className={`tb-share-orb__trigger${open ? ' is-open' : ''}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Share2 aria-hidden />
      </button>
      <div className={`tb-share-orb__menu${open ? ' is-open' : ''}`} role="menu" aria-hidden={!open}>
        {TARGETS.map((item, index) => {
          const Icon = item.id === 'copy' && copied ? Check : item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              style={{ '--i': index }}
              onClick={() => share(item.id)}
            >
              <Icon aria-hidden />
              <span>{item.id === 'copy' && copied ? 'Copied' : item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
