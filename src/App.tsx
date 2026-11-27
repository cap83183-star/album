/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { EmptyUploadState } from './components/EmptyUploadState';
import { AlbumPageView } from './components/AlbumPageView';
import { AllPagesGridView } from './components/AllPagesGridView';
import {
  createBlankAlbumConfig,
  DEFAULT_ALBUM_CONFIG,
  SAMPLE_PHOTOS,
} from './data/sampleAlbum';
import { AlbumConfig, AlbumPhoto, ViewMode } from './types/album';
import { exportAlbumToPdf, exportSlideToPng } from './utils/pdfExport';
import {
  clearAlbumState,
  loadAlbumState,
  processImageFiles,
  saveAlbumState,
} from './utils/storage';

export default function App() {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [config, setConfig] = useState<AlbumConfig>(() => createBlankAlbumConfig());
  // Slide index: 0 = Cover, 1..photos.length = Photo, photos.length + 1 = Closing
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('page');
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [exportProgress, setExportProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved album from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadAlbumState().then((saved) => {
      if (!mounted) return;
      if (saved && Array.isArray(saved.photos) && saved.photos.length > 0) {
        setPhotos(saved.photos);
        if (saved.config) {
          setConfig({ ...createBlankAlbumConfig(), ...saved.config });
        }
      }
      setHasHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist album changes cleanly to IndexedDB
  useEffect(() => {
    if (!hasHydrated) return;
    const timer = window.setTimeout(() => {
      if (photos.length === 0) {
        clearAlbumState();
      } else {
        saveAlbumState({ photos, config });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [photos, config, hasHydrated]);

  // Auto-dismiss transient feedback notice
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const totalSlides = photos.length > 0 ? photos.length + 2 : 0;

  // Keyboard Previous / Next navigation when viewing single page
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== 'page' || totalSlides === 0) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(totalSlides - 1, prev + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, totalSlides]);

  const handleTriggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFilesSelected = useCallback(async (files: FileList | File[]) => {
    setIsProcessingUpload(true);
    try {
      const added = await processImageFiles(files);
      if (added.length === 0) {
        setNotice({
          type: 'error',
          text: '지원하는 이미지 파일(JPG, PNG, WEBP 등)을 선택해 주세요.',
        });
        return;
      }

      setPhotos((prev) => {
        const next = [...prev, ...added];
        // Jump to the first newly uploaded photo slide (index 1 when starting from empty)
        setCurrentIndex(prev.length + 1);
        return next;
      });
      setViewMode('page');
      setNotice({
        type: 'success',
        text: `${added.length}장의 사진이 앨범에 추가되었습니다.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: '사진을 불러오는 중 문제가 발생했습니다. 다시 시도해 주세요.',
      });
    } finally {
      setIsProcessingUpload(false);
    }
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
    e.target.value = '';
  };

  const handleLoadSample = useCallback(() => {
    setPhotos(SAMPLE_PHOTOS);
    setConfig(DEFAULT_ALBUM_CONFIG);
    setCurrentIndex(0); // Start on Cover page for sample walkthrough
    setViewMode('page');
  }, []);

  const handleUpdatePhoto = useCallback(
    (id: string, patch: Partial<Pick<AlbumPhoto, 'title' | 'description'>>) => {
      setPhotos((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const handleDeletePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) {
        setCurrentIndex(0);
      } else if (idx !== -1) {
        const nextTotalSlides = next.length + 2;
        setCurrentIndex((curr) => Math.min(curr, nextTotalSlides - 1));
      }
      return next;
    });
  }, []);

  const handleMovePhoto = useCallback((fromPhotoIndex: number, toPhotoIndex: number) => {
    setPhotos((prev) => {
      if (
        fromPhotoIndex < 0 ||
        toPhotoIndex < 0 ||
        fromPhotoIndex >= prev.length ||
        toPhotoIndex >= prev.length ||
        fromPhotoIndex === toPhotoIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromPhotoIndex, 1);
      next.splice(toPhotoIndex, 0, moved);
      return next;
    });
    setCurrentIndex(toPhotoIndex + 1);
  }, []);

  const handleUpdateConfig = useCallback((patch: Partial<AlbumConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearAlbum = useCallback(() => {
    setPhotos([]);
    setConfig(createBlankAlbumConfig());
    setCurrentIndex(0);
    setViewMode('page');
    clearAlbumState();
  }, []);

  const handleExportPdf = useCallback(async () => {
    if (photos.length === 0 || isExporting) return;
    const hasClosing =
      config.closingTitle.trim().length > 0 ||
      config.closingMessage.trim().length > 0;
    setIsExporting(true);
    setExportProgress({
      current: 0,
      total: photos.length + 1 + (hasClosing ? 1 : 0),
    });

    try {
      await exportAlbumToPdf(photos, config, (current, total) => {
        setExportProgress({ current, total });
      });
      setNotice({
        type: 'success',
        text: '포토 앨범 PDF 파일이 저장되었습니다.',
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'PDF 생성 중 오류가 발생했습니다. 다시 시도해 주세요.',
      });
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }, [photos, config, isExporting]);

  const handleExportPng = useCallback(async () => {
    if (photos.length === 0 || isExportingPng) return;
    setIsExportingPng(true);
    try {
      await exportSlideToPng(photos, currentIndex, config);
      setNotice({
        type: 'success',
        text: '현재 페이지가 PNG 이미지로 저장되었습니다.',
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'PNG 저장 중 오류가 발생했습니다. 다시 시도해 주세요.',
      });
    } finally {
      setIsExportingPng(false);
    }
  }, [photos, currentIndex, config, isExportingPng]);

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      if (photos.length === 0) {
        handleTriggerUpload();
        return;
      }
      setViewMode(mode);
    },
    [photos.length, handleTriggerUpload]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#18181B]">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="사진 파일 여러 장 선택"
      />

      <Header
        photoCount={photos.length}
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        onTriggerUpload={handleTriggerUpload}
        onExportPdf={handleExportPdf}
        isExporting={isExporting}
        exportProgress={exportProgress}
      />

      {/* Mobile view switcher when photos exist */}
      {photos.length > 0 && (
        <div className="sm:hidden border-b border-[#E4E4E1] bg-white px-4 py-2 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('page')}
            className={`flex-1 py-2 text-xs font-medium rounded-lg whitespace-nowrap ${
              viewMode === 'page'
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F7F5] text-[#52524E]'
            }`}
          >
            한 쪽 보기
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex-1 py-2 text-xs font-medium rounded-lg whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F7F5] text-[#52524E]'
            }`}
          >
            전체 페이지 ({photos.length + 2})
          </button>
        </div>
      )}

      {/* Non-intrusive inline feedback banner */}
      {notice && (
        <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-8 pt-4">
          <div
            role="status"
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
              notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-white border-[#E4E4E1] text-[#18181B]'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium text-[#64645F] hover:text-[#18181B] cursor-pointer whitespace-nowrap"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {photos.length === 0 ? (
          <EmptyUploadState
            onFilesSelected={handleFilesSelected}
            onTriggerUpload={handleTriggerUpload}
            onLoadSample={handleLoadSample}
            isProcessing={isProcessingUpload}
          />
        ) : viewMode === 'page' ? (
          <AlbumPageView
            photos={photos}
            currentIndex={currentIndex}
            config={config}
            onSelectIndex={setCurrentIndex}
            onUpdatePhoto={handleUpdatePhoto}
            onDeletePhoto={handleDeletePhoto}
            onMovePhoto={handleMovePhoto}
            onUpdateConfig={handleUpdateConfig}
            onTriggerUpload={handleTriggerUpload}
            onFilesDropped={handleFilesSelected}
            onClearAlbum={handleClearAlbum}
            onExportPng={handleExportPng}
            isExportingPng={isExportingPng}
          />
        ) : (
          <AllPagesGridView
            photos={photos}
            config={config}
            currentIndex={currentIndex}
            onOpenSlide={(slideIndex) => {
              setCurrentIndex(slideIndex);
              setViewMode('page');
            }}
            onUpdatePhoto={handleUpdatePhoto}
            onMovePhoto={handleMovePhoto}
            onDeletePhoto={handleDeletePhoto}
            onTriggerUpload={handleTriggerUpload}
          />
        )}
      </main>
    </div>
  );
}
