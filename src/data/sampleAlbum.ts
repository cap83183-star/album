import { AlbumConfig, AlbumPhoto } from '../types/album';
import sampleMorningCafe from '../assets/images/sample_morning_cafe_1795738775528.jpg';
import sampleCoastalWalk from '../assets/images/sample_coastal_walk_1795738775601.jpg';
import sampleBotanicalStudio from '../assets/images/sample_botanical_studio_1795738775784.jpg';

export function getTodayKoreanDate(): string {
  return new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function createBlankAlbumConfig(): AlbumConfig {
  return {
    albumTitle: '',
    albumSubtitle: '',
    authorName: '',
    albumDate: getTodayKoreanDate(),
    closingTitle: '',
    closingMessage: '',
    orientation: 'landscape',
    theme: 'white',
    font: 'gothic',
    includeCover: true,
  };
}

export const DEFAULT_ALBUM_CONFIG: AlbumConfig = {
  albumTitle: '가을의 기록',
  albumSubtitle: '천천히 머물렀던 장면들',
  authorName: '김서연',
  albumDate: '2026년 11월 26일',
  closingTitle: '함께한 계절의 끝에서',
  closingMessage:
    '잠시 멈춰 서서 바라본 풍경과 소소한 오후의 빛이 오래도록 따뜻한 기억으로 남기를 바랍니다.',
  orientation: 'landscape',
  theme: 'white',
  font: 'gothic',
  includeCover: true,
};

export const SAMPLE_PHOTOS: AlbumPhoto[] = [
  {
    id: 'sample-1',
    src: sampleMorningCafe,
    fileName: 'morning_window.jpg',
    title: '창가의 첫 커피',
    description:
      '아침 햇살이 나무 창틀을 지나 테이블 위로 길게 내려앉던 시간. 따뜻한 커피 한 잔과 펼쳐진 노트에 오늘의 생각을 조용히 적어 내려갔다.',
    createdAt: 1795738775528,
  },
  {
    id: 'sample-2',
    src: sampleCoastalWalk,
    fileName: 'coastal_dusk.jpg',
    title: '해안 돌길을 따라',
    description:
      '바다 안개가 천천히 밀려오던 늦은 오후의 산책길. 파도 소리가 잦아들 무렵, 젖은 돌담 너머로 잔잔한 수평선이 길게 이어졌다.',
    createdAt: 1795738775601,
  },
  {
    id: 'sample-3',
    src: sampleBotanicalStudio,
    fileName: 'botanical_table.jpg',
    title: '작업실의 정물',
    description:
      '북쪽 창에서 들어오는 부드러운 빛 아래 놓인 마른 나뭇가지와 도자기 화병. 계절이 바뀌는 결이 고요한 실내에 그대로 담겼다.',
    createdAt: 1795738775784,
  },
];
