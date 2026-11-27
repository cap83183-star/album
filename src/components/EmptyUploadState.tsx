import React, { useState } from 'react';
import { ImagePlus, Images, ArrowRight } from 'lucide-react';
import sampleMorningCafe from '../assets/images/sample_morning_cafe_1795738775528.jpg';

interface EmptyUploadStateProps {
  onFilesSelected: (files: FileList | File[]) => void;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
  isProcessing: boolean;
}

export const EmptyUploadState: React.FC<EmptyUploadStateProps> = ({
  onFilesSelected,
  onTriggerUpload,
  onLoadSample,
  isProcessing,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [previewImgError, setPreviewImgError] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Left column: Headline, upload dropzone, sample trigger */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wider text-[#64645F]">
              한 쪽에 한 장씩 담는 포토북 스튜디오
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.2] tracking-tight text-[#18181B] [text-wrap:balance]">
              사진을 올리고,
              <br />
              한 장씩 넘겨보는 앨범
            </h1>
            <p className="text-[15px] sm:text-base leading-relaxed text-[#52524E] max-w-xl">
              여러 장의 사진을 한 번에 올리면 한 페이지에 사진 한 장씩 배치된 앨범이 자동으로 만들어집니다. 사진마다 제목과 설명을 적고, 이전 · 다음 버튼으로 넘겨본 뒤 그대로 PDF 파일로 소장하세요.
            </p>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={onTriggerUpload}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTriggerUpload();
              }
            }}
            className={`group relative rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isDragging
                ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                : 'border-[#D4D4CF] bg-white hover:border-[#18181B]'
            }`}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#EFEFEC] flex items-center justify-center text-[#18181B] group-hover:bg-[#18181B] group-hover:text-white transition-colors">
                <ImagePlus className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-semibold text-[#18181B]">
                  {isProcessing
                    ? '사진을 앨범 페이지로 준비하는 중...'
                    : '여기로 사진을 끌어다 놓거나 클릭하세요'}
                </p>
                <p className="text-sm text-[#64645F]">
                  JPG, PNG, WEBP 형식 · 여러 장 동시 선택 가능
                </p>
              </div>
              <span className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 mt-1 rounded-lg bg-[#18181B] text-white text-sm font-medium group-hover:bg-[#27272A] transition-colors whitespace-nowrap">
                사진 여러 장 올리기
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E4E4E1]">
            <div className="text-xs text-[#64645F] flex items-center gap-2">
              <span>한 페이지 한 사진</span>
              <span aria-hidden="true">·</span>
              <span>제목 및 설명 기록</span>
              <span aria-hidden="true">·</span>
              <span>A4 고화질 PDF 저장</span>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              <span>샘플 앨범으로 체험하기</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right column: Live architectural preview of the single-page album spread */}
        <div className="lg:col-span-6 flex">
          <div className="w-full bg-white border border-[#E4E4E1] rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
            <div className="aspect-[4/3] w-full bg-[#F7F7F5] border border-[#E4E4E1] rounded-lg overflow-hidden flex items-center justify-center">
              {!previewImgError ? (
                <img
                  src={sampleMorningCafe}
                  alt="햇살이 비치는 창가 테이블 위의 커피와 노트"
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 p-6 text-[#71716B]">
                  <Images className="w-8 h-8" aria-hidden="true" />
                  <span className="text-sm font-medium">창가의 첫 커피</span>
                </div>
              )}
            </div>

            <div className="pt-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-5">
                <p className="text-xs text-[#71716B] mb-1">사진 제목</p>
                <h2 className="font-editorial text-xl font-semibold text-[#18181B]">
                  창가의 첫 커피
                </h2>
              </div>
              <div className="sm:col-span-7">
                <p className="text-xs text-[#71716B] mb-1">사진 설명</p>
                <p className="text-sm leading-relaxed text-[#52524E]">
                  아침 햇살이 나무 창틀을 지나 테이블 위로 길게 내려앉던 시간. 따뜻한 커피 한 잔과 펼쳐진 노트에 오늘의 생각을 적어 내려갔다.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-[#ECECE8] flex items-center justify-between text-xs text-[#71716B]">
              <span>가을의 기록</span>
              <span className="tabular-nums font-medium">01 / 03</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
