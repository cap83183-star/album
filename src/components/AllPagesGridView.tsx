import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Feather,
  ImagePlus,
  Images,
  Trash2,
} from 'lucide-react';
import { AlbumConfig, AlbumPhoto } from '../types/album';

interface AllPagesGridViewProps {
  photos: AlbumPhoto[];
  config: AlbumConfig;
  currentIndex: number; // 0 = Cover, 1..photos.length = Photo, photos.length + 1 = Closing
  onOpenSlide: (slideIndex: number) => void;
  onUpdatePhoto: (id: string, patch: Partial<Pick<AlbumPhoto, 'title' | 'description'>>) => void;
  onMovePhoto: (fromPhotoIndex: number, toPhotoIndex: number) => void;
  onDeletePhoto: (id: string) => void;
  onTriggerUpload: () => void;
}

export const AllPagesGridView: React.FC<AllPagesGridViewProps> = ({
  photos,
  config,
  currentIndex,
  onOpenSlide,
  onUpdatePhoto,
  onMovePhoto,
  onDeletePhoto,
  onTriggerUpload,
}) => {
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const pad = (n: number) => String(n).padStart(2, '0');
  const closingSlideIndex = photos.length + 1;

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E1] pb-4">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#18181B]">
            전체 페이지 구성
          </h1>
          <p className="text-sm text-[#64645F] mt-1">
            표지와 마무리 포함 총{' '}
            <span className="tabular-nums font-medium text-[#18181B]">
              {photos.length + 2}
            </span>
            쪽 · 사진 카드를 끌어 순서를 바꾸거나 클릭해 한 쪽 보기로 이동할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#18181B] text-white text-sm font-medium hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>사진 추가하기</span>
        </button>
      </div>

      {/* Cover & Closing Quick Access Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className={`bg-white border rounded-xl p-5 flex items-center justify-between gap-4 ${
            currentIndex === 0 ? 'border-[#1D4ED8]' : 'border-[#E4E4E1]'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#64645F]">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>첫 쪽 · 표지</span>
            </div>
            <p className="font-editorial text-lg font-bold text-[#18181B] truncate">
              {config.albumTitle.trim() || '제목 미입력'}
            </p>
            <p className="text-xs text-[#52524E] truncate">
              {[config.albumSubtitle.trim(), config.authorName.trim(), config.albumDate.trim()]
                .filter(Boolean)
                .join(' · ') || '부제, 이름, 날짜를 표지에서 입력할 수 있습니다.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSlide(0)}
            className="px-3.5 py-2 text-xs font-medium text-[#18181B] bg-[#EFEFEC] hover:bg-[#E4E4E1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            표지 편집
          </button>
        </div>

        <div
          className={`bg-white border rounded-xl p-5 flex items-center justify-between gap-4 ${
            currentIndex === closingSlideIndex ? 'border-[#1D4ED8]' : 'border-[#E4E4E1]'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#64645F]">
              <Feather className="w-3.5 h-3.5" aria-hidden="true" />
              <span>마지막 쪽 · 마무리</span>
            </div>
            <p className="font-editorial text-lg font-bold text-[#18181B] truncate">
              {config.closingTitle.trim() || '마무리 문구'}
            </p>
            <p className="text-xs text-[#52524E] truncate">
              {config.closingMessage.trim() || '마지막 쪽에 남길 마무리 문구를 입력하세요.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSlide(closingSlideIndex)}
            className="px-3.5 py-2 text-xs font-medium text-[#18181B] bg-[#EFEFEC] hover:bg-[#E4E4E1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            마무리 편집
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {photos.map((photo, index) => {
          const slideIdx = index + 1;
          const isCurrent = slideIdx === currentIndex;
          return (
            <div
              key={photo.id}
              draggable
              onDragStart={() => setDraggedIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedIndex !== null && draggedIndex !== index) {
                  onMovePhoto(draggedIndex, index);
                }
                setDraggedIndex(null);
              }}
              onDragEnd={() => setDraggedIndex(null)}
              className={`bg-white border rounded-xl p-4 flex flex-col gap-3.5 transition-shadow ${
                isCurrent ? 'border-[#1D4ED8]' : 'border-[#E4E4E1]'
              } ${draggedIndex === index ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tabular-nums text-[#64645F]">
                  사진 {pad(index + 1)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onMovePhoto(index, index - 1)}
                    disabled={index === 0}
                    aria-label="앞으로 이동"
                    className="p-1.5 rounded text-[#64645F] hover:text-[#18181B] hover:bg-[#F7F7F5] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMovePhoto(index, index + 1)}
                    disabled={index === photos.length - 1}
                    aria-label="뒤로 이동"
                    className="p-1.5 rounded text-[#64645F] hover:text-[#18181B] hover:bg-[#F7F7F5] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(photo.id)}
                    aria-label="삭제"
                    className="p-1.5 rounded text-[#64645F] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenSlide(slideIdx)}
                className="aspect-[4/3] w-full bg-[#F7F7F5] border border-[#ECECE8] rounded-lg overflow-hidden flex items-center justify-center cursor-pointer group"
              >
                {!brokenIds[photo.id] ? (
                  <img
                    src={photo.src}
                    alt={photo.title || `사진 ${index + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenIds((prev) => ({ ...prev, [photo.id]: true }))
                    }
                    className="w-full h-full object-contain p-1.5 group-hover:scale-[1.02] transition-transform duration-200"
                  />
                ) : (
                  <Images className="w-8 h-8 text-[#A8A8A2]" aria-hidden="true" />
                )}
              </button>

              <div className="space-y-2 flex-1">
                <input
                  type="text"
                  value={photo.title}
                  onChange={(e) => onUpdatePhoto(photo.id, { title: e.target.value })}
                  placeholder="사진 제목 입력"
                  className="w-full font-editorial text-base font-semibold text-[#18181B] placeholder:text-[#B4B4AE] border-b border-[#ECECE8] focus:border-[#1D4ED8] pb-1 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={photo.description}
                  onChange={(e) =>
                    onUpdatePhoto(photo.id, { description: e.target.value })
                  }
                  placeholder="사진 설명 입력..."
                  className="w-full text-xs leading-relaxed text-[#52524E] placeholder:text-[#B4B4AE] bg-[#F7F7F5]/60 focus:bg-white border border-[#ECECE8] focus:border-[#1D4ED8] rounded-md px-2.5 py-1.5 resize-none focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => onOpenSlide(slideIdx)}
                className="w-full py-2 text-xs font-medium text-[#18181B] bg-[#EFEFEC] hover:bg-[#E4E4E1] rounded-lg transition-colors cursor-pointer"
              >
                한 쪽 보기로 편집
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
