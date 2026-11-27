import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Images,
  BookOpen,
  Feather,
  ImageDown,
} from 'lucide-react';
import {
  AlbumConfig,
  AlbumFont,
  AlbumPhoto,
  AlbumTheme,
  PageOrientation,
} from '../types/album';

interface AlbumPageViewProps {
  photos: AlbumPhoto[];
  currentIndex: number; // 0 = Cover, 1..photos.length = Photo, photos.length + 1 = Closing
  config: AlbumConfig;
  onSelectIndex: (index: number) => void;
  onUpdatePhoto: (id: string, patch: Partial<Pick<AlbumPhoto, 'title' | 'description'>>) => void;
  onDeletePhoto: (id: string) => void;
  onMovePhoto: (fromPhotoIndex: number, toPhotoIndex: number) => void;
  onUpdateConfig: (patch: Partial<AlbumConfig>) => void;
  onTriggerUpload: () => void;
  onFilesDropped: (files: FileList | File[]) => void;
  onClearAlbum: () => void;
  onExportPng: () => void;
  isExportingPng: boolean;
}

interface ThemeClasses {
  sheet: string;
  border: string;
  divider: string;
  mat: string;
  titleText: string;
  bodyText: string;
  mutedText: string;
  inputLine: string;
  inputBox: string;
  iconBtn: string;
}

const THEME_CLASSES: Record<AlbumTheme, ThemeClasses> = {
  white: {
    sheet: 'bg-white text-[#18181B]',
    border: 'border-[#E4E4E1]',
    divider: 'border-[#ECECE8]',
    mat: 'bg-[#F7F7F5] border-[#E4E4E1]',
    titleText: 'text-[#18181B] placeholder:text-[#C8C8C2]',
    bodyText: 'text-[#3F3F3C] placeholder:text-[#B4B4AE]',
    mutedText: 'text-[#64645F]',
    inputLine: 'border-[#E4E4E1] focus:border-[#1D4ED8]',
    inputBox:
      'bg-[#F7F7F5]/70 hover:bg-[#F7F7F5] focus:bg-white border-[#E4E4E1] focus:border-[#1D4ED8]',
    iconBtn: 'text-[#64645F] hover:text-[#18181B] hover:bg-[#F7F7F5]',
  },
  beige: {
    sheet: 'bg-[#F5EFE4] text-[#2B2118]',
    border: 'border-[#DFD5C3]',
    divider: 'border-[#E2D8C7]',
    mat: 'bg-[#ECE4D5] border-[#DFD5C3]',
    titleText: 'text-[#2B2118] placeholder:text-[#9C8D7B]',
    bodyText: 'text-[#544638] placeholder:text-[#9C8D7B]',
    mutedText: 'text-[#6E5F4F]',
    inputLine: 'border-[#DFD5C3] focus:border-[#1D4ED8]',
    inputBox:
      'bg-[#EFE8DA] hover:bg-[#EAE1D0] focus:bg-[#FAF6EE] border-[#DFD5C3] focus:border-[#1D4ED8]',
    iconBtn: 'text-[#6E5F4F] hover:text-[#2B2118] hover:bg-[#EAE1D0]',
  },
  navy: {
    sheet: 'bg-[#132033] text-[#F4F6FA]',
    border: 'border-[#243650]',
    divider: 'border-[#293D5A]',
    mat: 'bg-[#0E1827] border-[#243650]',
    titleText: 'text-[#F4F6FA] placeholder:text-[#64748B] tracking-[0.005em]',
    bodyText: 'text-[#CBD5E1] placeholder:text-[#64748B] tracking-[0.005em]',
    mutedText: 'text-[#94A3B8]',
    inputLine: 'border-[#293D5A] focus:border-[#60A5FA]',
    inputBox:
      'bg-[#1A2B44] hover:bg-[#1E3250] focus:bg-[#1F3555] border-[#293D5A] focus:border-[#60A5FA]',
    iconBtn: 'text-[#94A3B8] hover:text-[#F4F6FA] hover:bg-[#1E3250]',
  },
};

