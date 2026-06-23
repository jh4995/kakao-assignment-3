"use client";

// error-cases.md OP-002: 인라인 변경 서버 실패 시 토스트 알림.

interface ToastProps {
  message: string;
  onClose: () => void;
}

export default function Toast({ message, onClose }: ToastProps) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-gray-800 text-white text-sm px-4 py-3 rounded-lg shadow-lg">
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-gray-400 hover:text-white leading-none"
        aria-label="닫기"
      >
        ✕
      </button>
    </div>
  );
}
