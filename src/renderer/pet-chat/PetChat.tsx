import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';
import { MarkdownMessage } from '../components/MarkdownMessage';

interface ChatMessage {
  id: string;
  text: string;
  quickReplies?: string[];
  footerText?: string;
}

const DEFAULT_QUICK_REPLIES = ['Thanks!', 'Tell me more', 'Not now'];

export const PetChat: React.FC = () => {
  const [message, setMessage] = useState<ChatMessage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingQuickReply, setLoadingQuickReply] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const lastSizeRef = useRef<{ width: number; height: number } | null>(null);
  const lastInteractionSentAtRef = useRef(0);

  useEffect(() => {
    window.ayati.onPetChatMessage((msg) => {
      lastSizeRef.current = null;
      setMessage({
        ...msg,
        quickReplies: msg.quickReplies || DEFAULT_QUICK_REPLIES,
      });
      setIsLoading(false);
      setLoadingQuickReply(null);
    });
  }, []);

  const reportContentSize = useCallback(() => {
    const element = contentRef.current;
    if (!element || !message) return;

    const rect = element.getBoundingClientRect();
    const width = Math.ceil(rect.width) + 8;
    const height = Math.ceil(rect.height);
    const lastSize = lastSizeRef.current;

    if (lastSize && Math.abs(lastSize.width - width) < 2 && Math.abs(lastSize.height - height) < 2) {
      return;
    }

    lastSizeRef.current = { width, height };
    window.ayati.resizePetChat(width, height);
  }, [message]);

  useLayoutEffect(() => {
    if (!message) return;
    let frame2 = 0;
    const frame1 = requestAnimationFrame(() => {
      reportContentSize();
      frame2 = requestAnimationFrame(reportContentSize);
    });
    return () => {
      cancelAnimationFrame(frame1);
      if (frame2) cancelAnimationFrame(frame2);
    };
  }, [message, isLoading, loadingQuickReply, reportContentSize]);

  useEffect(() => {
    if (!message || !contentRef.current) return;
    const observer = new ResizeObserver(() => { reportContentSize(); });
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [message, reportContentSize]);

  const notifyInteraction = useCallback(() => {
    const now = Date.now();
    if (now - lastInteractionSentAtRef.current < 600) return;
    lastInteractionSentAtRef.current = now;
    window.ayati.petChatInteracted();
  }, []);

  const handleQuickReply = useCallback(async (reply: string) => {
    if (loadingQuickReply !== null) return;
    setLoadingQuickReply(reply);
    window.ayati.petChatReply(reply);
    await new Promise<void>((resolve) => setTimeout(resolve, 400));
    setLoadingQuickReply(null);
    window.ayati.hidePetChat();
  }, [loadingQuickReply]);

  if (!message) return null;

  return (
    <div className="w-full h-full flex items-end justify-center">
      <div ref={contentRef} className="inline-block px-2 pb-4">
        <div
          role="group"
          aria-label="Pet speech bubble"
          className="pet-speech-bubble min-w-[260px] max-w-[380px] w-max animate-speech-bubble-in"
          onMouseEnter={notifyInteraction}
          onMouseMove={notifyInteraction}
          onMouseDown={notifyInteraction}
          onTouchStart={notifyInteraction}
          onWheel={notifyInteraction}
        >
          <div className="pet-speech-bubble-panel">
            <div className="pet-chat-content px-4 pt-4 pb-3 overflow-y-auto max-h-[200px]">
              {isLoading ? (
                <div className="flex gap-1 justify-center py-2">
                  <span className="w-2 h-2 rounded-full bg-[#67E0A3] loading-dot"></span>
                  <span className="w-2 h-2 rounded-full bg-[#67E0A3] loading-dot"></span>
                  <span className="w-2 h-2 rounded-full bg-[#67E0A3] loading-dot"></span>
                </div>
              ) : (
                <>
                  <div className="text-sm text-neutral-200 leading-relaxed break-words select-text cursor-text">
                    <MarkdownMessage content={message.text} />
                  </div>
                  {message.footerText ? (
                    <p className="pet-chat-translation">{message.footerText}</p>
                  ) : null}
                </>
              )}
            </div>

            {!isLoading && message.quickReplies && (
              <div className="flex gap-1.5 px-2 pb-2 pt-2 flex-nowrap justify-center border-t border-white/5">
                {message.quickReplies.map((reply) => {
                  const isButtonLoading = loadingQuickReply === reply;
                  return (
                    <button
                      key={reply}
                      type="button"
                      aria-label={isButtonLoading ? `Loading ${reply}` : undefined}
                      aria-busy={isButtonLoading}
                      disabled={loadingQuickReply !== null}
                      onClick={() => handleQuickReply(reply)}
                      className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67E0A3]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f0f] disabled:cursor-default disabled:opacity-75 ${
                        isButtonLoading
                          ? 'bg-[#67E0A3]/10 text-[#67E0A3]/60 cursor-wait'
                          : 'bg-white/8 text-neutral-300 hover:bg-white/12 hover:text-neutral-100 active:scale-95'
                      }`}
                    >
                      {isButtonLoading ? '...' : reply}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