const THEME_OPTIONS: { id: AlbumTheme; label: string; swatchClass: string }[] = [
  { id: 'white', label: '흰색(깔끔)', swatchClass: 'bg-white border-[#D4D4CF]' },
  { id: 'beige', label: '베이지(따뜻한 종이)', swatchClass: 'bg-[#F5EFE4] border-[#C8B99E]' },
  { id: 'navy', label: '네이비(차분함)', swatchClass: 'bg-[#132033] border-[#334155]' },
];

const FONT_OPTIONS: { id: AlbumFont; label: string; previewClass: string }[] = [
  { id: 'gothic', label: '고딕', previewClass: 'font-album-gothic' },
  { id: 'serif', label: '명조', previewClass: 'font-album-serif' },
  { id: 'handwriting', label: '손글씨', previewClass: 'font-album-handwriting text-[13px]' },
];

const FONT_CLASS_MAP: Record<AlbumFont, string> = {
  gothic: 'font-album-gothic',
  serif: 'font-album-serif',
  handwriting: 'font-album-handwriting',
};

export const AlbumPageView: React.FC<AlbumPageViewProps> = ({
  photos,
  currentIndex,
  config,
  onSelectIndex,
  onUpdatePhoto,
  onDeletePhoto,
  onMovePhoto,
  onUpdateConfig,
  onTriggerUpload,
  onFilesDropped,
  onClearAlbum,
  onExportPng,
  isExportingPng,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [isDraggingOverStage, setIsDraggingOverStage] = useState(false);

  const activeTheme: AlbumTheme = config.theme ?? 'white';
  const activeFont: AlbumFont = config.font ?? 'gothic';
  const themeStyle = THEME_CLASSES[activeTheme] ?? THEME_CLASSES.white;
  const albumFontClass = FONT_CLASS_MAP[activeFont] ?? FONT_CLASS_MAP.gothic;
  const isHandwriting = activeFont === 'handwriting';

  const totalSlides = photos.length + 2; // Cover + photos + Closing
  const safeSlideIndex = Math.min(Math.max(0, currentIndex), totalSlides - 1);
  const isCoverSlide = safeSlideIndex === 0;
  const isClosingSlide = safeSlideIndex === totalSlides - 1;
  const photoIndex = safeSlideIndex - 1;
  const activePhoto =
    !isCoverSlide && !isClosingSlide ? photos[photoIndex] : undefined;

  const isFirstSlide = safeSlideIndex === 0;
  const isLastSlide = safeSlideIndex === totalSlides - 1;
  const isLandscape = config.orientation === 'landscape';

  const pad = (n: number) => String(n).padStart(2, '0');
  const slideLabel = `${pad(safeSlideIndex + 1)} / ${pad(totalSlides)}`;

  const handleStageDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOverStage(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesDropped(e.dataTransfer.files);
    }
  };

  const handleOrientationChange = (orientation: PageOrientation) => {
    onUpdateConfig({ orientation });
  };

  const handleThemeChange = (theme: AlbumTheme) => {
    onUpdateConfig({ theme });
  };

  const handleFontChange = (font: AlbumFont) => {
    onUpdateConfig({ font });
  };

  return (
    <div
      className="max-w-[1320px] mx-auto px-4 sm:px-8 py-6 space-y-6"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingOverStage) setIsDraggingOverStage(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOverStage(false);
      }}
      onDrop={handleStageDrop}
    >
      {/* Workspace Toolbar */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 min-w-0 flex-1 max-w-[200px]">
            <label
              htmlFor="album-title-input"
              className="text-xs font-medium text-[#64645F] whitespace-nowrap shrink-0"
            >
              앨범 제목
            </label>
            <input
              id="album-title-input"
              type="text"
              value={config.albumTitle}
              onChange={(e) => onUpdateConfig({ albumTitle: e.target.value })}
              placeholder="나의 포토 앨범"
              className="w-full min-w-0 px-2.5 py-1.5 text-sm font-medium text-[#18181B] bg-[#F7F7F5] border border-[#E4E4E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:bg-white transition-colors"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#EFEFEC] rounded-lg shrink-0"
            role="group"
            aria-label="PDF 용지 방향"
          >
            <button
              type="button"
              onClick={() => handleOrientationChange('landscape')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLandscape
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#64645F] hover:text-[#18181B]'
              }`}
            >
              가로형 A4
            </button>
            <button
              type="button"
              onClick={() => handleOrientationChange('portrait')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isLandscape
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#64645F] hover:text-[#18181B]'
              }`}
            >
              세로형 A4
            </button>
          </div>

          {/* 3 Album Color Mood Buttons */}
          <div
            className="flex items-center gap-1 p-1 bg-[#EFEFEC] rounded-lg shrink-0"
            role="group"
            aria-label="앨범 색 분위기"
          >
            {THEME_OPTIONS.map((option) => {
              const isSelected = activeTheme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleThemeChange(option.id)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#64645F] hover:text-[#18181B]'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-sm border shrink-0 ${option.swatchClass}`}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {/* 3 Font Selection Buttons: 고딕 / 명조 / 손글씨 */}
          <div
            className="flex items-center gap-1 p-1 bg-[#EFEFEC] rounded-lg shrink-0"
            role="group"
            aria-label="앨범 글꼴"
          >
            {FONT_OPTIONS.map((option) => {
              const isSelected = activeFont === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleFontChange(option.id)}
                  aria-pressed={isSelected}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    option.previewClass
                  } ${
                    isSelected
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#64645F] hover:text-[#18181B]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectIndex(0)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCoverSlide
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-[#E4E4E1] bg-white text-[#52524E] hover:text-[#18181B]'
              }`}
            >
              표지
            </button>
            <button
              type="button"
              onClick={() => onSelectIndex(totalSlides - 1)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isClosingSlide
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-[#E4E4E1] bg-white text-[#52524E] hover:text-[#18181B]'
              }`}
            >
              마무리
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportPng}
            disabled={isExportingPng}
            title="현재 보이는 쪽을 PNG 이미지로 저장"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[#18181B] bg-white border border-[#E4E4E1] hover:bg-[#EFEFEC] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageDown className="w-4 h-4" aria-hidden="true" />
            <span>{isExportingPng ? 'PNG 저장 중...' : 'PNG로 저장'}</span>
          </button>

          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[#18181B] bg-[#EFEFEC] hover:bg-[#E4E4E1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>사진 추가</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-2 text-xs font-medium text-[#64645F] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>비우기</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
              <span className="text-xs text-red-800 whitespace-nowrap">전체 삭제할까요?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearAlbum();
                }}
                className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer whitespace-nowrap"
              >
                확인
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1 text-xs font-medium text-[#52524E] hover:text-[#18181B] cursor-pointer whitespace-nowrap"
              >
                취소
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Single-Page Album Spread Stage */}
      <div className="relative flex items-center justify-center gap-4 lg:gap-6">
        {/* Desktop Previous Button */}
        <button
          type="button"
          onClick={() => onSelectIndex(safeSlideIndex - 1)}
          disabled={isFirstSlide}
          aria-label="이전 쪽"
          className="hidden lg:inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-[#E4E4E1] text-[#18181B] hover:bg-[#EFEFEC] disabled:opacity-35 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* SLIDE 0: COVER PAGE */}
        {isCoverSlide && (
          <article
            className={`w-full border rounded-xl transition-colors duration-200 shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 sm:p-10 lg:p-12 ${
              themeStyle.sheet
            } ${
              isDraggingOverStage
                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20'
                : themeStyle.border
            } ${isLandscape ? 'max-w-[920px]' : 'max-w-[620px]'}`}
          >
            <div
              className={`flex items-center justify-between gap-4 pb-4 mb-6 border-b ${themeStyle.divider}`}
            >
              <div className={`flex items-center gap-2 text-xs ${themeStyle.mutedText}`}>
                <span className={`tabular-nums font-semibold ${themeStyle.titleText}`}>
                  {slideLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>앨범 첫 쪽 (표지)</span>
              </div>
              <span className={`text-xs tabular-nums ${themeStyle.mutedText}`}>
                수록 사진 {photos.length}장
              </span>
            </div>

            <div
              className={`border rounded-lg p-6 sm:p-8 lg:p-10 ${themeStyle.border} ${
                isLandscape
                  ? 'grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch min-h-[440px]'
                  : 'flex flex-col justify-between gap-8 min-h-[580px]'
              }`}
            >
              {/* Cover Image Preview */}
              {!isLandscape && photos[0] && (
                <div
                  className={`aspect-[16/10] w-full border rounded-lg overflow-hidden flex items-center justify-center ${themeStyle.mat}`}
                >
                  {!brokenIds[photos[0].id] ? (
                    <img
                      src={photos[0].src}
                      alt="앨범 표지 대표 사진"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenIds((prev) => ({ ...prev, [photos[0].id]: true }))
                      }
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <Images className={`w-8 h-8 ${themeStyle.mutedText}`} aria-hidden="true" />
                  )}
                </div>
              )}

              {/* Cover Large Editable Fields: Title, Subtitle, Name, Date */}
              <div
                className={`${
                  isLandscape ? 'md:col-span-7' : ''
                } flex flex-col justify-between gap-8`}
              >
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="cover-title-input"
                      className={`block text-xs font-medium mb-1.5 ${themeStyle.mutedText}`}
                    >
                      표지 제목
                    </label>
                    <input
                      id="cover-title-input"
                      type="text"
                      value={config.albumTitle}
                      onChange={(e) => onUpdateConfig({ albumTitle: e.target.value })}
                      placeholder="앨범 제목을 입력하세요"
                      className={`w-full font-bold leading-tight tracking-tight bg-transparent border-b pb-2 focus:outline-none transition-colors ${albumFontClass} ${
                        isHandwriting
                          ? 'text-4xl sm:text-5xl lg:text-[50px]'
                          : 'text-3xl sm:text-4xl lg:text-[42px]'
                      } ${themeStyle.titleText} ${themeStyle.inputLine}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cover-subtitle-input"
                      className={`block text-xs font-medium mb-1.5 ${themeStyle.mutedText}`}
                    >
                      표지 부제
                    </label>
                    <input
                      id="cover-subtitle-input"
                      type="text"
                      value={config.albumSubtitle}
                      onChange={(e) =>
                        onUpdateConfig({ albumSubtitle: e.target.value })
                      }
                      placeholder="부제를 입력하세요 (예: 천천히 머물렀던 장면들)"
                      className={`w-full font-medium bg-transparent border-b pb-2 focus:outline-none transition-colors ${albumFontClass} ${
                        isHandwriting ? 'text-xl sm:text-[26px]' : 'text-lg sm:text-2xl'
                      } ${themeStyle.bodyText} ${themeStyle.inputLine}`}
                    />
                  </div>
                </div>

                <div
                  className={`pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-5 ${themeStyle.divider}`}
                >
                  <div>
                    <label
                      htmlFor="cover-author-input"
                      className={`block text-xs font-medium mb-1 ${themeStyle.mutedText}`}
                    >
                      이름
                    </label>
                    <input
                      id="cover-author-input"
                      type="text"
                      value={config.authorName}
                      onChange={(e) => onUpdateConfig({ authorName: e.target.value })}
                      placeholder="작성자 이름"
                      className={`w-full font-semibold border rounded-lg px-3 py-2 focus:outline-none transition-colors ${albumFontClass} ${
                        isHandwriting ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                      } ${themeStyle.titleText} ${themeStyle.inputBox}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cover-date-input"
                      className={`block text-xs font-medium mb-1 ${themeStyle.mutedText}`}
                    >
                      날짜
                    </label>
                    <input
                      id="cover-date-input"
                      type="text"
                      value={config.albumDate}
                      onChange={(e) => onUpdateConfig({ albumDate: e.target.value })}
                      placeholder="2026년 11월 26일"
                      className={`w-full font-semibold border rounded-lg px-3 py-2 focus:outline-none transition-colors ${albumFontClass} ${
                        isHandwriting ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                      } ${themeStyle.titleText} ${themeStyle.inputBox}`}
                    />
                  </div>
                </div>
              </div>

              {isLandscape && photos[0] && (
                <div
                  className={`md:col-span-5 border rounded-lg overflow-hidden flex items-center justify-center min-h-[260px] ${themeStyle.mat}`}
                >
                  {!brokenIds[photos[0].id] ? (
                    <img
                      src={photos[0].src}
                      alt="앨범 표지 대표 사진"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenIds((prev) => ({ ...prev, [photos[0].id]: true }))
                      }
                      className="w-full h-full object-contain p-2.5"
                    />
                  ) : (
                    <Images className={`w-8 h-8 ${themeStyle.mutedText}`} aria-hidden="true" />
                  )}
                </div>
              )}
            </div>
          </article>
        )}

        {/* SLIDES 1..N: PHOTO PAGES */}
        {activePhoto && (
          <article
            className={`w-full border rounded-xl transition-colors duration-200 shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-5 sm:p-8 lg:p-10 ${
              themeStyle.sheet
            } ${
              isDraggingOverStage
                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20'
                : themeStyle.border
            } ${isLandscape ? 'max-w-[920px]' : 'max-w-[620px]'}`}
          >
            {/* Page Top Utility Row */}
            <div
              className={`flex items-center justify-between gap-4 pb-4 mb-4 border-b ${themeStyle.divider}`}
            >
              <div className={`flex items-center gap-2 text-xs min-w-0 ${themeStyle.mutedText}`}>
                <span className={`tabular-nums font-semibold ${themeStyle.titleText}`}>
                  {pad(photoIndex + 1)} / {pad(photos.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activePhoto.fileName}</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onMovePhoto(photoIndex, photoIndex - 1)}
                  disabled={photoIndex === 0}
                  title="앞 페이지로 이동"
                  aria-label="앞 페이지로 이동"
                  className={`p-2 rounded-lg disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${themeStyle.iconBtn}`}
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onMovePhoto(photoIndex, photoIndex + 1)}
                  disabled={photoIndex === photos.length - 1}
                  title="뒤 페이지로 이동"
                  aria-label="뒤 페이지로 이동"
                  className={`p-2 rounded-lg disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${themeStyle.iconBtn}`}
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePhoto(activePhoto.id)}
                  title="이 사진 삭제"
                  aria-label="이 사진 삭제"
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    activeTheme === 'navy'
                      ? 'text-[#94A3B8] hover:text-red-300 hover:bg-red-950/50'
                      : 'text-[#64645F] hover:text-red-700 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Photo Mat Area */}
            <div
              className={`w-full border rounded-lg overflow-hidden flex items-center justify-center ${
                themeStyle.mat
              } ${
                isLandscape
                  ? 'aspect-[16/10] max-h-[480px]'
                  : 'aspect-[4/4.2] max-h-[520px]'
              }`}
            >
              {!brokenIds[activePhoto.id] ? (
                <img
                  key={activePhoto.id}
                  src={activePhoto.src}
                  alt={activePhoto.title || activePhoto.fileName}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenIds((prev) => ({ ...prev, [activePhoto.id]: true }))
                  }
                  className="w-full h-full object-contain p-2 sm:p-3 transition-opacity duration-200"
                />
              ) : (
                <div className={`flex flex-col items-center justify-center gap-2 p-8 ${themeStyle.mutedText}`}>
                  <Images className="w-10 h-10" aria-hidden="true" />
                  <span className="text-sm font-medium">
                    {activePhoto.title || activePhoto.fileName}
                  </span>
                </div>
              )}
            </div>

            {/* Inline Editable Title & Description */}
            <div
              className={`mt-6 ${
                isLandscape
                  ? 'grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-start'
                  : 'space-y-4'
              }`}
            >
              <div className={isLandscape ? 'md:col-span-5' : ''}>
                <label
                  htmlFor={`photo-title-${activePhoto.id}`}
                  className={`block text-xs font-medium mb-1.5 ${themeStyle.mutedText}`}
                >
                  사진 제목
                </label>
                <input
                  id={`photo-title-${activePhoto.id}`}
                  type="text"
                  value={activePhoto.title}
                  onChange={(e) =>
                    onUpdatePhoto(activePhoto.id, { title: e.target.value })
                  }
                  placeholder="사진 제목을 입력하세요"
                  className={`w-full font-bold bg-transparent border-b pb-2 focus:outline-none transition-colors ${albumFontClass} ${
                    isHandwriting ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                  } ${themeStyle.titleText} ${themeStyle.inputLine}`}
                />
              </div>

              <div className={isLandscape ? 'md:col-span-7' : ''}>
                <label
                  htmlFor={`photo-desc-${activePhoto.id}`}
                  className={`block text-xs font-medium mb-1.5 ${themeStyle.mutedText}`}
                >
                  사진 설명
                </label>
                <textarea
                  id={`photo-desc-${activePhoto.id}`}
                  rows={isLandscape ? 3 : 4}
                  value={activePhoto.description}
                  onChange={(e) =>
                    onUpdatePhoto(activePhoto.id, { description: e.target.value })
                  }
                  placeholder="이 사진에 담긴 이야기, 날짜, 장소 등을 자유롭게 적어보세요..."
                  className={`w-full leading-relaxed border rounded-lg px-3.5 py-2.5 resize-y focus:outline-none transition-colors ${albumFontClass} ${
                    isHandwriting ? 'text-lg' : 'text-[15px]'
                  } ${themeStyle.bodyText} ${themeStyle.inputBox}`}
                />
              </div>
            </div>

            {/* Page Folio Footer */}
            <div
              className={`mt-6 pt-3 border-t flex items-center justify-between text-xs ${themeStyle.divider} ${themeStyle.mutedText}`}
            >
              <span className={`truncate max-w-[70%] ${albumFontClass} ${isHandwriting ? 'text-sm' : ''}`}>
                {config.albumTitle.trim() || '나의 포토 앨범'}
              </span>
              <span className="tabular-nums font-medium">
                {pad(photoIndex + 1)} / {pad(photos.length)}
              </span>
            </div>
          </article>
        )}

        {/* LAST SLIDE: CLOSING PAGE */}
        {isClosingSlide && (
          <article
            className={`w-full border rounded-xl transition-colors duration-200 shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 sm:p-10 lg:p-12 ${
              themeStyle.sheet
            } ${
              isDraggingOverStage
                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20'
                : themeStyle.border
            } ${isLandscape ? 'max-w-[920px]' : 'max-w-[620px]'}`}
          >
            <div
              className={`flex items-center justify-between gap-4 pb-4 mb-6 border-b ${themeStyle.divider}`}
            >
              <div className={`flex items-center gap-2 text-xs ${themeStyle.mutedText}`}>
                <span className={`tabular-nums font-semibold ${themeStyle.titleText}`}>
                  {slideLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>앨범 마지막 쪽 (마무리)</span>
              </div>
              <span className={`text-xs ${themeStyle.mutedText}`}>
                입력 시 PDF 마지막 쪽에 포함됩니다
              </span>
            </div>

            <div
              className={`border rounded-lg px-6 sm:px-12 py-10 sm:py-14 flex flex-col items-center justify-between text-center gap-8 ${
                themeStyle.border
              } ${isLandscape ? 'min-h-[440px]' : 'min-h-[580px]'}`}
            >
              <p className={`text-xs font-medium tracking-wider ${themeStyle.mutedText}`}>
                마무리
              </p>

              <div className="w-full max-w-xl space-y-5">
                <div>
                  <label htmlFor="closing-title-input" className="sr-only">
                    마무리 제목
                  </label>
                  <input
                    id="closing-title-input"
                    type="text"
                    value={config.closingTitle}
                    onChange={(e) =>
                      onUpdateConfig({ closingTitle: e.target.value })
                    }
                    placeholder="마무리 제목 (선택)"
                    className={`w-full text-center font-bold bg-transparent border-b pb-2 focus:outline-none transition-colors ${albumFontClass} ${
                      isHandwriting ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                    } ${themeStyle.titleText} ${themeStyle.inputLine}`}
                  />
                </div>

                <div>
                  <label htmlFor="closing-message-input" className="sr-only">
                    마무리 문구
                  </label>
                  <textarea
                    id="closing-message-input"
                    rows={5}
                    value={config.closingMessage}
                    onChange={(e) =>
                      onUpdateConfig({ closingMessage: e.target.value })
                    }
                    placeholder="앨범을 마치며 전하고 싶은 마무리 문구나 감사의 인사를 적어보세요..."
                    className={`w-full text-center leading-relaxed border rounded-lg px-4 py-3.5 resize-y focus:outline-none transition-colors ${albumFontClass} ${
                      isHandwriting ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                    } ${themeStyle.bodyText} ${themeStyle.inputBox}`}
                  />
                </div>
              </div>

              <div
                className={`pt-4 border-t w-48 text-xs space-y-1 ${themeStyle.divider} ${themeStyle.mutedText}`}
              >
                <p className={`truncate font-medium ${albumFontClass} ${isHandwriting ? 'text-sm' : ''} ${themeStyle.titleText}`}>
                  {config.albumTitle.trim() || '나의 포토 앨범'}
                </p>
                {(config.authorName.trim() || config.albumDate.trim()) && (
                  <p className={`truncate ${albumFontClass} ${isHandwriting ? 'text-sm' : ''}`}>
                    {[config.authorName.trim(), config.albumDate.trim()]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </article>
        )}

        {/* Desktop Next Button */}
        <button
          type="button"
          onClick={() => onSelectIndex(safeSlideIndex + 1)}
          disabled={isLastSlide}
          aria-label="다음 쪽"
          className="hidden lg:inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-[#E4E4E1] text-[#18181B] hover:bg-[#EFEFEC] disabled:opacity-35 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Explicit Previous / Next Controls Bar */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => onSelectIndex(safeSlideIndex - 1)}
          disabled={isFirstSlide}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-white border border-[#E4E4E1] text-sm font-medium text-[#18181B] hover:bg-[#EFEFEC] disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>이전</span>
        </button>

        <div className="px-4 py-2 text-sm font-medium text-[#52524E] tabular-nums whitespace-nowrap">
          {isCoverSlide
            ? `표지 · ${safeSlideIndex + 1} / ${totalSlides}`
            : isClosingSlide
              ? `마무리 · ${safeSlideIndex + 1} / ${totalSlides}`
              : `${safeSlideIndex + 1} / ${totalSlides} 쪽`}
        </div>

        <button
          type="button"
          onClick={() => onSelectIndex(safeSlideIndex + 1)}
          disabled={isLastSlide}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-white border border-[#E4E4E1] text-sm font-medium text-[#18181B] hover:bg-[#EFEFEC] disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <span>다음</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom Thumbnail Filmstrip: Cover + Photos + Closing + Add */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-3 sm:p-4">
        <div className="flex items-center gap-3 overflow-x-auto album-scroll pb-1">
          {/* Cover Thumbnail Tile */}
          <button
            type="button"
            onClick={() => onSelectIndex(0)}
            className={`shrink-0 w-28 sm:w-32 text-left rounded-lg border p-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isCoverSlide
                ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                : 'border-[#E4E4E1] bg-[#F7F7F5]/60 hover:border-[#A8A8A2]'
            }`}
          >
            <div
              className={`aspect-[4/3] w-full rounded border flex flex-col items-center justify-center gap-1 px-2 text-center ${themeStyle.sheet} ${themeStyle.border}`}
            >
              <BookOpen className={`w-4 h-4 ${themeStyle.mutedText}`} aria-hidden="true" />
              <span className={`text-[11px] font-semibold truncate max-w-full ${albumFontClass} ${themeStyle.titleText}`}>
                {config.albumTitle.trim() || '앨범 표지'}
              </span>
            </div>
            <div className="mt-1.5 px-0.5 flex items-center justify-between gap-1.5">
              <span
                className={`text-[11px] font-semibold ${
                  isCoverSlide ? 'text-[#1D4ED8]' : 'text-[#64645F]'
                }`}
              >
                표지
              </span>
              <span className="text-[11px] text-[#52524E] truncate">첫 쪽</span>
            </div>
          </button>

          {/* Photo Thumbnail Tiles */}
          {photos.map((photo, idx) => {
            const slideIdx = idx + 1;
            const isActive = slideIdx === safeSlideIndex;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => onSelectIndex(slideIdx)}
                className={`group relative shrink-0 w-28 sm:w-32 text-left rounded-lg border p-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isActive
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                    : 'border-[#E4E4E1] bg-[#F7F7F5]/60 hover:border-[#A8A8A2]'
                }`}
              >
                <div
                  className={`aspect-[4/3] w-full rounded overflow-hidden flex items-center justify-center border ${themeStyle.mat}`}
                >
                  {!brokenIds[photo.id] ? (
                    <img
                      src={photo.src}
                      alt={photo.title || `사진 ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenIds((prev) => ({ ...prev, [photo.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Images className="w-5 h-5 text-[#A8A8A2]" aria-hidden="true" />
                  )}
                </div>
                <div className="mt-1.5 px-0.5 flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[11px] tabular-nums font-semibold ${
                      isActive ? 'text-[#1D4ED8]' : 'text-[#64645F]'
                    }`}
                  >
                    {pad(idx + 1)}
                  </span>
                  <span className="text-[11px] text-[#52524E] truncate">
                    {photo.title.trim() || '제목 없음'}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Closing Thumbnail Tile */}
          <button
            type="button"
            onClick={() => onSelectIndex(totalSlides - 1)}
            className={`shrink-0 w-28 sm:w-32 text-left rounded-lg border p-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isClosingSlide
                ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                : 'border-[#E4E4E1] bg-[#F7F7F5]/60 hover:border-[#A8A8A2]'
            }`}
          >
            <div
              className={`aspect-[4/3] w-full rounded border flex flex-col items-center justify-center gap-1 px-2 text-center ${themeStyle.sheet} ${themeStyle.border}`}
            >
              <Feather className={`w-4 h-4 ${themeStyle.mutedText}`} aria-hidden="true" />
              <span className={`text-[11px] truncate max-w-full ${albumFontClass} ${themeStyle.bodyText}`}>
                {config.closingMessage.trim() || '마무리 문구'}
              </span>
            </div>
            <div className="mt-1.5 px-0.5 flex items-center justify-between gap-1.5">
              <span
                className={`text-[11px] font-semibold ${
                  isClosingSlide ? 'text-[#1D4ED8]' : 'text-[#64645F]'
                }`}
              >
                마무리
              </span>
              <span className="text-[11px] text-[#52524E] truncate">마지막 쪽</span>
            </div>
          </button>

          <button
            type="button"
            onClick={onTriggerUpload}
            className="shrink-0 w-28 sm:w-32 self-stretch min-h-[104px] rounded-lg border border-dashed border-[#C8C8C2] hover:border-[#18181B] bg-[#F7F7F5]/50 hover:bg-[#EFEFEC] flex flex-col items-center justify-center gap-1.5 text-xs font-medium text-[#52524E] hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" aria-hidden="true" />
            <span className="whitespace-nowrap">사진 추가</span>
          </button>
        </div>
      </div>
    </div>
  );
};
