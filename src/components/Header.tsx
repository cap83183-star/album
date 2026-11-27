import React from 'react';
import { Download, Loader2 } from 'lucide-react';
import { ViewMode } from '../types/album';

interface HeaderProps {
  photoCount: number;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onTriggerUpload: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  exportProgress: { current: number; total: number } | null;
}

export const Header: React.FC<HeaderProps> = ({
  photoCount,
  viewMode,
  onChangeViewMode,
  onTriggerUpload,
  onExportPdf,
  isExporting,
  exportProgress,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#F7F7F5]/95 backdrop-blur-sm border-b border-[#E4E4E1]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeViewMode('page')}
          className="font-editorial text-xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
        >
          모노그래프
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="주요 보기"
          className="hidden sm:flex items-center gap-7 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('page')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              viewMode === 'page'
                ? 'border-[#18181B] text-[#18181B]'
                : 'border-transparent text-[#64645F] hover:text-[#18181B]'
            }`}
          >
            한 쪽 보기
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('grid')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              viewMode === 'grid'
                ? 'border-[#18181B] text-[#18181B]'
                : 'border-transparent text-[#64645F] hover:text-[#18181B]'
            }`}
          >
            전체 페이지
          </button>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="py-1 whitespace-nowrap shrink-0 text-[#64645F] hover:text-[#18181B] transition-colors cursor-pointer border-b-2 border-transparent"
          >
            사진 올리기
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={photoCount === 0 || isExporting}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg bg-[#18181B] text-white hover:bg-[#27272A] disabled:bg-[#D4D4CF] disabled:text-[#71716B] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span className="tabular-nums">
                  {exportProgress
                    ? `PDF 생성 중 (${exportProgress.current}/${exportProgress.total})`
                    : 'PDF 생성 중...'}
                </span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>PDF로 저장</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
